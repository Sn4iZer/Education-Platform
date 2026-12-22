-- Cohort and group scopes are added in Phase 3, when those tables exist.
create function private.has_access(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.entitlements e
    where e.user_id = (select auth.uid())
      and e.status = 'active'
      and e.starts_at <= now()
      and (e.expires_at is null or e.expires_at > now())
      and (
        e.scope = 'all_courses'
        or (e.scope = 'course' and e.scope_id = p_course_id)
      )
  );
$$;

create function private.can_read_lesson(p_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin() or exists (
    select 1
    from public.lessons l
    join public.modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    where l.id = p_lesson_id
      and c.is_published
      and (l.is_free or private.has_access(c.id))
  );
$$;

create function private.can_read_exercise(p_exercise_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin() or exists (
    select 1
    from public.exercises e
    join public.lessons l on l.id = e.lesson_id
    join public.modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    where e.id = p_exercise_id
      and c.is_published
      and (e.is_free or private.has_access(c.id))
  );
$$;

grant execute on function private.has_access(uuid) to anon, authenticated, service_role;
grant execute on function private.can_read_lesson(uuid) to anon, authenticated, service_role;
grant execute on function private.can_read_exercise(uuid) to anon, authenticated, service_role;

-- Client roles only read. Writes go through server code using the secret key.
grant select on
  public.courses,
  public.modules,
  public.lessons,
  public.exercises,
  public.lesson_content,
  public.exercise_content,
  public.exercise_tests,
  public.settings
to anon, authenticated;

grant select on
  public.exercise_solutions,
  public.entitlements,
  public.leads,
  public.waitlist,
  public.audit_log
to authenticated;

grant select, insert, update, delete on
  public.courses,
  public.modules,
  public.lessons,
  public.exercises,
  public.lesson_content,
  public.exercise_content,
  public.exercise_tests,
  public.exercise_solutions,
  public.entitlements,
  public.leads,
  public.waitlist,
  public.settings
to service_role;

-- The audit log is append-only, even for the server.
grant select, insert on public.audit_log to service_role;

-- Catalog metadata: each level is visible when its parent is visible.
create policy "Published courses are public"
  on public.courses for select to anon, authenticated
  using (is_published or (select private.is_admin()));

create policy "Modules follow their course"
  on public.modules for select to anon, authenticated
  using (exists (select 1 from public.courses c where c.id = course_id));

create policy "Lessons follow their module"
  on public.lessons for select to anon, authenticated
  using (exists (select 1 from public.modules m where m.id = module_id));

create policy "Exercises follow their lesson"
  on public.exercises for select to anon, authenticated
  using (exists (select 1 from public.lessons l where l.id = lesson_id));

-- Protected content
create policy "Lesson content is free, entitled or admin"
  on public.lesson_content for select to anon, authenticated
  using (private.can_read_lesson(lesson_id));

create policy "Exercise content is free, entitled or admin"
  on public.exercise_content for select to anon, authenticated
  using (private.can_read_exercise(exercise_id));

create policy "Exercise tests are free, entitled or admin"
  on public.exercise_tests for select to anon, authenticated
  using (private.can_read_exercise(exercise_id));

-- Students will use the reveal_solution RPC (Phase 2b).
create policy "Only admins read solutions directly"
  on public.exercise_solutions for select to authenticated
  using ((select private.is_admin()));

create policy "Users read their own entitlements, admins read all"
  on public.entitlements for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

create policy "Only admins read leads"
  on public.leads for select to authenticated
  using ((select private.is_admin()));

create policy "Only admins read the waitlist"
  on public.waitlist for select to authenticated
  using ((select private.is_admin()));

create policy "Public settings are readable, admins read all"
  on public.settings for select to anon, authenticated
  using (is_public or (select private.is_admin()));

create policy "Only admins read the audit log"
  on public.audit_log for select to authenticated
  using ((select private.is_admin()));
