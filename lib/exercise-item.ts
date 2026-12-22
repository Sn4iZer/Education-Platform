import type { ExerciseItem } from "@/components/exercise-list";
import type { Locale } from "@/i18n/routing";
import type { getExercises } from "./catalog";
import { localize } from "./localize";

type Exercise = Awaited<ReturnType<typeof getExercises>>[number];

export function toExerciseItem(
  exercise: Exercise,
  locale: Locale,
): ExerciseItem {
  return {
    slug: exercise.slug,
    title: localize(exercise.title, locale),
    difficulty: exercise.difficulty,
    isFree: exercise.is_free,
    tags: exercise.tags,
  };
}
