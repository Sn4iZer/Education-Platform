import type { MetadataRoute } from "next";
import { getCourses, getExercises } from "@/lib/catalog";
import { env } from "@/lib/env";
import { exercisePath } from "@/lib/exercise-item";
import { indexedLocales, languageAlternates } from "@/lib/seo";

const absolute = (path: string) =>
  new URL(path, env.NEXT_PUBLIC_SITE_URL).toString();

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, exercises] = await Promise.all([
    getCourses(),
    getExercises(),
  ]);
  const paths = [
    "",
    "/courses",
    ...courses.map(({ slug }) => `/courses/${slug}`),
    "/practice",
    ...exercises.filter(({ is_free }) => is_free).map(exercisePath),
    "/pricing",
    "/about",
    "/faq",
    "/contact",
  ];

  return paths.flatMap((path) => {
    const languages = Object.fromEntries(
      Object.entries(languageAlternates(path)).map(([language, url]) => [
        language,
        absolute(url),
      ]),
    );
    return indexedLocales(path).map((locale) => ({
      url: absolute(`/${locale}${path}`),
      alternates: { languages },
    }));
  });
}
