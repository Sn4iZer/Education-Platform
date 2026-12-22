import { z } from "zod";

const text = z.string().min(1);
const localized = z.strictObject({ fr: text, en: text, ar: text.optional() });
const localizedList = z.strictObject({
  fr: z.array(text),
  en: z.array(text),
  ar: z.array(text).optional(),
});

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

const lesson = z.strictObject({
  slug,
  title: localized,
  is_free: z.boolean().default(false),
  minutes: z.int().positive().nullable().default(null),
});

export const courseSchema = z.strictObject({
  slug,
  position: z.int(),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  duration_weeks: z.int().positive(),
  sessions_per_week: z.int().positive(),
  is_published: z.boolean(),
  title: localized,
  summary: localized,
  outcomes: localizedList,
  prerequisites: localizedList,
  modules: z.array(
    z.strictObject({ slug, title: localized, lessons: z.array(lesson) }),
  ),
});

const testBase = { kind: z.enum(["visible", "hidden"]), label: text };

const exerciseBase = {
  slug,
  lesson: slug,
  position: z.int().positive(),
  title: localized,
  difficulty: z.int().min(1).max(5),
  tags: z.array(text).default([]),
  statement: localized,
  starter_code: z.string(),
  stdin: z.string().optional(),
  hints: z.array(localized).min(1),
  solution: text,
  explanation: localized,
};

/**
 * "function" exercises check values with assertions after the program has run.
 * "script" exercises run the program once per test and compare what it prints.
 */
export const exerciseSchema = z
  .discriminatedUnion("kind", [
    z.strictObject({
      ...exerciseBase,
      kind: z.literal("function"),
      tests: z.array(z.strictObject({ ...testBase, code: text })).min(3),
    }),
    z.strictObject({
      ...exerciseBase,
      kind: z.literal("script"),
      tests: z
        .array(
          z.strictObject({
            ...testBase,
            stdin: z.string().optional(),
            expected_stdout: z.string(),
          }),
        )
        .min(1),
    }),
  ])
  .refine(({ tests }) => tests.some(({ kind }) => kind === "visible"), {
    message: "needs a visible test",
  })
  .refine(
    ({ stdin, tests }) =>
      stdin === undefined ||
      (tests.length >= 3 && tests.some(({ kind }) => kind === "hidden")),
    { message: "exercises that read input need 3 tests, one of them hidden" },
  );

export type Exercise = z.infer<typeof exerciseSchema>;

export const productsSchema = z.array(
  z.strictObject({
    slug,
    kind: z.enum([
      "cohort",
      "group",
      "one_on_one",
      "self_study",
      "recorded_course",
      "coaching",
    ]),
    name: localized,
    description: localized,
    prices: z.array(
      z.strictObject({
        amount: z.number().nonnegative(),
        interval: z.enum(["none", "month", "quarter"]).default("none"),
      }),
    ),
  }),
);
