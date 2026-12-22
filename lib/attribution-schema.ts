import { z } from "zod";
import { attributionKeys, type Attribution } from "./attribution";

const value = z.string().trim().min(1).max(200);

const attributionSchema = z.partialRecord(z.enum(attributionKeys), value);

/** Attribution comes from the browser: keep known, short values or nothing. */
export function parseAttribution(input: unknown): Attribution {
  if (typeof input !== "string" || input.length > 4000) return {};
  try {
    const result = attributionSchema.safeParse(JSON.parse(input));
    return result.success ? result.data : {};
  } catch {
    return {};
  }
}
