import { useState, type ReactNode } from "react";
import { cn } from "../../utils/cn";
import { Popover } from "../Popover";
import { ImagePill } from "../ImagePill";
import { fillLabel } from "../../utils/label-template";
import {
  DEFAULT_PASTE_PILL_LABELS,
  type ComposerPasteClassNames,
  type ComposerPastePreview,
  type PastePillLabels,
} from "./PastePills.types";

/**
 * Thousands separators, written out rather than left to `toLocaleString()`.
 *
 * The number exists so someone can size the paste at a glance, and `2,036` sizes
 * faster than `2036`. It is not left to the runtime locale because the label beside
 * it ("Pasted text") is not localised either, so a locale-formatted number next to
 * an English noun would be half a translation.
 */
export function withSeparators(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** First and last N characters, middle elided. The ends say WHICH paste this is. */
export function endsOf(text: string, chars: number): string {
  if (text.length <= chars * 2) return text;

  return `${text.slice(0, chars)} … ${text.slice(-chars)}`;
}

/** The most a text pill's label shows, counted in code points, ellipsis included. */
export const TEXT_PILL_LABEL_MAX = 80;

/**
 * A host-supplied text pill label as it may be drawn: one line of plain text.
 *
 * Whitespace, C0/C1 control characters and U+FFFC (the pill marker character)
 * each become a space, runs collapse to one, the ends are trimmed, and anything
 * past `TEXT_PILL_LABEL_MAX` is cut with an ellipsis, so a label cannot reflow the
 * message, smuggle a marker, or swallow the composer. It is rendered as a React
 * text node, never as HTML. `null` when there is nothing left to show, which
 * means the generic `Pasted text · N characters` is drawn instead.
 *
 * Checked by code point rather than with a regex so the source carries no
 * escape sequences (see the envelope rule on escapes).
 */
export function textPillLabel(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let out = "";
  let pendingSpace = false;
  for (const ch of raw) {
    const c = ch.codePointAt(0)!;
    const blank = c < 0x20 || (c >= 0x7f && c <= 0x9f) || c === 0xfffc || ch.trim() === "";
    if (blank) {
      pendingSpace = out.length > 0;
      continue;
    }
    if (pendingSpace) out += " ";
    pendingSpace = false;
    out += ch;
  }
  if (out === "") return null;
  const points = Array.from(out);
  return points.length > TEXT_PILL_LABEL_MAX
    ? `${points.slice(0, TEXT_PILL_LABEL_MAX - 1).join("").trimEnd()}…`
    : out;
}

const PILL_BASE =
  "inline-flex select-none items-center rounded-md px-2 py-0.5 text-xs leading-5 transition-colors";
const TEXT_PILL =
  "cursor-pointer bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] text-[color:var(--fancy-text-soft,var(--color-zinc-700))] hover:bg-[color:var(--fancy-p-neutral-200,var(--color-zinc-200))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:text-[color:var(--fancy-p-neutral-200,var(--color-zinc-200))] dark:hover:bg-[color:var(--fancy-p-neutral-700,var(--color-zinc-700))]";
/** Merged onto the Popover panel's own defaults: tighter padding for a preview. */
const PREVIEW_BASE = "max-w-xs whitespace-pre-wrap break-all p-2 text-xs";

interface InlinePillProps {
  preview: ComposerPastePreview;
  previewChars: number;
  renderPastePreview?: (preview: ComposerPastePreview) => ReactNode;
  classNames?: ComposerPasteClassNames;
  disabled: boolean;
  onExpand: (id: string) => void;
  labels?: PastePillLabels;
}

/**
 * One pill inside the message, portalled by `Composer` into a placeholder the
 * editor made. Internal — its own file so its props are not read as `Composer`'s.
 *
 * The preview is a hover `Popover` (portalled, so the scrolling input cannot clip
 * it), and it opens on FOCUS too, so a keyboard user reaches the same preview. It
 * was a `Tooltip` until 5.51.0; a tooltip is for a short label, not an image.
 */
export function InlinePill({
  preview,
  previewChars,
  renderPastePreview,
  classNames,
  disabled,
  onExpand,
  labels,
}: InlinePillProps) {
  const words = { ...DEFAULT_PASTE_PILL_LABELS, ...labels };
  const [open, setOpen] = useState(false);

  // An image pill IS the exported ImagePill, so a thread showing a sent image
  // draws exactly the pill the composer drew. The composer's handles ride along.
  if (preview.kind === "image") {
    const imageId = preview.image.id;
    return (
      <ImagePill
        data-react-fancy-composer-image-pill={imageId}
        label={preview.image.label}
        file={preview.image.file}
        preview={renderPastePreview?.(preview) ?? undefined}
        previewProps={{ "data-react-fancy-composer-paste-pill-preview": imageId }}
        className={cn(classNames?.pill, classNames?.imagePill)}
        previewClassName={classNames?.preview}
        labels={{ loading: labels?.imagePreviewLoading, error: labels?.imagePreviewError }}
      />
    );
  }

  const id = preview.paste.id;
  const content = (
    <span data-react-fancy-composer-paste-pill-preview={id}>
      {renderPastePreview?.(preview) ?? endsOf(preview.paste.text, previewChars)}
    </span>
  );
  const focusOpen = {
    onFocus: () => setOpen(true),
    onBlur: () => setOpen(false),
  };

  const textLabel = textPillLabel(preview.paste.label);
  const count = withSeparators(preview.paste.text.length);

  const pill = (
    <button
      type="button"
      data-react-fancy-composer-paste-pill={id}
      onClick={() => onExpand(id)}
      disabled={disabled}
      aria-label={
        textLabel === null
          ? fillLabel(words.insertPaste, { count })
          : fillLabel(words.insertNamedPaste, { count, label: textLabel })
      }
      {...focusOpen}
      className={cn(PILL_BASE, TEXT_PILL, classNames?.pill, classNames?.textPill)}
    >
      {textLabel ?? fillLabel(words.pastedText, { count })}
    </button>
  );

  return (
    <Popover hover open={open} onOpenChange={setOpen} placement="top">
      <Popover.Trigger>{pill}</Popover.Trigger>
      <Popover.Content className={cn(PREVIEW_BASE, classNames?.preview)}>
        {content}
      </Popover.Content>
    </Popover>
  );
}
