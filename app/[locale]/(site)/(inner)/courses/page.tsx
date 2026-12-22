import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CourseCard } from "@/components/course-card";
import { PageHeader } from "@/components/page-header";
import { getCourses } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Courses");
  return pageMetadata({
    path: "/courses",
    title: t("title"),
    description: t("description"),
  });
}

export default async function CoursesPage() {
  const [t, courses] = await Promise.all([
    getTranslations("Courses"),
    getCourses(),
  ]);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {courses.map((course) => (
          <CourseCard key={course.slug} course={course} />
        ))}
      </div>
    </>
  );
}
