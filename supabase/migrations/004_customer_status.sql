alter table public.customers add column if not exists status text not null default 'Active' check (status in ('Active', 'Inactive'));
