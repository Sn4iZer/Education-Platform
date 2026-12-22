import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/language-switcher";
import { siteConfig } from "@/lib/config";

export default function HomePage() {
  const t = useTranslations("Home");

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 p-4">
        <span className="font-semibold">{siteConfig.name}</span>
        <LanguageSwitcher />
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 p-4">
        <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="text-lg">{t("description")}</p>
      </main>
    </>
  );
}
