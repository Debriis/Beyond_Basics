begin;
-- Additive migration: no catalogue edits and no changes to existing order snapshots.
create index if not exists orders_created_id on public.orders(created_at desc,id desc);
create index if not exists orders_bulk_created on public.orders(bulk,created_at desc);
create index if not exists studio_enquiry_status_created on public.studio_enquiries(status,created_at desc);
create index if not exists studio_catalog_position on public.studio_catalog(kind,position,id);

create or replace function public.studio_order_summary() returns jsonb
language sql stable security definer set search_path='' as $$
  with counts as (select status,count(*) as n from public.orders group by status)
  select jsonb_build_object('counts',jsonb_build_object(
    'new',coalesce((select n from counts where status='new'),0),
    'accepted',coalesce((select n from counts where status='accepted'),0),
    'in_production',coalesce((select n from counts where status='in_production'),0),
    'ready',coalesce((select n from counts where status='ready'),0),
    'completed',coalesce((select n from counts where status='completed'),0),
    'declined',coalesce((select n from counts where status='declined'),0),
    'cancelled',coalesce((select n from counts where status='cancelled'),0)),
    'total',coalesce((select sum(n) from counts),0));
$$;
revoke all on function public.studio_order_summary() from public,anon,authenticated;
grant execute on function public.studio_order_summary() to service_role;

create or replace function public.studio_dashboard(p_from date,p_to date,p_status text default 'all',p_type text default 'all') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if p_from is null or p_to is null or p_to<p_from or p_to-p_from>365 or
    p_status not in ('all','new','accepted','in_production','ready','completed','declined','cancelled') or
    p_type not in ('all','bulk','individual') then raise exception 'Invalid overview filters' using errcode='22023'; end if;
  with filtered as materialized (
    select *,coalesce((estimate->>'base')::numeric,0)+coalesce((estimate->>'shipping')::numeric,0) as known_value,
      coalesce((estimate->>'quoteRequired')::boolean,true) as needs_quote
    from public.orders where created_at >= (p_from::timestamp at time zone 'Asia/Kolkata')
      and created_at < ((p_to+1)::timestamp at time zone 'Asia/Kolkata')
      and (p_status='all' or status=p_status) and (p_type='all' or bulk=(p_type='bulk'))
  ), daily as (
    select day::date as day,count(o.id) as orders,
      coalesce(sum(o.known_value) filter(where o.status not in ('cancelled','declined')),0) as value
    from generate_series(p_from::timestamp,p_to::timestamp,interval '1 day') day
    left join filtered o on (o.created_at at time zone 'Asia/Kolkata')::date=day::date group by day order by day
  ), recent as (
    select id,customer->>'name' as name,status,bulk,created_at,known_value as value,needs_quote as "quoteRequired",
      (select coalesce(sum((line->>'quantity')::integer),0) from jsonb_array_elements(items) line) as units
    from filtered order by created_at desc,id desc limit 8
  ), demand as (
    select line->>'productId' as id,(array_agg(line->>'name' order by o.created_at desc,o.id desc))[1] as name,
      sum(coalesce((line->>'quantity')::integer,0)) as units,count(distinct o.id) as requests
    from filtered o cross join lateral jsonb_array_elements(o.items) line
    where o.status not in ('cancelled','declined') and line->>'productId' is not null
    group by line->>'productId' order by units desc,id limit 8
  ), availability as (
    select id,content->>'name' as name from public.studio_catalog
    where kind='products' and coalesce((content->>'inquiryAvailability')::boolean,false)=false order by position,id
  )
  select jsonb_build_object(
    'from',p_from,'to',p_to,'timezone','Asia/Kolkata',
    'orders',(select count(*) from filtered),'customers',(select count(distinct user_id) from filtered),
    'knownOrderValue',(select coalesce(sum(known_value),0) from filtered where status not in ('cancelled','declined')),
    'quoteRequired',(select count(*) from filtered where needs_quote and status not in ('cancelled','declined')),
    'counts',(select coalesce(jsonb_object_agg(status,n),'{}'::jsonb) from (select status,count(*) n from filtered group by status) c),
    'openEnquiries',(select count(*) from public.studio_enquiries where status<>'closed'),
    'availableProducts',(select count(*) from public.studio_catalog where kind='products' and content->>'inquiryAvailability'='true'),
    'unavailableProducts',(select coalesce(jsonb_agg(to_jsonb(availability)),'[]'::jsonb) from availability),
    'daily',(select coalesce(jsonb_agg(to_jsonb(daily)),'[]'::jsonb) from daily),
    'recent',(select coalesce(jsonb_agg(to_jsonb(recent)),'[]'::jsonb) from recent),
    'topProducts',(select coalesce(jsonb_agg(to_jsonb(demand)),'[]'::jsonb) from demand)
  ) into result;
  return result;
end; $$;
revoke all on function public.studio_dashboard(date,date,text,text) from public,anon,authenticated;
grant execute on function public.studio_dashboard(date,date,text,text) to service_role;

-- Keep only one latest contact document per customer instead of aggregating every document.
create or replace function public.studio_customers(p_page integer) returns jsonb
language sql stable security definer set search_path='' as $$
  with counts as (select user_id,count(*)::integer as order_count,max(created_at) as last_order from public.orders group by user_id),
  page as (select * from counts order by last_order desc,user_id limit 25 offset ((greatest(1,least(p_page,10000))-1)*25)),
  contacts as (select page.*,latest.customer from page cross join lateral
    (select customer from public.orders o where o.user_id=page.user_id order by created_at desc,id desc limit 1) latest)
  select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(contacts) order by last_order desc,user_id) from contacts),'[]'::jsonb),
    'total',(select count(*) from counts),'page',p_page,'pageSize',25);
$$;

create table public.studio_enquiry_events (
  id uuid primary key default gen_random_uuid(),enquiry_id uuid not null references public.studio_enquiries(id),
  actor_id uuid not null references auth.users(id),from_status text not null,to_status text not null,
  created_at timestamptz not null default now()
);
create index studio_enquiry_event_history on public.studio_enquiry_events(enquiry_id,created_at);
alter table public.studio_enquiry_events enable row level security;
revoke all on public.studio_enquiry_events from anon,authenticated;
grant select on public.studio_enquiry_events to authenticated;
grant all on public.studio_enquiry_events to service_role;
create policy enquiry_events_admin_read on public.studio_enquiry_events for select to authenticated using((select public.is_order_admin()));
create function public.studio_update_enquiry(p_id uuid,p_actor uuid,p_status text,p_version integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare previous public.studio_enquiries; updated public.studio_enquiries;
begin
  if not exists(select 1 from public.admin_users where user_id=p_actor) then raise exception 'Admin required' using errcode='42501'; end if;
  if p_status not in ('new','contacted','in_progress','closed') then raise exception 'Invalid status' using errcode='22023'; end if;
  select * into previous from public.studio_enquiries where id=p_id for update;
  if not found or previous.version<>p_version then raise exception 'Enquiry changed' using errcode='P0001'; end if;
  update public.studio_enquiries set status=p_status,version=version+1,updated_at=now() where id=p_id returning * into updated;
  insert into public.studio_enquiry_events(enquiry_id,actor_id,from_status,to_status) values(p_id,p_actor,previous.status,p_status);
  return to_jsonb(updated);
end; $$;
revoke all on function public.studio_update_enquiry(uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.studio_update_enquiry(uuid,uuid,text,integer) to service_role;
commit;
