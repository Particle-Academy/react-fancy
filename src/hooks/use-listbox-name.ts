import { useLayoutEffect, useState, type AriaAttributes } from "react";

// The separate Autocomplete naming proposal can replace this fallback later.
export const DEFAULT_SUGGESTIONS_LABEL = "Suggestions";
type ListName = Pick<AriaAttributes, "aria-label" | "aria-labelledby">;

/** Reuse a control's name without assigning ids to labels owned by its app. */
export function readListboxName(control: HTMLElement | null, fallback: string): ListName {
  const by = control?.getAttribute("aria-labelledby")?.trim();
  if (by && by.split(/\s+/).some((id) => {
    const label = control?.ownerDocument.getElementById(id);
    return (label?.getAttribute("aria-label") ?? label?.textContent ?? "").trim();
  })) return { "aria-labelledby": by };
  const explicit = control?.getAttribute("aria-label")?.trim();
  if (explicit) return { "aria-label": explicit };
  const labels = (control as HTMLInputElement | null)?.labels;
  const associated = labels ? Array.from(labels).map((label) => label.textContent?.trim() ?? "").join(" ").trim() : "";
  return { "aria-label": associated || fallback.trim() || DEFAULT_SUGGESTIONS_LABEL };
}

export function useListboxName(control: () => HTMLElement | null, open: boolean, fallback: string): ListName {
  const [name, setName] = useState<ListName>({ "aria-label": fallback.trim() || DEFAULT_SUGGESTIONS_LABEL });
  useLayoutEffect(() => {
    if (!open) return;
    const next = readListboxName(control(), fallback);
    setName((previous) => previous["aria-label"] === next["aria-label"] && previous["aria-labelledby"] === next["aria-labelledby"] ? previous : next);
  });
  return name;
}

/** A headless picker gives back exactly the attributes it borrowed. */
export function bindListboxControl(control: HTMLElement, listId: string, activeId?: string): () => void {
  const attributes: Record<string, string | undefined> = { "aria-controls": listId, "aria-activedescendant": activeId, "aria-autocomplete": "list" };
  // A bare contenteditable has no textbox role for aria-activedescendant.
  // Native text fields and an app's explicit role already provide the role.
  if (!control.hasAttribute("role") && !control.matches("input, textarea")) attributes.role = "textbox";
  const previous = Object.keys(attributes).map((key) => [key, control.getAttribute(key)] as const);
  for (const [key, value] of Object.entries(attributes)) {
    if (value === undefined) control.removeAttribute(key);
    else control.setAttribute(key, value);
  }
  return () => {
    for (const [key, value] of previous) {
      if (value === null) control.removeAttribute(key);
      else control.setAttribute(key, value);
    }
  };
}
