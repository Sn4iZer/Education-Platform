import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { siteConfig } from "./config";

const translated: Locale[] = ["fr", "en"];

/** Pages that have their own Arabic text. The others show French under /ar. */
const arabicPaths = ["", "/start"];

export function indexedLocales(path: string): Locale[] {
  return arabicPaths.includes(path) ? [...translated, "ar"] : translated;
}

export function languageAlternates(path: string) {
  return {
    ...Object.fromEntries(
      indexedLocales(path).map((locale) => [locale, `/${locale}${path}`]),
    ),
    "x-default": `/fr${path}`,
  };
}

/** Title, description, canonical URL, language versions and social preview. */
export async function pageMetadata({
  path,
  title,
  description,
}: {
  path: string;
  title: string;
  description: string;
}): Promise<Metadata> {
  const locale = await getLocale();
  // Untranslated Arabic pages point search engines to the French original.
  const canonicalLocale = indexedLocales(path).includes(locale) ? locale : "fr";
  const canonical = `/${canonicalLocale}${path}`;

  return {
    title,
    description,
    alternates: { canonical, languages: languageAlternates(path) },
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title,
      description,
      url: canonical,
      locale: canonicalLocale,
      images: [{ url: "/og.png", width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image" },
  };
}
