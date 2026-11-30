-- Run in the Supabase SQL Editor, or with `supabase db push` on a linked project.
begin;
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  idempotency_key uuid not null,
  customer jsonb not null check (jsonb_typeof(customer) = 'object'),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 50),
  estimate jsonb not null check (jsonb_typeof(estimate) = 'object'),
  bulk boolean not null default false,
  status text not null default 'new' check (status in ('new','accepted','in_production','ready','completed','declined','cancelled')),
  customer_note text not null default '' check (length(customer_note) <= 1000),
  version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, idempotency_key)
);
create index orders_owner_created on public.orders(user_id, created_at desc);
create index orders_status_created on public.orders(status, created_at desc);
create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  actor_id uuid not null references auth.users(id),
  from_status text not null,
  to_status text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index order_events_order_created on public.order_events(order_id, created_at);
alter table public.admin_users enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;

-- Roles are never taken from editable user_metadata. Only SQL/service-role can grant admin.
create function public.is_order_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_order_admin() from public;
grant execute on function public.is_order_admin() to authenticated;
revoke all on public.admin_users, public.orders, public.order_events from anon, authenticated;
grant select on public.admin_users, public.orders, public.order_events to authenticated;
grant all on public.admin_users, public.orders, public.order_events to service_role;
create policy admin_self_read on public.admin_users for select to authenticated using (user_id = (select auth.uid()));
create policy orders_owner_or_admin on public.orders for select to authenticated using (user_id = (select auth.uid()) or (select public.is_order_admin()));
create policy events_admin_read on public.order_events for select to authenticated using ((select public.is_order_admin()));
-- No client INSERT/UPDATE/DELETE policies: Express validates customer data and catalog prices.

create function public.admin_update_order(p_order uuid, p_actor uuid, p_status text, p_version integer, p_note text)
returns public.orders language plpgsql security definer set search_path = '' as $$
declare current_order public.orders; next_order public.orders;
begin
  if not exists(select 1 from public.admin_users where user_id = p_actor) then
    raise exception 'Admin required' using errcode = '42501';
  end if;
  select * into current_order from public.orders where id = p_order for update;
  if not found or current_order.version <> p_version then raise exception 'Order changed'; end if;
  if not (case current_order.status
    when 'new' then p_status in ('accepted','declined','cancelled')
    when 'accepted' then p_status in ('in_production','cancelled')
    when 'in_production' then p_status in ('ready','cancelled')
    when 'ready' then p_status in ('completed','cancelled')
    else false end) then raise exception 'Invalid transition'; end if;
  if length(p_note) > 1000 then raise exception 'Note too long'; end if;
  update public.orders set status = p_status, customer_note = p_note, version = version + 1, updated_at = now()
    where id = p_order returning * into next_order;
  insert into public.order_events(order_id, actor_id, from_status, to_status, note)
    values(p_order, p_actor, current_order.status, p_status, p_note);
  return next_order;
end;
$$;
-- The RPC cannot be invoked by a browser, even by a signed-in admin.
revoke all on function public.admin_update_order(uuid, uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.admin_update_order(uuid, uuid, text, integer, text) to service_role;
commit;
