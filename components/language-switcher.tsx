"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

const shortNames = { fr: "FR", en: "EN", ar: "ع" };

export function LanguageSwitcher() {
  const t = useTranslations("LanguageSwitcher");
  const activeLocale = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="-me-2">
      <ul className="flex">
        {routing.locales.map((locale) => (
          <li key={locale}>
            <Link
              href={pathname}
              locale={locale}
              lang={locale}
              aria-label={`${shortNames[locale]} ${t(locale)}`}
              aria-current={locale === activeLocale ? "true" : undefined}
              className="flex min-h-11 min-w-11 items-center justify-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground aria-[current=true]:font-semibold aria-[current=true]:text-foreground aria-[current=true]:underline"
            >
              {shortNames[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
