"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ExerciseList, type ExerciseItem } from "./exercise-list";

const ALL = "all";
const selectClass =
  "mt-1 block h-11 w-full rounded-lg border border-input bg-card px-3 text-base";

export function ExerciseCatalog({ exercises }: { exercises: ExerciseItem[] }) {
  const t = useTranslations("Practice");
  const [difficulty, setDifficulty] = useState(ALL);
  const [topic, setTopic] = useState(ALL);

  const levels = [...new Set(exercises.map((item) => item.difficulty))].sort();
  const topics = [...new Set(exercises.flatMap((item) => item.tags))].sort();
  const visible = exercises.filter(
    (item) =>
      (difficulty === ALL || item.difficulty === Number(difficulty)) &&
      (topic === ALL || item.tags.includes(topic)),
  );

  return (
    <div>
      <div className="grid max-w-md grid-cols-2 gap-3">
        <label className="text-sm font-medium">
          {t("difficulty")}
          <select
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value)}
            className={selectClass}
          >
            <option value={ALL}>{t("all")}</option>
            {levels.map((level) => (
              <option key={level} value={level}>
                {t("level", { level })}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {t("topic")}
          <select
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            className={selectClass}
          >
            <option value={ALL}>{t("all")}</option>
            {topics.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="my-4 text-sm text-muted-foreground">
        {t("count", { count: visible.length })}
      </p>
      {visible.length > 0 ? (
        <ExerciseList exercises={visible} />
      ) : (
        <div className="rounded-xl border p-6">
          <p>{t("empty")}</p>
          <Button
            variant="outline"
            size="xl"
            className="mt-4"
            onClick={() => {
              setDifficulty(ALL);
              setTopic(ALL);
            }}
          >
            {t("reset")}
          </Button>
        </div>
      )}
    </div>
  );
}
