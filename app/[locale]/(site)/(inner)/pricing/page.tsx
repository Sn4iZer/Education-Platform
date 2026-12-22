import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { WhatsappLink } from "@/components/whatsapp-link";
import { getProducts } from "@/lib/catalog";
import { localize } from "@/lib/localize";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Pricing");
  return pageMetadata({
    path: "/pricing",
    title: t("title"),
    description: t("description"),
  });
}

export default async function PricingPage() {
  const [t, common, format, locale, products] = await Promise.all([
    getTranslations("Pricing"),
    getTranslations("Common"),
    getFormatter(),
    getLocale(),
    getProducts(),
  ]);

  const rows = [
    {
      key: "free",
      name: t("freeName"),
      description: t("freeDescription"),
      prices: [{ amount: common("free"), interval: "" }],
    },
    ...products.map((product) => ({
      key: product.slug,
      name: localize(product.name, locale),
      description: localize(product.description, locale),
      prices: product.prices.map((price) => ({
        amount: format.number(price.amount_minor / 100, {
          style: "currency",
          currency: price.currency,
          minimumFractionDigits: price.amount_minor % 100 === 0 ? 0 : 2,
        }),
        interval:
          price.interval === "month" || price.interval === "quarter"
            ? t(price.interval)
            : "",
      })),
    })),
  ];

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <p className="mt-6 max-w-2xl rounded-lg bg-signal/20 px-4 py-3">
        {t("indicative")}
      </p>
      <ul className="mt-8 divide-y border-y">
        {rows.map((row) => (
          <li
            key={row.key}
            className="grid gap-3 py-5 sm:grid-cols-[1fr_auto] sm:gap-10"
          >
            <div className="max-w-xl">
              <h2 className="text-lg font-semibold">{row.name}</h2>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {row.description}
              </p>
            </div>
            <div className="sm:text-end">
              {row.prices.map(({ amount, interval }) => (
                <p key={amount + interval}>
                  <span className="text-xl font-semibold">{amount}</span>{" "}
                  <span className="text-muted-foreground">{interval}</span>
                </p>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <WhatsappLink className="mt-8" />
    </>
  );
}
