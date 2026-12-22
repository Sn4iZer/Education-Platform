import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { refreshSession } from "./lib/supabase/proxy";

const handleLocale = createMiddleware(routing);
const accountPath = new RegExp(
  `^/(${routing.locales.join("|")})/(dashboard|login)(?:/|$)`,
);

export default async function proxy(request: NextRequest) {
  // Public pages skip the session, so they stay static and cacheable.
  const match = accountPath.exec(request.nextUrl.pathname);
  if (!match) return handleLocale(request);

  const [, locale, area] = match;
  const session = await refreshSession(request);
  const redirectTo = (path: string) =>
    session.apply(
      NextResponse.redirect(new URL(`/${locale}${path}`, request.url)),
    );

  if (area === "dashboard" && !session.isSignedIn) return redirectTo("/login");
  if (area === "login" && session.isSignedIn) return redirectTo("/dashboard");
  return session.apply(handleLocale(request));
}

export const config = {
  matcher: "/((?!api|auth|_next|_vercel|.*\\..*).*)",
};
