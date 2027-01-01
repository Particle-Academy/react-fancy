import { useEffect, useMemo, useRef } from "react";
import { cn } from "../../utils/cn";
import { CodeView } from "../CodeView";
import { useEditor } from "./Editor.context";
import { proseClasses, extensionEditorClasses } from "./editor.utils";
import { handleTokenKey, normalizeTokens, TOKEN_SURFACE_CLASSES } from "./editor.tokens";
import type { EditorContentProps } from "./Editor.types";

/** Is the cursor inside a `<pre>` of this editor? */
function cursorInPre(editor: HTMLElement): boolean {
  const node = window.getSelection()?.anchorNode ?? null;
  const pre = (node instanceof Element ? node : node?.parentElement)?.closest("pre");
  return pre != null && editor.contains(pre);
}

export function EditorContent({ className, maxHeight: maxHeightProp, sourceClassName }: EditorContentProps) {
  const {
    contentRef,
    lineSpacing,
    placeholder,
    extensions,
    outputFormat,
    showSource,
    _initialHtml,
    _onInput,
    _sourceValue,
    _onSourceInput,
    fullScreen,
  } = useEditor();
  // Full screen means "fill the viewport": a height cap would leave the bottom
  // of the screen empty under a scrolled box.
  const maxHeight = fullScreen ? undefined : maxHeightProp;
  // Tracks which seed HTML is currently in the contentEditable. Seeding on the
  // seed VALUE (not a one-shot boolean) re-seeds when the source view rewrites
  // `value`, while still never re-seeding on plain keystrokes — typing leaves
  // `_initialHtml` untouched, so `seededHtml.current === _initialHtml` holds.
  const seededHtml = useRef<string | null>(null);

  useEffect(() => {
    // Source view replaces the contentEditable in the tree, so it unmounts.
    // Forget what we seeded — the div that returns is a fresh, empty one and
    // must always be re-seeded, even if `value` was left untouched.
    if (showSource) {
      seededHtml.current = null;
      return;
    }
    const el = contentRef.current;
    if (el && seededHtml.current !== _initialHtml) {
      el.innerHTML = _initialHtml;
      normalizeTokens(el);
      seededHtml.current = _initialHtml;
    }
  }, [contentRef, _initialHtml, showSource]);

  const extClasses = useMemo(
    () => extensionEditorClasses(extensions),
    [extensions],
  );

  if (showSource) {
    // Raw-source view — a syntax-highlighted code surface (HTML highlighted;
    // markdown/plain un-highlighted), built on the shared fancy-file-commons
    // primitives. It's a DIRECT child of the flex-column editor root (no
    // wrapper — a nested flex box collapses the fill), so `flex-auto` makes it
    // fill the editor body when height-constrained and grow with content
    // (≥ minHeight) when not. `maxHeight` caps + scrolls.
    return (
      <CodeView
        value={_sourceValue}
        onChange={_onSourceInput}
        language={outputFormat === "html" ? "html" : "plaintext"}
        placeholder={placeholder}
        maxHeight={maxHeight}
        className={cn("min-h-0 flex-auto", sourceClassName)}
      />
    );
  }

  return (
    <div
      ref={contentRef}
      contentEditable
      suppressContentEditableWarning
      data-react-fancy-editor-content=""
      data-placeholder={placeholder}
      onInput={_onInput}
      onKeyDown={(e) => {
        const el = contentRef.current;
        if (!el || e.defaultPrevented) return;
        // WebKit would split a code block in two on Enter; keep it one block.
        if (e.key === "Enter" && !e.nativeEvent.isComposing && cursorInPre(el)) {
          if (document.execCommand?.("insertLineBreak")) e.preventDefault();
          return;
        }
        const handled = handleTokenKey(el, e.key);
        if (!handled) return;
        e.preventDefault();
        if (handled === "changed") _onInput();
      }}
      style={{
        lineHeight: lineSpacing,
        maxHeight: maxHeight ? `${maxHeight}px` : undefined,
      }}
      className={cn(
        "min-h-[120px] flex-auto overflow-y-auto px-4 py-3 text-sm outline-none",
        "focus:outline-none",
        // Lab run 651: the editing surface is the Tab stop and showed no focus.
        "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--fancy-focus,var(--color-blue-500))] dark:focus-visible:ring-[color:var(--fancy-focus-dark,var(--color-blue-400))]",
        proseClasses,
        extClasses,
        TOKEN_SURFACE_CLASSES,
        "empty:before:content-[attr(data-placeholder)] empty:before:text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:empty:before:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] empty:before:pointer-events-none",
        className,
      )}
    />
  );
}

EditorContent.displayName = "EditorContent";
