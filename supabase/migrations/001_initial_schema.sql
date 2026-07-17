create extension if not exists "pgcrypto";
create type public.member_role as enum ('owner', 'admin', 'staff');
create type public.order_status as enum ('draft', 'pending', 'processing', 'ready', 'delivered', 'cancelled');

create table public.organizations (id uuid primary key default gen_random_uuid(), name text not null, currency text not null default 'BHD', revenue_target numeric(14,3) not null default 0, logo_url text, created_at timestamptz not null default now());
create table public.memberships (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations on delete cascade, user_id uuid not null references auth.users on delete cascade, role public.member_role not null default 'staff', created_at timestamptz not null default now(), unique (organization_id, user_id));

create function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create function public.is_org_member(org_id uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists(select 1 from public.memberships where organization_id = org_id and user_id = auth.uid()) $$;

create table public.suppliers (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations on delete cascade, name text not null, contact_name text, email text, phone text, category text, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.products (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations on delete cascade, supplier_id uuid references public.suppliers on delete set null, name text not null, sku text, category text, description text, price numeric(14,3) not null default 0 check(price >= 0), cost numeric(14,3) not null default 0 check(cost >= 0), stock_quantity integer not null default 0, low_stock_threshold integer not null default 5, active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(organization_id, sku));
create table public.customers (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations on delete cascade, name text not null, email text, phone text, address text, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.orders (id uuid primary key default gen_random_uuid(), organization_id uuid not null references public.organizations on delete cascade, customer_id uuid not null references public.customers, order_number text not null, status public.order_status not null default 'draft', order_date date not null default current_date, due_date date, subtotal numeric(14,3) not null default 0, discount numeric(14,3) not null default 0, total numeric(14,3) not null default 0, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(organization_id, order_number));
create table public.order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders on delete cascade, product_id uuid references public.products on delete set null, description text not null, quantity numeric(12,3) not null check(quantity > 0), unit_price numeric(14,3) not null check(unit_price >= 0), line_total numeric(14,3) generated always as (quantity * unit_price) stored, created_at timestamptz not null default now());

create trigger products_updated before update on public.products for each row execute function public.set_updated_at();
create trigger customers_updated before update on public.customers for each row execute function public.set_updated_at();
create trigger suppliers_updated before update on public.suppliers for each row execute function public.set_updated_at();
create trigger orders_updated before update on public.orders for each row execute function public.set_updated_at();

alter table public.organizations enable row level security; alter table public.memberships enable row level security; alter table public.products enable row level security; alter table public.customers enable row level security; alter table public.suppliers enable row level security; alter table public.orders enable row level security; alter table public.order_items enable row level security;
create policy "members access organizations" on public.organizations for select using (public.is_org_member(id));
create policy "members view memberships" on public.memberships for select using (public.is_org_member(organization_id));
create policy "members manage products" on public.products for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "members manage customers" on public.customers for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "members manage suppliers" on public.suppliers for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "members manage orders" on public.orders for all using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
create policy "members manage order items" on public.order_items for all using (exists(select 1 from public.orders o where o.id = order_id and public.is_org_member(o.organization_id))) with check (exists(select 1 from public.orders o where o.id = order_id and public.is_org_member(o.organization_id)));

create index products_org_idx on public.products(organization_id); create index customers_org_idx on public.customers(organization_id); create index suppliers_org_idx on public.suppliers(organization_id); create index orders_org_idx on public.orders(organization_id); create index orders_customer_idx on public.orders(customer_id); create index order_items_order_idx on public.order_items(order_id);
