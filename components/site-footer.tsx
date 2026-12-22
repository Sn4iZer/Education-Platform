import { useTranslations } from "next-intl";
import { ConsentSettingsButton } from "@/components/analytics";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/lib/config";

const links = [
  "about",
  "contact",
  "terms",
  "privacy",
  "refunds",
  "cookies",
] as const;

export function SiteFooter() {
  const t = useTranslations("Footer");

  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-semibold">{siteConfig.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("tagline")}</p>
        </div>
        <nav aria-label={t("label")} className="-mx-2">
          <ul className="flex flex-wrap">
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
            <li>
              <ConsentSettingsButton />
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
