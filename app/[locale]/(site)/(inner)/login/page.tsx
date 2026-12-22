import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { signInWithGoogle } from "@/app/actions/auth";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

type Props = PageProps<"/[locale]/login">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Login");
  return { title: t("title"), robots: { index: false } };
}

export default async function LoginPage({ searchParams }: Props) {
  const [t, locale] = await Promise.all([
    getTranslations("Login"),
    getLocale(),
  ]);

  return (
    <div className="max-w-md">
      <PageHeader title={t("title")} description={t("description")} />
      <Suspense>
        <LoginError searchParams={searchParams} />
      </Suspense>
      <form action={signInWithGoogle} className="mt-8">
        <input type="hidden" name="locale" value={locale} />
        <Button type="submit" size="xl" className="w-full">
          {t("google")}
        </Button>
      </form>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        {t.rich("agreement", {
          terms: (chunks) => (
            <Link href="/terms" className="underline underline-offset-4">
              {chunks}
            </Link>
          ),
          privacy: (chunks) => (
            <Link href="/privacy" className="underline underline-offset-4">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </div>
  );
}

async function LoginError({ searchParams }: Pick<Props, "searchParams">) {
  const [{ error }, t] = await Promise.all([
    searchParams,
    getTranslations("Login"),
  ]);
  if (!error) return null;
  return (
    <p role="alert" className="mt-6 font-medium text-destructive">
      {t("error")}
    </p>
  );
}
