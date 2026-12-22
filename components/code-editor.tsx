"use client";

import {
  defaultKeymap,
  history,
  historyKeymap,
  indentLess,
  indentMore,
  indentWithTab,
  undo,
} from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import {
  bracketMatching,
  HighlightStyle,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from "@codemirror/language";
import { EditorState, StateEffect, StateField } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  keymap,
  lineNumbers,
  type DecorationSet,
} from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef } from "react";

const setErrorLine = StateEffect.define<number | null>();

const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(decorations, transaction) {
    for (const effect of transaction.effects) {
      if (!effect.is(setErrorLine)) continue;
      const line = effect.value;
      if (line === null || line < 1 || line > transaction.state.doc.lines) {
        return Decoration.none;
      }
      return Decoration.set([
        Decoration.line({ class: "cm-errorLine" }).range(
          transaction.state.doc.line(line).from,
        ),
      ]);
    }
    // The mark points at old code as soon as the learner edits it.
    return transaction.docChanged ? Decoration.none : decorations;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const theme = EditorView.theme(
  {
    "&": { backgroundColor: "transparent", color: "var(--code-foreground)" },
    "&.cm-focused": { outline: "2px solid var(--ring)", outlineOffset: "-2px" },
    ".cm-scroller": {
      fontFamily: "var(--font-geist-mono), monospace",
      lineHeight: "1.7",
    },
    ".cm-content": { minHeight: "11rem", padding: "0.75rem 0" },
    ".cm-gutters": {
      backgroundColor: "transparent",
      color: "var(--code-muted)",
      border: "none",
    },
    ".cm-cursor": { borderLeftColor: "var(--code-foreground)" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": {
      backgroundColor: "oklch(0.42 0.06 165) !important",
    },
    ".cm-errorLine": {
      backgroundColor: "color-mix(in oklab, var(--signal) 18%, transparent)",
      boxShadow: "inset 3px 0 0 var(--signal)",
    },
  },
  { dark: true },
);

const highlighting = HighlightStyle.define([
  { tag: tags.keyword, color: "oklch(0.8 0.13 160)" },
  {
    tag: [tags.string, tags.special(tags.string)],
    color: "oklch(0.85 0.09 200)",
  },
  { tag: [tags.number, tags.bool, tags.null], color: "oklch(0.83 0.09 290)" },
  { tag: tags.comment, color: "var(--code-muted)" },
]);

const toolbarButton =
  "min-h-11 cursor-pointer rounded-md px-3 text-sm text-code-muted hover:text-code-foreground disabled:cursor-default disabled:opacity-50 disabled:hover:text-code-muted";

export function CodeEditor({
  initialCode,
  errorLine,
  onChange,
  onReset,
}: {
  initialCode: string;
  errorLine: number | null;
  onChange: (code: string) => void;
  /** Null while there is nothing to reset. */
  onReset: (() => void) | null;
}) {
  const t = useTranslations("Exercise.editor");
  const parentRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView>(null);
  const latestCode = useRef(initialCode);
  const label = t("label");

  const handleChange = useEffectEvent((code: string) => {
    latestCode.current = code;
    onChange(code);
  });

  useEffect(() => {
    const view = new EditorView({
      parent: parentRef.current ?? undefined,
      state: EditorState.create({
        doc: latestCode.current,
        extensions: [
          lineNumbers(),
          history(),
          python(),
          indentUnit.of("    "),
          indentOnInput(),
          bracketMatching(),
          syntaxHighlighting(highlighting),
          errorLineField,
          theme,
          keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
          EditorView.contentAttributes.of({
            "aria-label": label,
            autocapitalize: "off",
            autocorrect: "off",
            spellcheck: "false",
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) handleChange(update.state.doc.toString());
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => {
      viewRef.current = null;
      view.destroy();
    };
  }, [label]);

  useEffect(() => {
    viewRef.current?.dispatch({ effects: setErrorLine.of(errorLine) });
  }, [errorLine]);

  const runCommand = (command: (view: EditorView) => boolean) => {
    const view = viewRef.current;
    if (!view) return;
    command(view);
    view.focus();
  };

  return (
    <div dir="ltr" className="overflow-hidden rounded-xl bg-code">
      <div className="flex flex-wrap border-b border-code-foreground/15 px-1">
        <button
          type="button"
          aria-label={t("indent")}
          className={`${toolbarButton} min-w-11`}
          onClick={() => runCommand(indentMore)}
        >
          →
        </button>
        <button
          type="button"
          aria-label={t("outdent")}
          className={`${toolbarButton} min-w-11`}
          onClick={() => runCommand(indentLess)}
        >
          ←
        </button>
        <button
          type="button"
          className={toolbarButton}
          onClick={() => runCommand(undo)}
        >
          {t("undo")}
        </button>
        <button
          type="button"
          disabled={!onReset}
          className={toolbarButton}
          onClick={() => onReset?.()}
        >
          {t("reset")}
        </button>
      </div>
      <div ref={parentRef} className="text-base sm:text-sm" />
      <p className="sr-only">{t("leaveHint")}</p>
    </div>
  );
}
