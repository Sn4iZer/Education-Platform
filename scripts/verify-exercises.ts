/**
 * Runs every exercise in real Python: the solution must pass all tests, and the
 * starter code must not. Uses the same harness as the website.
 */
import { loadPyodide } from "pyodide";
import { HARNESS } from "../lib/python/harness.ts";
import type { RunReport, RunRequest } from "../lib/python/protocol.ts";
import {
  PRIVATE_CONTENT,
  PUBLIC_CONTENT,
  readExercises,
  toRunnerTests,
} from "./content.ts";

const pyodide = await loadPyodide();
pyodide.runPython(HARNESS);
const runRequest = pyodide.globals.get("run_request") as (
  json: string,
) => string;
const run = (request: RunRequest) =>
  JSON.parse(runRequest(JSON.stringify(request))) as RunReport;

const exercises = [
  ...readExercises(PUBLIC_CONTENT),
  ...readExercises(PRIVATE_CONTENT),
];
let failures = 0;

for (const exercise of exercises) {
  const base = {
    kind: exercise.kind,
    stdin: exercise.stdin ?? "",
    tests: toRunnerTests(exercise),
  };
  const solution = run({ ...base, code: exercise.solution });
  const starter = run({ ...base, code: exercise.starter_code });

  const problems: string[] = [];
  if (solution.error) {
    problems.push(
      `solution fails: ${solution.error.type}: ${solution.error.message}`,
    );
  }
  if (solution.tests.length !== exercise.tests.length) {
    problems.push("solution did not reach every test");
  }
  for (const test of solution.tests.filter(({ passed }) => !passed)) {
    problems.push(
      `solution fails "${test.label}": expected ${test.expected}, got ${test.actual}`,
    );
  }
  if (starter.tests.length > 0 && starter.tests.every(({ passed }) => passed)) {
    problems.push("starter code already passes");
  }

  if (problems.length > 0) {
    failures += 1;
    console.error(`FAIL ${exercise.slug}\n  ${problems.join("\n  ")}`);
  }
}

console.log(
  `${exercises.length - failures}/${exercises.length} exercises pass`,
);
if (failures > 0) process.exitCode = 1;
