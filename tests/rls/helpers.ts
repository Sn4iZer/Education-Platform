import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const status = JSON.parse(
  execSync("pnpm exec supabase status -o json", {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
) as Record<string, string>;

export const dbUrl = status.DB_URL;
export const apiUrl = status.API_URL;
export const mailUrl = status.MAILPIT_URL;
export const publishableKey = status.PUBLISHABLE_KEY;

// These tests create users and data, so they must never reach a hosted project.
for (const url of [status.API_URL, dbUrl]) {
  if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("RLS tests only run against a local Supabase stack");
  }
}

function connect(key: string) {
  return createClient<Database>(status.API_URL, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      storageKey: randomUUID(),
    },
  });
}

export const service = connect(status.SECRET_KEY);
export const createVisitor = () => connect(status.PUBLISHABLE_KEY);
export type Client = ReturnType<typeof connect>;

const createdUserIds: string[] = [];

export async function createUser(metadata: Record<string, string> = {}) {
  const email = `${randomUUID()}@example.test`;
  const password = randomUUID();
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (error) throw error;
  createdUserIds.push(data.user.id);

  const client = createVisitor();
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw signIn.error;
  return { id: data.user.id, client, credentials: { email, password } };
}

export async function deleteUsers() {
  for (const id of createdUserIds.splice(0)) {
    const { error } = await service.auth.admin.deleteUser(id);
    if (error) throw error;
  }
}

/** Unwraps a query result so that fixture failures are never silent. */
export async function must<T>(
  query: PromiseLike<{ data: T; error: { message: string } | null }>,
): Promise<NonNullable<T>> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  if (data === null) throw new Error("Expected data");
  return data as NonNullable<T>;
}
