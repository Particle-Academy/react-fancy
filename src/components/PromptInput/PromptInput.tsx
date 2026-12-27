import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../../utils/cn";
import { isImeComposing } from "../../utils/ime";
import { bindListboxControl, useListboxName } from "../../hooks/use-listbox-name";
import { visuallyHidden } from "../../utils/visually-hidden";
import { fillLabel } from "../../utils/label-template";
import {
  useAcknowledgedSubmit,
  type SubmitResult,
} from "../../hooks/use-acknowledged-submit";
import { Button } from "../Button";
import { Icon } from "../Icon";
import { Tooltip } from "../Tooltip";
import {
  InlinePasteEditor,
  PastedFilesInput,
  useInlinePaste,
  type ComposerPasteClassNames,
  type ComposerPastePreview,
  type InlinePasteEditorHandle,
  type HeldImage,
  type HeldPaste,
} from "../PastePills";
import {
  EMPTY_DRAFT,
  clonePromptDraft,
  promptDraftFiles,
  readPromptDraft,
  type PromptDraft,
  type PromptDraftFile,
  type PromptDraftPill,
  type PromptInputHandle,
  type PromptSetDraftOptions,
  type PromptFocusOptions,
} from "./prompt-draft";

export {
  promptDataUrlToFile,
  promptFileToDataUrl,
} from "./prompt-draft";
export type { SubmitRejection, SubmitResult } from "../../hooks/use-acknowledged-submit";
export type {
  PromptDraft,
  PromptDraftFile,
  PromptDraftPill,
  PromptInputHandle,
  PromptSetDraftOptions,
  PromptFocusOptions,
} from "./prompt-draft";
import { isSubmitKey, parseSubmitKey, submitKeyCaps, submitKeyShortcuts } from "./submit-key";
import {
  browserPlatformHints,
  detectPlatform,
  modifierKeyLabel,
  type FancyPlatform,
} from "../../utils/platform";

/**
 * PromptInput — the chat composer every AI app rebuilds. Auto-growing
 * multi-line input with:
 *
 *   • slash-command picker (`/` triggers a filtered command palette,
 *     ↑/↓ navigate, Enter inserts)
 *   • mention picker (`@` triggers, filtered against `mentions`)
 *   • drop-to-attach (drag files anywhere on the surface), paste-to-attach
 *     (a pasted screenshot becomes an attachment) + chip bar
 *   • submit on ⌘/Ctrl+Enter (plain Enter inserts a newline)
 *   • live token-budget meter (green → amber → red as headroom drops)
 *
 * Wire it up:
 *
 *   <PromptInput
 *     budgetTokens={32000}
 *     commands={[{ name: "/rewrite", hint: "rewrite the selection" }]}
 *     mentions={[{ id: "ada", name: "Ada", kind: "person" }]}
 *     onSubmit={(text, attachments) => sendToAgent(text, attachments)}
 *   />
 */
export type PromptCmd = { name: string; hint: string };
export type PromptMention = {
  id: string;
  name: string;
  kind: "agent" | "file" | "person" | string;
};
/** One row in an app-defined picker. */
export type PromptTriggerItem = { id: string; label: string; description?: string };
/**
 * An app-defined picker beyond `/` and `@`: a character, a (possibly async)
 * source, and the text a chosen item serialises to.
 */
export type PromptTrigger = {
  /** ONE character that opens the picker. A trigger for `@` or `/` replaces the built-in one. */
  char: string;
  /** The picker's accessible name and header. Defaults to the character. */
  label?: string;
  /** Items for the typed query. May be async; an answer for an older query is dropped. */
  search: (query: string) => PromptTriggerItem[] | Promise<PromptTriggerItem[]>;
  /** The text inserted for a chosen item (a space follows). Default: the character and the item id. */
  serialize?: (item: PromptTriggerItem) => string;
  /** Open only at the start of the input or after white space. Default true. */
  wordStart?: boolean;
};
export type PromptAttachment = {
  id: string;
  name: string;
  bytes: number;
  /**
   * The file the user actually attached.
   *
   * Optional because an attachment restored from a server has no File — but for
   * anything the user dropped or picked it is always present. Without it a host
   * can render a chip and nothing else: no POST, no FormData, no send-to-model.
   */
  file?: File;
  /** MIME type. Hosts branch on this to decide whether a file can be sent as-is. */
  type?: string;
  /**
   * The host's handle for the stored bytes, from `persistAttachment`. On an
   * attachment restored from a draft WITHOUT a File, this is how the host finds
   * the bytes to send.
   */
  ref?: string;
};

/**
 * Which key combination sends (CC-fancy-0022).
 *
 * - `"mod+enter"` (default, unchanged): Ctrl/⌘+Enter sends; plain Enter is a newline.
 * - `"enter"`: Enter sends; Shift+Enter is a newline. The chat-box convention.
 * - Any other HotkeyCapture string (`"ctrl+shift+enter"`, `"alt+s"`, `"f13"`):
 *   exactly that combination sends, and every Enter that is not it breaks the
 *   line. `mod` in it is the platform modifier (`"mod+k"`: ⌘+K or Ctrl+K).
 */
export type PromptSubmitKey = "enter" | "mod+enter" | (string & {});

/** Words PromptInput shows or announces about sending, for translation. */
export interface PromptInputLabels {
  /** Text of the label send button. @default "send" */
  send?: string;
  /** Tooltip of the icon send button. `{shortcut}` is the shortcut text. @default "Send · {shortcut}" */
  sendTooltip?: string;
  /** Accessible name of the icon send button. `{shortcut}` is the shortcut text. @default "Send ({shortcut})" */
  sendAriaLabel?: string;
  /**
   * The shortcut text itself, replacing the derived one (`"Ctrl+Enter"`,
   * `"⌘+Enter"`, `"Enter"`). Used in the tooltip, the accessible name, and the
   * hint (as one keycap), so any recorded combination can be named in words.
   */
  shortcut?: string;
  /** Name of the Enter key in the hint and the derived shortcut. @default "Enter" */
  enterKey?: string;
  /**
   * Key cap names, by modifier (`ctrl`, `alt`, `shift`, `meta`) or by normalised
   * key (`"enter"`, `"space"`, `"k"`), merged over the kit's platform-aware
   * defaults (`⌘` and Option on Apple). Wins over `enterKey`.
   */
  keys?: Partial<Record<string, string>>;
  /** Words after the keycaps in the inline hint. @default "to send" */
  hint?: string;
  /** Accessible name (and tooltip) of the Stop control shown while `running`. @default "Stop" */
  stop?: string;
}

/**
 * `...rest` reaches the root surface, so a consumer or a bridge can tag the
 * composer with its own `data-*` handle. The component named every prop it
 * used and had no rest spread, which means a `data-handle` put on it was
 * DROPPED — silently, since React discards unknown props and the component
 * still renders perfectly. That is issue #22 all over again, and the contract
 * calls it out: "Each interactive element has a stable identity. Agents never
 * guess DOM."
 */
export interface PromptInputProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    "onSubmit" | "className" | "onChange" | "defaultValue"
  > {
  /** Extra classes on the root surface. MERGED, never replaced. */
  className?: string;
  /**
   * The text, controlled. With paste pills on it carries a marker per pill
   * (`pasteMarker(id)`), exactly as `Composer`'s `value` does. Pills and
   * attachments stay internal; use `draft` to control those too.
   */
  value?: string;
  /** The starting text, uncontrolled. Ignored when `value` or `draft` is given. */
  defaultValue?: string;
  /**
   * Called with the new text when the PERSON edits it, and with `""` after a
   * send. Not called by `setDraft` or a prop change: the host made those.
   */
  onChange?: (value: string) => void;
  /**
   * The whole draft, controlled: text, paste pills and attachments, as JSON.
   * Wins over `value`. Pair with `onDraftChange`.
   */
  draft?: PromptDraft;
  /** The starting draft, uncontrolled. Wins over `defaultValue`. */
  defaultDraft?: PromptDraft;
  /**
   * Called with the whole draft whenever the person changes any part of it —
   * typing, a paste, an attach, a removal, a send (which empties it) — and when
   * `persistAttachment` resolves a `ref`. Not called by `setDraft`.
   */
  onDraftChange?: (draft: PromptDraft) => void;
  /**
   * Keep an attached file somewhere and return a handle for it (a storage key, an
   * upload URL — or a `data:` URL via `promptFileToDataUrl`). Called once per
   * attached or pasted file; the result becomes the file's `ref` in the draft.
   * May return a Promise; the draft is updated (and `onDraftChange` fires) when it
   * resolves. Omit it and a draft carries file metadata only.
   */
  persistAttachment?: (
    file: File,
    entry: PromptDraftFile,
  ) => string | undefined | Promise<string | undefined>;
  /**
   * Get a File back for a draft entry restored without one (from `setDraft`,
   * `defaultDraft` or a controlled `draft`). May return a Promise. Return
   * `undefined` when there is none: the chip or pill still shows, and the
   * attachment reaches `onSubmit` with its `ref` and no `file`.
   */
  restoreAttachment?: (
    entry: PromptDraftFile,
  ) => File | undefined | Promise<File | undefined>;
  /** Token budget for the meter. */
  budgetTokens: number;
  /** Slash-commands. Names must start with `/`. */
  commands?: PromptCmd[];
  /** @-mentions. */
  mentions?: PromptMention[];
  /**
   * App-defined pickers: one per character, each with its own (possibly async)
   * source and serialiser. A trigger for `@` or `/` takes that character over
   * from `mentions` / `commands`. Without it nothing changes.
   */
  triggers?: PromptTrigger[];
  /**
   * Show the send-key hint ("Ctrl + Enter to send", "⌘ + Enter" on a Mac) in
   * the action row, left of Send. Drawn for the icon send button too. `false`
   * opts out. @default true
   */
  showHint?: boolean;
  /**
   * Which modifier the hint and the default placeholder NAME. Omit it and the
   * component reads the platform after mount, which is the right answer for an
   * ordinary web app.
   *
   * Pass it when the host knows better than `navigator` does — an Electron
   * renderer forwarding `process.platform`, a remote session where the
   * keyboard is not the one running the browser, or a test that needs the
   * branch it is not sitting on. The pressed keys are unaffected either way:
   * submit is `⌘/Ctrl+Enter` on every platform, so this only decides which
   * true key gets named.
   */
  platform?: FancyPlatform;
  /**
   * Which combination sends and which inserts a newline. `"mod+enter"`
   * (default): Ctrl/⌘+Enter sends, Enter is a newline. `"enter"`: Enter sends,
   * Shift+Enter is a newline. Or any HotkeyCapture string, recorded by the
   * person: exactly that combination sends. The hint, the default placeholder,
   * and the icon send button's tooltip, name and `aria-keyshortcuts` all
   * follow it.
   */
  submitKey?: PromptSubmitKey;
  /**
   * Rendered in the action row immediately left of the send button: a model
   * name, a mode, a cost. It truncates with an ellipsis rather than moving or
   * squeezing Send. Handle: `data-react-fancy-prompt-input-before-send`.
   */
  beforeSend?: ReactNode;
  /** Words about sending, for translation. See {@link PromptInputLabels}. */
  labels?: PromptInputLabels;
  /**
   * Called on the submit key (see `submitKey`) or the send button.
   *
   * **Return nothing and the draft empties at once, as it always has.**
   *
   * Return a Promise to make the send acknowledged: the text, pills and
   * attachments stay, the send button is disabled and `aria-busy`, and a second
   * send is refused until it settles. The text stays editable meanwhile.
   *
   * - Resolves (to anything but `{ ok: false }`) → the draft empties in one
   *   commit, unless anything changed it while the send was in flight (the
   *   person, `setDraft`, a controlled prop), even to an identical draft; the
   *   newer draft is kept whole.
   * - Rejects, or resolves `{ ok: false, error? }` → the draft is kept,
   *   `onSubmitError` is called and the failure is announced to screen readers.
   *
   * With a controlled `value` or `draft` the reset reaches the host through
   * `onChange("")` / `onDraftChange(empty)` like any other change, and the host
   * decides whether to apply it.
   */
  onSubmit: (
    text: string,
    attachments: PromptAttachment[],
  ) => void | Promise<SubmitResult>;
  /**
   * Called when a Promise from `onSubmit` rejects (with the reason) or resolves
   * `{ ok: false }` (with its `error`, or `undefined`). The draft is kept.
   */
  onSubmitError?: (error: unknown) => void;
  /** Disables the text, attaching, dropping and the send. */
  disabled?: boolean;
  /**
   * Disables only the send: the text stays editable and attachable, and
   * ⌘/Ctrl+Enter does not send. For "the agent is still answering, but you can
   * write the next message".
   */
  sendDisabled?: boolean;
  /**
   * Form field name for the text. On the textarea itself; with inline pills on
   * (`pasteThreshold` / `pasteImages`), on a hidden input carrying the expanded
   * text, since a contenteditable is not a form field.
   */
  name?: string;
  /**
   * `id` of the text field (textarea or inline editor). `id` itself names the
   * root, as it always has. It is the one handle that does not change when inline
   * pills switch the field type. Without it the field is found by
   * `data-react-fancy-prompt-input-textarea` or, with inline pills,
   * `data-react-fancy-composer-input`.
   */
  inputId?: string;
  /**
   * Placeholder text. Defaults to a hint naming the modifier THIS platform
   * actually has, so leaving it unset is the better option — a hardcoded
   * placeholder is the other place a `⌘` ends up in front of a Windows user.
   */
  placeholder?: string;
  /** Rough estimator: chars-per-token. Defaults to 4. */
  charsPerToken?: number;
  /** Color → CSS chip mapping for mention kinds. */
  mentionColor?: Record<string, string>;
  /** Optional max textarea height in px. Defaults to 280. */
  maxHeight?: number;
  /**
   * Rendered INSIDE the rounded shell, ABOVE the attachments bar and
   * textarea. Use this slot for a drawer of tools/files/prompts/etc. so
   * the drawer and composer share one visual panel. See {@link ChatDrawer}.
   */
  aboveInput?: ReactNode;
  /**
   * Something the composer started is still working (an agent's turn). With
   * `onStop` set, the send control becomes a Stop control
   * (`data-react-fancy-prompt-input-stop`, accessible name `labels.stop`) and
   * the root carries `data-running="true"`. The send KEY still sends, so a host
   * can queue or steer a message mid-turn. Without `onStop`, nothing changes.
   */
  running?: boolean;
  /** Called when the Stop control is pressed. Needed for Stop to appear. */
  onStop?: () => void;
  /**
   * Replaces the default Stop control while `running` (it is rendered inside
   * the `data-react-fancy-prompt-input-stop` wrapper). The host wires its own
   * click; `onStop` must still be set for the slot to show.
   */
  stopSlot?: ReactNode;
  /**
   * Whose draft is showing, for ONE composer serving many threads: swap
   * `draft` and `draftKey` together. A new key drops everything that belonged
   * to the previous draft: an open `/` or `@` picker, and a send still in
   * flight (its result no longer shows or blocks the new draft, and it can no
   * longer empty it; a failure still reaches `onSubmitError`). Omit it for a
   * single-thread composer.
   */
  draftKey?: string;
  /**
   * Hold a paste of at least this many characters as a pill IN the message,
   * where it was pasted: on a line of its own, its full text put back in place
   * when clicked, and expanded where it sits when sent. Omit it and paste is
   * unchanged. Setting this (or `pasteImages`) swaps the textarea for an inline
   * editor that keeps the `/` and `@` pickers and the send key.
   */
  pasteThreshold?: number;
  /**
   * A pasted image becomes an inline `Pasted image N` pill AND reaches
   * `onSubmit`'s attachments, with its File, in message order; the text marks
   * where it sat as `[Pasted image N]`. Without it a pasted image is an
   * ordinary attachment chip, as before.
   */
  pasteImages?: boolean;
  /** Characters of a held paste shown at EACH end of its hover preview. Default 20. */
  previewChars?: number;
  /** Replace the paste pills' hover popover content. */
  renderPastePreview?: (preview: ComposerPastePreview) => ReactNode;
  /** Restyle the paste pills, their popover and the inline editor. Merged onto the defaults. */
  pasteClassNames?: ComposerPasteClassNames;
  /**
   * Submit pasted images with an enclosing `<form>`, under this field name: a
   * hidden `<input type="file" multiple>` holds the images still in the message,
   * in message order. Needs `pasteImages`. They reach `onSubmit` either way.
   */
  pasteFilesName?: string;
  /**
   * Whether files can be attached at all. Default `true`. `false` removes every
   * way in: no Attach button, no hidden file input, no drop target, no file
   * paste, and the draft's `attachments` stay empty (a restored or controlled
   * draft that carries some is shown and sent without them). For a host whose
   * backend cannot take files. `pasteImages` is its own opt-in and is unaffected.
   */
  attachments?: boolean;
  /** `"icon"`: an icon-only attach button whose tooltip says what it does. Default `"label"`. */
  attachButton?: "label" | "icon";
  /**
   * `"icon"`: a compact icon send button whose tooltip carries the shortcut —
   * replacing the inline `Ctrl + Enter to send` hint. Default `"label"`.
   */
  sendButton?: "label" | "icon";
  /**
   * Tokens already used — the caller's REAL value, e.g. an agent's context
   * usage. The meter shows this plus the estimate for the draft. Without it the
   * meter estimates the draft alone, as before.
   */
  usedTokens?: number;
  /**
   * `"always"` (default) — as before. `"near-limit"` — hidden until usage passes
   * `meterShowAt`, muted until `meterWarnAt`, warning colour past that.
   * `"hidden"` — never shown.
   */
  meter?: "always" | "near-limit" | "hidden";
  /** Fraction of `budgetTokens` at which a `"near-limit"` meter appears. Default 0.75. */
  meterShowAt?: number;
  /** Fraction of `budgetTokens` past which a `"near-limit"` meter takes the warning colour. Default 0.9. */
  meterWarnAt?: number;
}

const DEFAULT_MENTION_COLOR: Record<string, string> = {
  agent: "#a855f7",
  file: "#10b981",
  person: "#3b82f6",
};

export const PromptInput = forwardRef<PromptInputHandle, PromptInputProps>(function PromptInput({
  value: controlledValue,
  defaultValue,
  onChange,
  draft: controlledDraft,
  defaultDraft,
  onDraftChange,
  persistAttachment,
  restoreAttachment,
  budgetTokens,
  commands = [],
  mentions = [],
  triggers = [],
  showHint = true,
  platform,
  submitKey = "mod+enter",
  beforeSend,
  labels,
  onSubmit,
  onSubmitError,
  disabled = false,
  sendDisabled = false,
  name,
  inputId,
  placeholder,
  charsPerToken = 4,
  mentionColor,
  maxHeight = 280,
  aboveInput,
  running = false,
  onStop,
  stopSlot,
  draftKey,
  className,
  pasteThreshold,
  pasteImages = false,
  previewChars = 20,
  renderPastePreview,
  pasteClassNames,
  pasteFilesName,
  attachments: attachmentsEnabled = true,
  attachButton = "label",
  sendButton = "label",
  usedTokens,
  meter = "always",
  meterShowAt = 0.75,
  meterWarnAt = 0.9,
  ...rest
}: PromptInputProps, ref) {
  /** Inline pills need an editor that can hold them; a textarea cannot. */
  const inline = pasteThreshold !== undefined || pasteImages;

  /*
   * ONE model for everything a draft is — text, pills, attachments — so a draft
   * read back is never a text from one moment and a list from another. Pills used
   * to live in `useInlinePaste` and attachments in their own state, which is why
   * nothing outside could read or restore them. They are now owned here and handed
   * to `useInlinePaste` controlled.
   *
   * Files cannot be JSON, so they live beside the model in `filesRef`, keyed by the
   * model's ids. `filesVersion` re-renders when a restored File arrives; that is
   * not a draft change, so nobody is told about it.
   */
  const draftControlled = controlledDraft !== undefined;
  const [innerDraft, setInnerDraft] = useState<PromptDraft>(
    () =>
      (defaultDraft && readPromptDraft(defaultDraft, inline)) || {
        ...EMPTY_DRAFT,
        text: defaultValue ?? "",
      },
  );
  const rawDraft = draftControlled ? controlledDraft : innerDraft;
  // With attachments off, a draft that arrives carrying some (a restore, a
  // default, a controlled prop) is read without them, so they are neither shown
  // nor sent. Memoised so a controlled draft does not become a new model per render.
  const baseDraft = useMemo<PromptDraft>(
    () =>
      attachmentsEnabled || rawDraft.attachments.length === 0
        ? rawDraft
        : { ...rawDraft, attachments: [] },
    [rawDraft, attachmentsEnabled],
  );
  const model: PromptDraft =
    !draftControlled && controlledValue !== undefined && controlledValue !== baseDraft.text
      ? { ...baseDraft, text: controlledValue }
      : baseDraft;
  const modelRef = useRef(model);
  modelRef.current = model;
  const text = model.text;

  /*
   * The draft's REVISION: bumped by every change to what the draft says — the
   * person typing, pasting, attaching or removing; the host's `setDraft`; a
   * controlled `draft` / `value` prop that now says something different. NOT by
   * a `ref` arriving from `persistAttachment`, which is storage catching up,
   * not anybody changing the message.
   *
   * An acknowledged send clears only if the revision is still the one it sent.
   * Comparing CONTENT instead (5.70.0) threw away newer drafts that happened to
   * compare equal: an edit typed and undone, a host restoring the same draft, a
   * pill or attachment changed under the same id.
   */
  const revisionRef = useRef(0);
  const seenRef = useRef(model);
  if (seenRef.current !== model) {
    // A model this component did not commit itself: a controlled prop moved.
    if (!sameDraftContent(seenRef.current, model)) revisionRef.current += 1;
    seenRef.current = model;
  }

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  const persistRef = useRef(persistAttachment);
  persistRef.current = persistAttachment;

  /**
   * Apply a change to the draft. `notify` is false only for `setDraft`: a host
   * restoring a draft already knows what it set, and telling it would make every
   * restore look like the person typed — a "dirty" flag, a typing indicator, a
   * save that overwrites what was just loaded.
   */
  const commit = useCallback(
    (update: (current: PromptDraft) => PromptDraft, notify = true, revise = true) => {
      const prev = modelRef.current;
      const next = update(prev);
      if (next === prev) return;
      if (revise) revisionRef.current += 1;
      modelRef.current = next;
      seenRef.current = next;
      setInnerDraft(next);
      if (!notify) return;
      if (next.text !== prev.text) onChangeRef.current?.(next.text);
      onDraftChangeRef.current?.(next);
    },
    [],
  );

  const filesRef = useRef(new Map<string, File>());
  const placeholdersRef = useRef(new Map<string, File>());
  const requestedRef = useRef(new Set<string>());
  const [filesVersion, bumpFiles] = useReducer((n: number) => n + 1, 0);

  /**
   * Record a ref from `persistAttachment` against whichever entry has `id`. Not
   * a new revision: a send in flight that carried this file may still clear it.
   */
  const setFileRef = useCallback(
    (id: string, fileRef: string) =>
      commit(
        (m) => {
          const withRef = (f: PromptDraftFile) => (f.id === id ? { ...f, ref: fileRef } : f);
          if (!promptDraftFiles(m).some((f) => f.id === id)) return m;
          return {
            ...m,
            attachments: m.attachments.map(withRef),
            pills: m.pills.map((p) => (p.kind === "image" ? { ...p, file: withRef(p.file) } : p)),
          };
        },
        true,
        false,
      ),
    [commit],
  );

  /**
   * Hand a newly attached file to the host's store. A synchronous handle is
   * returned so it lands in the same draft as the file; an async one updates the
   * draft when it arrives. A failing store loses the handle, never the attachment.
   */
  const persist = useCallback(
    (file: File, entry: PromptDraftFile): string | undefined => {
      const store = persistRef.current;
      if (!store) return undefined;
      let out: ReturnType<typeof store>;
      try {
        out = store(file, entry);
      } catch (error) {
        console.error("PromptInput: persistAttachment threw", error);
        return undefined;
      }
      if (typeof out === "string") return out;
      if (out && typeof (out as Promise<unknown>).then === "function") {
        (out as Promise<string | undefined>).then(
          (fileRef) => {
            if (typeof fileRef === "string") setFileRef(entry.id, fileRef);
          },
          (error) => console.error("PromptInput: persistAttachment rejected", error),
        );
      }
      return undefined;
    },
    [setFileRef],
  );

  const fileMeta = (id: string, file: File): PromptDraftFile => ({
    id,
    name: file.name,
    type: file.type,
    bytes: file.size,
  });

  /** A held image needs a File to show; a restored one without its bytes gets an empty stand-in. */
  const fileFor = useCallback((entry: PromptDraftFile): File => {
    const real = filesRef.current.get(entry.id);
    if (real) return real;
    let stand = placeholdersRef.current.get(entry.id);
    if (!stand) {
      stand = new File([], entry.name, { type: entry.type });
      placeholdersRef.current.set(entry.id, stand);
    }
    return stand;
  }, []);

  const heldPastes = useMemo<HeldPaste[]>(
    () =>
      model.pills.flatMap((p) =>
        p.kind === "text"
          ? [p.label !== undefined ? { id: p.id, text: p.text, label: p.label } : { id: p.id, text: p.text }]
          : [],
      ),
    [model.pills],
  );
  const heldImages = useMemo<HeldImage[]>(
    () =>
      model.pills.flatMap((p) =>
        p.kind === "image" ? [{ id: p.id, label: p.label, file: fileFor(p.file) }] : [],
      ),
    // filesVersion: a restored File arrived, so the stand-in can be swapped out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model.pills, fileFor, filesVersion],
  );

  const onHeldPastesChange = useCallback(
    (next: HeldPaste[]) =>
      commit((m) => {
        const current = m.pills.filter((p) => p.kind === "text");
        if (
          current.length === next.length &&
          current.every(
            (p, i) =>
              p.id === next[i]!.id &&
              p.kind === "text" &&
              p.text === next[i]!.text &&
              p.label === next[i]!.label,
          )
        ) {
          return m;
        }
        return {
          ...m,
          pills: [
            ...next.map(
              (p): PromptDraftPill =>
                p.label !== undefined
                  ? { kind: "text", id: p.id, text: p.text, label: p.label }
                  : { kind: "text", id: p.id, text: p.text },
            ),
            ...m.pills.filter((p) => p.kind === "image"),
          ],
        };
      }),
    [commit],
  );

  const onHeldImagesChange = useCallback(
    (next: HeldImage[]) =>
      commit((m) => {
        const before = new Map(
          m.pills.flatMap((p) => (p.kind === "image" ? [[p.id, p] as const] : [])),
        );
        if (before.size === next.length && next.every((i) => before.has(i.id))) return m;
        const images = next.map((image): PromptDraftPill => {
          const known = before.get(image.id);
          if (known && known.kind === "image") return known;
          // A new paste: its File is real, so keep it and offer it to the host.
          filesRef.current.set(image.id, image.file);
          const entry = fileMeta(image.id, image.file);
          const fileRef = persist(image.file, entry);
          return {
            kind: "image",
            id: image.id,
            label: image.label,
            file: fileRef === undefined ? entry : { ...entry, ref: fileRef },
          };
        });
        return { ...m, pills: [...m.pills.filter((p) => p.kind === "text"), ...images] };
      }),
    [commit, persist],
  );

  const editorRef = useRef<InlinePasteEditorHandle>(null);
  const paste = useInlinePaste({
    pasteThreshold,
    pasteImages,
    previewChars,
    renderPastePreview,
    classNames: pasteClassNames,
    disabled,
    heldPastes,
    onHeldPastesChange,
    heldImages,
    onHeldImagesChange,
    editorRef,
  });

  const attachments = useMemo<PromptAttachment[]>(
    () =>
      model.attachments.map((a) => ({
        id: a.id,
        name: a.name,
        bytes: a.bytes,
        file: filesRef.current.get(a.id),
        type: a.type,
        ...(a.ref !== undefined ? { ref: a.ref } : {}),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [model.attachments, filesVersion],
  );

  /*
   * Get Files back for entries that arrived without one — a restored draft, a
   * default draft, a controlled draft from storage. Each id is asked for once.
   */
  const restoreRef = useRef(restoreAttachment);
  restoreRef.current = restoreAttachment;
  useEffect(() => {
    const restore = restoreRef.current;
    if (!restore) return;
    for (const entry of promptDraftFiles(model)) {
      if (filesRef.current.has(entry.id) || requestedRef.current.has(entry.id)) continue;
      requestedRef.current.add(entry.id);
      const accept = (file: File | undefined) => {
        if (!(file instanceof Blob)) return;
        filesRef.current.set(entry.id, file as File);
        bumpFiles();
      };
      let out: ReturnType<typeof restore>;
      try {
        out = restore(entry);
      } catch (error) {
        console.error("PromptInput: restoreAttachment threw", error);
        continue;
      }
      if (out && typeof (out as Promise<unknown>).then === "function") {
        (out as Promise<File | undefined>).then(accept, (error) =>
          console.error("PromptInput: restoreAttachment rejected", error),
        );
      } else {
        accept(out as File | undefined);
      }
    }
  }, [model]);

  const setText = (next: string) => commit((m) => (m.text === next ? m : { ...m, text: next }));
  const [picker, setPicker] = useState<null | {
    kind: "cmd" | "mention" | "trigger";
    start: number;
    query: string;
    cursor: number;
    /** The trigger character, for `kind: "trigger"`. */
    char?: string;
  }>(null);
  const triggerFor = (ch: string | undefined) =>
    ch === undefined ? undefined : triggers.find((t) => t.char.length === 1 && t.char === ch);
  const activeTrigger = picker?.kind === "trigger" ? triggerFor(picker.char) : undefined;
  const [triggerItems, setTriggerItems] = useState<PromptTriggerItem[]>([]);
  const triggerRequest = useRef(0);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const colors = mentionColor ?? DEFAULT_MENTION_COLOR;

  /**
   * Resolved AFTER mount, never during render.
   *
   * `navigator` read during render disagrees with the server's HTML and
   * hydration patches it — so the fix for a wrong label would have introduced a
   * hydration mismatch instead. The first paint names `Ctrl`, which is
   * pressable on every platform including a Mac, and an Apple client swaps to
   * `⌘` on the next tick. A prop, when given, wins outright and no detection
   * runs at all.
   */
  const [detected, setDetected] = useState<FancyPlatform>("generic");
  useEffect(() => {
    if (platform) return;
    setDetected(detectPlatform(browserPlatformHints()));
  }, [platform]);
  const resolvedPlatform = platform ?? detected;
  const modKey = modifierKeyLabel(resolvedPlatform);
  const hasBeforeSend = beforeSend !== undefined && beforeSend !== null && beforeSend !== false;
  /*
   * Everything that names the submit key is derived from ONE parse of it, so no
   * surface can name a shortcut that does not send. `"enter"` and `"mod+enter"`
   * name exactly what they always did; any other recorded combination is named
   * with the kit's platform-aware key names (HotkeyCapture's), under the host's
   * `labels.keys` / `labels.enterKey`.
   */
  const submitCombo = useMemo(() => parseSubmitKey(submitKey), [submitKey]);
  const keyCaps = submitKeyCaps(submitCombo, resolvedPlatform, {
    ...(labels?.enterKey !== undefined ? { enter: labels.enterKey } : {}),
    ...labels?.keys,
  });
  // `labels.shortcut` names the whole combination in words, as one keycap.
  const hintCaps = labels?.shortcut !== undefined ? [labels.shortcut] : keyCaps;
  const derivedShortcut = keyCaps.join("+");
  const shortcutText = labels?.shortcut ?? derivedShortcut;
  const keyShortcuts = submitKeyShortcuts(submitCombo, resolvedPlatform) || undefined;
  const sendTooltip = fillLabel(labels?.sendTooltip ?? "Send · {shortcut}", { shortcut: shortcutText });
  const sendAriaLabel = fillLabel(labels?.sendAriaLabel ?? "Send ({shortcut})", { shortcut: shortcutText });
  // The inline editor handles Enter itself; for a recorded combination it must
  // never send on its own, so `onKeyDown` below is the one place that decides.
  const editorSubmitKey =
    submitKey === "enter" ? "enter" : submitKey === "mod+enter" ? "mod-enter" : "none";

  const resolvedPlaceholder =
    placeholder ??
    `Ask anything. Type / for commands, @ for mentions. ${derivedShortcut} to send.`;

  // Estimated from what will actually be SENT — pills expanded — so a held
  // paste counts for its text, not for the few characters of its marker.
  const draftTokens = useMemo(
    () =>
      Math.ceil((inline ? paste.expand(text) : text).length / Math.max(1, charsPerToken)),
    [text, inline, paste, charsPerToken],
  );
  const tokens = (usedTokens ?? 0) + draftTokens;
  const ratio = Math.min(1, tokens / budgetTokens);
  const meterLevel: "ok" | "caution" | "warn" | "muted" | null =
    meter === "hidden"
      ? null
      : meter === "near-limit"
        ? ratio < meterShowAt
          ? null
          : ratio >= meterWarnAt
            ? "warn"
            : "muted"
        : ratio < 0.6
          ? "ok"
          : ratio < 0.85
            ? "caution"
            : "warn";
  const meterColor =
    meterLevel === "ok"
      ? "var(--fancy-p-success-500,#10b981)"
      : meterLevel === "caution"
        ? "var(--fancy-p-warning-500,#f59e0b)"
        : meterLevel === "warn"
          ? "var(--fancy-p-danger-500,#ef4444)"
          : "var(--fancy-p-neutral-400,#a1a1aa)";

  const filteredCmds = useMemo(
    () =>
      picker?.kind === "cmd"
        ? commands.filter((c) =>
            c.name.slice(1).toLowerCase().startsWith(picker.query.toLowerCase()),
          )
        : [],
    [picker, commands],
  );
  const filteredMentions = useMemo(
    () =>
      picker?.kind === "mention"
        ? mentions.filter((m) =>
            m.name.toLowerCase().includes(picker.query.toLowerCase()),
          )
        : [],
    [picker, mentions],
  );
  /*
   * An app trigger's items. Each query gets a request number; an answer for an
   * older one is dropped, so a slow first response never replaces a newer
   * list. A source that throws or rejects shows nothing rather than breaking
   * the input.
   */
  const triggerQuery = picker?.kind === "trigger" ? picker.query : null;
  useEffect(() => {
    const id = ++triggerRequest.current;
    if (!activeTrigger || triggerQuery === null) {
      setTriggerItems([]);
      return;
    }
    let answer: PromptTriggerItem[] | Promise<PromptTriggerItem[]>;
    try {
      answer = activeTrigger.search(triggerQuery);
    } catch {
      setTriggerItems([]);
      return;
    }
    Promise.resolve(answer).then(
      (list) => {
        if (triggerRequest.current === id) setTriggerItems(Array.isArray(list) ? list : []);
      },
      () => {
        if (triggerRequest.current === id) setTriggerItems([]);
      },
    );
  }, [activeTrigger, triggerQuery]);
  const items: Array<PromptCmd | PromptMention | PromptTriggerItem> =
    picker?.kind === "cmd"
      ? filteredCmds
      : picker?.kind === "mention"
        ? filteredMentions
        : picker?.kind === "trigger"
          ? triggerItems
          : [];

  /**
   * Keep the picker's active row in view.
   *
   * The menu is a `max-h-56` scroller, so with a long list the arrow keys moved
   * the highlight off its bottom edge and it stayed hidden. Runs after every
   * cursor move and every filter (a filter resets the cursor to the first row,
   * which may be scrolled out of sight). `nearest` moves the list only when the
   * row is not already fully visible, and never scrolls the page past it.
   *
   * Skipped when the pointer moved the cursor: scrolling a half-visible hovered
   * row into view slides the next row under the pointer, which hovers it in
   * turn, and the list would crawl by itself.
   */
  const menuListRef = useRef<HTMLUListElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const listOpen = !!picker && items.length > 0;
  const activeId = listOpen && picker && picker.cursor >= 0 && picker.cursor < items.length ? `${listId}-option-${picker.cursor}` : undefined;
  const getControl = () => inline ? surfaceRef.current?.querySelector<HTMLElement>('[data-react-fancy-composer-input]') ?? null : taRef.current;
  const controlName = useListboxName(() => {
    const control = getControl();
    const labelled = control?.hasAttribute("aria-label") || control?.hasAttribute("aria-labelledby") || (control as HTMLTextAreaElement | null)?.labels?.length;
    return labelled ? control : rest["aria-label"] || rest["aria-labelledby"] ? surfaceRef.current : control;
  }, listOpen, resolvedPlaceholder);
  const existingName = picker?.kind === "cmd" ? "Commands" : picker?.kind === "trigger" ? activeTrigger?.label ?? picker.char : "Mentions";
  const listName = existingName?.trim() ? { "aria-label": existingName } : controlName;
  useLayoutEffect(() => {
    const control = inline ? surfaceRef.current?.querySelector<HTMLElement>('[data-react-fancy-composer-input]') : taRef.current;
    if (listOpen && control) return bindListboxControl(control, listId, activeId);
  }, [inline, listOpen, listId, activeId]);
  const cursorFromPointer = useRef(false);
  useLayoutEffect(() => {
    if (cursorFromPointer.current) {
      cursorFromPointer.current = false;
      return;
    }
    if (!listOpen || !activeId) return;
    const active = menuListRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    active?.scrollIntoView?.({ block: "nearest" });
  }, [listOpen, activeId, picker?.kind, picker?.char, picker?.query]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(maxHeight, ta.scrollHeight) + "px";
  }, [text, maxHeight]);

  const updateText = (next: string, caret: number) => {
    setText(next);
    let triggerIdx = -1;
    let triggerKind: "cmd" | "mention" | "trigger" | null = null;
    let triggerChar: string | undefined;
    for (let i = caret - 1; i >= 0; i--) {
      const ch = next[i];
      const app = triggerFor(ch);
      if (app) {
        // An app trigger owns its character: the built-in picker for it never opens.
        if (app.wordStart === false || i === 0 || /\s/.test(next[i - 1] ?? "")) {
          triggerKind = "trigger";
          triggerChar = ch;
          triggerIdx = i;
          break;
        }
        continue;
      }
      if (ch === "@") {
        triggerKind = "mention";
        triggerIdx = i;
        break;
      }
      if (ch === "/" && (i === 0 || /\s/.test(next[i - 1] ?? ""))) {
        triggerKind = "cmd";
        triggerIdx = i;
        break;
      }
      if (/\s/.test(ch)) break;
    }
    if (triggerKind !== null && triggerIdx >= 0) {
      const query = next.slice(triggerIdx + 1, caret);
      setPicker({ kind: triggerKind, start: triggerIdx, query, cursor: 0, ...(triggerChar !== undefined ? { char: triggerChar } : {}) });
    } else {
      setPicker(null);
    }
  };

  const insertChoice = (i: number) => {
    if (!picker || items.length === 0) return;
    const choice = items[i] ?? items[0];
    const insert =
      picker.kind === "cmd"
        ? (choice as PromptCmd).name + " "
        : picker.kind === "trigger"
          ? (activeTrigger?.serialize
              ? activeTrigger.serialize(choice as PromptTriggerItem)
              : `${picker.char ?? ""}${(choice as PromptTriggerItem).id}`) + " "
          : `@${(choice as PromptMention).id} `;
    const before = text.slice(0, picker.start);
    const after = text.slice(picker.start + 1 + picker.query.length);
    const next = before + insert + after;
    setText(next);
    setPicker(null);
    if (inline) {
      // The editor rebuilds from the value and puts the caret back itself.
      editorRef.current?.setValue(next, before.length + insert.length);
      return;
    }
    requestAnimationFrame(() => {
      const ta = taRef.current;
      if (!ta) return;
      ta.focus();
      const pos = before.length + insert.length;
      ta.setSelectionRange(pos, pos);
    });
  };

  const ack = useAcknowledgedSubmit(onSubmitError);
  const submitting = ack.status === "submitting";
  /** Stop replaces Send only when the host can actually stop something. */
  const showStop = running && onStop !== undefined;
  const stopLabel = labels?.stop ?? "Stop";

  /*
   * A new `draftKey` means another thread's draft is now showing. Nothing that
   * belonged to the previous one may carry over: its open picker, or its send
   * still in flight (which would otherwise show as "sending" on this draft,
   * block its send, and could empty it on resolve). Before paint, so the new
   * draft never flashes the old state.
   */
  const shownKey = useRef(draftKey);
  useLayoutEffect(() => {
    if (shownKey.current === draftKey) return;
    shownKey.current = draftKey;
    setPicker(null);
    ack.detach();
  }, [draftKey, ack.detach]);

  const submit = () => {
    if (disabled || sendDisabled || ack.busy()) return;
    // A message that is only a paste counts: its marker is in `text`.
    if (!text.trim() && attachments.length === 0) return;

    let result: ReturnType<typeof onSubmit>;
    if (inline) {
      // Every pill goes out where it sits; pasted images join the attachments
      // in message order, with their Files, so a host sends them like any other.
      // A restored image without its bytes goes out with its `ref` and no `file`,
      // never with the empty stand-in that only exists so the pill can render.
      const pastedImages: PromptAttachment[] = paste.imagesIn(text).map((image) => {
        const entry = model.pills.find((p) => p.id === image.id);
        const meta = entry?.kind === "image" ? entry.file : fileMeta(image.id, image.file);
        return {
          id: image.id,
          name: meta.name,
          bytes: meta.bytes,
          file: filesRef.current.get(image.id),
          type: meta.type,
          ...(meta.ref !== undefined ? { ref: meta.ref } : {}),
        };
      });
      result = onSubmit(paste.expand(text), [...attachments, ...pastedImages]);
    } else {
      result = onSubmit(text, attachments);
    }
    setPicker(null);
    const sent = revisionRef.current;
    ack.track(result, () => {
      /*
       * A void `onSubmit` reaches here synchronously, so this is the reset it
       * always was. An async one reaches here when it resolves: if anything
       * changed the draft while it was in flight — the person, the host's
       * `setDraft`, a controlled prop — that draft is newer than the send and is
       * kept, even if it reads the same. Discarding it is the one outcome
       * nobody can undo.
       */
      if (revisionRef.current !== sent) return;
      // One commit for the whole reset, so a host saving on change sees one empty
      // draft rather than three half-empty ones.
      commit(() => EMPTY_DRAFT);
      filesRef.current.clear();
      placeholdersRef.current.clear();
      requestedRef.current.clear();
    });
  };

  /**
   * Focus requested by `setDraft(..., { focus: true })` waits for the render that
   * shows the draft: the inline editor rebuilds its DOM from the new value, which
   * would discard a caret placed before it. Children's layout effects run first,
   * so by the time this one runs the editor already holds the draft.
   */
  const pendingFocus = useRef<PromptFocusOptions | null>(null);
  /**
   * Focus on the HOST's behalf: never scrolls unless asked. A bare `focus()`
   * scrolls every scrollable ancestor up to the document to reveal the input,
   * which scrolled Genie's whole window (genie#1290). Focus that answers the
   * person's own keypress (the picker) keeps the browser's default.
   */
  const focusInput = useCallback(
    (options?: PromptFocusOptions) => {
      const opts: FocusOptions = { preventScroll: options?.preventScroll ?? true };
      if (inline) {
        editorRef.current?.focus(opts);
        return;
      }
      const ta = taRef.current;
      if (!ta) return;
      ta.focus(opts);
      ta.setSelectionRange(ta.value.length, ta.value.length);
    },
    [inline],
  );
  useLayoutEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    focusInput(pending);
  });

  useImperativeHandle(
    ref,
    () => ({
      getDraft: () => clonePromptDraft(modelRef.current),
      setDraft(next: PromptDraft, options?: PromptSetDraftOptions) {
        const read = readPromptDraft(next, inline);
        if (!read) {
          console.warn(
            "PromptInput: setDraft ignored a draft it does not recognise (expected { v: 1, ... }).",
            next,
          );
          return;
        }
        // Ask again for any File this draft needs that is not already held.
        for (const entry of promptDraftFiles(read)) {
          if (!filesRef.current.has(entry.id)) requestedRef.current.delete(entry.id);
        }
        setPicker(null);
        commit(() => read, false);
        // `commit` always sets state here (`read` is a new object), so a render
        // follows and the layout effect below picks the focus up.
        if (options?.focus) pendingFocus.current = { preventScroll: options.preventScroll };
      },
      focus: (options?: PromptFocusOptions) => focusInput(options),
    }),
    [inline, commit, focusInput],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    // Enter that confirms an IME composition finishes a word: it neither picks
    // from a menu nor sends.
    if (e.key === "Enter" && isImeComposing(e)) return;
    if (picker) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setPicker((p) =>
          p ? { ...p, cursor: Math.min(items.length - 1, p.cursor + 1) } : p,
        );
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setPicker((p) => (p ? { ...p, cursor: Math.max(0, p.cursor - 1) } : p));
        return;
      }
      // Tab completes, as Enter does: the autocomplete key people expect from a
      // shell or Claude Code. Only while a menu is open; otherwise Tab moves
      // focus as usual.
      if (((e.key === "Enter" && !e.metaKey && !e.ctrlKey) || (e.key === "Tab" && !e.shiftKey)) && items.length > 0) {
        e.preventDefault();
        insertChoice(picker.cursor);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setPicker(null);
        return;
      }
    }
    // `"enter"`: Enter sends and Shift+Enter is left alone, so the textarea (or
    // the inline editor) inserts the newline itself. A recorded combination is
    // matched exactly; any other key is left alone the same way.
    if (isSubmitKey(e.nativeEvent, submitKey, submitCombo)) {
      e.preventDefault();
      submit();
    }
  };

  /**
   * Build attachments from a FileList, KEEPING the File.
   *
   * Shared by the drop handler and the picker so the two cannot drift — the
   * picker being a second, subtly different copy of this is exactly how one of
   * them would end up dropping the File again.
   */
  const attach = (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []);
    if (files.length === 0 || disabled || !attachmentsEnabled) return;

    const added = files.map((f) => {
      const id = crypto.randomUUID();
      filesRef.current.set(id, f);
      const entry = fileMeta(id, f);
      const fileRef = persist(f, entry);
      return fileRef === undefined ? entry : { ...entry, ref: fileRef };
    });
    commit((m) => ({ ...m, attachments: [...m.attachments, ...added] }));
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    attach(e.dataTransfer.files);
  };

  /**
   * Paste a screenshot, get an attachment.
   *
   * There was no paste handler at all, so a pasted image did nothing — no chip,
   * no error — and a host that had swapped its own paste-capable textarea for
   * this component lost the feature without noticing.
   *
   * Files attach only when the clipboard carries NO plain text. Word, Excel and
   * most editors put a picture of the selection beside the text; attaching that
   * would turn every pasted sentence into a screenshot of the sentence. A pure
   * image paste has nothing for the browser to insert, so the default is
   * prevented only then, and a text paste is never touched.
   */
  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    // Attachments off: a file paste is left to the browser, like any field.
    if (!attachmentsEnabled) return;
    const data = e.clipboardData;
    const files = Array.from(data?.files ?? []);

    if (files.length === 0 || (data?.getData("text/plain") ?? "") !== "") return;

    e.preventDefault();
    attach(files);
  };

  return (
    <div
      // Spread FIRST so an internal handler or data attribute cannot be
      // clobbered from outside, and so a missing one fails loudly here rather
      // than at a consumer's selector. `className` is merged below instead.
      {...rest}
      ref={surfaceRef}
      // The component had no root handle at all, so an agent reading the
      // composer had to guess at classes. The drag state is on it too: a bridge
      // that wants to know whether a drop is in flight should not have to infer
      // it from Tailwind colours.
      data-react-fancy-prompt-input=""
      data-react-fancy-prompt-input-drag={dragOver ? "over" : "idle"}
      // Absent while idle; "submitting" while an onSubmit Promise is pending;
      // "error" after one was refused, until the next send.
      data-submit-state={ack.status === "idle" ? undefined : ack.status}
      data-running={showStop ? "true" : undefined}
      // Attachments off: no drop target. Not preventing dragover is what tells
      // the browser so; a handler that merely ignored the drop would still claim it.
      onDragOver={
        attachmentsEnabled
          ? (e) => {
              e.preventDefault();
              if (!disabled) setDragOver(true);
            }
          : undefined
      }
      onDragLeave={attachmentsEnabled ? () => setDragOver(false) : undefined}
      onDrop={attachmentsEnabled ? onDrop : undefined}
      className={cn(
        "relative rounded-md border bg-[color:var(--fancy-surface,var(--color-white))] transition dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
        dragOver
          ? "border-[color:var(--fancy-p-accent-400,var(--color-violet-400))] bg-[color:var(--fancy-p-accent-50,var(--color-violet-50))]/50 dark:border-[color:var(--fancy-p-accent-600,var(--color-violet-600))] dark:bg-[color:var(--fancy-p-accent-950,var(--color-violet-950))]/30"
          : // The container is the text field's only boundary, so it is a
            // control outline (6.15.0, WCAG 1.4.11). Was zinc-200 / zinc-800.
            "border-[color:var(--fancy-border-strong,var(--color-zinc-500))] dark:border-[color:var(--fancy-border-strong-dark,var(--color-zinc-500))]",
        disabled && "opacity-50",
        className,
      )}
    >
      {aboveInput && (
        <div className="border-b border-[color:var(--fancy-border,var(--color-zinc-200))] dark:border-[color:var(--fancy-p-neutral-800,var(--color-zinc-800))]">
          {aboveInput}
        </div>
      )}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-b border-[color:var(--fancy-border,var(--color-zinc-200))] px-3 py-2 dark:border-[color:var(--fancy-p-neutral-800,var(--color-zinc-800))]">
          {attachments.map((a) => (
            <span
              key={a.id}
              // Stable handle per chip, so a host or agent can address one
              // attachment without guessing at markup.
              data-react-fancy-prompt-input-attachment={a.id}
              className="inline-flex items-center gap-1.5 rounded-md bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] px-2 py-0.5 text-[11px] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
            >
              <Icon name="paperclip" size="xs" aria-hidden="true" className="text-[color:var(--fancy-text-faint,var(--color-zinc-400))] dark:text-[color:var(--fancy-text-faint-dark,var(--color-zinc-500))]" />
              <span className="font-mono">{a.name}</span>
              <span className="text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]">{fmtSize(a.bytes)}</span>
              <button
                // A bare <button> is `submit`: inside a host's <form> this chip
                // submitted the form instead of only removing the attachment.
                type="button"
                onClick={() =>
                  commit((m) => ({
                    ...m,
                    attachments: m.attachments.filter((x) => x.id !== a.id),
                  }))
                }
                disabled={disabled || undefined}
                className="opacity-50 hover:opacity-100"
                aria-label="Remove attachment"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        {inline ? (
          <>
            <InlinePasteEditor
              ref={editorRef}
              value={text}
              known={paste.known}
              onChange={(next, caret) => {
                updateText(next, caret);
                paste.prune(next);
              }}
              onSubmit={submit}
              submitKey={editorSubmitKey}
              onKeyDown={onKeyDown}
              onPaste={paste.decidePaste}
              onHostsChange={paste.onHostsChange}
              placeholder={resolvedPlaceholder}
              disabled={disabled}
              id={inputId}
              maxHeight={maxHeight}
              placeholderClassName="start-3 top-2.5 text-[14px] leading-relaxed"
              className={cn(
                "block min-h-[5.5rem] px-3 py-2.5 text-[14px] leading-relaxed",
                pasteClassNames?.input,
              )}
            />
            {paste.portals}
            {/* A contenteditable is no form field, so `name` rides on a hidden
                one carrying what a send would carry: the expanded text. */}
            {name && <input type="hidden" name={name} value={paste.expand(text)} />}
            {pasteImages && pasteFilesName && (
              <PastedFilesInput
                name={pasteFilesName}
                files={paste
                  .imagesIn(text)
                  .flatMap((i) => (filesRef.current.has(i.id) ? [i.file] : []))}
              />
            )}
          </>
        ) : (
          <textarea
            ref={taRef}
            // Its own handle, NOT the inline editor's `data-react-fancy-composer-input`:
            // that one already means "the contenteditable is on", and a host that
            // tests for it to pick a write path must not be handed a textarea.
            data-react-fancy-prompt-input-textarea=""
            id={inputId}
            name={name}
            disabled={disabled}
            value={text}
            onChange={(e) => updateText(e.target.value, e.target.selectionStart)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            placeholder={resolvedPlaceholder}
            spellCheck={false}
            className="block w-full resize-none bg-transparent px-3 py-2.5 text-[14px] leading-relaxed outline-none placeholder:text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:placeholder:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]"
            rows={3}
          />
        )}

        {picker && items.length > 0 && (
          <div
            data-react-fancy-prompt-input-menu={picker.kind}
            data-react-fancy-prompt-input-trigger={picker.kind === "trigger" ? picker.char : undefined}
            className="absolute bottom-full start-2 z-10 mb-1 w-72 overflow-hidden rounded-md border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] shadow-lg dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]">
            <div className="border-b border-[color:var(--fancy-p-neutral-100,var(--color-zinc-100))] bg-[color:var(--fancy-p-neutral-50,var(--color-zinc-50))] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] dark:border-[color:var(--fancy-p-neutral-800,var(--color-zinc-800))] dark:bg-[color:var(--fancy-p-neutral-950,var(--color-zinc-950))]">
              {picker.kind === "cmd" ? "Commands" : picker.kind === "trigger" ? (activeTrigger?.label ?? picker.char) : "Mention"} · {items.length}
            </div>
            {/* Row text breaks or truncates long tokens rather than widening the
                row: an unbroken name or hint (`/plugin:some-long-command`, a
                path) otherwise gave this scroller a horizontal scrollbar. */}
            <ul
              ref={menuListRef}
              id={listId}
              role="listbox"
              {...listName}
              className="max-h-56 overflow-y-auto"
            >
              {items.map((item, i) => {
                const active = i === picker.cursor;
                const hoverTo = () => {
                  cursorFromPointer.current = true;
                  setPicker((p) => (p ? { ...p, cursor: i } : p));
                };
                if (picker.kind === "cmd") {
                  const c = item as PromptCmd;
                  return (
                    <li
                      key={c.name}
                      id={`${listId}-option-${i}`}
                      role="option"
                      aria-selected={active}
                      data-react-fancy-prompt-input-menu-item={c.name}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        insertChoice(i);
                      }}
                      onMouseEnter={hoverTo}
                      className={`cursor-pointer px-2 py-1.5 text-[12px] ${
                        active
                          ? "bg-[color:var(--fancy-p-accent-100,var(--color-violet-100))] dark:bg-[color:var(--fancy-p-accent-900,var(--color-violet-900))]/30"
                          : "hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
                      }`}
                    >
                      <div className="font-mono font-medium text-[color:var(--fancy-p-accent-700,var(--color-violet-700))] [overflow-wrap:anywhere] dark:text-[color:var(--fancy-p-accent-300,var(--color-violet-300))]">
                        {c.name}
                      </div>
                      <div className="text-[11px] text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))] [overflow-wrap:anywhere]">{c.hint}</div>
                    </li>
                  );
                }
                if (picker.kind === "trigger") {
                  const t = item as PromptTriggerItem;
                  return (
                    <li
                      key={t.id}
                      id={`${listId}-option-${i}`}
                      role="option"
                      aria-selected={active}
                      data-react-fancy-prompt-input-menu-item={t.id}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        insertChoice(i);
                      }}
                      onMouseEnter={hoverTo}
                      className={`cursor-pointer px-2 py-1.5 text-[12px] ${
                        active
                          ? "bg-[color:var(--fancy-p-accent-100,var(--color-violet-100))] dark:bg-[color:var(--fancy-p-accent-900,var(--color-violet-900))]/30"
                          : "hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
                      }`}
                    >
                      <div className="truncate font-medium" title={t.label}>
                        {t.label}
                      </div>
                      {t.description ? (
                        <div className="text-[11px] text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))] [overflow-wrap:anywhere]">{t.description}</div>
                      ) : null}
                    </li>
                  );
                }
                const m = item as PromptMention;
                return (
                  <li
                    key={m.id}
                    id={`${listId}-option-${i}`}
                    role="option"
                    aria-selected={active}
                    data-react-fancy-prompt-input-menu-item={m.id}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      insertChoice(i);
                    }}
                    onMouseEnter={hoverTo}
                    className={`flex cursor-pointer items-center gap-2 px-2 py-1.5 text-[12px] ${
                      active
                        ? "bg-[color:var(--fancy-p-accent-100,var(--color-violet-100))] dark:bg-[color:var(--fancy-p-accent-900,var(--color-violet-900))]/30"
                        : "hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: colors[m.kind] ?? "var(--fancy-p-neutral-500,#71717a)" }}
                    />
                    {/* Truncated, so `title` carries the whole name for a hover;
                        the text itself is still whole for a screen reader. */}
                    <span className="min-w-0 flex-1 truncate font-medium" title={m.name}>
                      {m.name}
                    </span>
                    <span
                      className="min-w-0 max-w-[40%] truncate text-[10px] uppercase tracking-wider text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]"
                      title={m.kind}
                    >
                      {m.kind}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-p-neutral-50,var(--color-zinc-50))]/60 px-3 py-2 dark:border-[color:var(--fancy-p-neutral-800,var(--color-zinc-800))] dark:bg-[color:var(--fancy-p-neutral-900,var(--color-zinc-900))]/40">
        {attachmentsEnabled && (
          <Tooltip content={attachButton === "icon" ? "Attach files — or drop them here" : "Drop files here, or click"}>
            <Button
              variant="ghost"
              size="sm"
              icon="paperclip"
              className="shrink-0"
              data-react-fancy-prompt-input-attach=""
              // An icon alone has no name; the tooltip is not one a screen reader reads.
              aria-label={attachButton === "icon" ? "Attach files" : undefined}
              disabled={disabled}
              onClick={() => fileRef.current?.click()}
            >
              {attachButton === "icon" ? null : "attach"}
            </Button>
          </Tooltip>
        )}
        {/*
          The button above shipped with a no-op onClick and a tooltip reading
          "Drop files here, or click" — an affordance that lied. Drop-only also
          meant keyboard and touch users could not attach at all.

          It then shipped with a literal paperclip EMOJI as its icon, which
          needs a COLOUR
          EMOJI FONT — not merely broad coverage — so a lean container renders a
          tofu box where the affordance should be. `icon="paperclip"` draws an
          SVG from the kit's own icon layer, which is the same reason the rest of
          the suite does not hand-roll iconography.
        */}
        {attachmentsEnabled && (
          <input
            ref={fileRef}
            type="file"
            multiple
            disabled={disabled}
            className="hidden"
            onChange={(e) => {
              attach(e.target.files);
              // Let the same file be picked twice in a row.
              e.target.value = "";
            }}
          />
        )}
        {meterLevel !== null && (
          <div
            data-react-fancy-prompt-input-meter=""
            data-level={meterLevel}
            className="ms-2 flex min-w-0 items-center gap-1.5 overflow-hidden"
          >
            <div className="h-1.5 w-24 shrink overflow-hidden rounded-full bg-[color:var(--fancy-border,var(--color-zinc-200))] dark:bg-[color:var(--fancy-border-dark,var(--color-zinc-700))]">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${ratio * 100}%`, backgroundColor: meterColor }}
              />
            </div>
            <span className="font-mono text-[11px]" style={{ color: meterColor }}>
              {fmtTokens(tokens)} / {fmtTokens(budgetTokens)}
            </span>
          </div>
        )}
        <div
          className={
            // With `beforeSend` the group may shrink, so the slot can truncate.
            // Without it the group is exactly what it was.
            hasBeforeSend
              ? "ms-auto flex min-w-0 items-center gap-2"
              : "ms-auto flex shrink-0 items-center gap-2"
          }
        >
          {/*
            The hint is drawn in the row for BOTH send buttons. It used to be
            hidden for the icon button, leaving the shortcut in a tooltip that
            only a hover reveals. `showHint={false}` opts out.
          */}
          {showHint && hintCaps.length > 0 && (
            <span
              className={cn(
                "hidden text-[10px] text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] sm:inline",
                hasBeforeSend && "shrink-0 whitespace-nowrap",
              )}
              data-react-fancy-prompt-input-hint={modKey === "⌘" ? "apple" : "generic"}
            >
              {hintCaps.map((cap, i) => (
                <Fragment key={i}>
                  {i > 0 && " + "}
                  <kbd className="rounded border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-p-neutral-50,var(--color-zinc-50))] px-1 py-0.5 font-mono text-[9px] text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]">
                    {cap}
                  </kbd>
                </Fragment>
              ))}{" "}
              {labels?.hint ?? "to send"}
            </span>
          )}
          {hasBeforeSend && (
            // min-w-0 lets it shrink below its content; truncate draws the
            // ellipsis. Send is shrink-0, so it is never the one that gives way.
            <div data-react-fancy-prompt-input-before-send="" className="min-w-0 truncate">
              {beforeSend}
            </div>
          )}
          {showStop ? (
            stopSlot !== undefined ? (
              <span data-react-fancy-prompt-input-stop="" className="shrink-0">
                {stopSlot}
              </span>
            ) : (
              <Tooltip content={stopLabel}>
                <Button
                  type="button"
                  // No intent tone is neutral, so the zinc fill reads its tokens here.
                  color="zinc"
                  size="sm"
                  icon="square"
                  className="shrink-0 bg-[color:var(--fancy-p-neutral-500,var(--color-zinc-500))] border-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))] hover:bg-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))] dark:bg-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))] dark:border-[color:var(--fancy-p-neutral-500,var(--color-zinc-500))] dark:hover:bg-[color:var(--fancy-p-neutral-500,var(--color-zinc-500))]"
                  data-react-fancy-prompt-input-stop=""
                  aria-label={stopLabel}
                  onClick={() => onStop?.()}
                />
              </Tooltip>
            )
          ) : sendButton === "icon" ? (
            <Tooltip content={sendTooltip}>
              <Button
                color="accent"
                size="sm"
                icon="arrow-up"
                className="shrink-0"
                data-react-fancy-prompt-input-send=""
                aria-label={sendAriaLabel}
                aria-keyshortcuts={keyShortcuts}
                disabled={disabled || sendDisabled}
                loading={submitting}
                aria-busy={submitting || undefined}
                onClick={submit}
              />
            </Tooltip>
          ) : (
            <Button
              color="accent"
              size="sm"
              iconTrailing="arrow-right"
              // "Send" points forward, which is leftward in RTL.
              className="shrink-0 rtl:[&_svg]:-scale-x-100"
              data-react-fancy-prompt-input-send=""
              disabled={disabled || sendDisabled}
              loading={submitting}
              aria-busy={submitting || undefined}
              onClick={submit}
            >
              {labels?.send ?? "send"}
            </Button>
          )}
          {ack.status === "error" && (
            // Mounted with its text, as `role="alert"` is announced on insertion.
            // The root is positioned, so the clipped box stays inside it.
            <div
              role="alert"
              data-react-fancy-prompt-input-error=""
              className="sr-only"
              style={visuallyHidden}
            >
              {ack.message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

/**
 * Whether two drafts SAY the same thing, for a controlled prop that arrives as
 * a new object: the host echoing what it was told (a spread, a clone) is not a
 * new revision. Every field counts except a file's `ref`, which is where the
 * bytes are stored rather than what the message is. Cheap in the common case:
 * an echo shares its arrays, so the full comparison only runs when they differ.
 */
function sameDraftContent(a: PromptDraft, b: PromptDraft): boolean {
  if (a.text !== b.text) return false;
  if (a.pills === b.pills && a.attachments === b.attachments) return true;
  const key = (d: PromptDraft) =>
    JSON.stringify([
      d.pills.map((p) =>
        p.kind === "text" ? [p.kind, p.id, p.text, p.label] : [p.kind, p.id, p.label, fileKey(p.file)],
      ),
      d.attachments.map(fileKey),
    ]);
  return key(a) === key(b);
}

function fileKey(f: PromptDraftFile): unknown[] {
  return [f.id, f.name, f.type, f.bytes];
}

function fmtTokens(n: number): string {
  if (n < 1000) return `${n}`;
  return `${(n / 1000).toFixed(1)}k`;
}

function fmtSize(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}
