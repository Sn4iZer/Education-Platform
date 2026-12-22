import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { ContactForm } from "@/components/public-form";
import { WhatsappLink } from "@/components/whatsapp-link";
import { getWhatsappNumber } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Contact");
  return pageMetadata({
    path: "/contact",
    title: t("title"),
    description: t("description"),
  });
}

export default async function ContactPage() {
  const [t, number] = await Promise.all([
    getTranslations("Contact"),
    getWhatsappNumber(),
  ]);

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <p className="mt-4 max-w-2xl leading-relaxed">{t("body")}</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <ContactForm />
        {number && (
          <section>
            <h2 className="text-xl font-semibold">{t("whatsappTitle")}</h2>
            <p className="my-3">
              <span className="text-muted-foreground">{t("phone")}</span>{" "}
              <a
                href={`tel:+${number}`}
                className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
              >
                +{number}
              </a>
            </p>
            <WhatsappLink />
          </section>
        )}
      </div>
    </>
  );
}
