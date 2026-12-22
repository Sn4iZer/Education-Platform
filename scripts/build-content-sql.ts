/**
 * Validates /content and writes one idempotent SQL statement that imports it.
 * SQL lets the Supabase CLI apply it locally or remotely without a secret key.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import {
  PRIVATE_CONTENT,
  PUBLIC_CONTENT,
  readCourses,
  readExercises,
  readProducts,
  toRunnerTests,
} from "./content.ts";

const OUTPUT = "supabase/.temp/content.sql";

const courses = readCourses();
const products = readProducts();
const lessons = new Map(
  courses.flatMap(({ modules }) =>
    modules.flatMap((module) =>
      module.lessons.map((lesson) => [lesson.slug, lesson] as const),
    ),
  ),
);

const publicExercises = readExercises(PUBLIC_CONTENT);
const privateExercises = readExercises(PRIVATE_CONTENT);
const slugs = new Set<string>();

const exercises = [...publicExercises, ...privateExercises].map((exercise) => {
  const lesson = lessons.get(exercise.lesson);
  if (!lesson) {
    throw new Error(`${exercise.slug}: unknown lesson ${exercise.lesson}`);
  }
  if (slugs.has(exercise.slug)) {
    throw new Error(`${exercise.slug} exists twice`);
  }
  slugs.add(exercise.slug);
  if (publicExercises.includes(exercise) && !lesson.is_free) {
    throw new Error(
      `${exercise.slug} is paid and must not be in this public repo`,
    );
  }
  return {
    ...exercise,
    is_free: lesson.is_free,
    stdin: exercise.stdin ?? null,
    tests: toRunnerTests(exercise),
  };
});

const literal = (value: unknown) => {
  const json = JSON.stringify(value).replaceAll("'", "''");
  if (json.includes("$import$")) throw new Error("Content contains $import$");
  return `'${json}'::jsonb`;
};

const sql = `do $import$
declare
  course jsonb; module jsonb; lesson jsonb; exercise jsonb; test jsonb;
  product jsonb; price jsonb;
  module_n bigint; lesson_n bigint; test_n bigint; product_n bigint;
  v_course_id uuid; v_module_id uuid; v_lesson_id uuid; v_exercise_id uuid; v_product_id uuid;
begin
  for course in select value from jsonb_array_elements(${literal(courses)}) loop
    insert into public.courses as c (
      slug, position, level, duration_weeks, sessions_per_week, is_published,
      title, summary, outcomes, prerequisites
    ) values (
      course ->> 'slug', (course ->> 'position')::int, course ->> 'level',
      (course ->> 'duration_weeks')::smallint, (course ->> 'sessions_per_week')::smallint,
      (course ->> 'is_published')::boolean, course -> 'title', course -> 'summary',
      course -> 'outcomes', course -> 'prerequisites'
    )
    on conflict (slug) do update set
      position = excluded.position, level = excluded.level,
      duration_weeks = excluded.duration_weeks,
      sessions_per_week = excluded.sessions_per_week,
      is_published = excluded.is_published, title = excluded.title,
      summary = excluded.summary, outcomes = excluded.outcomes,
      prerequisites = excluded.prerequisites
    returning c.id into v_course_id;

    for module, module_n in
      select value, ordinality from jsonb_array_elements(course -> 'modules') with ordinality
    loop
      insert into public.modules as m (course_id, slug, position, title)
      values (v_course_id, module ->> 'slug', module_n, module -> 'title')
      on conflict (course_id, slug) do update set
        position = excluded.position, title = excluded.title
      returning m.id into v_module_id;

      for lesson, lesson_n in
        select value, ordinality from jsonb_array_elements(module -> 'lessons') with ordinality
      loop
        insert into public.lessons as l (
          module_id, slug, position, title, is_free, estimated_minutes
        ) values (
          v_module_id, lesson ->> 'slug', lesson_n, lesson -> 'title',
          (lesson ->> 'is_free')::boolean, (lesson ->> 'minutes')::smallint
        )
        on conflict (slug) do update set
          module_id = excluded.module_id, position = excluded.position,
          title = excluded.title, is_free = excluded.is_free,
          estimated_minutes = excluded.estimated_minutes;
      end loop;
    end loop;
  end loop;

  for exercise in select value from jsonb_array_elements(${literal(exercises)}) loop
    select id into strict v_lesson_id from public.lessons where slug = exercise ->> 'lesson';

    insert into public.exercises as e (
      lesson_id, slug, position, title, difficulty, is_free, tags
    ) values (
      v_lesson_id, exercise ->> 'slug', (exercise ->> 'position')::int, exercise -> 'title',
      (exercise ->> 'difficulty')::smallint, (exercise ->> 'is_free')::boolean,
      array(select jsonb_array_elements_text(exercise -> 'tags'))
    )
    on conflict (slug) do update set
      lesson_id = excluded.lesson_id, position = excluded.position,
      title = excluded.title, difficulty = excluded.difficulty,
      is_free = excluded.is_free, tags = excluded.tags
    returning e.id into v_exercise_id;

    insert into public.exercise_content (
      exercise_id, statement_md, starter_code, stdin_default, hints, runner_kind
    ) values (
      v_exercise_id, exercise -> 'statement', exercise ->> 'starter_code',
      exercise ->> 'stdin', exercise -> 'hints', exercise ->> 'kind'
    )
    on conflict (exercise_id) do update set
      statement_md = excluded.statement_md, starter_code = excluded.starter_code,
      stdin_default = excluded.stdin_default, hints = excluded.hints,
      runner_kind = excluded.runner_kind;

    insert into public.exercise_solutions (exercise_id, solution_code, explanation_md)
    values (v_exercise_id, exercise ->> 'solution', exercise -> 'explanation')
    on conflict (exercise_id) do update set
      solution_code = excluded.solution_code, explanation_md = excluded.explanation_md;

    delete from public.exercise_tests where exercise_id = v_exercise_id;
    for test, test_n in
      select value, ordinality from jsonb_array_elements(exercise -> 'tests') with ordinality
    loop
      insert into public.exercise_tests (
        exercise_id, position, kind, label, test_code, stdin, expected_stdout
      ) values (
        v_exercise_id, test_n, test ->> 'kind', test ->> 'label',
        test ->> 'test_code', test ->> 'stdin', test ->> 'expected_stdout'
      );
    end loop;
  end loop;

  -- Products are only created, never updated: the database owns prices.
  for product, product_n in
    select value, ordinality
    from jsonb_array_elements(${literal(products)}) with ordinality
  loop
    insert into public.products (slug, kind, name, description, position)
    values (
      product ->> 'slug', product ->> 'kind', product -> 'name',
      product -> 'description', product_n
    )
    on conflict (slug) do nothing
    returning id into v_product_id;

    if v_product_id is not null then
      for price in select value from jsonb_array_elements(product -> 'prices') loop
        insert into public.prices (product_id, currency, amount_minor, interval)
        values (
          v_product_id, 'MAD', round((price ->> 'amount')::numeric * 100),
          price ->> 'interval'
        );
      end loop;
    end if;
  end loop;
end
$import$;
`;

mkdirSync("supabase/.temp", { recursive: true });
writeFileSync(OUTPUT, sql);
console.log(
  `Wrote ${OUTPUT}: ${courses.length} course(s), ${publicExercises.length} public and ${privateExercises.length} private exercise(s), ${products.length} product(s)`,
);
