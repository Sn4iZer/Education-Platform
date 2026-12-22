import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/language-switcher";
import { buttonClass } from "@/lib/button-class";
import { WhatsappLink } from "@/components/whatsapp-link";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/lib/config";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Start");
  return pageMetadata({
    path: "/start",
    title: t("title"),
    description: t("description"),
  });
}

export default async function StartPage() {
  const [t, common] = await Promise.all([
    getTranslations("Start"),
    getTranslations("Common"),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6">
      <div className="flex items-center justify-between">
        <Link href="/" className="flex min-h-11 items-center font-semibold">
          {siteConfig.name}
        </Link>
        <LanguageSwitcher />
      </div>
      <div className="flex flex-1 flex-col gap-3 py-8 sm:justify-center">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="mb-4 text-lg leading-relaxed text-muted-foreground">
          {t("description")}
        </p>
        <Link href="/practice" className={buttonClass({ className: "w-full" })}>
          {common("practiceCta")}
        </Link>
        <WhatsappLink className="w-full" />
        <Link
          href="/courses"
          className={buttonClass({
            variant: "outline",
            className: "w-full",
          })}
        >
          {common("coursesCta")}
        </Link>
      </div>
    </main>
  );
}
