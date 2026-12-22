create table public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  scope text not null check (scope in ('course', 'all_courses', 'cohort', 'group')),
  scope_id uuid,
  -- Foreign key added with the orders table in Phase 3.
  source_order_id uuid,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  status text not null default 'active' check (status in ('active', 'expired', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((scope = 'all_courses') = (scope_id is null)),
  check (expires_at is null or expires_at > starts_at)
);

create index entitlements_user_id_idx on public.entitlements (user_id);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text,
  phone text,
  message text,
  interest text,
  source text,
  utm jsonb not null default '{}' check (jsonb_typeof(utm) = 'object'),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'converted', 'lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses (id) on delete set null,
  email text,
  phone text,
  locale text not null default 'fr' check (locale in ('fr', 'en', 'ar')),
  utm jsonb not null default '{}' check (jsonb_typeof(utm) = 'object'),
  created_at timestamptz not null default now(),
  check (email is not null or phone is not null)
);

create index waitlist_course_id_idx on public.waitlist (course_id);

create table public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_actor_id_idx on public.audit_log (actor_id);

alter table public.entitlements enable row level security;
alter table public.leads enable row level security;
alter table public.waitlist enable row level security;
alter table public.settings enable row level security;
alter table public.audit_log enable row level security;

create trigger entitlements_set_updated_at before update on public.entitlements
  for each row execute function private.set_updated_at();
create trigger leads_set_updated_at before update on public.leads
  for each row execute function private.set_updated_at();
create trigger settings_set_updated_at before update on public.settings
  for each row execute function private.set_updated_at();
