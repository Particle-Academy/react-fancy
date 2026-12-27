import type { RefObject } from "react";
import type { InputTagAdapter } from "./InputTag";
import { withAdapterElement } from "./adapter-elements";

/**
 * Built-in DOM adapters. Each one wraps a familiar input element and
 * exposes the {@link InputTagAdapter} contract so `<InputTag>` can
 * attach to it. For non-DOM surfaces (code editor, sheet cell editor,
 * whiteboard sticky note), write your own — the contract is small.
 */

/**
 * Get React's monkey-patched-aside native value setter on a DOM
 * element. Required when programmatically updating `value` on a
 * controlled input: React's intercepted setter would otherwise swallow
 * the change and the consumer's `onChange` would never fire.
 */
function nativeValueSetter(el: HTMLInputElement | HTMLTextAreaElement): ((v: string) => void) | null {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const desc = Object.getOwnPropertyDescriptor(proto, "value");
  if (!desc?.set) return null;
  return desc.set.bind(el);
}

function replaceInValueElement(
  el: HTMLInputElement | HTMLTextAreaElement,
  start: number,
  end: number,
  replacement: string,
): void {
  const current = el.value;
  const next = current.slice(0, start) + replacement + current.slice(end);
  const setter = nativeValueSetter(el);
  if (setter) {
    setter(next);
  } else {
    el.value = next;
  }
  // Dispatch a native `input` event so any controlled-component
  // onChange handler upstream gets the new value.
  el.dispatchEvent(new Event("input", { bubbles: true }));
  // Place caret at the end of the inserted text.
  const caret = start + replacement.length;
  el.setSelectionRange(caret, caret);
  el.focus();
}

function valueElementAdapter(
  ref: RefObject<HTMLTextAreaElement | HTMLInputElement | null>,
): InputTagAdapter {
  return withAdapterElement({
    subscribe(fn) {
      const handler = () => {
        const el = ref.current;
        if (!el) return;
        fn({
          text: el.value,
          caretIndex: el.selectionStart ?? el.value.length,
        });
      };
      const el = ref.current;
      if (el) {
        el.addEventListener("input", handler);
        el.addEventListener("click", handler);
        el.addEventListener("keyup", handler);
        el.addEventListener("focus", handler);
      }
      return () => {
        const el2 = ref.current;
        if (el2) {
          el2.removeEventListener("input", handler);
          el2.removeEventListener("click", handler);
          el2.removeEventListener("keyup", handler);
          el2.removeEventListener("focus", handler);
        }
      };
    },
    replaceRange(start, end, replacement) {
      const el = ref.current;
      if (!el) return;
      replaceInValueElement(el, start, end, replacement);
    },
    getAnchorRect() {
      const el = ref.current;
      return el ? el.getBoundingClientRect() : null;
    },
    onKey(handler) {
      const fn = (e: KeyboardEvent) => {
        if (handler(e)) {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      const el = ref.current;
      if (el) el.addEventListener("keydown", fn as EventListener);
      return () => {
        const el2 = ref.current;
        if (el2) el2.removeEventListener("keydown", fn as EventListener);
      };
    },
  }, () => ref.current);
}

/**
 * Adapter for a DOM `<textarea>`. Works whether the consumer manages
 * `value` via React state (controlled) or lets the DOM hold it
 * (uncontrolled) — `replaceRange` uses React's native value setter and
 * dispatches a native `input` event so the upstream onChange fires.
 */
export function textareaAdapter(
  ref: RefObject<HTMLTextAreaElement | null>,
): InputTagAdapter {
  return valueElementAdapter(ref);
}

/** Adapter for a DOM `<input type="text|search|...">`. */
export function inputAdapter(
  ref: RefObject<HTMLInputElement | null>,
): InputTagAdapter {
  return valueElementAdapter(ref);
}

/**
 * Adapter for any `contenteditable` element. Operates on the element's
 * `textContent`; rich-text editors with their own internal model should
 * write a custom adapter that talks to that model instead.
 */
export function contentEditableAdapter(
  ref: RefObject<HTMLElement | null>,
): InputTagAdapter {
  function caretIndex(el: HTMLElement): number {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return 0;
    const range = sel.getRangeAt(0).cloneRange();
    range.selectNodeContents(el);
    range.setEnd(sel.focusNode!, sel.focusOffset);
    return range.toString().length;
  }
  /**
   * Resolve an index into the element's visible text to a position inside the
   * text node that actually holds it. Returns null when the index is past the
   * end, or when there is no text node at all (an empty editable).
   *
   * This is the single walk that `setCaret` and `replaceRange` share. They used
   * to disagree: `setCaret` walked, `replaceRange` went through `textContent`.
   */
  function locate(
    el: HTMLElement,
    index: number,
  ): { node: Text; offset: number } | null {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let remaining = index;
    let node = walker.nextNode() as Text | null;
    while (node) {
      const len = node.textContent?.length ?? 0;
      if (remaining <= len) return { node, offset: remaining };
      remaining -= len;
      node = walker.nextNode() as Text | null;
    }
    return null;
  }
  function setCaret(el: HTMLElement, index: number): void {
    const sel = window.getSelection();
    if (!sel) return;
    const at = locate(el, index);
    const range = document.createRange();
    if (at) {
      range.setStart(at.node, at.offset);
      range.collapse(true);
    } else {
      // Past end (or nothing to walk): place at end.
      range.selectNodeContents(el);
      range.collapse(false);
    }
    sel.removeAllRanges();
    sel.addRange(range);
  }
  return withAdapterElement({
    subscribe(fn) {
      const handler = () => {
        const el = ref.current;
        if (!el) return;
        fn({ text: el.textContent ?? "", caretIndex: caretIndex(el) });
      };
      const el = ref.current;
      if (el) {
        el.addEventListener("input", handler);
        el.addEventListener("click", handler);
        el.addEventListener("keyup", handler);
        el.addEventListener("focus", handler);
      }
      return () => {
        const el2 = ref.current;
        if (el2) {
          el2.removeEventListener("input", handler);
          el2.removeEventListener("click", handler);
          el2.removeEventListener("keyup", handler);
          el2.removeEventListener("focus", handler);
        }
      };
    },
    replaceRange(start, end, replacement) {
      const el = ref.current;
      if (!el) return;

      // Edit through a Range rather than rewriting `textContent`. Assigning
      // `textContent` destroys EVERY element child, so a host that renders a
      // resolved tag as a pill could only ever insert one: the next insert
      // flattened the first away. A Range touches nothing outside itself.
      const from = locate(el, start);
      const to = locate(el, end);
      const inserted = document.createTextNode(replacement);

      if (from && to) {
        const range = document.createRange();
        range.setStart(from.node, from.offset);
        range.setEnd(to.node, to.offset);
        range.deleteContents();
        range.insertNode(inserted);
      } else {
        // Past the end, or an empty editable with no text node to address.
        el.append(inserted);
      }

      // Anchor the caret on the node just written instead of re-deriving an
      // index: the text offsets have moved, and the node has not.
      const sel = window.getSelection();
      if (sel) {
        const after = document.createRange();
        after.setStart(inserted, inserted.length);
        after.collapse(true);
        sel.removeAllRanges();
        sel.addRange(after);
      }

      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.focus();
    },
    getAnchorRect() {
      const el = ref.current;
      return el ? el.getBoundingClientRect() : null;
    },
    onKey(handler) {
      const fn = (e: KeyboardEvent) => {
        if (handler(e)) {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      const el = ref.current;
      if (el) el.addEventListener("keydown", fn as EventListener);
      return () => {
        const el2 = ref.current;
        if (el2) el2.removeEventListener("keydown", fn as EventListener);
      };
    },
  }, () => ref.current);
}

/**
 * Adapter for hosts that fully control the text state themselves. Use
 * this when you can't (or don't want to) let the DOM be the source of
 * truth — for code editors with internal state, sheet cell editors, or
 * any host that already has `value` + `onChange` and wants to reach the
 * picker programmatically.
 *
 * The host calls `notify({ text, caretIndex })` after every text or
 * caret change. `<InputTag>` calls `onReplaceRange` to write back.
 */
export type ControlledAdapterHandle = InputTagAdapter & {
  /** Push the latest text + caret to the picker. */
  notify: (state: { text: string; caretIndex: number }) => void;
};

export function controlledAdapter(opts: {
  /** Element used as anchor + key target. Usually the visible input. */
  anchorRef: RefObject<HTMLElement | null>;
  /** Called when the picker writes back an insertion. */
  onReplaceRange: (start: number, end: number, replacement: string) => void;
}): ControlledAdapterHandle {
  let listener: ((s: { text: string; caretIndex: number }) => void) | null = null;
  let keyHandler: ((e: KeyboardEvent) => boolean) | null = null;

  const installKey = () => {
    const el = opts.anchorRef.current;
    if (!el || !keyHandler) return () => {};
    const fn = (e: KeyboardEvent) => {
      if (keyHandler && keyHandler(e)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    el.addEventListener("keydown", fn);
    return () => el.removeEventListener("keydown", fn);
  };

  return withAdapterElement({
    notify(state) {
      listener?.(state);
    },
    subscribe(fn) {
      listener = fn;
      return () => {
        if (listener === fn) listener = null;
      };
    },
    replaceRange(start, end, replacement) {
      opts.onReplaceRange(start, end, replacement);
    },
    getAnchorRect() {
      const el = opts.anchorRef.current;
      return el ? el.getBoundingClientRect() : null;
    },
    onKey(handler) {
      keyHandler = handler;
      const uninstall = installKey();
      return () => {
        if (keyHandler === handler) keyHandler = null;
        uninstall();
      };
    },
  }, () => {
    const element = opts.anchorRef.current;
    if (!element) return null;
    const editable = element.getAttribute("contenteditable")?.toLowerCase();
    return element.matches("input, textarea") || element.isContentEditable || editable === "" || editable === "true" || editable === "plaintext-only" ? element : null;
  });
}
