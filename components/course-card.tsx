import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { getCourses } from "@/lib/catalog";
import { localize } from "@/lib/localize";

type Course = Awaited<ReturnType<typeof getCourses>>[number];

export function CourseCard({ course }: { course: Course }) {
  const t = useTranslations("Course");
  const locale = useLocale();

  return (
    <article
      dir="auto"
      className="relative rounded-xl border bg-card p-5 hover:border-primary sm:p-6"
    >
      <h2 className="text-xl font-semibold">
        <Link
          href={`/courses/${course.slug}`}
          className="after:absolute after:inset-0"
        >
          {localize(course.title, locale)}
        </Link>
      </h2>
      <p className="mt-2 leading-relaxed">{localize(course.summary, locale)}</p>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>{t(course.level as "beginner")}</span>
        {course.duration_weeks && (
          <span>{t("weeks", { count: course.duration_weeks })}</span>
        )}
        {course.sessions_per_week && (
          <span>{t("sessions", { count: course.sessions_per_week })}</span>
        )}
      </p>
      <p
        aria-hidden="true"
        className="mt-4 font-medium text-primary underline underline-offset-4"
      >
        {t("details")}
      </p>
    </article>
  );
}
