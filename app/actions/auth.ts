"use server";

import { hasLocale } from "next-intl";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { routing } from "@/i18n/routing";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

function readLocale(formData: FormData) {
  const locale = formData.get("locale");
  return typeof locale === "string" && hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
}

export async function signInWithGoogle(formData: FormData) {
  const locale = readLocale(formData);
  // Supabase only redirects to addresses on its allow list.
  const origin = (await headers()).get("origin") ?? env.NEXT_PUBLIC_SITE_URL;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?locale=${locale}` },
  });
  redirect(error ? `/${locale}/login?error=1` : data.url);
}

export async function signOut(formData: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect(`/${readLocale(formData)}`);
}
