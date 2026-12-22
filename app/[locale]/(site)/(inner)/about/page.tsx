import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("About");
  return pageMetadata({
    path: "/about",
    title: t("title"),
    description: t("description"),
  });
}

export default function AboutPage() {
  const t = useTranslations("About");

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("title")} description={t("description")} />
      <div className="mt-8 space-y-5 text-lg leading-relaxed">
        {(t.raw("paragraphs") as string[]).map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <h2 className="mt-10 text-2xl font-semibold">{t("honestyTitle")}</h2>
      <p className="mt-3 text-lg leading-relaxed">{t("honestyBody")}</p>
    </div>
  );
}
