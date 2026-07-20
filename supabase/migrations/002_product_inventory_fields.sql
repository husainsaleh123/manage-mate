alter table public.products add column if not exists image_url text;
alter table public.products alter column stock_quantity set default 10;
alter table public.products add constraint products_stock_nonnegative check (stock_quantity >= 0);
alter table public.products add constraint products_category_allowed check (category in ('Tools', 'Machines', 'Minerals', 'Weighing Scales', 'Plastic', 'Beeds', 'Gemstones'));
alter table public.products add column if not exists total_stock_value numeric(18,3) generated always as (stock_quantity * price) stored;
