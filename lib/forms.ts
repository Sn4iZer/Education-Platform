import { z } from "zod";
import { routing } from "@/i18n/routing";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

const optionalPhone = z
  .string()
  .trim()
  .refine((value) => value === "" || /^\+?[\d\s().-]{8,20}$/.test(value))
  .transform((value) => value || null);

const locale = z.enum(routing.locales);

export const waitlistSchema = z.object({
  email,
  phone: optionalPhone,
  locale,
  course: z.string().min(1).max(100),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  phone: optionalPhone,
  message: z.string().trim().min(10).max(2000),
  locale,
});

export type FieldName = "name" | "email" | "phone" | "message";

export type FormState = {
  status: "idle" | "success" | "invalid" | "rateLimited" | "unavailable";
  invalidFields: FieldName[];
  values: Partial<Record<FieldName, string>>;
};

export const initialFormState: FormState = {
  status: "idle",
  invalidFields: [],
  values: {},
};
