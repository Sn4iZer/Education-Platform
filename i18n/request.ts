import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { siteConfig } from "@/lib/config";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale: requested }) => {
  const locale = requested ?? (await rootParams.locale());
  if (!hasLocale(routing.locales, locale)) notFound();

  return {
    locale,
    timeZone: siteConfig.defaultTimeZone,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
