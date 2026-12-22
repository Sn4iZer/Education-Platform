import type { PostHog } from "posthog-js";
import {
  clearStoredAttribution,
  getAttribution,
  storeAttribution,
} from "./attribution";
import { getConsent } from "./consent";

export type AnalyticsEvent =
  | "view_course"
  | "view_free_exercise"
  | "run_code"
  | "submit_exercise"
  | "whatsapp_click"
  | "lead_submitted"
  | "waitlist_joined";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";

export const isAnalyticsEnabled = Boolean(key);

let client: Promise<PostHog> | null = null;

async function load(token: string): Promise<PostHog> {
  const { default: posthog } = await import("posthog-js");
  posthog.init(token, {
    api_host: host,
    defaults: "2026-08-30",
    persistence: "localStorage",
    person_profiles: "identified_only",
    autocapture: false,
    rageclick: false,
    capture_exceptions: false,
    disable_session_recording: true,
    disable_surveys: true,
    advanced_disable_flags: true,
  });
  posthog.register(getAttribution());
  return posthog;
}

/** Loads PostHog only after the visitor has agreed. */
function getClient() {
  if (!key || getConsent() !== "granted") return null;
  client ??= load(key);
  return client;
}

export async function startAnalytics() {
  if (!key || getConsent() !== "granted") return;
  storeAttribution();
  const posthog = await getClient();
  if (posthog?.has_opted_out_capturing()) posthog.opt_in_capturing();
}

export async function stopAnalytics() {
  clearStoredAttribution();
  const posthog = await client;
  posthog?.reset();
  posthog?.opt_out_capturing();
}

/** Never pass personal data such as names, emails or messages. */
export async function track(
  event: AnalyticsEvent,
  properties?: Record<string, string>,
) {
  const posthog = await getClient();
  posthog?.capture(event, properties);
}
