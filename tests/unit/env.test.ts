import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv } from "@/lib/env-schema";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
};

describe("parsePublicEnv", () => {
  it("accepts valid values and applies the site URL default", () => {
    expect(parsePublicEnv(valid).NEXT_PUBLIC_SITE_URL).toBe(
      "http://localhost:3000",
    );
  });

  it.each([undefined, "", "http://localhost:3000"])(
    "uses the Vercel domain when the site URL is %o",
    (configured) => {
      const env = parsePublicEnv({
        ...valid,
        NEXT_PUBLIC_SITE_URL: configured,
        VERCEL_PROJECT_PRODUCTION_URL: "site.vercel.app",
      });
      expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://site.vercel.app");
    },
  );

  it("prefers a configured domain over the Vercel one", () => {
    const env = parsePublicEnv({
      ...valid,
      NEXT_PUBLIC_SITE_URL: "https://example.com",
      VERCEL_PROJECT_PRODUCTION_URL: "site.vercel.app",
    });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://example.com");
  });

  it("names the variable that is missing", () => {
    expect(() =>
      parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: undefined }),
    ).toThrow("NEXT_PUBLIC_SUPABASE_URL");
  });

  it("rejects a secret key used as the publishable key", () => {
    expect(() =>
      parsePublicEnv({
        ...valid,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_example",
      }),
    ).toThrow("must be a publishable key");
  });
});

describe("parseServerEnv", () => {
  it("requires a secret key", () => {
    expect(() => parseServerEnv({})).toThrow("SUPABASE_SECRET_KEY");
    expect(() =>
      parseServerEnv({ SUPABASE_SECRET_KEY: "sb_publishable_example" }),
    ).toThrow("must be a secret key");
  });
});
