import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "./page-header";

type LegalDocument = "terms" | "privacy" | "refunds" | "cookies";

export async function legalMetadata(name: LegalDocument): Promise<Metadata> {
  const t = await getTranslations("Legal");
  // Drafts stay out of search results until they are reviewed.
  return { title: t(`${name}.title`), robots: { index: false } };
}

export function LegalPage({ name }: { name: LegalDocument }) {
  const t = useTranslations("Legal");
  const sections = t.raw(`${name}.sections`) as {
    title: string;
    body: string;
  }[];

  return (
    <div className="max-w-2xl">
      <PageHeader title={t(`${name}.title`)} />
      <p className="mt-4 rounded-lg bg-signal/20 px-4 py-3 text-sm">
        {t("draft")}
      </p>
      {sections.map((section) => (
        <section key={section.title} className="mt-8">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          <p className="mt-2 leading-relaxed">{section.body}</p>
        </section>
      ))}
    </div>
  );
}
