import { useSyncExternalStore } from "react";

export type Consent = "granted" | "denied" | null;

const STORAGE_KEY = "analytics-consent";
const listeners = new Set<() => void>();
let isReopened = false;
let sessionChoice: Consent = null;

export function getConsent(): Consent {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "granted" || stored === "denied") return stored;
  } catch {
    // Storage can be blocked: remember the choice for this page only.
  }
  return sessionChoice;
}

export function setConsent(choice: "granted" | "denied") {
  sessionChoice = choice;
  isReopened = false;
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // The banner will be shown again next time.
  }
  listeners.forEach((listener) => listener());
}

export function reopenConsent() {
  isReopened = true;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Hidden during server rendering, so the banner never affects static pages. */
export function useIsConsentBannerOpen() {
  return useSyncExternalStore(
    subscribe,
    () => isReopened || getConsent() === null,
    () => false,
  );
}
