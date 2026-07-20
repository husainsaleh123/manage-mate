create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations on delete cascade,
  title text not null check (length(trim(title)) > 0),
  assignee text not null check (length(trim(assignee)) > 0),
  deadline date not null,
  progress text not null default 'Not started' check (progress in ('Not started', 'In progress', 'Completed', 'On hold')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists todos_org_idx on public.todos(organization_id);
create index if not exists todos_deadline_idx on public.todos(deadline);
drop trigger if exists todos_updated on public.todos;
create trigger todos_updated before update on public.todos for each row execute function public.set_updated_at();
alter table public.todos enable row level security;
drop policy if exists "members manage todos" on public.todos;
create policy "members manage todos" on public.todos for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
