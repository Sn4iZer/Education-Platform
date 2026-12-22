import { loadPyodide } from "pyodide";
import { beforeAll, describe, expect, it, vi } from "vitest";
import packageJson from "@/package.json";
import { explainError } from "@/lib/python/explain";
import { HARNESS } from "@/lib/python/harness";
import {
  PYODIDE_VERSION,
  type ExerciseTest,
  type FromWorker,
  type RunReport,
  type RunRequest,
  type ToWorker,
} from "@/lib/python/protocol";
import { PythonRunner, type RunnerWorker } from "@/lib/python/runner";

const test = (change: Partial<ExerciseTest>): ExerciseTest => ({
  kind: "visible",
  label: "test",
  test_code: null,
  stdin: null,
  expected_stdout: null,
  ...change,
});

describe("Python harness", () => {
  let run: (request: Partial<RunRequest>) => RunReport;

  beforeAll(async () => {
    const pyodide = await loadPyodide();
    pyodide.runPython(HARNESS);
    const runRequest = pyodide.globals.get("run_request");
    run = (request) =>
      JSON.parse(
        runRequest(
          JSON.stringify({
            code: "",
            stdin: "",
            kind: "function",
            tests: [],
            ...request,
          }),
        ),
      );
  }, 60_000);

  it("uses the same Python version as the website", () => {
    expect(packageJson.devDependencies.pyodide).toBe(PYODIDE_VERSION);
  });

  it("shows prompts and typed answers like a terminal", () => {
    const report = run({
      code: 'name = input("Name: ")\nprint("Salam", name)',
      stdin: "Amina",
    });
    expect(report.output).toBe("Name: Amina\nSalam Amina\n");
  });

  it("does not grade prompts or trailing spaces", () => {
    const report = run({
      kind: "script",
      code: 'n = input("Number? ")\nprint(int(n) + 1, "")',
      tests: [test({ stdin: "4", expected_stdout: "5" })],
    });
    expect(report.error?.type).toBe("EOFError");
    expect(report.tests[0].passed).toBe(true);
  });

  it.each([
    ['x = 1\nif x == 1\n    print("a")', "SyntaxError", 2, "missingColon"],
    ["print(\"hello')", "SyntaxError", 1, "unclosedText"],
    ["print((1 + 2)", "SyntaxError", 1, "unclosedBracket"],
    ["if True:\nprint(1)", "IndentationError", 2, "IndentationError"],
    ["a = 1\nprint(b)", "NameError", 2, "NameError"],
    ['print("1" + 1)', "TypeError", 1, "TypeError"],
    [
      "def f():\n    return 1 / 0\n\nf()",
      "ZeroDivisionError",
      2,
      "ZeroDivisionError",
    ],
    ["import nope", "ModuleNotFoundError", 1, "ImportError"],
    ["def f():\n    return f()\n\nf()", "RecursionError", 2, "RecursionError"],
  ])("explains %j", (code, type, line, explanation) => {
    const { error } = run({ code });
    expect(error).toMatchObject({ type, line });
    expect(explainError(error!)).toBe(explanation);
  });

  it("reports expected and actual values of a failed assertion", () => {
    const { tests } = run({
      code: "def double(n):\n    return n + 2",
      tests: [
        test({ test_code: "assert double(2) == 4" }),
        test({ test_code: "assert double(5) == 10" }),
      ],
    });
    expect(tests[0].passed).toBe(true);
    expect(tests[1]).toMatchObject({
      passed: false,
      actual: "7",
      expected: "10",
    });
  });

  it("hides the details of hidden tests", () => {
    const { tests } = run({
      code: "x = 1",
      tests: [test({ kind: "hidden", test_code: "assert x == 2" })],
    });
    expect(tests[0]).toMatchObject({
      passed: false,
      hidden: true,
      actual: null,
      expected: null,
      error: null,
    });
  });

  it("starts every run and test from a clean state", () => {
    run({ code: "leftover = 1" });
    expect(run({ code: "print(leftover)" }).error?.type).toBe("NameError");

    const { tests } = run({
      code: "x = 1",
      tests: [
        test({ test_code: "x = 99\nassert x == 99" }),
        test({ test_code: "assert x == 1" }),
      ],
    });
    expect(tests.map(({ passed }) => passed)).toEqual([true, true]);
  });

  it("cuts very long output", () => {
    const report = run({ code: 'for i in range(50000):\n    print("hello")' });
    expect(report.truncated).toBe(true);
    expect(report.output.length).toBe(100_000);
  });

  it("does not count a program that stops early as solved", () => {
    const { tests } = run({
      kind: "script",
      code: 'print("ok")\nraise ValueError("stop")',
      tests: [test({ expected_stdout: "ok" })],
    });
    expect(tests[0].passed).toBe(false);
  });
});

describe("PythonRunner", () => {
  const request: RunRequest = {
    code: "",
    stdin: "",
    kind: "function",
    tests: [],
  };
  const report: RunReport = {
    output: "",
    truncated: false,
    error: null,
    tests: [],
  };

  /** Workers whose replies are decided by each test. */
  function fakeWorkers(
    reply: (message: ToWorker, index: number) => FromWorker | null,
  ) {
    const workers: (RunnerWorker & { terminated: boolean })[] = [];
    const spawn = () => {
      const index = workers.length;
      const worker = {
        terminated: false,
        onmessage: null as RunnerWorker["onmessage"],
        onerror: null,
        terminate() {
          this.terminated = true;
        },
        postMessage(message: ToWorker) {
          const data = reply(message, index);
          if (!data) return;
          queueMicrotask(() =>
            this.onmessage?.call(
              this as unknown as Worker,
              { data } as MessageEvent,
            ),
          );
        },
      };
      workers.push(worker);
      return worker;
    };
    return { workers, spawn };
  }

  it("replaces a worker that never answers, then works again", async () => {
    vi.useFakeTimers();
    try {
      const { workers, spawn } = fakeWorkers((message, index) => {
        if (message.type === "init") return { type: "ready" };
        return index === 0 ? null : { type: "result", id: message.id, report };
      });
      const runner = new PythonRunner(spawn, 1000);

      const first = runner.run(request);
      await vi.advanceTimersByTimeAsync(1000);
      expect(await first).toEqual({ status: "timeout" });
      expect(workers[0].terminated).toBe(true);

      expect(await runner.run(request)).toEqual({ status: "done", report });
      expect(workers).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("recovers from a crash", async () => {
    const { workers, spawn } = fakeWorkers((message, index) => {
      if (message.type === "init") return { type: "ready" };
      return index === 0
        ? { type: "crash", id: message.id, message: "out of memory" }
        : { type: "result", id: message.id, report };
    });
    const runner = new PythonRunner(spawn);
    expect(await runner.run(request)).toEqual({ status: "crash" });
    expect(workers[0].terminated).toBe(true);
    expect((await runner.run(request)).status).toBe("done");
  });

  it("can retry after a failed download", async () => {
    const { spawn } = fakeWorkers((message, index) => {
      if (message.type === "run") {
        return { type: "result", id: message.id, report };
      }
      return index === 0
        ? { type: "loadError", message: "offline" }
        : { type: "ready" };
    });
    const runner = new PythonRunner(spawn);
    expect(await runner.run(request)).toEqual({ status: "loadError" });
    expect((await runner.run(request)).status).toBe("done");
  });
});
