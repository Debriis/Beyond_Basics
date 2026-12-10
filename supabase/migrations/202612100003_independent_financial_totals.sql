begin;
-- Order totals do not depend on allocating shared costs to individual products.
-- In particular, an unknown quoted selling price must not hide known expenses.
create or replace function public.studio_finance_metrics(p_document jsonb)
returns jsonb language sql immutable set search_path='' as $$
  with line_amounts as (
    select (l->>'quantity')::numeric*(l->>'unitRevenue')::numeric as product_revenue,
      (l->>'quantity')::numeric*(l->>'manufacturing')::numeric as cogs,
      (l->>'quantity')::numeric*((l->>'manufacturing')::numeric+(l->>'packaging')::numeric+(l->>'additional')::numeric) as direct_cost
    from jsonb_array_elements(p_document->'lines') l
  ), totals as (
    select case when count(product_revenue)=count(*) then sum(product_revenue) end as product_revenue,
      case when count(cogs)=count(*) then sum(cogs) end as cogs,
      case when count(direct_cost)=count(*) then sum(direct_cost) end as direct_cost
    from line_amounts
  ), amounts as (
    select product_revenue-(p_document->>'discount')::numeric+(p_document->>'shippingRevenue')::numeric as revenue,
      cogs,direct_cost+(p_document->>'shippingCost')::numeric+(p_document->>'processingFee')::numeric+(p_document->>'orderAdditional')::numeric as cost
    from totals
  )
  select jsonb_build_object('revenue',revenue,'cogs',cogs,'cost',cost,'grossProfit',revenue-cogs,'contributionProfit',revenue-cost,
    'grossMargin',case when revenue>0 then round((revenue-cogs)*100/revenue,2) end,
    'contributionMargin',case when revenue>0 then round((revenue-cost)*100/revenue,2) end,'netProfit',null)
  from amounts;
$$;
revoke all on function public.studio_finance_metrics(jsonb) from public,anon,authenticated;
grant execute on function public.studio_finance_metrics(jsonb) to service_role;
commit;
