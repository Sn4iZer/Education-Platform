import { useTranslations } from "next-intl";

const lines = [
  'name = input("Name: ")',
  'if name == "Sara"',
  '    print("Salam", name)',
];
const errorLine = 1;

/** A real beginner error with a plain-language explanation. */
export function ErrorExample() {
  const t = useTranslations("Home");

  return (
    <figure className="overflow-hidden rounded-xl bg-code text-code-foreground">
      <div
        role="img"
        aria-label={t("codeLabel")}
        dir="ltr"
        className="font-mono text-[0.8rem] leading-7 sm:text-sm sm:leading-8"
      >
        <p className="px-4 pt-3 text-code-muted sm:px-5">main.py</p>
        <div className="py-2">
          {lines.map((line, index) => (
            <p
              key={line}
              className={
                index === errorLine
                  ? "flex bg-signal/15 px-4 shadow-[inset_3px_0_0_var(--signal)] sm:px-5"
                  : "flex px-4 sm:px-5"
              }
            >
              <span className="w-7 shrink-0 text-code-muted">{index + 1}</span>
              <span className="whitespace-pre">{line}</span>
              {index === errorLine && (
                <span className="ms-1 w-2 border-b-2 border-signal" />
              )}
            </p>
          ))}
        </div>
        <p className="px-4 pb-4 text-signal sm:px-5">
          SyntaxError: expected &apos;:&apos;
        </p>
      </div>
      <figcaption className="border-t border-code-foreground/15 px-4 py-4 sm:px-5">
        <p className="font-semibold">{t("explainTitle")}</p>
        <p className="mt-1 leading-relaxed">{t("explainBody")}</p>
      </figcaption>
    </figure>
  );
}
