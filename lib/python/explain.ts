import type { PythonError } from "./protocol";

const explainedTypes = [
  "NameError",
  "SyntaxError",
  "IndentationError",
  "TypeError",
  "IndexError",
  "KeyError",
  "ValueError",
  "ZeroDivisionError",
  "AttributeError",
  "ImportError",
  "EOFError",
  "RecursionError",
] as const;

export type Explanation =
  | (typeof explainedTypes)[number]
  | "missingColon"
  | "unclosedText"
  | "unclosedBracket"
  | "other";

/** Chooses the plain-language explanation shown under a Python error. */
export function explainError({ type, message }: PythonError): Explanation {
  if (type === "SyntaxError") {
    if (message.includes("expected ':'")) return "missingColon";
    if (message.includes("unterminated")) return "unclosedText";
    if (message.includes("was never closed")) return "unclosedBracket";
  }
  if (type === "TabError") return "IndentationError";
  if (type === "ModuleNotFoundError") return "ImportError";
  if (type === "UnboundLocalError") return "NameError";
  return explainedTypes.find((known) => known === type) ?? "other";
}
