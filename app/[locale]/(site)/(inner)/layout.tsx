import { getLocale, getTranslations } from "next-intl/server";

/** Inner pages are not translated to Arabic yet, so they show French there. */
export default async function InnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [locale, t] = await Promise.all([
    getLocale(),
    getTranslations("Common"),
  ]);
  const container = "mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14";

  if (locale !== "ar") return <div className={container}>{children}</div>;

  return (
    <div className={container}>
      <p className="mb-8 rounded-lg bg-secondary px-4 py-3">
        {t("untranslated")}
      </p>
      <div lang="fr" dir="ltr">
        {children}
      </div>
    </div>
  );
}
