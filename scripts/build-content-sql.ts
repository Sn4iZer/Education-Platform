/**
 * Validates /content and writes one idempotent SQL statement that imports it.
 * SQL lets the Supabase CLI apply it locally or remotely without a secret key.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { courseSchema, productsSchema } from "../lib/content-schema.ts";

const OUTPUT = "supabase/.temp/content.sql";
const readYaml = (path: string): unknown => parse(readFileSync(path, "utf8"));

const courses = readdirSync("content/courses").map((directory) =>
  courseSchema.parse(readYaml(`content/courses/${directory}/course.yaml`)),
);
const products = productsSchema.parse(readYaml("content/products.yaml"));

const literal = (value: unknown) => {
  const json = JSON.stringify(value).replaceAll("'", "''");
  if (json.includes("$import$")) throw new Error("Content contains $import$");
  return `'${json}'::jsonb`;
};

const sql = `do $import$
declare
  course jsonb; module jsonb; lesson jsonb; exercise jsonb; product jsonb; price jsonb;
  module_n bigint; lesson_n bigint; exercise_n bigint; product_n bigint;
  v_course_id uuid; v_module_id uuid; v_lesson_id uuid; v_product_id uuid;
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
          estimated_minutes = excluded.estimated_minutes
        returning l.id into v_lesson_id;

        for exercise, exercise_n in
          select value, ordinality
          from jsonb_array_elements(lesson -> 'exercises') with ordinality
        loop
          insert into public.exercises (
            lesson_id, slug, position, title, difficulty, is_free, tags
          ) values (
            v_lesson_id, exercise ->> 'slug', exercise_n, exercise -> 'title',
            (exercise ->> 'difficulty')::smallint, (exercise ->> 'is_free')::boolean,
            array(select jsonb_array_elements_text(exercise -> 'tags'))
          )
          on conflict (slug) do update set
            lesson_id = excluded.lesson_id, position = excluded.position,
            title = excluded.title, difficulty = excluded.difficulty,
            is_free = excluded.is_free, tags = excluded.tags;
        end loop;
      end loop;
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
  `Wrote ${OUTPUT}: ${courses.length} course(s), ${products.length} product(s)`,
);
