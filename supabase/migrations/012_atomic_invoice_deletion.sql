-- Delete and close invoice-number gaps in one transaction. If renumbering fails,
-- PostgreSQL rolls the deletion back as part of the same function call.
create or replace function public.delete_and_renumber_invoice(p_invoice_id uuid)
returns table (id uuid, order_number text)
language plpgsql
set search_path = public
as $$
declare
  v_organization_id uuid;
begin
  delete from public.orders as target
  where target.id = p_invoice_id
  returning target.organization_id into v_organization_id;

  if v_organization_id is null then
    raise exception 'Invoice not found or you do not have permission to delete it.';
  end if;

  -- Move every number out of the INV namespace first to avoid transient unique
  -- constraint collisions while numbers shift down.
  update public.orders as target
  set order_number = 'TMP-' || target.id::text
  where target.organization_id = v_organization_id;

  with numbered as (
    select target.id, row_number() over (order by target.created_at, target.id) as position
    from public.orders as target
    where target.organization_id = v_organization_id
  )
  update public.orders as target
  set order_number = 'INV-' || lpad(numbered.position::text, 4, '0')
  from numbered
  where target.id = numbered.id;

  return query
  select target.id, target.order_number
  from public.orders as target
  where target.organization_id = v_organization_id
  order by target.created_at, target.id;
end;
$$;

grant execute on function public.delete_and_renumber_invoice(uuid) to authenticated;

-- Retain the standalone helper for existing callers, with an unambiguous
-- parameter name and the same collision-safe renumbering strategy.
create or replace function public.renumber_invoices(org_id uuid)
returns void
language plpgsql
set search_path = public
as $$
begin
  update public.orders as target
  set order_number = 'TMP-' || target.id::text
  where target.organization_id = org_id;

  with numbered as (
    select target.id, row_number() over (order by target.created_at, target.id) as position
    from public.orders as target
    where target.organization_id = org_id
  )
  update public.orders as target
  set order_number = 'INV-' || lpad(numbered.position::text, 4, '0')
  from numbered
  where target.id = numbered.id;
end;
$$;

grant execute on function public.renumber_invoices(uuid) to authenticated;

-- Repair gaps left behind by the previous two-step delete implementation.
do $$
declare
  v_organization_id uuid;
begin
  for v_organization_id in select organization.id from public.organizations as organization
  loop
    perform public.renumber_invoices(v_organization_id);
  end loop;
end;
$$;
