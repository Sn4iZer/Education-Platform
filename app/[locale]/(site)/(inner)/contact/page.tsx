import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { WhatsappLink } from "@/components/whatsapp-link";
import { getWhatsappNumber } from "@/lib/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Contact");
  return { title: t("title"), description: t("description") };
}

export default async function ContactPage() {
  const [t, number] = await Promise.all([
    getTranslations("Contact"),
    getWhatsappNumber(),
  ]);

  if (!number) {
    return <PageHeader title={t("title")} description={t("unavailable")} />;
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("title")} description={t("description")} />
      <p className="mt-6 leading-relaxed">{t("body")}</p>
      <p className="my-6">
        <span className="text-muted-foreground">{t("phone")}</span>{" "}
        <a
          href={`tel:+${number}`}
          className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
        >
          +{number}
        </a>
      </p>
      <WhatsappLink variant="default" />
    </div>
  );
}
