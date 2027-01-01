import { useCallback, useMemo, useRef, useState } from "react";
import { cn } from "../../utils/cn";
import { visuallyHidden } from "../../utils/visually-hidden";
import { proseClasses, detectFormat } from "../Editor/editor.utils";
import { mergeExtensions } from "./extensions";
import { ContentBody, normalizeFences } from "./RenderedContent";
import { CopyContext, useCopyPipeline, type CopyContextValue } from "./copy";
import { streamingCut, streamingProgressive } from "./markdown-blocks";
import type { ContentRendererProps } from "./ContentRenderer.types";

export function ContentRenderer({
  value,
  format = "auto",
  markdownLimits,
  lineSpacing = 1.6,
  className,
  extensions: instanceExtensions,
  fences,
  unsafe = false,
  sanitize: sanitizeOption,
  copyButtons = true,
  onCopy,
  clipboardWriter,
  streaming = false,
  holdBack,
  transform,
}: ContentRendererProps) {
  const sanitize = sanitizeOption === false ? undefined : sanitizeOption;
  const extensions = useMemo(
    () => mergeExtensions(instanceExtensions),
    [instanceExtensions],
  );
  const fenceMap = useMemo(() => normalizeFences(fences), [fences]);

  // Guard nullish input: marked.parse throws "input parameter is undefined
  // or null", which during render would crash the whole React tree. Treat
  // missing content as empty.
  const raw = value ?? "";
  const progressive = streaming === "progressive";
  // The host's hold-back cuts first, on the text as it arrived (its grammar is
  // written against that), then `transform` runs, then the renderer's own fence
  // and tag cut runs on what remains. Nothing past either cut is ever visible.
  const safe = useMemo(() => {
    let text = raw;
    if (streaming && holdBack) {
      const cut = holdBack(text);
      if (typeof cut === "number" && Number.isInteger(cut) && cut >= 0 && cut < text.length) text = text.slice(0, cut);
    }
    return transform ? transform(text, { streaming: Boolean(streaming) }) : text;
  }, [raw, streaming, holdBack, transform]);
  const resolvedFormat = format === "auto" ? detectFormat(safe) : format;

  const { source, openFence } = useMemo(() => {
    if (!streaming) return { source: safe, openFence: false };
    const tags = extensions.map((e) => e.tag);
    const markdown = resolvedFormat === "markdown";
    if (progressive) return streamingProgressive(safe, tags, markdown);
    return { source: safe.slice(0, streamingCut(safe, tags, markdown)), openFence: false };
  }, [safe, streaming, progressive, extensions, resolvedFormat]);

  const codeOn = copyButtons === true || (typeof copyButtons === "object" && copyButtons.code !== false);
  const tableOn = copyButtons === true || (typeof copyButtons === "object" && copyButtons.table !== false);
  const copyOn = codeOn || tableOn;

  const rootRef = useRef<HTMLDivElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const announce = useCallback((message: string) => {
    // Clear first so the same message twice in a row is announced twice.
    setAnnouncement("");
    queueMicrotask(() => setAnnouncement(message));
  }, []);
  const copy = useCopyPipeline({ writer: clipboardWriter, onCopy, rootRef, announce });
  const copyContext = useMemo<CopyContextValue>(
    () => ({ code: codeOn, table: tableOn, copy, holdTailCode: openFence, sanitize: unsafe ? undefined : sanitize }),
    [codeOn, tableOn, copy, openFence, unsafe, sanitize],
  );

  // The live region is `position: absolute`. With nothing positioned around it,
  // it escapes to an ancestor outside an unpositioned scroll container and
  // stretches the document (genie#1290). So the root contains it, unless the
  // host's className already positions the root (twMerge drops our `relative`
  // when it does): sticky / absolute / fixed contain it too, and an explicit
  // `static` is the host's call.
  const contain = copyOn && cn("relative", className).split(" ").includes("relative");

  return (
    <div
      ref={rootRef}
      data-react-fancy-content-renderer=""
      data-streaming={streaming ? "true" : undefined}
      data-streaming-mode={progressive ? "progressive" : undefined}
      style={contain ? { lineHeight: lineSpacing, position: "relative" } : { lineHeight: lineSpacing }}
      className={cn("text-sm", proseClasses, className)}
    >
      <CopyContext.Provider value={copyContext}>
        <ContentBody
          source={source}
          format={resolvedFormat}
          markdownLimits={markdownLimits}
          extensions={extensions}
          fences={fenceMap}
          unsafe={unsafe}
          sanitize={sanitize}
          tail
        />
      </CopyContext.Provider>
      {copyOn && (
        <span
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-react-fancy-content-renderer-live=""
          className="sr-only"
          style={visuallyHidden}
        >
          {announcement}
        </span>
      )}
    </div>
  );
}

ContentRenderer.displayName = "ContentRenderer";
