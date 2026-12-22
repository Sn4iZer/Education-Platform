import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { TrackView } from "@/components/analytics";
import { ExercisePlayer } from "@/components/exercise-player";
import { Markdown } from "@/components/markdown";
import { PageHeader } from "@/components/page-header";
import { WhatsappLink } from "@/components/whatsapp-link";
import { Link } from "@/i18n/navigation";
import { buttonClass } from "@/lib/button-class";
import { getExercise, getExercises } from "@/lib/catalog";
import { exercisePath } from "@/lib/exercise-item";
import { localize } from "@/lib/localize";
import type { ExerciseTest, RunnerKind } from "@/lib/python/protocol";
import { pageMetadata } from "@/lib/seo";

type Props = PageProps<"/[locale]/practice/[course]/[lesson]/[exercise]">;

export async function generateStaticParams() {
  return (await getExercises()).map(({ slug, lessons }) => ({
    course: lessons.modules.courses.slug,
    lesson: lessons.slug,
    exercise: slug,
  }));
}

async function findExercise(params: Props["params"]) {
  const { course, lesson, exercise: slug } = await params;
  const exercise = await getExercise(slug);
  const isAtThisAddress =
    exercise?.lessons.slug === lesson &&
    exercise.lessons.modules.courses.slug === course;
  return isAtThisAddress ? exercise : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [exercise, locale, t] = await Promise.all([
    findExercise(params),
    getLocale(),
    getTranslations("Exercise"),
  ]);
  if (!exercise) return {};
  const title = localize(exercise.title, locale);
  const metadata = await pageMetadata({
    path: exercisePath(exercise),
    title: t("metaTitle", { title }),
    description: t("metaDescription", { title }),
  });
  return exercise.exercise_content
    ? metadata
    : { ...metadata, robots: { index: false } };
}

export default async function ExercisePage({ params }: Props) {
  const [exercise, all, locale, messages, t] = await Promise.all([
    findExercise(params),
    getExercises(),
    getLocale(),
    getMessages(),
    getTranslations("Exercise"),
  ]);
  if (!exercise) notFound();

  const { slug, lessons, exercise_content: content } = exercise;
  const next = all[all.findIndex((item) => item.slug === slug) + 1];
  const header = (
    <>
      <p className="mb-3 text-sm">
        <Link
          href="/practice"
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {t("allExercises")}
        </Link>
        <span className="text-muted-foreground">
          {" / "}
          {localize(lessons.title, locale)}
        </span>
      </p>
      <PageHeader title={localize(exercise.title, locale)} />
    </>
  );

  if (!content) {
    return (
      <>
        {header}
        <section className="mt-8 max-w-xl rounded-xl bg-secondary p-5 text-secondary-foreground">
          <h2 className="text-xl font-semibold">{t("lockedTitle")}</h2>
          <p className="mt-2 mb-5 leading-relaxed">{t("lockedBody")}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/pricing" className={buttonClass({})}>
              {t("seePrices")}
            </Link>
            <WhatsappLink />
          </div>
        </section>
      </>
    );
  }

  const hints = Array.isArray(content.hints) ? content.hints : [];

  return (
    <>
      <TrackView event="view_free_exercise" subject={slug} />
      {header}
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.3fr] lg:gap-12">
        <Markdown>{localize(content.statement_md, locale)}</Markdown>
        <NextIntlClientProvider messages={{ Exercise: messages.Exercise }}>
          <ExercisePlayer
            key={slug}
            exercise={{
              slug,
              kind: content.runner_kind as RunnerKind,
              starterCode: content.starter_code,
              stdin: content.stdin_default,
              hints: hints.map((hint) => localize(hint, locale)),
              tests: exercise.exercise_tests as ExerciseTest[],
              nextHref: next ? exercisePath(next) : null,
            }}
          />
        </NextIntlClientProvider>
      </div>
    </>
  );
}
