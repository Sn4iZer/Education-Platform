import { describe, expect, it } from "vitest";
import { getDirection, routing } from "@/i18n/routing";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";

const messages = { fr, en, ar };

function entries(value: object, prefix = ""): [string, string][] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "string"
      ? [[prefix + key, child] as [string, string]]
      : entries(child, `${prefix}${key}.`),
  );
}

const keys = (value: object) =>
  entries(value)
    .map(([key]) => key)
    .sort();

describe("messages", () => {
  it("English has the same keys as French", () => {
    expect(keys(en)).toEqual(keys(fr));
  });

  it("every Arabic section is complete (missing sections fall back to French)", () => {
    for (const [section, content] of Object.entries(ar)) {
      expect(keys(content), section).toEqual(
        keys(fr[section as keyof typeof fr]),
      );
    }
  });

  it.each(routing.locales)("%s has no empty strings", (locale) => {
    const empty = entries(messages[locale]).filter(([, text]) => !text.trim());
    expect(empty).toEqual([]);
  });
});

it("uses right-to-left only for Arabic", () => {
  expect(routing.locales.map(getDirection)).toEqual(["ltr", "ltr", "rtl"]);
});
