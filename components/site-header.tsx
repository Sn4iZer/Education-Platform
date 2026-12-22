import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/lib/config";
import { LanguageSwitcher } from "./language-switcher";

const links = ["courses", "practice", "pricing", "faq", "login"] as const;

export function SiteHeader() {
  const t = useTranslations("Nav");

  return (
    <header className="border-b">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:bg-background focus:p-3"
      >
        {t("skip")}
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 sm:px-6">
        <Link href="/" className="flex min-h-14 items-center font-semibold">
          {siteConfig.name}
        </Link>
        <nav
          aria-label={t("label")}
          className="order-last -mx-2 w-full sm:order-none sm:me-auto sm:w-auto"
        >
          <ul className="flex">
            {links.map((key) => (
              <li key={key}>
                <Link
                  href={`/${key}`}
                  className="flex min-h-11 items-center px-2 text-sm text-muted-foreground hover:text-foreground"
                >
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <LanguageSwitcher />
      </div>
    </header>
  );
}
