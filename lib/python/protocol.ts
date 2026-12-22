/** Must match the `pyodide` version in package.json, which verifies exercises. */
export const PYODIDE_VERSION = "314.0.8";
export const PYODIDE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export type RunnerKind = "function" | "script";

export type ExerciseTest = {
  kind: "visible" | "hidden";
  label: string;
  test_code: string | null;
  stdin: string | null;
  expected_stdout: string | null;
};

export type RunRequest = {
  code: string;
  stdin: string;
  kind: RunnerKind;
  tests: ExerciseTest[];
};

export type PythonError = {
  type: string;
  message: string;
  line: number | null;
};

export type TestResult = {
  label: string;
  hidden: boolean;
  passed: boolean;
  actual: string | null;
  expected: string | null;
  stdin: string | null;
  error: PythonError | null;
};

export type RunReport = {
  output: string;
  truncated: boolean;
  error: PythonError | null;
  tests: TestResult[];
};

export type ToWorker =
  | { type: "init"; indexURL: string; harness: string }
  | { type: "run"; id: number; request: RunRequest };

export type FromWorker =
  | { type: "ready" }
  | { type: "loadError"; message: string }
  | { type: "result"; id: number; report: RunReport }
  | { type: "crash"; id: number; message: string };
