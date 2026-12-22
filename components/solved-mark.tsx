"use client";

import { useTranslations } from "next-intl";
import { useIsSolved } from "@/lib/exercise-storage";

export function SolvedMark({ slug }: { slug: string }) {
  const t = useTranslations("Practice");
  if (!useIsSolved(slug)) return null;
  return <span className="font-medium text-primary">{t("solved")}</span>;
}
