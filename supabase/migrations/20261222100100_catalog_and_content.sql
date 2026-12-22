-- Public catalog metadata
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title jsonb not null check (jsonb_typeof(title) = 'object'),
  summary jsonb not null default '{}' check (jsonb_typeof(summary) = 'object'),
  level text not null default 'beginner'
    check (level in ('beginner', 'intermediate', 'advanced')),
  duration_weeks smallint check (duration_weeks > 0),
  sessions_per_week smallint check (sessions_per_week > 0),
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  slug text not null,
  position integer not null default 0,
  title jsonb not null check (jsonb_typeof(title) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, slug)
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  slug text not null unique,
  position integer not null default 0,
  title jsonb not null check (jsonb_typeof(title) = 'object'),
  is_free boolean not null default false,
  estimated_minutes smallint check (estimated_minutes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lessons_module_id_idx on public.lessons (module_id);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  slug text not null unique,
  position integer not null default 0,
  title jsonb not null check (jsonb_typeof(title) = 'object'),
  difficulty smallint not null default 1 check (difficulty between 1 and 5),
  is_free boolean not null default false,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index exercises_lesson_id_idx on public.exercises (lesson_id);

-- Protected content
create table public.lesson_content (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  body_md jsonb not null check (jsonb_typeof(body_md) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercise_content (
  exercise_id uuid primary key references public.exercises (id) on delete cascade,
  statement_md jsonb not null check (jsonb_typeof(statement_md) = 'object'),
  starter_code text not null default '',
  stdin_default text,
  hints jsonb not null default '[]' check (jsonb_typeof(hints) = 'array'),
  runner_kind text not null default 'function'
    check (runner_kind in ('function', 'script', 'dataframe')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercise_tests (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  position integer not null default 0,
  kind text not null check (kind in ('visible', 'hidden')),
  label text not null,
  test_code text,
  expected_stdout text,
  points integer not null default 1 check (points >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (test_code is not null or expected_stdout is not null)
);

create index exercise_tests_exercise_id_idx on public.exercise_tests (exercise_id);

create table public.exercise_solutions (
  exercise_id uuid primary key references public.exercises (id) on delete cascade,
  solution_code text not null,
  explanation_md jsonb not null default '{}'
    check (jsonb_typeof(explanation_md) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.exercises enable row level security;
alter table public.lesson_content enable row level security;
alter table public.exercise_content enable row level security;
alter table public.exercise_tests enable row level security;
alter table public.exercise_solutions enable row level security;

create trigger courses_set_updated_at before update on public.courses
  for each row execute function private.set_updated_at();
create trigger modules_set_updated_at before update on public.modules
  for each row execute function private.set_updated_at();
create trigger lessons_set_updated_at before update on public.lessons
  for each row execute function private.set_updated_at();
create trigger exercises_set_updated_at before update on public.exercises
  for each row execute function private.set_updated_at();
create trigger lesson_content_set_updated_at before update on public.lesson_content
  for each row execute function private.set_updated_at();
create trigger exercise_content_set_updated_at before update on public.exercise_content
  for each row execute function private.set_updated_at();
create trigger exercise_tests_set_updated_at before update on public.exercise_tests
  for each row execute function private.set_updated_at();
create trigger exercise_solutions_set_updated_at before update on public.exercise_solutions
  for each row execute function private.set_updated_at();
