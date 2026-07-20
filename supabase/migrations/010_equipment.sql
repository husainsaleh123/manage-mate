create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  supplier_id uuid references public.suppliers on delete set null,
  item text not null check (length(trim(item)) > 0),
  purchase_date date not null,
  condition text not null check (condition in ('New', 'Excellent', 'Good', 'Fair', 'Poor')),
  quantity_owned integer not null default 1 check (quantity_owned >= 0),
  cost numeric(14,3) not null default 0 check (cost >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists equipment_org_idx on public.equipment(organization_id);
create index if not exists equipment_supplier_idx on public.equipment(supplier_id);
drop trigger if exists equipment_updated on public.equipment;
create trigger equipment_updated before update on public.equipment for each row execute function public.set_updated_at();
alter table public.equipment enable row level security;
drop policy if exists "members manage equipment" on public.equipment;
create policy "members manage equipment" on public.equipment for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
