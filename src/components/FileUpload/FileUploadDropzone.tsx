import { useCallback, useId, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "../../utils/cn";
import { useFileUpload } from "./FileUpload.context";
import type { FileUploadDropzoneProps } from "./FileUpload.types";

/** Accessible name of the browse trigger when the zone has custom children. */
const DEFAULT_BROWSE_LABEL = "Browse files";

/** The default zone copy; it doubles as the trigger's accessible name. */
const DEFAULT_COPY = "Drop files here or click to browse";

/*
 * Keyboard access (after 5.59.0). Until then the zone was a clickable div around a
 * display:none input: no tab stop, no role, no key handler, so a keyboard or
 * switch user could not open the picker at all.
 *
 * The trigger is a REAL <button type="button">, not a div with role="button":
 * focus, Enter and Space (Space on keyup, cancelled by moving off) then come
 * from the platform instead of a key handler that has to get those right.
 *
 *  - Default content: the button wraps the icon and the copy, so the visible
 *    text IS its accessible name and the look is unchanged.
 *  - Custom children: they may contain their own interactive content, which a
 *    button must not wrap, so the button is visually hidden beside them and the
 *    ZONE draws the focus ring (has-focus-visible) — the focus indicator is
 *    never invisible.
 *
 * A click anywhere on the zone still opens the picker, as before; a click on
 * the button bubbles to the zone and is handled there once.
 */
export function FileUploadDropzone({
  children,
  className,
  browseLabel,
}: FileUploadDropzoneProps) {
  const { addFiles, disabled, accept, multiple } = useFileUpload();
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const custom = children !== undefined && children !== null;
  const inputLabel = browseLabel ?? (custom ? DEFAULT_BROWSE_LABEL : DEFAULT_COPY);

  /*
   * The hint (and the icon above it) read the host's text tokens. They were
   * bare zinc until 6.11.1, so an app that mapped `--fancy-text-muted` themed
   * every component but this one: on a #0A2347 surface the hint was 3.23:1.
   *
   * Drag-over steps up to `subtle`: the drag fill (blue-50) is darker than the
   * page, and muted on it is 4.44:1, under AA. Subtle is 7.09:1 there.
   */
  const hintColour = dragOver
    ? "text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]"
    : "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]";

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (disabled) return;
      addFiles(e.dataTransfer.files);
    },
    [addFiles, disabled],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => setDragOver(false), []);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (disabled) return;
      // The input's own click bubbles back up here; re-entering would ask for a
      // second picker.
      if (e.target === inputRef.current) return;
      inputRef.current?.click();
    },
    [disabled],
  );

  return (
    <div
      data-react-fancy-file-upload-dropzone=""
      data-drag-over={dragOver ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      aria-disabled={disabled || undefined}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={handleClick}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-[color,background-color,border-color,box-shadow]",
        // Full opacity on purpose: a translucent 2px ring over a dashed border
        // falls under WCAG 2.2's 3:1 for a focus indicator. The offset gap is
        // painted with the surface token so it matches the page in dark mode.
        "has-focus-visible:ring-2 has-focus-visible:ring-offset-2 has-focus-visible:ring-[color:var(--fancy-focus,var(--color-blue-500))] has-focus-visible:ring-offset-[color:var(--fancy-surface,var(--color-white))] dark:has-focus-visible:ring-[color:var(--fancy-focus-dark,var(--color-blue-400))] dark:has-focus-visible:ring-offset-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
        dragOver
          ? "border-[color:var(--fancy-p-info-400,var(--color-blue-400))] bg-[color:var(--fancy-p-info-50,var(--color-blue-50))] dark:border-[color:var(--fancy-p-info-500,var(--color-blue-500))] dark:bg-[color:var(--fancy-p-info-950,var(--color-blue-950))]"
          : // The hover is a step past the resting zinc-500 (6.15.0): the old
            // zinc-400 / zinc-500 hover would now lighten, or not move.
            "border-[color:var(--fancy-border-strong,var(--color-zinc-500))] hover:border-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))] dark:border-[color:var(--fancy-border-strong-dark,var(--color-zinc-500))] dark:hover:border-[color:var(--fancy-p-neutral-400,var(--color-zinc-400))]",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        className="hidden"
        tabIndex={-1}
        aria-label={inputLabel}
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);

          // Reset, or choosing the SAME file again fires no `change` event at
          // all and the gesture is simply dead — "remove it, then re-add it"
          // and "retry the import that just failed" both stop working. The
          // component never sees those files to reject them; it is not asked.
          e.target.value = "";
        }}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
      />
      {custom ? (
        <>
          {children}
          <button
            type="button"
            data-react-fancy-file-upload-browse=""
            aria-controls={inputId}
            disabled={disabled}
            className="sr-only"
          >
            {browseLabel ?? DEFAULT_BROWSE_LABEL}
          </button>
        </>
      ) : (
        <button
          type="button"
          data-react-fancy-file-upload-browse=""
          aria-controls={inputId}
          aria-label={browseLabel}
          disabled={disabled}
          className="flex cursor-pointer flex-col items-center rounded-md outline-none disabled:cursor-not-allowed"
        >
          <Upload size={32} strokeWidth={1.5} aria-hidden="true" className={cn("mb-2", hintColour)} />
          <span className={cn("text-sm", hintColour)}>{DEFAULT_COPY}</span>
        </button>
      )}
    </div>
  );
}

FileUploadDropzone.displayName = "FileUploadDropzone";
