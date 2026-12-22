"use client";

import dynamic from "next/dynamic";
import type { WorkspaceExercise } from "./exercise-workspace";

const ExerciseWorkspace = dynamic(
  () =>
    import("./exercise-workspace").then((module) => module.ExerciseWorkspace),
  { ssr: false },
);

/** Shows the starter code right away, then swaps in the editor. */
export function ExercisePlayer({ exercise }: { exercise: WorkspaceExercise }) {
  return (
    <div className="relative min-h-80 min-w-0">
      <pre
        aria-hidden="true"
        dir="ltr"
        className="absolute inset-x-0 top-0 -z-10 min-h-60 overflow-hidden rounded-xl bg-code px-5 pt-14 font-mono text-sm leading-7 text-code-muted"
      >
        {exercise.starterCode}
      </pre>
      <ExerciseWorkspace exercise={exercise} />
    </div>
  );
}
