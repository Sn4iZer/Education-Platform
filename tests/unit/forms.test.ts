import { describe, expect, it } from "vitest";
import { readAttribution } from "@/lib/attribution";
import { parseAttribution } from "@/lib/attribution-schema";
import { parsePublicEnv } from "@/lib/env-schema";
import { contactSchema, waitlistSchema } from "@/lib/forms";

describe("form validation", () => {
  const waitlist = {
    email: " Amina@Example.com ",
    phone: "",
    locale: "fr",
    course: "python-basics",
  };

  it("normalizes the email and an empty phone", () => {
    expect(waitlistSchema.parse(waitlist)).toMatchObject({
      email: "amina@example.com",
      phone: null,
    });
  });

  it.each(["0612345678", "+212 6 12 34 56 78", "06-12-34-56-78"])(
    "accepts the phone number %s",
    (phone) => {
      expect(waitlistSchema.safeParse({ ...waitlist, phone }).success).toBe(
        true,
      );
    },
  );

  it.each([{ email: "amina@example" }, { phone: "call me" }, { locale: "de" }])(
    "rejects %o",
    (change) => {
      expect(waitlistSchema.safeParse({ ...waitlist, ...change }).success).toBe(
        false,
      );
    },
  );

  it("rejects messages that are blank or too long", () => {
    const contact = { ...waitlist, name: "Amina" };
    for (const message of [" ".repeat(20), "a".repeat(2001)]) {
      expect(contactSchema.safeParse({ ...contact, message }).success).toBe(
        false,
      );
    }
  });
});

describe("attribution", () => {
  it("keeps campaign values, the landing page and an external referrer", () => {
    const url = new URL(
      "https://site.test/fr/start?utm_source=tiktok&utm_content=video-12&email=private@example.com",
    );
    expect(readAttribution(url, "https://www.tiktok.com/@someone/1")).toEqual({
      utm_source: "tiktok",
      utm_content: "video-12",
      referrer: "www.tiktok.com",
      landing_path: "/fr/start",
    });
  });

  it("ignores the site itself as a referrer", () => {
    const url = new URL("https://site.test/fr");
    expect(readAttribution(url, "https://site.test/en")).toEqual({
      landing_path: "/fr",
    });
  });

  it("accepts what the browser code produces", () => {
    const value = readAttribution(
      new URL("https://site.test/fr?utm_source=instagram"),
      "",
    );
    expect(parseAttribution(JSON.stringify(value))).toEqual(value);
  });

  it.each([
    null,
    "not json",
    '{"unknown":"value"}',
    '{"utm_source":{"nested":true}}',
    JSON.stringify({ utm_source: "a".repeat(201) }),
  ])("discards malformed input %#", (input) => {
    expect(parseAttribution(input)).toEqual({});
  });
});

it("treats an empty analytics key as disabled and rejects a wrong one", () => {
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  };
  expect(() =>
    parsePublicEnv({ ...env, NEXT_PUBLIC_POSTHOG_KEY: "" }),
  ).not.toThrow();
  expect(() =>
    parsePublicEnv({ ...env, NEXT_PUBLIC_POSTHOG_KEY: "phx_personal" }),
  ).toThrow("NEXT_PUBLIC_POSTHOG_KEY");
});
