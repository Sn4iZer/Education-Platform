import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SolvedMark } from "./solved-mark";

export type ExerciseItem = {
  slug: string;
  href: string;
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
      {exercises.map(({ slug, href, title, difficulty, isFree, tags }) => (
        <li
          key={slug}
          className="relative flex items-center gap-4 px-4 py-3 hover:bg-secondary/60 sm:px-5"
        >
          <div className="min-w-0 flex-1">
            <p className="font-medium">
              <Link href={href} className="after:absolute after:inset-0">
                <bdi>{title}</bdi>
              </Link>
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
            <SolvedMark slug={slug} />
            <span className={isFree ? "text-primary" : "text-muted-foreground"}>
              {isFree ? common("free") : common("locked")}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
