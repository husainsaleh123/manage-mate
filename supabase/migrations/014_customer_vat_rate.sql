alter table public.customers
add column if not exists vat_rate numeric(7,3) not null default 0
check (vat_rate >= 0 and vat_rate <= 100);
