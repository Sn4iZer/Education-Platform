import type { ExerciseItem } from "@/components/exercise-list";
import type { Locale } from "@/i18n/routing";
import type { getExercises } from "./catalog";
import { localize } from "./localize";

type Exercise = Awaited<ReturnType<typeof getExercises>>[number];

type ExerciseAddress = {
  slug: string;
  lessons: { slug: string; modules: { courses: { slug: string } } };
};

export const exercisePath = ({ slug, lessons }: ExerciseAddress) =>
  `/practice/${lessons.modules.courses.slug}/${lessons.slug}/${slug}`;

export function toExerciseItem(
  exercise: Exercise,
  locale: Locale,
): ExerciseItem {
  return {
    slug: exercise.slug,
    href: exercisePath(exercise),
    title: localize(exercise.title, locale),
    difficulty: exercise.difficulty,
    isFree: exercise.is_free,
    tags: exercise.tags,
  };
}
