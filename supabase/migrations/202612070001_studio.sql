begin;
create table public.studio_catalog (
  kind text not null check(kind in ('products','services','branding','profile','faqs','socials','projects')),
  id text not null check(id ~ '^[a-z0-9-]{1,80}$'),
  content jsonb not null,
  position integer not null default 100,
  version integer not null default 0 check(version>=0),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id),
  primary key(kind,id)
);
create unique index studio_product_slug on public.studio_catalog((content->>'slug')) where kind='products';
create table public.studio_catalog_events (
  id uuid primary key default gen_random_uuid(),kind text not null,entry_id text not null,
  actor_id uuid not null references auth.users(id),previous_content jsonb,new_content jsonb not null,
  created_at timestamptz not null default now()
);
create table public.studio_enquiries (
  id uuid primary key default gen_random_uuid(),idempotency_key uuid not null unique,
  name text not null check(length(name) between 1 and 100),email text not null check(length(email)<=150),
  phone text not null default '',business text not null default '',service_id text not null,
  message text not null check(length(message) between 1 and 3000),
  status text not null default 'new' check(status in ('new','contacted','in_progress','closed')),
  version integer not null default 0,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index studio_enquiry_created on public.studio_enquiries(created_at desc);
alter table public.studio_catalog enable row level security;
alter table public.studio_catalog_events enable row level security;
alter table public.studio_enquiries enable row level security;
revoke all on public.studio_catalog,public.studio_catalog_events,public.studio_enquiries from anon,authenticated;
grant select on public.studio_catalog to anon,authenticated;
grant select on public.studio_catalog_events,public.studio_enquiries to authenticated;
grant all on public.studio_catalog,public.studio_catalog_events,public.studio_enquiries to service_role;
create policy catalog_public_read on public.studio_catalog for select to anon,authenticated using(true);
create policy catalog_events_admin_read on public.studio_catalog_events for select to authenticated using((select public.is_order_admin()));
create policy enquiries_admin_read on public.studio_enquiries for select to authenticated using((select public.is_order_admin()));
-- No browser write policies, even for admin sessions. Express validates every write.
create function public.studio_save_catalog(p_id text,p_kind text,p_content jsonb,p_version integer,p_actor uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare old_row public.studio_catalog; new_row public.studio_catalog;
begin
  if not exists(select 1 from public.admin_users where user_id=p_actor) then raise exception 'Admin required' using errcode='42501'; end if;
  if p_kind not in ('products','services','branding','profile','faqs','socials','projects') then raise exception 'Invalid kind'; end if;
  select * into old_row from public.studio_catalog where kind=p_kind and id=p_id for update;
  if not found then
    if p_version<>-1 or p_kind not in ('products','services') then raise exception 'Entry changed'; end if;
    insert into public.studio_catalog(kind,id,content,updated_by) values(p_kind,p_id,p_content,p_actor) returning * into new_row;
  else
    if old_row.version<>p_version then raise exception 'Entry changed'; end if;
    update public.studio_catalog set content=p_content,version=version+1,updated_at=now(),updated_by=p_actor where kind=p_kind and id=p_id returning * into new_row;
  end if;
  insert into public.studio_catalog_events(kind,entry_id,actor_id,previous_content,new_content) values(p_kind,p_id,p_actor,old_row.content,p_content);
  return to_jsonb(new_row);
end; $$;
revoke all on function public.studio_save_catalog(text,text,jsonb,integer,uuid) from public,anon,authenticated;
grant execute on function public.studio_save_catalog(text,text,jsonb,integer,uuid) to service_role;

create function public.studio_customers(p_page integer) returns jsonb language sql stable security definer set search_path='' as $$
  with customers as (
    select user_id,count(*)::integer as order_count,max(created_at) as last_order,
      (array_agg(customer order by created_at desc))[1] as customer
    from public.orders group by user_id
  ), page as (select * from customers order by last_order desc,user_id limit 25 offset ((greatest(1,least(p_page,10000))-1)*25))
  select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(page)) from page),'[]'::jsonb),'total',(select count(*) from customers),'page',p_page,'pageSize',25);
$$;
revoke all on function public.studio_customers(integer) from public,anon,authenticated;
grant execute on function public.studio_customers(integer) to service_role;

create function public.studio_analytics() returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'orders',(select count(*) from public.orders),
    'customers',(select count(distinct user_id) from public.orders),
    'openEnquiries',(select count(*) from public.studio_enquiries where status<>'closed'),
    'availableProducts',(select count(*) from public.studio_catalog where kind='products' and content->>'inquiryAvailability'='true'),
    'knownOrderValue',(select coalesce(sum((estimate->>'base')::numeric+coalesce((estimate->>'shipping')::numeric,0)),0) from public.orders where status not in ('cancelled','declined')),
    'daily',(select coalesce(jsonb_agg(to_jsonb(daily)),'[]'::jsonb) from (
      select day::date as day,count(o.id)::integer as orders from generate_series(current_date-29,current_date,'1 day'::interval) day
      left join public.orders o on o.created_at>=day and o.created_at<day+interval '1 day' group by day order by day
    ) daily)
  );
$$;
revoke all on function public.studio_analytics() from public,anon,authenticated;
grant execute on function public.studio_analytics() to service_role;
commit;
