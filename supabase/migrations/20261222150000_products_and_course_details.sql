-- Localized lists: { "fr": ["..."], "en": ["..."] }
alter table public.courses
  add column outcomes jsonb not null default '{}' check (jsonb_typeof(outcomes) = 'object'),
  add column prerequisites jsonb not null default '{}'
    check (jsonb_typeof(prerequisites) = 'object');

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null check (
    kind in ('cohort', 'group', 'one_on_one', 'self_study', 'recorded_course', 'coaching')
  ),
  name jsonb not null check (jsonb_typeof(name) = 'object'),
  description jsonb not null default '{}' check (jsonb_typeof(description) = 'object'),
  position integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  currency text not null check (currency in ('MAD', 'EUR', 'USD')),
  amount_minor integer not null check (amount_minor >= 0),
  interval text not null default 'none' check (interval in ('none', 'month', 'quarter')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index prices_product_id_idx on public.prices (product_id);
create unique index prices_one_active_idx
  on public.prices (product_id, currency, interval) where active;

alter table public.products enable row level security;
alter table public.prices enable row level security;

create trigger products_set_updated_at before update on public.products
  for each row execute function private.set_updated_at();
create trigger prices_set_updated_at before update on public.prices
  for each row execute function private.set_updated_at();

grant select on public.products, public.prices to anon, authenticated;
grant select, insert, update, delete on public.products, public.prices to service_role;

create policy "Active products are public"
  on public.products for select to anon, authenticated
  using (active or (select private.is_admin()));

create policy "Active prices follow their product"
  on public.prices for select to anon, authenticated
  using (
    (active or (select private.is_admin()))
    and exists (select 1 from public.products p where p.id = product_id)
  );
