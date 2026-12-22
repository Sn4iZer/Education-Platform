import { useSyncExternalStore } from "react";

const SOLVED_KEY = "solved-exercises";
const codeKey = (slug: string) => `exercise-code:${slug}`;
const listeners = new Set<() => void>();

// Storage can be full or blocked. Exercises still work, without being saved.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the page keeps its own copy.
  }
}

export const loadCode = (slug: string) => read(codeKey(slug));

/** Pass null to forget the draft. */
export const saveCode = (slug: string, code: string | null) =>
  write(codeKey(slug), code);

const solvedSlugs = () => (read(SOLVED_KEY) ?? "").split(",").filter(Boolean);

export function markSolved(slug: string) {
  const solved = solvedSlugs();
  if (solved.includes(slug)) return;
  write(SOLVED_KEY, [...solved, slug].join(","));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useIsSolved(slug: string) {
  return useSyncExternalStore(
    subscribe,
    () => solvedSlugs().includes(slug),
    () => false,
  );
}
