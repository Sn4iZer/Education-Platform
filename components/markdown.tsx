import ReactMarkdown from "react-markdown";

/** Renders Markdown on the server. Raw HTML in the source is never rendered. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="min-w-0 space-y-4 leading-relaxed [&_code]:font-mono [&_code]:text-[0.92em] [&_code]:font-medium [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-code [&_pre]:px-4 [&_pre]:py-3 [&_pre]:text-code-foreground [&_ul]:list-disc [&_ul]:ps-5">
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}
