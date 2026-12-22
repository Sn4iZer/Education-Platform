import type { Locale } from "@/i18n/routing";
import type { Json } from "./supabase/database.types";

/** Picks a value from { fr, en, ar }, falling back to French, then English. */
function pick(value: Json, locale: Locale): Json | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  return value[locale] ?? value.fr ?? value.en;
}

export function localize(value: Json, locale: Locale): string {
  const picked = pick(value, locale);
  return typeof picked === "string" ? picked : "";
}

export function localizeList(value: Json, locale: Locale): string[] {
  const picked = pick(value, locale);
  return Array.isArray(picked)
    ? picked.filter((item) => typeof item === "string")
    : [];
}
