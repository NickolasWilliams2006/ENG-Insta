import katex from "katex";
import clsx from "clsx";

/** Renders a raw LaTeX string (no surrounding $) with KaTeX. Invalid LaTeX renders as red source text. */
export function TeX({ tex, display = true, className }: { tex: string; display?: boolean; className?: string }) {
  const html = katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: "ignore", output: "html" });
  return <span className={clsx(display ? "block overflow-x-auto overflow-y-hidden" : "inline", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
