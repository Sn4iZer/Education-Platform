import { useTranslations } from "next-intl";

export type ExerciseItem = {
  slug: string;
  title: string;
  difficulty: number;
  isFree: boolean;
  tags: string[];
};

export function ExerciseList({ exercises }: { exercises: ExerciseItem[] }) {
  const t = useTranslations("Practice");
  const common = useTranslations("Common");

  return (
    <ul className="divide-y rounded-xl border bg-card">
      {exercises.map(({ slug, title, difficulty, isFree, tags }) => (
        <li key={slug} className="flex items-center gap-4 px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              <bdi>{title}</bdi>
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              <bdi>{tags.join(", ")}</bdi>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm sm:gap-4">
            <span
              role="img"
              aria-label={t("level", { level: difficulty })}
              className="flex gap-1"
            >
              {[1, 2, 3, 4, 5].map((level) => (
                <span
                  key={level}
                  className={
                    level <= difficulty
                      ? "h-3 w-1.5 rounded-xs bg-primary"
                      : "h-3 w-1.5 rounded-xs bg-border"
                  }
                />
              ))}
            </span>
            <span className={isFree ? "text-primary" : "text-muted-foreground"}>
              {isFree ? common("free") : common("locked")}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
