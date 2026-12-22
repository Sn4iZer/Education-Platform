import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { TrackView } from "@/components/analytics";
import { JsonLd } from "@/components/json-ld";
import { PageHeader } from "@/components/page-header";
import { WaitlistForm } from "@/components/public-form";
import { WhatsappLink } from "@/components/whatsapp-link";
import { getCourse, getCourses } from "@/lib/catalog";
import { localize, localizeList } from "@/lib/localize";
import { siteConfig } from "@/lib/config";
import { env } from "@/lib/env";
import { pageMetadata } from "@/lib/seo";

type Props = PageProps<"/[locale]/courses/[slug]">;

export async function generateStaticParams() {
  return (await getCourses()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const course = await getCourse(slug);
  if (!course) return {};
  return pageMetadata({
    path: `/courses/${course.slug}`,
    title: localize(course.title, locale),
    description: localize(course.summary, locale),
  });
}

export default async function CoursePage({ params }: Props) {
  const { slug } = await params;
  const [course, locale, t, common] = await Promise.all([
    getCourse(slug),
    getLocale(),
    getTranslations("Course"),
    getTranslations("Common"),
  ]);
  if (!course) notFound();

  const facts = [
    { label: t("level"), value: t(course.level as "beginner") },
    ...(course.duration_weeks
      ? [
          {
            label: t("duration"),
            value: t("weeks", { count: course.duration_weeks }),
          },
        ]
      : []),
    ...(course.sessions_per_week
      ? [
          {
            label: t("rhythm"),
            value: t("sessions", { count: course.sessions_per_week }),
          },
        ]
      : []),
  ];

  return (
    <>
      <JsonLd
        data={{
          "@type": "Course",
          name: localize(course.title, locale),
          description: localize(course.summary, locale),
          inLanguage: locale === "en" ? "en" : "fr",
          educationalLevel: t(course.level as "beginner"),
          teaches: localizeList(course.outcomes, locale),
          provider: {
            "@type": "Organization",
            name: siteConfig.name,
            url: env.NEXT_PUBLIC_SITE_URL,
          },
        }}
      />
      <TrackView event="view_course" subject={course.slug} />
      <PageHeader
        title={localize(course.title, locale)}
        description={localize(course.summary, locale)}
      />
      <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 border-y py-4">
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <section>
          <h2 className="text-2xl font-semibold">{t("syllabus")}</h2>
          <ol className="mt-4 divide-y border-y">
            {course.modules.map((courseModule, index) => (
              <li key={courseModule.slug} className="flex gap-4 py-4">
                <span className="w-6 shrink-0 font-mono text-primary">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">
                    {localize(courseModule.title, locale)}
                  </h3>
                  <ul className="mt-1 text-muted-foreground">
                    {courseModule.lessons.map((lesson) => (
                      <li
                        key={lesson.slug}
                        className="flex flex-wrap items-baseline gap-x-3 leading-7"
                      >
                        <span>{localize(lesson.title, locale)}</span>
                        {lesson.estimated_minutes && (
                          <span className="text-sm">
                            {t("minutes", { count: lesson.estimated_minutes })}
                          </span>
                        )}
                        {lesson.is_free && (
                          <span className="text-sm text-primary">
                            {common("free")}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-col gap-10">
          {(["outcomes", "prerequisites"] as const).map((key) => (
            <section key={key}>
              <h2 className="text-2xl font-semibold">{t(key)}</h2>
              <ul className="mt-4 list-disc space-y-2 ps-5 leading-relaxed marker:text-primary">
                {localizeList(course[key], locale).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <section className="rounded-xl bg-secondary p-5 text-secondary-foreground">
            <h2 className="text-xl font-semibold">{t("joinTitle")}</h2>
            <p className="mt-2 mb-5 leading-relaxed">{t("joinBody")}</p>
            <WaitlistForm course={course.slug} />
            <WhatsappLink className="mt-5" />
          </section>
        </div>
      </div>
    </>
  );
}
