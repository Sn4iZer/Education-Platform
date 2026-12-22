import { z } from "zod";

const localized = z.object({
  fr: z.string().min(1),
  en: z.string().min(1),
  ar: z.string().min(1).optional(),
});

const localizedList = z.object({
  fr: z.array(z.string().min(1)),
  en: z.array(z.string().min(1)),
  ar: z.array(z.string().min(1)).optional(),
});

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

const exercise = z.strictObject({
  slug,
  title: localized,
  difficulty: z.int().min(1).max(5),
  is_free: z.boolean().optional(),
  tags: z.array(z.string()).default([]),
});

const lesson = z
  .strictObject({
    slug,
    title: localized,
    is_free: z.boolean().default(false),
    minutes: z.int().positive().nullable().default(null),
    exercises: z.array(exercise).default([]),
  })
  .transform((value) => ({
    ...value,
    exercises: value.exercises.map((item) => ({
      ...item,
      is_free: item.is_free ?? value.is_free,
    })),
  }));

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
