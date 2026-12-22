import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { parse } from "yaml";
import {
  courseSchema,
  exerciseSchema,
  productsSchema,
  type Exercise,
} from "../lib/content-schema.ts";
import type { ExerciseTest } from "../lib/python/protocol.ts";

export const PUBLIC_CONTENT = "content";

/** Paid exercises live in a separate private repo with the same layout. */
export const PRIVATE_CONTENT =
  process.env.PRIVATE_CONTENT_DIR ?? "../Education-Platform-Content";

const readYaml = (path: string): unknown => parse(readFileSync(path, "utf8"));

function parseFile<T>(
  schema: { parse: (value: unknown) => T },
  path: string,
): T {
  try {
    return schema.parse(readYaml(path));
  } catch (cause) {
    throw new Error(`Invalid content file: ${path}`, { cause });
  }
}

export function readCourses() {
  const root = join(PUBLIC_CONTENT, "courses");
  return readdirSync(root).map((directory) =>
    parseFile(courseSchema, join(root, directory, "course.yaml")),
  );
}

export const readProducts = () =>
  parseFile(productsSchema, join(PUBLIC_CONTENT, "products.yaml"));

export function readExercises(root: string): Exercise[] {
  const courses = join(root, "courses");
  if (!existsSync(courses)) return [];
  return readdirSync(courses).flatMap((course) => {
    const directory = join(courses, course, "exercises");
    if (!existsSync(directory)) return [];
    return readdirSync(directory)
      .filter((file) => file.endsWith(".yaml"))
      .map((file) => {
        const exercise = parseFile(exerciseSchema, join(directory, file));
        if (basename(file, ".yaml") !== exercise.slug) {
          throw new Error(`${file} must be named after its slug`);
        }
        return exercise;
      });
  });
}

/** Tests in the shape stored in the database and used by the runner. */
export function toRunnerTests(exercise: Exercise): ExerciseTest[] {
  if (exercise.kind === "function") {
    return exercise.tests.map(({ kind, label, code }) => ({
      kind,
      label,
      test_code: code,
      stdin: null,
      expected_stdout: null,
    }));
  }
  return exercise.tests.map(({ kind, label, stdin, expected_stdout }) => ({
    kind,
    label,
    test_code: null,
    stdin: stdin ?? null,
    expected_stdout,
  }));
}
