alter table public.organizations
add column if not exists commercial_registration text not null default '';
