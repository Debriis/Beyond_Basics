begin;
create table public.studio_product_costs (
  product_id text not null,variant_id text not null,
  manufacturing bigint check(manufacturing between 0 and 1000000000),
  packaging bigint check(packaging between 0 and 1000000000),
  shipping bigint check(shipping between 0 and 1000000000),
  additional bigint check(additional between 0 and 1000000000),
  target_margin integer check(target_margin between 0 and 9500),
  version integer not null default 0,updated_at timestamptz not null default now(),updated_by uuid references auth.users(id),
  primary key(product_id,variant_id)
);
create table public.studio_order_financials (
  order_id uuid primary key references public.orders(id) on delete cascade,
  document jsonb not null,recognized_at timestamptz,source text not null check(source in ('created','legacy')),
  version integer not null default 0,updated_at timestamptz not null default now(),updated_by uuid references auth.users(id)
);
create index studio_financial_recognition on public.studio_order_financials(recognized_at) where recognized_at is not null;
create table public.studio_finance_events (
  id uuid primary key default gen_random_uuid(),kind text not null check(kind in ('product','order')),
  resource_id text not null,actor_id uuid not null references auth.users(id),previous_document jsonb,new_document jsonb not null,
  reason text not null check(length(reason) between 1 and 500),created_at timestamptz not null default now()
);
create index studio_finance_event_resource on public.studio_finance_events(kind,resource_id,created_at desc);
alter table public.studio_product_costs enable row level security;
alter table public.studio_order_financials enable row level security;
alter table public.studio_finance_events enable row level security;
revoke all on public.studio_product_costs,public.studio_order_financials,public.studio_finance_events from anon,authenticated;
grant select on public.studio_product_costs,public.studio_order_financials,public.studio_finance_events to authenticated;
grant all on public.studio_product_costs,public.studio_order_financials,public.studio_finance_events to service_role;
create policy costs_admin_read on public.studio_product_costs for select to authenticated using((select public.is_order_admin()));
create policy financials_admin_read on public.studio_order_financials for select to authenticated using((select public.is_order_admin()));
create policy finance_events_admin_read on public.studio_finance_events for select to authenticated using((select public.is_order_admin()));

-- All amounts are integer paise; null means unknown, including historical costs.
create function public.studio_finance_snapshot(p_order public.orders,p_capture boolean) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('lines',coalesce((select jsonb_agg(jsonb_build_object(
    'index',n-1,'productId',item->>'productId','variantId',item->>'variantId','name',item->>'name',
    'quantity',coalesce((item->>'quantity')::integer,1),
    'unitRevenue',case when jsonb_typeof(item->'unitPrice')='number' and coalesce((item->>'additionalQr')::integer,0)=0 then round((item->>'unitPrice')::numeric*100) else null end,
    'manufacturing',case when p_capture then c.manufacturing end,'packaging',case when p_capture then c.packaging end,
    'additional',case when p_capture then c.additional end,'costVersion',case when p_capture then c.version end
  ) order by n) from jsonb_array_elements(p_order.items) with ordinality as x(item,n)
  left join public.studio_product_costs c on c.product_id=item->>'productId' and c.variant_id=item->>'variantId'),'[]'::jsonb),
  'discount',0,'shippingRevenue',case when jsonb_typeof(p_order.estimate->'shipping')='number' then round((p_order.estimate->>'shipping')::numeric*100) else null end,
  'shippingCost',null,'processingFee',null,'orderAdditional',null);
$$;
revoke all on function public.studio_finance_snapshot(public.orders,boolean) from public,anon,authenticated;

create function public.studio_capture_order_finance() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    insert into public.studio_order_financials(order_id,document,source,recognized_at)
    values(new.id,public.studio_finance_snapshot(new,true),'created',case when new.status='completed' then now() end);
  elsif new.status='completed' and old.status<>'completed' then
    update public.studio_order_financials set recognized_at=now(),version=version+1,updated_at=now() where order_id=new.id;
  end if;
  return new;
end; $$;
revoke all on function public.studio_capture_order_finance() from public,anon,authenticated;
create trigger studio_order_finance_insert after insert on public.orders for each row execute function public.studio_capture_order_finance();
create trigger studio_order_finance_complete after update of status on public.orders for each row execute function public.studio_capture_order_finance();
insert into public.studio_order_financials(order_id,document,source,recognized_at)
select o.id,public.studio_finance_snapshot(o,false),'legacy',case when o.status='completed' then
  coalesce((select max(e.created_at) from public.order_events e where e.order_id=o.id and e.to_status='completed'),o.updated_at) end
from public.orders o;

-- Cumulative allocations conserve every paise, including zero-revenue orders.
create function public.studio_finance_lines(p_document jsonb)
returns table(line_index integer,product_id text,name text,quantity integer,unit_revenue bigint,revenue bigint,cogs bigint,cost bigint,gross_profit bigint,profit bigint,discount_share bigint,shipping_revenue_share bigint,fulfillment_share bigint)
language plpgsql immutable set search_path='' as $$
declare item jsonb; total_weight numeric; weight numeric; accumulated numeric:=0; previous_weight numeric;
  complete_revenue boolean; shared_cost numeric;
begin
  select bool_and(jsonb_typeof(l->'unitRevenue')='number'),sum((l->>'quantity')::numeric*(l->>'unitRevenue')::numeric)
    into complete_revenue,total_weight from jsonb_array_elements(p_document->'lines') l;
  if complete_revenue and total_weight=0 then select sum((l->>'quantity')::numeric) into total_weight from jsonb_array_elements(p_document->'lines') l; end if;
  shared_cost:=(p_document->>'shippingCost')::numeric+(p_document->>'processingFee')::numeric+(p_document->>'orderAdditional')::numeric;
  for item in select value from jsonb_array_elements(p_document->'lines') loop
    line_index:=(item->>'index')::integer;product_id:=item->>'productId';name:=item->>'name';quantity:=(item->>'quantity')::integer;unit_revenue:=(item->>'unitRevenue')::bigint;
    previous_weight:=accumulated;
    if complete_revenue then
      if (select sum((l->>'quantity')::numeric*(l->>'unitRevenue')::numeric) from jsonb_array_elements(p_document->'lines') l)=0 then weight:=quantity;else weight:=quantity*unit_revenue::numeric;end if;
      accumulated:=accumulated+weight;
      discount_share:=floor((p_document->>'discount')::numeric*accumulated/total_weight)-floor((p_document->>'discount')::numeric*previous_weight/total_weight);
      shipping_revenue_share:=floor((p_document->>'shippingRevenue')::numeric*accumulated/total_weight)-floor((p_document->>'shippingRevenue')::numeric*previous_weight/total_weight);
      fulfillment_share:=floor(shared_cost*accumulated/total_weight)-floor(shared_cost*previous_weight/total_weight);
    else discount_share:=null;shipping_revenue_share:=null;fulfillment_share:=null;
    end if;
    revenue:=quantity*unit_revenue-discount_share+shipping_revenue_share;
    cogs:=quantity*(item->>'manufacturing')::bigint;
    cost:=cogs+quantity*((item->>'packaging')::bigint+(item->>'additional')::bigint)+fulfillment_share;
    gross_profit:=revenue-cogs;profit:=revenue-cost;
    return next;
  end loop;
end; $$;
revoke all on function public.studio_finance_lines(jsonb) from public,anon,authenticated;
grant execute on function public.studio_finance_lines(jsonb) to service_role;

create function public.studio_finance_metrics(p_document jsonb) returns jsonb language sql immutable set search_path='' as $$
  with amounts as (select
    case when count(revenue)=count(*) then sum(revenue) end as revenue,
    case when count(cogs)=count(*) then sum(cogs) end as cogs,
    case when count(cost)=count(*) then sum(cost) end as cost
    from public.studio_finance_lines(p_document))
  select jsonb_build_object('revenue',revenue,'cogs',cogs,'cost',cost,'grossProfit',revenue-cogs,'contributionProfit',revenue-cost,
    'grossMargin',case when revenue>0 then round((revenue-cogs)*100/revenue,2) end,
    'contributionMargin',case when revenue>0 then round((revenue-cost)*100/revenue,2) end,'netProfit',null) from amounts;
$$;
revoke all on function public.studio_finance_metrics(jsonb) from public,anon,authenticated;
grant execute on function public.studio_finance_metrics(jsonb) to service_role;

create function public.studio_save_product_cost(p_product text,p_variant text,p_values jsonb,p_version integer,p_actor uuid,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare previous public.studio_product_costs; saved public.studio_product_costs; value_key text;
begin
  if not exists(select 1 from public.admin_users where user_id=p_actor) then raise exception 'Admin required' using errcode='42501';end if;
  if p_reason is null or length(trim(p_reason)) not between 1 and 500 then raise exception 'Reason required' using errcode='22023';end if;
  if not exists(select 1 from public.studio_catalog c,jsonb_array_elements(c.content->'variants') v where c.kind='products' and c.id=p_product and v->>'id'=p_variant) then raise exception 'Configuration unavailable' using errcode='22023';end if;
  foreach value_key in array array['manufacturing','packaging','shipping','additional'] loop
    if not p_values ? value_key or (jsonb_typeof(p_values->value_key)<>'null' and (jsonb_typeof(p_values->value_key)<>'number' or (p_values->>value_key)::numeric<0 or (p_values->>value_key)::numeric>1000000000 or trunc((p_values->>value_key)::numeric)<>(p_values->>value_key)::numeric)) then raise exception 'Invalid cost' using errcode='22023';end if;
  end loop;
  if not p_values ? 'targetMargin' or (jsonb_typeof(p_values->'targetMargin')<>'null' and (jsonb_typeof(p_values->'targetMargin')<>'number' or (p_values->>'targetMargin')::numeric not between 0 and 9500 or trunc((p_values->>'targetMargin')::numeric)<>(p_values->>'targetMargin')::numeric)) then raise exception 'Invalid margin' using errcode='22023';end if;
  -- Serialize creates as well as edits, even when the cost row does not exist yet.
  perform pg_advisory_xact_lock(hashtextextended('product-cost:'||p_product||':'||p_variant,0));
  select * into previous from public.studio_product_costs where product_id=p_product and variant_id=p_variant for update;
  if (found and previous.version<>p_version) or (not found and p_version<>-1) then raise exception 'Cost changed' using errcode='P0001';end if;
  insert into public.studio_product_costs(product_id,variant_id,manufacturing,packaging,shipping,additional,target_margin,version,updated_by)
  values(p_product,p_variant,(p_values->>'manufacturing')::bigint,(p_values->>'packaging')::bigint,(p_values->>'shipping')::bigint,(p_values->>'additional')::bigint,(p_values->>'targetMargin')::integer,0,p_actor)
  on conflict(product_id,variant_id) do update set manufacturing=excluded.manufacturing,packaging=excluded.packaging,shipping=excluded.shipping,additional=excluded.additional,target_margin=excluded.target_margin,version=studio_product_costs.version+1,updated_at=now(),updated_by=p_actor returning * into saved;
  insert into public.studio_finance_events(kind,resource_id,actor_id,previous_document,new_document,reason) values('product',p_product||'/'||p_variant,p_actor,to_jsonb(previous),to_jsonb(saved),trim(p_reason));
  return to_jsonb(saved);
end; $$;
revoke all on function public.studio_save_product_cost(text,text,jsonb,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.studio_save_product_cost(text,text,jsonb,integer,uuid,text) to service_role;

create function public.studio_save_order_finance(p_order uuid,p_document jsonb,p_version integer,p_actor uuid,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare previous public.studio_order_financials;saved public.studio_order_financials;item jsonb;value_key text;idx integer;
begin
  if not exists(select 1 from public.admin_users where user_id=p_actor) then raise exception 'Admin required' using errcode='42501';end if;
  if p_reason is null or length(trim(p_reason)) not between 1 and 500 then raise exception 'Reason required' using errcode='22023';end if;
  select * into previous from public.studio_order_financials where order_id=p_order for update;
  if not found or previous.version<>p_version then raise exception 'Financial record changed' using errcode='P0001';end if;
  if jsonb_typeof(p_document->'lines')<>'array' or jsonb_array_length(p_document->'lines')<>jsonb_array_length(previous.document->'lines') then raise exception 'Invalid order lines' using errcode='22023';end if;
  for idx in 0..jsonb_array_length(p_document->'lines')-1 loop
    item:=p_document->'lines'->idx;
    if item-array['unitRevenue','manufacturing','packaging','additional']<>(previous.document->'lines'->idx)-array['unitRevenue','manufacturing','packaging','additional'] then raise exception 'Line identity cannot change' using errcode='22023';end if;
    foreach value_key in array array['unitRevenue','manufacturing','packaging','additional'] loop
      if not item ? value_key or (jsonb_typeof(item->value_key)<>'null' and (jsonb_typeof(item->value_key)<>'number' or (item->>value_key)::numeric not between 0 and 1000000000 or trunc((item->>value_key)::numeric)<>(item->>value_key)::numeric)) then raise exception 'Invalid line amount' using errcode='22023';end if;
    end loop;
  end loop;
  foreach value_key in array array['discount','shippingRevenue','shippingCost','processingFee','orderAdditional'] loop
    if not p_document ? value_key or (jsonb_typeof(p_document->value_key)<>'null' and (jsonb_typeof(p_document->value_key)<>'number' or (p_document->>value_key)::numeric not between 0 and 50000000000000 or trunc((p_document->>value_key)::numeric)<>(p_document->>value_key)::numeric)) then raise exception 'Invalid order amount' using errcode='22023';end if;
  end loop;
  if (select bool_and(jsonb_typeof(l->'unitRevenue')='number') from jsonb_array_elements(p_document->'lines') l) and (p_document->>'discount')::numeric>(select sum((l->>'unitRevenue')::numeric*(l->>'quantity')::numeric) from jsonb_array_elements(p_document->'lines') l) then raise exception 'Discount exceeds product revenue' using errcode='22023';end if;
  update public.studio_order_financials set document=p_document,version=version+1,updated_at=now(),updated_by=p_actor where order_id=p_order returning * into saved;
  insert into public.studio_finance_events(kind,resource_id,actor_id,previous_document,new_document,reason) values('order',p_order::text,p_actor,previous.document,p_document,trim(p_reason));
  return to_jsonb(saved);
end; $$;
revoke all on function public.studio_save_order_finance(uuid,jsonb,integer,uuid,text) from public,anon,authenticated;
grant execute on function public.studio_save_order_finance(uuid,jsonb,integer,uuid,text) to service_role;

create function public.studio_order_profitability(p_order uuid) returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('record',to_jsonb(f),'metrics',public.studio_finance_metrics(f.document),
  'contributions',(select coalesce(jsonb_agg(to_jsonb(l) order by l.line_index),'[]'::jsonb) from public.studio_finance_lines(f.document) l))
from public.studio_order_financials f where f.order_id=p_order;
$$;
revoke all on function public.studio_order_profitability(uuid) from public,anon,authenticated;
grant execute on function public.studio_order_profitability(uuid) to service_role;

create function public.studio_monthly_finance(p_from date,p_to date,p_product text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if p_from is null or p_to is null or p_to<p_from or p_to-p_from>365 then raise exception 'Invalid financial period' using errcode='22023';end if;
  with figures as materialized (
    select f.order_id,f.recognized_at,(x->>'revenue')::numeric as revenue,(x->>'cogs')::numeric as cogs,(x->>'cost')::numeric as cost,
      (x->>'grossProfit')::numeric as gross_profit,(x->>'contributionProfit')::numeric as contribution_profit
    from public.studio_order_financials f cross join lateral (
      select public.studio_finance_metrics(f.document) as x where p_product is null
      union all select jsonb_build_object('revenue',case when count(l.revenue)=count(*) then sum(l.revenue) end,'cogs',case when count(l.cogs)=count(*) then sum(l.cogs) end,'cost',case when count(l.cost)=count(*) then sum(l.cost) end,'grossProfit',case when count(l.gross_profit)=count(*) then sum(l.gross_profit) end,'contributionProfit',case when count(l.profit)=count(*) then sum(l.profit) end)
      from public.studio_finance_lines(f.document) l where p_product is not null and l.product_id=p_product having count(*)>0
    ) metrics
    where f.recognized_at >= (p_from::timestamp at time zone 'Asia/Kolkata') and f.recognized_at < ((p_to+1)::timestamp at time zone 'Asia/Kolkata')
  ), months as (
    select month::date as month,greatest(month::date,p_from) as period_start,least((month+interval '1 month - 1 day')::date,p_to) as period_end
    from generate_series(date_trunc('month',p_from::timestamp),date_trunc('month',p_to::timestamp),interval '1 month') month
  ), grouped as (
    select m.month,m.period_start,m.period_end,count(f.order_id)::integer as orders,
      case when count(f.order_id)=count(f.revenue) then coalesce(sum(f.revenue),0) end as revenue,
      case when count(f.order_id)=count(f.cost) then coalesce(sum(f.cost),0) end as cost,
      case when count(f.order_id)=count(f.gross_profit) then coalesce(sum(f.gross_profit),0) end as "grossProfit",
      case when count(f.order_id)=count(f.contribution_profit) then coalesce(sum(f.contribution_profit),0) end as "contributionProfit",
      coalesce(sum(f.revenue),0) as "knownRevenue",count(f.order_id)-count(f.revenue) as "missingRevenue",count(f.order_id)-count(f.cost) as "missingCost"
    from months m left join figures f on (f.recognized_at at time zone 'Asia/Kolkata')::date between m.period_start and m.period_end group by m.month,m.period_start,m.period_end order by m.month
  ) select jsonb_build_object('from',p_from,'to',p_to,'currency','INR','unit','paise',
    'months',(select coalesce(jsonb_agg(to_jsonb(g)||jsonb_build_object('grossMargin',case when revenue>0 then round("grossProfit"*100/revenue,2) end,'contributionMargin',case when revenue>0 then round("contributionProfit"*100/revenue,2) end,'closed',period_start=month and period_end=(month+interval '1 month - 1 day')::date and period_end<(now() at time zone 'Asia/Kolkata')::date)),'[]'::jsonb) from grouped g),
    'unrecognizedOrders',(select count(*) from public.studio_order_financials f where recognized_at is null and (p_product is null or exists(select 1 from jsonb_array_elements(f.document->'lines') l where l->>'productId'=p_product)))) into result;
  return result;
end; $$;
revoke all on function public.studio_monthly_finance(date,date,text) from public,anon,authenticated;
grant execute on function public.studio_monthly_finance(date,date,text) to service_role;
commit;
