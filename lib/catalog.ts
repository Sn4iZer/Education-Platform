import "server-only";
import { cacheLife } from "next/cache";
import { createPublicClient } from "./supabase/public";

export async function getCourses() {
  "use cache";
  cacheLife("hours");
  const { data } = await createPublicClient()
    .from("courses")
    .select(
      "id, slug, title, summary, level, duration_weeks, sessions_per_week",
    )
    .order("position")
    .throwOnError();
  return data;
}

export async function getCourse(slug: string) {
  "use cache";
  cacheLife("hours");
  const { data } = await createPublicClient()
    .from("courses")
    .select(
      `slug, title, summary, level, duration_weeks, sessions_per_week,
       outcomes, prerequisites,
       modules (slug, title, position,
         lessons (slug, title, position, is_free, estimated_minutes))`,
    )
    .eq("slug", slug)
    .order("position", { referencedTable: "modules" })
    .order("position", { referencedTable: "modules.lessons" })
    .maybeSingle()
    .throwOnError();
  return data;
}

export async function getExercises() {
  "use cache";
  cacheLife("hours");
  const { data } = await createPublicClient()
    .from("exercises")
    .select(
      `slug, title, difficulty, is_free, tags, position,
       lessons!inner (slug, position,
         modules!inner (position, courses!inner (slug, position)))`,
    )
    .throwOnError();

  const order = ({ lessons, position }: (typeof data)[number]) => [
    lessons.modules.courses.position,
    lessons.modules.position,
    lessons.position,
    position,
  ];
  return data.sort((a, b) => {
    const left = order(a);
    const right = order(b);
    const index = left.findIndex((value, i) => value !== right[i]);
    return index === -1 ? 0 : left[index] - right[index];
  });
}

/** Reads as a visitor, so the content of paid exercises comes back empty. */
export async function getExercise(slug: string) {
  "use cache";
  cacheLife("hours");
  const { data } = await createPublicClient()
    .from("exercises")
    .select(
      `slug, title,
       lessons!inner (slug, title, modules!inner (courses!inner (slug))),
       exercise_content (statement_md, starter_code, stdin_default, hints, runner_kind),
       exercise_tests (kind, label, test_code, stdin, expected_stdout)`,
    )
    .eq("slug", slug)
    .order("position", { referencedTable: "exercise_tests" })
    .maybeSingle()
    .throwOnError();
  return data;
}

export async function getProducts() {
  "use cache";
  cacheLife("hours");
  const { data } = await createPublicClient()
    .from("products")
    .select(
      "slug, name, description, prices (amount_minor, currency, interval)",
    )
    .eq("active", true)
    .eq("prices.active", true)
    .eq("prices.currency", "MAD")
    .order("position")
    .order("amount_minor", { referencedTable: "prices" })
    .throwOnError();
  return data;
}

export async function getWhatsappNumber() {
  "use cache";
  cacheLife("hours");
  const { data } = await createPublicClient()
    .from("settings")
    .select("value")
    .eq("key", "whatsapp_number")
    .maybeSingle()
    .throwOnError();
  return typeof data?.value === "string" ? data.value : null;
}
