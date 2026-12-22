import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { getServerEnv } from "./env.server";
import type { createAdminClient } from "./supabase/admin";

const MAX_ATTEMPTS = 5;
const WINDOW_SECONDS = 600;

/** Allows a few submissions per visitor and form. Stores a keyed hash, not the IP. */
export async function isWithinRateLimit(
  admin: ReturnType<typeof createAdminClient>,
  form: string,
): Promise<boolean> {
  // Vercel overwrites this header, so visitors cannot forge it in production.
  const forwarded = (await headers()).get("x-forwarded-for");
  const ip = forwarded?.split(",")[0].trim() || "unknown";
  const hash = createHmac("sha256", getServerEnv().SUPABASE_SECRET_KEY)
    .update(ip)
    .digest("hex");

  const { data } = await admin
    .rpc("hit_rate_limit", {
      p_key: `${form}:${hash}`,
      p_max: MAX_ATTEMPTS,
      p_window_seconds: WINDOW_SECONDS,
    })
    .throwOnError();
  return data;
}
