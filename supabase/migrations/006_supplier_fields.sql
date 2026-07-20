alter table public.suppliers add column if not exists location text;
alter table public.suppliers add column if not exists rating numeric(2,1) check (rating is null or (rating >= 0 and rating <= 5));
