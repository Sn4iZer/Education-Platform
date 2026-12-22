import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import * as rootParams from "next/root-params";
import { siteConfig } from "@/lib/config";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import { routing } from "./routing";

// Arabic is partial for now: missing sections fall back to French.
const messages = { fr, en, ar: { ...fr, ...ar } };

export default getRequestConfig(async ({ locale: requested }) => {
  const locale = requested ?? (await rootParams.locale());
  if (!hasLocale(routing.locales, locale)) notFound();

  return {
    locale,
    timeZone: siteConfig.defaultTimeZone,
    messages: messages[locale],
  };
});
