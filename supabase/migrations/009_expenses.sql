create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  name text not null check (length(trim(name)) > 0),
  amount numeric(14,3) not null check (amount >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists expenses_org_idx on public.expenses(organization_id);
drop trigger if exists expenses_updated on public.expenses;
create trigger expenses_updated before update on public.expenses for each row execute function public.set_updated_at();
alter table public.expenses enable row level security;
drop policy if exists "members manage expenses" on public.expenses;
create policy "members manage expenses" on public.expenses for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
