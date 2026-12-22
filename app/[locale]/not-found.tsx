import { useTranslations } from "next-intl";
import { buttonClass } from "@/lib/button-class";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");
  const common = useTranslations("Common");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-lg text-muted-foreground">{t("description")}</p>
      <Link href="/" className={buttonClass({})}>
        {common("backHome")}
      </Link>
    </main>
  );
}
