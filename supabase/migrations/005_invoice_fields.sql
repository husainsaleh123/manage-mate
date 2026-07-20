alter table public.orders add column if not exists amount_paid numeric(14,3) not null default 0 check (amount_paid >= 0);
alter table public.orders add column if not exists balance_due numeric(14,3) generated always as (total - amount_paid) stored;
alter table public.order_items add column if not exists discount numeric(14,3) not null default 0 check (discount >= 0);
alter table public.order_items drop column if exists line_total;
alter table public.order_items add column line_total numeric(14,3) generated always as ((quantity * unit_price) - discount) stored;

create or replace function public.renumber_invoices(org_id uuid)
returns void language plpgsql set search_path = public as $$
declare invoice record;
begin
  update public.orders set order_number = 'TMP-' || id::text where organization_id = org_id;
  for invoice in select id, row_number() over (order by created_at, id) number from public.orders where organization_id = org_id
  loop update public.orders set order_number = 'INV-' || lpad(invoice.number::text, 4, '0') where id = invoice.id; end loop;
end; $$;
grant execute on function public.renumber_invoices(uuid) to authenticated;
