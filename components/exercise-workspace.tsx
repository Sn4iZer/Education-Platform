"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CodeEditor } from "@/components/code-editor";
import { Link } from "@/i18n/navigation";
import { track } from "@/lib/analytics";
import { buttonClass } from "@/lib/button-class";
import {
  loadCode,
  markSolved,
  saveCode,
  useIsSolved,
} from "@/lib/exercise-storage";
import { explainError } from "@/lib/python/explain";
import type {
  ExerciseTest,
  PythonError,
  RunnerKind,
  TestResult,
} from "@/lib/python/protocol";
import { PythonRunner, type RunOutcome } from "@/lib/python/runner";

export type WorkspaceExercise = {
  slug: string;
  kind: RunnerKind;
  starterCode: string;
  stdin: string | null;
  hints: string[];
  tests: ExerciseTest[];
  nextHref: string | null;
};

type Mode = "run" | "check";
type Phase = "idle" | "loading" | "running";

const SAVE_DELAY_MS = 400;
const blockClass =
  "overflow-x-auto rounded-md bg-code px-3 py-2 font-mono text-sm leading-relaxed whitespace-pre-wrap text-code-foreground";

export function ExerciseWorkspace({
  exercise,
}: {
  exercise: WorkspaceExercise;
}) {
  const { slug, starterCode, hints } = exercise;
  const t = useTranslations("Exercise");
  const isSolved = useIsSolved(slug);

  const [code, setCode] = useState(() => loadCode(slug) ?? starterCode);
  const [editorVersion, setEditorVersion] = useState(0);
  const [stdin, setStdin] = useState(exercise.stdin ?? "");
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<{
    mode: Mode;
    outcome: RunOutcome;
  } | null>(null);
  const [visibleHints, setVisibleHints] = useState(0);

  const runnerRef = useRef<PythonRunner>(null);
  const isBusy = phase !== "idle";
  const showsStdin = exercise.stdin !== null || code.includes("input(");

  useEffect(
    () => () => {
      runnerRef.current?.dispose();
      runnerRef.current = null;
    },
    [],
  );

  useEffect(() => {
    const save = () => saveCode(slug, code === starterCode ? null : code);
    const timer = setTimeout(save, SAVE_DELAY_MS);
    window.addEventListener("pagehide", save);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", save);
      save();
    };
  }, [slug, code, starterCode]);

  async function start(mode: Mode) {
    if (isBusy) return;
    const runner = (runnerRef.current ??= new PythonRunner());
    setResult(null);
    setPhase("loading");
    let outcome: RunOutcome = { status: "loadError" };
    if (await runner.load()) {
      setPhase("running");
      outcome = await runner.run({
        code,
        stdin,
        kind: exercise.kind,
        tests: mode === "check" ? exercise.tests : [],
      });
    }
    setPhase("idle");
    setResult({ mode, outcome });

    if (mode === "run") {
      void track("run_code", { exercise: slug });
      return;
    }
    const passed = hasPassed(outcome);
    if (passed) markSolved(slug);
    void track("submit_exercise", {
      exercise: slug,
      result: passed ? "passed" : "failed",
    });
  }

  function reset() {
    setCode(starterCode);
    setEditorVersion((version) => version + 1);
    setResult(null);
  }

  const report =
    result?.outcome.status === "done" ? result.outcome.report : null;

  return (
    <div className="space-y-4">
      {isSolved && (
        <p className="font-medium text-primary">{t("alreadySolved")}</p>
      )}

      <CodeEditor
        key={editorVersion}
        initialCode={code}
        errorLine={report?.error?.line ?? null}
        onChange={setCode}
        onReset={isBusy || code === starterCode ? null : reset}
      />

      {showsStdin && (
        <label className="block text-sm font-medium">
          {t("stdin")}
          <textarea
            value={stdin}
            onChange={(event) => setStdin(event.target.value)}
            rows={3}
            dir="ltr"
            spellCheck={false}
            className="mt-1 block w-full rounded-lg border border-input bg-card px-3 py-2 font-mono text-base sm:text-sm"
          />
        </label>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 flex gap-2 border-t bg-background px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:p-0">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void start("run")}
          className={buttonClass({
            variant: "outline",
            className: "min-w-0 flex-1 sm:flex-none",
          })}
        >
          {t("run")}
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => void start("check")}
          className={buttonClass({ className: "min-w-0 flex-1 sm:flex-none" })}
        >
          {t("check")}
        </button>
      </div>

      <div aria-live="polite" className="space-y-4">
        {isBusy && <p>{t(phase === "loading" ? "loading" : "running")}</p>}
        {result && (
          <Result
            mode={result.mode}
            outcome={result.outcome}
            nextHref={exercise.nextHref}
          />
        )}
      </div>

      {hints.length > 0 && (
        <section className="border-t pt-4">
          {hints.slice(0, visibleHints).map((hint, index) => (
            <p key={hint} className="mb-3 leading-relaxed">
              <span className="font-semibold">
                {t("hint", { number: index + 1 })}
              </span>{" "}
              <InlineCode text={hint} />
            </p>
          ))}
          {visibleHints < hints.length && (
            <button
              type="button"
              onClick={() => setVisibleHints((count) => count + 1)}
              className={buttonClass({ variant: "outline" })}
            >
              {t("showHint", { left: hints.length - visibleHints })}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

function hasPassed(outcome: RunOutcome) {
  return (
    outcome.status === "done" &&
    outcome.report.tests.length > 0 &&
    outcome.report.tests.every(({ passed }) => passed)
  );
}

function Result({
  mode,
  outcome,
  nextHref,
}: {
  mode: Mode;
  outcome: RunOutcome;
  nextHref: string | null;
}) {
  const t = useTranslations("Exercise");

  if (outcome.status !== "done") {
    return (
      <p role="alert" className="rounded-lg bg-signal/20 px-4 py-3">
        {t(`failures.${outcome.status}`)}
      </p>
    );
  }

  const { output, truncated, error, tests } = outcome.report;
  const passed = hasPassed(outcome);

  return (
    <>
      {passed && (
        <div className="rounded-lg border border-primary bg-card px-4 py-3">
          <p className="font-semibold text-primary">{t("passed")}</p>
          {nextHref && (
            <Link
              href={nextHref}
              className={buttonClass({ className: "mt-3" })}
            >
              {t("next")}
            </Link>
          )}
        </div>
      )}
      {mode === "check" && !passed && tests.length > 0 && (
        <p className="font-semibold">
          {t("score", {
            passed: tests.filter((test) => test.passed).length,
            total: tests.length,
          })}
        </p>
      )}
      {tests.length > 0 && (
        <ul className="divide-y rounded-lg border bg-card">
          {tests.map((test, index) => (
            <TestRow key={index} test={test} />
          ))}
        </ul>
      )}

      {/* While checking, failed tests already explain errors in context. */}
      {error && tests.length === 0 && <ErrorMessage error={error} />}

      {(mode === "run" || tests.length === 0) && (
        <section>
          <h2 className="mb-1 text-sm font-medium">{t("output")}</h2>
          <pre dir="ltr" className={blockClass}>
            {output || t("noOutput")}
          </pre>
          {truncated && <p className="mt-1 text-sm">{t("truncated")}</p>}
        </section>
      )}
    </>
  );
}

function TestRow({ test }: { test: TestResult }) {
  const t = useTranslations("Exercise");
  const name = test.hidden ? t("hiddenTest") : test.label;

  return (
    <li className="space-y-2 px-4 py-3">
      <p>
        <span
          className={
            test.passed
              ? "font-semibold text-primary"
              : "font-semibold text-destructive"
          }
        >
          {t(test.passed ? "testPassed" : "testFailed")}
        </span>{" "}
        <bdi>{name}</bdi>
      </p>
      {!test.passed && !test.hidden && (
        <>
          {test.stdin && <Value label={t("given")} value={test.stdin} />}
          {test.error ? (
            <ErrorMessage error={test.error} />
          ) : (
            test.expected !== null && (
              <div className="grid gap-2 sm:grid-cols-2">
                <Value label={t("expected")} value={test.expected} />
                <Value
                  label={t("actual")}
                  value={test.actual || t("noOutput")}
                />
              </div>
            )
          )}
        </>
      )}
    </li>
  );
}

function Value({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-1 text-sm">{label}</p>
      <pre dir="ltr" className={blockClass}>
        {value}
      </pre>
    </div>
  );
}

function ErrorMessage({ error }: { error: PythonError }) {
  const t = useTranslations("Exercise");
  return (
    <div className="rounded-lg bg-signal/20 px-4 py-3">
      <p dir="ltr" className="font-mono text-sm font-semibold break-words">
        {error.type}: {error.message}
      </p>
      <p className="mt-1 leading-relaxed">
        {error.line !== null && (
          <span className="font-semibold">
            {t("line", { number: error.line })}{" "}
          </span>
        )}
        <InlineCode text={t(`explanations.${explainError(error)}`)} />
      </p>
    </div>
  );
}

/** Shows `code` spans in short texts without loading a Markdown library. */
function InlineCode({ text }: { text: string }) {
  return text.split("`").map((part, index) =>
    index % 2 === 1 ? (
      <code
        key={index}
        dir="ltr"
        className="font-mono text-[0.92em] font-medium"
      >
        {part}
      </code>
    ) : (
      part
    ),
  );
}
