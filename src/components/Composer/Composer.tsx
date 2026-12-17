import { forwardRef, useCallback, useMemo, useRef } from "react";
import { cn } from "../../utils/cn";
import { isImeComposing } from "../../utils/ime";
import { visuallyHidden } from "../../utils/visually-hidden";
import { fillLabel } from "../../utils/label-template";
import { useAcknowledgedSubmit } from "../../hooks/use-acknowledged-submit";
import { useControllableState } from "../../hooks/use-controllable-state";
import {
  endsOf,
  InlinePasteEditor,
  DEFAULT_PASTE_PILL_LABELS,
  PastedFilesInput,
  useInlinePaste,
  withSeparators,
  type HeldImage,
  type HeldPaste,
  type InlinePasteEditorHandle,
} from "../PastePills";
import type { ComposerProps } from "./Composer.types";

/** Characters of a held paste shown at each end of the hover preview, unless `previewChars` says otherwise. */
const PREVIEW_CHARS = 20;

export const Composer = forwardRef<HTMLDivElement, ComposerProps>(
  function Composer(
    {
      value: controlledValue,
      defaultValue = "",
      onChange,
      onSubmit,
      onSubmitError,
      placeholder: placeholderProp,
      labels,
      actions,
      disabled = false,
      sendDisabled = false,
      name,
      inputId,
      className,
      pasteThreshold,
      pastePlacement = "above",
      pasteImages = false,
      previewChars = PREVIEW_CHARS,
      renderPastePreview,
      classNames,
      heldPastes: controlledHeldPastes,
      onHeldPastesChange,
      heldImages: controlledHeldImages,
      onHeldImagesChange,
      pasteFilesName,
    },
    ref,
  ) {
    const inline = pastePlacement === "inline";
    const placeholder = placeholderProp ?? labels?.placeholder ?? "Type a message...";
    const pillWords = { ...DEFAULT_PASTE_PILL_LABELS, ...labels };
    const sendText = labels?.send ?? "Send";
    const [value, setValue] = useControllableState(
      controlledValue,
      defaultValue,
      onChange,
    );
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const editorRef = useRef<InlinePasteEditorHandle>(null);
    /*
     * The holding logic lives in `usePastePills`, wrapped by `useInlinePaste` for
     * the inline placement — which `PromptInput` shares, so the two components
     * cannot disagree about what a pill means. The rule that must not drift is
     * the one below: a send with pills still closed carries the text.
     */
    const paste = useInlinePaste({
      pasteThreshold,
      pasteImages,
      previewChars,
      renderPastePreview,
      classNames,
      disabled,
      heldPastes: controlledHeldPastes,
      onHeldPastesChange,
      heldImages: controlledHeldImages,
      onHeldImagesChange,
      editorRef,
      labels,
    });
    const pills = paste.pills;
    const heldPastes = paste.heldPastes;
    const pastedFiles = useMemo(
      () => (inline && pasteImages ? paste.imagesIn(value).map((i) => i.file) : []),
      [inline, pasteImages, paste, value],
    );

    const handlePaste = useCallback(
      (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        // Composable by design, so this reads as a question rather than a handover.
        // Nothing else here wants the paste, so the answer is simply ignored.
        pills.handlePaste(e);
      },
      [pills],
    );

    const handleInlineChange = useCallback(
      (next: string) => {
        setValue(next);
        paste.prune(next);
      },
      [setValue, paste],
    );

    /** Everything the person believes they are sending, in the order they built it. */
    const composeOutgoing = useCallback(() => {
      if (inline) return paste.expand(value);

      return [value, ...heldPastes.map((p) => p.text)].filter(Boolean).join("\n\n");
    }, [inline, value, heldPastes, paste]);

    const hasContent = value.trim().length > 0 || (!inline && heldPastes.length > 0);

    const focusInput = useCallback(() => {
      if (inline) editorRef.current?.focus();
      else textareaRef.current?.focus();
    }, [inline]);

    const ack = useAcknowledgedSubmit(onSubmitError, labels);
    const submitting = ack.status === "submitting";

    /*
     * The draft's REVISION: bumped by every render in which the text, a held
     * paste or a held image differs from the last one seen — the person typing
     * or pasting, or a host moving a controlled `value` / `heldPastes` /
     * `heldImages`. An acknowledged send clears only if the revision is still
     * the one it sent. Comparing content instead (5.70.0) threw away newer
     * drafts that happened to compare equal: an edit typed and undone, a pill
     * whose text the host changed under the same id.
     */
    const heldImages = paste.heldImages;
    const revisionRef = useRef(0);
    const seenRef = useRef({ value, heldPastes, heldImages });
    const seen = seenRef.current;
    if (seen.value !== value || seen.heldPastes !== heldPastes || seen.heldImages !== heldImages) {
      if (
        seen.value !== value ||
        !samePastes(seen.heldPastes, heldPastes) ||
        !sameImages(seen.heldImages, heldImages)
      ) {
        revisionRef.current += 1;
      }
      seenRef.current = { value, heldPastes, heldImages };
    }

    const handleSubmit = useCallback(() => {
      if (!hasContent || disabled || sendDisabled || ack.busy()) return;

      /*
       * THE DANGEROUS STATE, and the reason this feature needed a spec rather than
       * a guess. A pill reads as "your paste is attached" — so a send that drops it
       * means asking a question about a document without the document, and nobody
       * can tell: the sender believes it went, the receiver sees a question about
       * nothing.
       *
       * Above the input, held pastes go out in arrival order after what was typed,
       * because people type the question BEFORE pasting the thing it is about.
       * Inline, every pill goes out exactly where it sits.
       */
      const images = inline ? paste.imagesIn(value) : [];

      const result = onSubmit?.(composeOutgoing(), { images });
      const sent = revisionRef.current;
      ack.track(result, () => {
        /*
         * A void `onSubmit` reaches here synchronously, so `sent` is still the
         * current revision and this clears exactly as it always has. An async one
         * reaches here when it resolves: if anything changed the message while it
         * was in flight, that message is newer than the send, even if it reads the
         * same, and throwing it away is the one outcome nobody can undo. So only
         * the revision that was sent is cleared.
         */
        if (revisionRef.current !== sent) return;
        setValue("");
        paste.clear();
      });
      // Focus goes back to the text at once, as before: it stays editable while
      // a send is in flight, and the send button the person may have clicked is
      // about to be disabled.
      focusInput();
    }, [hasContent, disabled, sendDisabled, ack, value, inline, paste, onSubmit, composeOutgoing, setValue, focusInput]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      // Enter that confirms an IME composition finishes a word; it is not a send.
      if (e.key === "Enter" && !e.shiftKey && !isImeComposing(e)) {
        e.preventDefault();
        handleSubmit();
      }
    };

    /** Above the input: click a pill to dump it in, APPENDED to what is already typed. */
    const insertPaste = useCallback(
      (held: HeldPaste) => {
        // `expand` removes it and hands back the text; inserting is this
        // component's job because the hook owns no DOM.
        const text = pills.expand(held.id);

        if (text === undefined) return;

        setValue((current) => (current ? `${current}\n\n${text}` : text));
        textareaRef.current?.focus();
      },
      [pills, setValue],
    );

    return (
      <div
        data-react-fancy-composer=""
        // Absent while idle; "submitting" while an onSubmit Promise is pending;
        // "error" after one was refused, until the next send.
        data-submit-state={ack.status === "idle" ? undefined : ack.status}
        ref={ref}
        className={cn(
          // The container is the text field's only boundary, so it is a
          // control outline (6.15.0, WCAG 1.4.11).
          "rounded-xl border border-[color:var(--fancy-border-strong,var(--color-zinc-500))] bg-[color:var(--fancy-surface,var(--color-white))] dark:border-[color:var(--fancy-border-strong-dark,var(--color-zinc-500))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
          disabled && "opacity-50",
          className,
        )}
      >
        {!inline && heldPastes.length > 0 && (
          <div
            data-react-fancy-composer-paste-pills=""
            className="flex flex-wrap gap-1.5 px-3 pt-3"
          >
            {heldPastes.map((paste) => (
              // `group` + `group-hover` rather than hover state: the preview is
              // presentation, and a useState for it would be one more thing an
              // agent could desynchronise.
              <span key={paste.id} className="group relative inline-flex">
                <button
                  type="button"
                  data-react-fancy-composer-paste-pill={paste.id}
                  onClick={() => insertPaste(paste)}
                  disabled={disabled}
                  // No `title`. A native tooltip plus the hover preview below
                  // renders TWO tooltips on the same hover, at different delays.
                  // The label says what clicking does; the preview says what the
                  // text is, and it is linked rather than merely adjacent so a
                  // screen reader reaches it too.
                  aria-label={fillLabel(pillWords.insertPaste, { count: withSeparators(paste.text.length) })}
                  aria-describedby={`${paste.id}-preview`}
                  // `pr-7` leaves room for the absolutely-positioned × that sits
                  // over this button's right edge. With a smaller right padding the
                  // × lands on top of the label.
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-p-neutral-50,var(--color-zinc-50))] py-1 ps-2.5 pe-7 text-xs text-[color:var(--fancy-text-soft,var(--color-zinc-700))] transition-colors hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:text-[color:var(--fancy-p-neutral-200,var(--color-zinc-200))] dark:hover:bg-[color:var(--fancy-p-neutral-700,var(--color-zinc-700))]",
                    classNames?.pill,
                    classNames?.textPill,
                  )}
                >
                  <span>
                    {fillLabel(pillWords.pastedText, { count: withSeparators(paste.text.length) })}
                  </span>
                </button>

                <button
                  type="button"
                  data-react-fancy-composer-paste-pill-remove={paste.id}
                  onClick={() => pills.remove(paste.id)}
                  disabled={disabled}
                  aria-label={pillWords.discardPaste}
                  className={cn(
                    "absolute end-1 top-1/2 -translate-y-1/2 rounded-full px-1 text-xs text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] transition-colors hover:text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:hover:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]",
                    classNames?.remove,
                  )}
                >
                  ×
                </button>

                <span
                  id={`${paste.id}-preview`}
                  data-react-fancy-composer-paste-pill-preview={paste.id}
                  role="tooltip"
                  className={cn(
                    "pointer-events-none absolute bottom-full start-0 z-10 mb-1 hidden max-w-xs whitespace-pre-wrap break-all rounded-md bg-[color:var(--fancy-p-neutral-900,var(--color-zinc-900))] px-2 py-1 text-xs text-white group-hover:block dark:bg-[color:var(--fancy-p-neutral-100,var(--color-zinc-100))] dark:text-[color:var(--fancy-p-neutral-900,var(--color-zinc-900))]",
                    classNames?.preview,
                  )}
                >
                  {renderPastePreview?.({ kind: "text", paste }) ??
                    endsOf(paste.text, previewChars)}
                </span>
              </span>
            ))}
          </div>
        )}

        {inline ? (
          <>
            <InlinePasteEditor
              ref={editorRef}
              value={value}
              known={paste.known}
              onChange={handleInlineChange}
              onSubmit={handleSubmit}
              onPaste={paste.decidePaste}
              onHostsChange={paste.onHostsChange}
              placeholder={placeholder}
              disabled={disabled}
              id={inputId}
              className={classNames?.input}
            />
            {paste.portals}
            {/* A contenteditable is no form field, so `name` rides on a hidden
                one carrying what a send would carry: the expanded text. */}
            {name && <input type="hidden" name={name} value={composeOutgoing()} />}
            {pasteImages && pasteFilesName && (
              <PastedFilesInput name={pasteFilesName} files={pastedFiles} />
            )}
          </>
        ) : (
          <textarea
            ref={textareaRef}
            // Its own handle, NOT the inline editor's `data-react-fancy-composer-input`:
            // that one already means "the contenteditable is on", and a host that
            // tests for it to pick a write path must not be handed a textarea.
            data-react-fancy-composer-textarea=""
            id={inputId}
            name={name}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={placeholder}
            disabled={disabled}
            rows={3}
            className={cn(
              "w-full resize-none bg-transparent px-4 pt-3 text-sm outline-none placeholder:text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:placeholder:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]",
              classNames?.input,
            )}
          />
        )}
        <div className="relative flex items-center justify-between border-t border-[color:var(--fancy-p-neutral-100,var(--color-zinc-100))] px-3 py-2 dark:border-[color:var(--fancy-p-neutral-800,var(--color-zinc-800))]">
          <div className="flex items-center gap-1">{actions}</div>
          {ack.status === "error" && (
            // Mounted with its text, as `role="alert"` is announced on insertion.
            <div
              role="alert"
              data-react-fancy-composer-error=""
              className="sr-only"
              style={visuallyHidden}
            >
              {ack.message}
            </div>
          )}
          <button
            type="button"
            data-react-fancy-composer-send=""
            onClick={handleSubmit}
            disabled={disabled || sendDisabled || submitting || !hasContent}
            aria-busy={submitting || undefined}
            aria-label={labels?.sendAriaLabel}
            className="rounded-lg bg-[color:var(--fancy-p-neutral-900,var(--color-zinc-900))] px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[color:var(--fancy-p-neutral-800,var(--color-zinc-800))] disabled:opacity-50 dark:bg-white dark:text-[color:var(--fancy-p-neutral-900,var(--color-zinc-900))] dark:hover:bg-[color:var(--fancy-p-neutral-100,var(--color-zinc-100))]"
          >
            {submitting ? (labels?.sending ?? sendText) : sendText}
          </button>
        </div>
      </div>
    );
  },
);

Composer.displayName = "Composer";

/** Same pills, same content: a host echoing a copy of what it was told is not a new revision. */
function samePastes(a: HeldPaste[], b: HeldPaste[]): boolean {
  return (
    a.length === b.length &&
    a.every((p, i) => p.id === b[i]!.id && p.text === b[i]!.text && p.label === b[i]!.label)
  );
}

function sameImages(a: HeldImage[], b: HeldImage[]): boolean {
  return (
    a.length === b.length &&
    a.every((img, i) => img.id === b[i]!.id && img.label === b[i]!.label && img.file === b[i]!.file)
  );
}
