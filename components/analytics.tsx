"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link } from "@/i18n/navigation";
import {
  isAnalyticsEnabled,
  startAnalytics,
  stopAnalytics,
  track,
  type AnalyticsEvent,
} from "@/lib/analytics";
import { getAttribution } from "@/lib/attribution";
import { buttonClass } from "@/lib/button-class";
import {
  reopenConsent,
  setConsent,
  useIsConsentBannerOpen,
} from "@/lib/consent";

/** Records how the visitor arrived, and runs analytics once they agree. */
export function Analytics() {
  useEffect(() => {
    getAttribution();
    void startAnalytics();

    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("[data-whatsapp]")) {
        void track("whatsapp_click", { path: location.pathname });
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return isAnalyticsEnabled ? <ConsentBanner /> : null;
}

function ConsentBanner() {
  const t = useTranslations("Consent");
  const isOpen = useIsConsentBannerOpen();
  if (!isOpen) return null;

  // In the page flow on phones, so it can never cover a button for good.
  return (
    <section
      aria-label={t("title")}
      className="sticky bottom-3 z-50 mx-3 mb-3 rounded-xl border bg-card p-4 text-card-foreground shadow-lg sm:fixed sm:end-4 sm:bottom-4 sm:m-0 sm:max-w-sm"
    >
      <p className="font-semibold">{t("title")}</p>
      <p className="mt-1 text-sm leading-relaxed">
        {t("description")}{" "}
        <Link href="/cookies" className="underline underline-offset-4">
          {t("details")}
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          className={buttonClass({ variant: "outline" })}
          onClick={() => {
            setConsent("denied");
            void stopAnalytics();
          }}
        >
          {t("decline")}
        </button>
        <button
          type="button"
          className={buttonClass({ variant: "outline" })}
          onClick={() => {
            setConsent("granted");
            void startAnalytics();
          }}
        >
          {t("accept")}
        </button>
      </div>
    </section>
  );
}

export function ConsentSettingsButton() {
  const t = useTranslations("Consent");
  if (!isAnalyticsEnabled) return null;

  return (
    <button
      type="button"
      onClick={reopenConsent}
      className="flex min-h-11 cursor-pointer items-center px-2 text-sm text-muted-foreground hover:text-foreground"
    >
      {t("settings")}
    </button>
  );
}

export function TrackView({
  event,
  subject,
}: {
  event: AnalyticsEvent;
  subject: string;
}) {
  useEffect(() => {
    void track(event, { subject });
  }, [event, subject]);
  return null;
}
