import { useMemo } from "react";
import { markdownToRawHtml, MarkdownLimitError } from "../../utils/markdown";
import { cn } from "../../utils/cn";
import { sanitizeHtml } from "../../utils/sanitize";
import { proseClasses, detectFormat } from "../Editor/editor.utils";
import { mergeExtensions } from "./extensions";
import { RenderedContent } from "./RenderedContent";
import type { ContentRendererProps } from "./ContentRenderer.types";

export function ContentRenderer({
  value,
  format = "auto",
  lineSpacing = 1.6,
  className,
  extensions: instanceExtensions,
  unsafe = false,
  markdownLimits,
}: ContentRendererProps) {
  const extensions = useMemo(
    () => mergeExtensions(instanceExtensions),
    [instanceExtensions],
  );

  const maxDepth = markdownLimits?.maxDepth;
  const {html, refused} = useMemo(() => {
    // Guard nullish input: marked.parse throws "input parameter is undefined
    // or null", which (inside this useMemo during render) would crash the whole
    // React tree. Treat missing content as empty.
    const safe = value ?? "";
    const resolvedFormat = format === "auto" ? detectFormat(safe) : format;
    try {
      const raw = resolvedFormat === "markdown" ? markdownToRawHtml(safe, {maxDepth}) : safe;
      return {html: unsafe ? raw : sanitizeHtml(raw), refused: false};
    } catch (error) {
      if (!(error instanceof MarkdownLimitError)) throw error;
      return {html: "", refused: true};
    }
  }, [value, format, unsafe, maxDepth]);

  const hasExtensions = extensions.length > 0;

  return (
    <div
      data-react-fancy-content-renderer=""
      style={{ lineHeight: lineSpacing }}
      className={cn("text-sm", proseClasses, className)}
    >
      {refused ? <span data-markdown-refused="maxDepth" style={{whiteSpace: "pre-wrap"}}>{value ?? ""}</span> : hasExtensions ? (
        <RenderedContent html={html} extensions={extensions} unsafe={unsafe} />
      ) : (
        <div dangerouslySetInnerHTML={{ __html: html }} />
      )}
    </div>
  );
}

ContentRenderer.displayName = "ContentRenderer";
