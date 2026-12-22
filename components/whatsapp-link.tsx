import { getTranslations } from "next-intl/server";
import { buttonClass } from "@/lib/button-class";
import { getWhatsappNumber } from "@/lib/catalog";
import { whatsappUrl } from "@/lib/whatsapp";

/** Renders nothing until a number is set in the settings table. */
export async function WhatsappLink({
  variant = "outline",
  className,
}: {
  variant?: "default" | "outline";
  className?: string;
}) {
  const [number, t] = await Promise.all([
    getWhatsappNumber(),
    getTranslations("Common"),
  ]);
  if (!number) return null;

  return (
    <a
      href={whatsappUrl(number, t("whatsappMessage"))}
      data-whatsapp
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClass({ variant, className })}
    >
      {t("whatsappCta")}
    </a>
  );
}
