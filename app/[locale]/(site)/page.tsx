import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CourseCard } from "@/components/course-card";
import { ErrorExample } from "@/components/error-example";
import { ExerciseList } from "@/components/exercise-list";
import { buttonClass } from "@/lib/button-class";
import { WhatsappLink } from "@/components/whatsapp-link";
import { Link } from "@/i18n/navigation";
import { getCourses, getExercises } from "@/lib/catalog";
import { toExerciseItem } from "@/lib/exercise-item";
import { pageMetadata } from "@/lib/seo";

const sectionTitle = "text-2xl font-semibold tracking-tight sm:text-3xl";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadata");
  return pageMetadata({
    path: "",
    title: t("title"),
    description: t("description"),
  });
}

export default async function HomePage() {
  const [t, common, locale, courses, exercises] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Common"),
    getLocale(),
    getCourses(),
    getExercises(),
  ]);
  const steps = t.raw("how") as { title: string; body: string }[];
  const freeExercises = exercises
    .filter((exercise) => exercise.is_free)
    .slice(0, 4)
    .map((exercise) => toExerciseItem(exercise, locale));

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
        <div>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1] rtl:leading-snug rtl:tracking-normal">
            {t("title")}
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {t("description")}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/practice" className={buttonClass({})}>
              {common("practiceCta")}
            </Link>
            <WhatsappLink />
          </div>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {t("status")}
          </p>
        </div>
        <ErrorExample />
      </section>

      <section className="border-y bg-secondary/50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 className={sectionTitle}>{t("howTitle")}</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <li key={step.title} className="border-t-2 border-primary pt-4">
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2">
        <div>
          <h2 className={sectionTitle}>{t("practiceTitle")}</h2>
          <p className="mt-3 mb-6 leading-relaxed text-muted-foreground">
            {t("practiceBody")}
          </p>
          <ExerciseList exercises={freeExercises} />
          <Link
            href="/practice"
            className={buttonClass({
              variant: "outline",
              className: "mt-6",
            })}
          >
            {common("practiceCta")}
          </Link>
        </div>
        <div>
          <h2 className={`${sectionTitle} mb-6`}>{t("coursesTitle")}</h2>
          <div className="grid gap-4">
            {courses.map((course) => (
              <CourseCard key={course.slug} course={course} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 sm:px-6 sm:py-16 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <h2 className={sectionTitle}>{t("askTitle")}</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              {t("askBody")}
            </p>
          </div>
          <WhatsappLink variant="default" className="shrink-0" />
        </div>
      </section>
    </>
  );
}
