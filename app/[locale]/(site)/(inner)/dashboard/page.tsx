import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { CourseCard } from "@/components/course-card";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { WhatsappLink } from "@/components/whatsapp-link";
import { Link } from "@/i18n/navigation";
import { buttonClass } from "@/lib/button-class";
import { getCourses } from "@/lib/catalog";
import { localize } from "@/lib/localize";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Dashboard");
  return { title: t("title"), robots: { index: false } };
}

export default async function DashboardPage() {
  const t = await getTranslations("Dashboard");
  return (
    <Suspense fallback={<p role="status">{t("loading")}</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  // Personal and time-dependent: render only for a real request.
  await connection();
  const [t, common, format, locale, supabase] = await Promise.all([
    getTranslations("Dashboard"),
    getTranslations("Common"),
    getFormatter(),
    getLocale(),
    createClient(),
  ]);

  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect(`/${locale}/login`);
  const userId = auth.claims.sub;
  const now = new Date().toISOString();

  const [{ data: profile }, { data: entitlements }, courses] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name")
        .eq("id", userId)
        .maybeSingle()
        .throwOnError(),
      supabase
        .from("entitlements")
        .select("id, scope, scope_id, expires_at")
        .eq("user_id", userId)
        .eq("status", "active")
        .lte("starts_at", now)
        .or(`expires_at.is.null,expires_at.gt.${now}`)
        .order("created_at")
        .throwOnError(),
      getCourses(),
    ]);

  const accessName = (scope: string, scopeId: string | null) => {
    if (scope === "all_courses") return t("allCourses");
    const course = courses.find(({ id }) => id === scopeId);
    return course ? localize(course.title, locale) : t("otherAccess");
  };

  return (
    <>
      <PageHeader
        title={
          profile?.full_name
            ? t("greeting", { name: profile.full_name })
            : t("title")
        }
        description={auth.claims.email}
      />

      <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-16">
        <section>
          <h2 className="text-2xl font-semibold">{t("access")}</h2>
          <ul className="mt-4 divide-y border-y">
            <li className="flex justify-between gap-4 py-4">
              <span className="font-medium">{t("freeAccess")}</span>
              <span className="text-primary">{common("free")}</span>
            </li>
            {entitlements.map(({ id, scope, scope_id, expires_at }) => (
              <li key={id} className="flex justify-between gap-4 py-4">
                <span className="font-medium">
                  {accessName(scope, scope_id)}
                </span>
                <span className="text-end text-muted-foreground">
                  {expires_at
                    ? t("until", {
                        date: format.dateTime(new Date(expires_at), {
                          dateStyle: "long",
                        }),
                      })
                    : t("unlimited")}
                </span>
              </li>
            ))}
          </ul>
          <Link href="/practice" className={buttonClass({ className: "mt-6" })}>
            {common("practiceCta")}
          </Link>
        </section>

        <section>
          <h2 className="mb-4 text-2xl font-semibold">{t("courses")}</h2>
          <div className="grid gap-4">
            {courses.map((course) => (
              <CourseCard key={course.slug} course={course} />
            ))}
          </div>
        </section>
      </div>

      <div className="mt-12 flex flex-wrap gap-3 border-t pt-6">
        <WhatsappLink />
        <form action={signOut}>
          <input type="hidden" name="locale" value={locale} />
          <Button type="submit" variant="outline" size="xl">
            {t("signOut")}
          </Button>
        </form>
      </div>
    </>
  );
}
