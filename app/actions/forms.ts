"use server";

import type { z } from "zod";
import type { Attribution } from "@/lib/attribution";
import { parseAttribution } from "@/lib/attribution-schema";
import type { FieldName, FormState } from "@/lib/form-state";
import { contactSchema, waitlistSchema } from "@/lib/forms";
import { isWithinRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

const UNIQUE_VIOLATION = "23505";
const fieldNames: FieldName[] = ["name", "email", "phone", "message"];

type Admin = ReturnType<typeof createAdminClient>;

/** Shared path for public forms: bot check, validation, rate limit, save. */
async function handleForm<Schema extends z.ZodType>(
  form: string,
  schema: Schema,
  formData: FormData,
  save: (
    admin: Admin,
    data: z.infer<Schema>,
    attribution: Attribution,
  ) => Promise<void>,
): Promise<FormState> {
  const values: FormState["values"] = {};
  for (const name of fieldNames) {
    const value = formData.get(name);
    if (typeof value === "string") values[name] = value.slice(0, 2000);
  }
  const result = (
    status: FormState["status"],
    invalidFields: FieldName[] = [],
  ): FormState => ({
    status,
    invalidFields,
    values: status === "success" ? {} : values,
  });

  // Hidden field: people never see it, bots tend to fill it in.
  if (formData.get("website")) return result("success");

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const paths = new Set(parsed.error.issues.map(({ path }) => path[0]));
    return result(
      "invalid",
      fieldNames.filter((name) => paths.has(name)),
    );
  }

  try {
    const admin = createAdminClient();
    if (!(await isWithinRateLimit(admin, form))) return result("rateLimited");
    await save(
      admin,
      parsed.data,
      parseAttribution(formData.get("attribution")),
    );
    return result("success");
  } catch (error) {
    console.error(
      `Form "${form}" failed:`,
      error instanceof Error ? error.message : "unknown error",
    );
    return result("unavailable");
  }
}

export async function joinWaitlist(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  return handleForm(
    "waitlist",
    waitlistSchema,
    formData,
    async (admin, { course: slug, ...entry }, utm) => {
      const { data: course } = await admin
        .from("courses")
        .select("id")
        .eq("slug", slug)
        .eq("is_published", true)
        .single()
        .throwOnError();
      const { error } = await admin
        .from("waitlist")
        .insert({ ...entry, course_id: course.id, utm });
      // Joining twice looks the same as joining once, so emails cannot be probed.
      if (error && error.code !== UNIQUE_VIOLATION) {
        throw new Error(error.message);
      }
    },
  );
}

export async function sendContactMessage(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  return handleForm(
    "contact",
    contactSchema,
    formData,
    async (admin, { name, email, phone, message }, utm) => {
      await admin
        .from("leads")
        .insert({
          name,
          email,
          phone,
          message,
          interest: "contact",
          source: utm.utm_source ?? null,
          utm,
        })
        .throwOnError();
    },
  );
}
