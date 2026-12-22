import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { WhatsappLink } from "@/components/whatsapp-link";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Faq");
  return { title: t("title"), description: t("description") };
}

export default function FaqPage() {
  const t = useTranslations("Faq");

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("title")} description={t("description")} />
      <dl className="mt-8 divide-y border-y">
        {(t.raw("items") as { q: string; a: string }[]).map(({ q, a }) => (
          <div key={q} className="py-5">
            <dt className="text-lg font-semibold">{q}</dt>
            <dd className="mt-2 leading-relaxed">{a}</dd>
          </div>
        ))}
      </dl>
      <WhatsappLink className="mt-8" />
    </div>
  );
}
