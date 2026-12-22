import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .startsWith("sb_publishable_", "must be a publishable key"),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  // Analytics stay off, with no consent banner, until a key is set.
  NEXT_PUBLIC_POSTHOG_KEY: z
    .union([
      z.literal(""),
      z.string().startsWith("phc_", "must be a PostHog project key"),
    ])
    .optional(),
  NEXT_PUBLIC_POSTHOG_HOST: z.union([z.literal(""), z.url()]).optional(),
});

const serverEnvSchema = z.object({
  SUPABASE_SECRET_KEY: z
    .string()
    .startsWith("sb_secret_", "must be a secret key"),
});

type EnvInput = Record<string, string | undefined>;

function parse<T extends z.ZodType>(schema: T, input: EnvInput): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

export const parsePublicEnv = (input: EnvInput) =>
  parse(publicEnvSchema, input);

export const parseServerEnv = (input: EnvInput) =>
  parse(serverEnvSchema, input);
