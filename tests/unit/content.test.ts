import { describe, expect, it } from "vitest";
import { localize, localizeList } from "@/lib/localize";
import { whatsappUrl } from "@/lib/whatsapp";
import {
  PUBLIC_CONTENT,
  readCourses,
  readExercises,
  readProducts,
} from "@/scripts/content";

describe("content files", () => {
  const courses = readCourses();
  const exercises = readExercises(PUBLIC_CONTENT);

  it("lesson and exercise slugs are unique", () => {
    const lessonSlugs = courses.flatMap(({ modules }) =>
      modules.flatMap(({ lessons }) => lessons.map(({ slug }) => slug)),
    );
    const exerciseSlugs = exercises.map(({ slug }) => slug);
    expect(new Set(lessonSlugs).size).toBe(lessonSlugs.length);
    expect(new Set(exerciseSlugs).size).toBe(exerciseSlugs.length);
  });

  it("only the first module of each course is free", () => {
    for (const { modules } of courses) {
      const [first, ...others] = modules;
      expect(first.lessons.every((lesson) => lesson.is_free)).toBe(true);
      expect(
        others.flatMap(({ lessons }) => lessons).some(({ is_free }) => is_free),
      ).toBe(false);
    }
  });

  it("this public repo contains no paid exercise", () => {
    const freeLessons = new Set(
      courses.flatMap(({ modules }) =>
        modules.flatMap(({ lessons }) =>
          lessons.filter(({ is_free }) => is_free).map(({ slug }) => slug),
        ),
      ),
    );
    expect(exercises.length).toBeGreaterThan(0);
    for (const { slug, lesson } of exercises) {
      expect(freeLessons.has(lesson), slug).toBe(true);
    }
  });

  it("products are valid", () => {
    expect(readProducts().length).toBeGreaterThan(0);
  });
});

describe("localize", () => {
  it("falls back to French, then English", () => {
    expect(localize({ fr: "Boucles", en: "Loops" }, "en")).toBe("Loops");
    expect(localize({ fr: "Boucles", en: "Loops" }, "ar")).toBe("Boucles");
    expect(localize({ en: "Loops" }, "ar")).toBe("Loops");
  });

  it("returns an empty value for malformed data", () => {
    expect(localize(null, "fr")).toBe("");
    expect(localizeList({ fr: "not a list" }, "fr")).toEqual([]);
  });
});

it("builds a WhatsApp link from a formatted number", () => {
  expect(whatsappUrl("+212 600-000000", "Bonjour, ça va ?")).toBe(
    "https://wa.me/212600000000?text=Bonjour%2C%20%C3%A7a%20va%20%3F",
  );
});
