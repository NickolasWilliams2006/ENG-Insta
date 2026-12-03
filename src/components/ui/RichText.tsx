import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import clsx from "clsx";

/** Markdown + LaTeX ($…$, $$…$$) renderer. Raw HTML is never rendered. */
export function RichText({ children, className, inline }: { children: string; className?: string; inline?: boolean }) {
  return (
    <div className={clsx("prose-post", inline && "[&_p]:inline", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkMath, remarkGfm]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore" }]]}
        urlTransform={(url) => (/^(https?:|\/|#|mailto:)/.test(url) ? url : "")}
        components={{
          a: ({ href, children }) => (
            <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
