import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { courseSchema, productsSchema } from "@/lib/content-schema";
import { localize, localizeList } from "@/lib/localize";
import { whatsappUrl } from "@/lib/whatsapp";

const readYaml = (path: string): unknown => parse(readFileSync(path, "utf8"));

describe("content files", () => {
  const courses = readdirSync("content/courses").map((directory) => ({
    directory,
    course: courseSchema.parse(
      readYaml(`content/courses/${directory}/course.yaml`),
    ),
  }));
  const lessons = courses.flatMap(({ course }) =>
    course.modules.flatMap((item) => item.lessons),
  );

  it("course folders match their slug", () => {
    for (const { directory, course } of courses) {
      expect(course.slug).toBe(directory);
    }
  });

  it("lesson and exercise slugs are unique", () => {
    const lessonSlugs = lessons.map(({ slug }) => slug);
    const exerciseSlugs = lessons.flatMap(({ exercises }) =>
      exercises.map(({ slug }) => slug),
    );
    expect(new Set(lessonSlugs).size).toBe(lessonSlugs.length);
    expect(new Set(exerciseSlugs).size).toBe(exerciseSlugs.length);
  });

  it("only the first module of each course is free", () => {
    for (const { course } of courses) {
      const [first, ...others] = course.modules;
      expect(first.lessons.every((lesson) => lesson.is_free)).toBe(true);
      expect(
        others.flatMap((item) => item.lessons).some((lesson) => lesson.is_free),
      ).toBe(false);
    }
  });

  it("exercises are free when their lesson is, unless stated otherwise", () => {
    for (const lesson of lessons) {
      for (const exercise of lesson.exercises) {
        expect(exercise.is_free).toBe(lesson.is_free);
      }
    }
  });

  it("products are valid", () => {
    expect(() =>
      productsSchema.parse(readYaml("content/products.yaml")),
    ).not.toThrow();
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
