import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import type { Database } from "./database.types";

type PendingCookie = { name: string; value: string; options: CookieOptions };

/**
 * Verifies the session and refreshes it when needed. The caller must pass its
 * response to `apply`, or the refreshed session is lost and the user signed out.
 */
export async function refreshSession(request: NextRequest) {
  let pendingCookies: PendingCookie[] = [];
  let pendingHeaders: Record<string, string> = {};

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          // Pages rendered for this request must see the refreshed session too.
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          pendingCookies = cookiesToSet;
          pendingHeaders = headers;
        },
      },
    },
  );
  const { data } = await supabase.auth.getClaims();

  return {
    isSignedIn: Boolean(data?.claims),
    apply(response: NextResponse) {
      pendingCookies.forEach(({ name, value, options }) =>
        response.cookies.set(name, value, options),
      );
      Object.entries(pendingHeaders).forEach(([name, value]) =>
        response.headers.set(name, value),
      );
      return response;
    },
  };
}
