import { hasLocale } from "next-intl";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";

/** Google sends visitors here, through Supabase, with a one-time code. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const requested = searchParams.get("locale");
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(`/${locale}/dashboard`);
    console.error("Sign-in failed:", error.code ?? error.name);
  }
  redirect(`/${locale}/login?error=1`);
}
