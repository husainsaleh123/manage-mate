alter table public.organizations add column if not exists address text;
alter table public.organizations add column if not exists email text;
alter table public.organizations add column if not exists phone text;
alter table public.organizations add column if not exists tax_rate numeric(7,3) not null default 0 check (tax_rate >= 0 and tax_rate <= 100);
alter table public.organizations add column if not exists expense_categories jsonb not null default '[]'::jsonb;
alter table public.organizations add column if not exists units jsonb not null default '[]'::jsonb;
alter table public.organizations add column if not exists employees jsonb not null default '[]'::jsonb;

drop policy if exists "members update organizations" on public.organizations;
create policy "members update organizations" on public.organizations for update using (public.is_org_member(id)) with check (public.is_org_member(id));
