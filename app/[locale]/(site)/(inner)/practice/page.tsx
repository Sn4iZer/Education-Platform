import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ExerciseCatalog } from "@/components/exercise-catalog";
import { PageHeader } from "@/components/page-header";
import { getExercises } from "@/lib/catalog";
import { toExerciseItem } from "@/lib/exercise-item";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Practice");
  return pageMetadata({
    path: "/practice",
    title: t("title"),
    description: t("description"),
  });
}

export default async function PracticePage() {
  const [t, locale, exercises] = await Promise.all([
    getTranslations("Practice"),
    getLocale(),
    getExercises(),
  ]);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="mt-8">
        <ExerciseCatalog
          exercises={exercises.map((item) => toExerciseItem(item, locale))}
        />
      </div>
    </>
  );
}
