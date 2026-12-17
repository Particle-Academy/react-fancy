import { cn } from "../../utils/cn";
import { useAccordionSection } from "./AccordionPanel.context";
import type {
  AccordionPanelTriggerProps,
  SectionRenderable,
  SectionRenderState,
} from "./AccordionPanel.types";

function renderSlot(slot: SectionRenderable, state: SectionRenderState) {
  return typeof slot === "function" ? slot(state) : slot;
}

/**
 * Trigger for an AccordionPanel.Section.
 *
 * Has two visual roles, picked automatically from section state:
 *
 *   - When the section is OPEN: renders as a thin divider on the section's
 *     trailing edge. Hovering reveals an inset chevron pointing toward the
 *     section so the user knows clicking will collapse it.
 *
 *   - When the section is CLOSED: renders as a standalone chevron button
 *     in place of the section content. Clicking re-expands the section.
 *
 * Supply `children` (node or render-prop) to fully replace the default
 * rendering. The render-prop receives `{ open, toggle, orientation, id }`.
 */
export function AccordionPanelTrigger({
  children,
  className,
  "aria-label": ariaLabel,
}: AccordionPanelTriggerProps) {
  const { id, open, orientation, toggle } = useAccordionSection();
  const state: SectionRenderState = { id, open, orientation, toggle };

  // Custom render path — caller is in charge of look & feel.
  if (children !== undefined) {
    return (
      <div
        data-react-fancy-accordion-trigger=""
        data-state={open ? "open" : "closed"}
        data-orientation={orientation}
        className={className}
      >
        {renderSlot(children, state)}
      </div>
    );
  }

  // Default rendering ----------------------------------------------------

  if (open) {
    // Trailing-edge divider. The visible line is 1px (rendered via the
    // ::before pseudo-element so it stays narrow); the button's actual
    // hitbox is much wider (w-3 / h-3 = 12px) so users don't have to land
    // pixel-perfect on the line. Hovering the hitbox highlights the line
    // and reveals an inset chevron signalling "click to collapse".
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={ariaLabel ?? "Collapse section"}
        data-react-fancy-accordion-trigger=""
        data-state="open"
        data-orientation={orientation}
        className={cn(
          "group relative flex shrink-0 items-center justify-center cursor-pointer",
          "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]",
          "hover:text-[color:var(--fancy-text,var(--color-zinc-900))] dark:hover:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
          // Wide hitbox + thin visible line (drawn via ::before).
          orientation === "horizontal"
            ? "w-3 self-stretch"
            : "h-3 self-stretch",
          "before:absolute before:bg-[color:var(--fancy-border,var(--color-zinc-200))] dark:before:bg-[color:var(--fancy-border-dark,var(--color-zinc-700))]",
          "before:transition-colors group-hover:before:bg-[color:var(--fancy-p-neutral-400,var(--color-zinc-400))] dark:group-hover:before:bg-[color:var(--fancy-p-neutral-500,var(--color-zinc-500))]",
          orientation === "horizontal"
            ? "before:top-0 before:bottom-0 before:w-px before:left-1/2 before:-translate-x-1/2"
            : "before:left-0 before:right-0 before:h-px before:top-1/2 before:-translate-y-1/2",
          "transition-colors",
          className,
        )}
      >
        <ChevronIcon
          orientation={orientation}
          purpose="collapse"
          className="relative opacity-0 group-hover:opacity-100 transition-opacity"
        />
      </button>
    );
  }

  // Closed: standalone chevron button. Click to re-expand.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={ariaLabel ?? "Expand section"}
      data-react-fancy-accordion-trigger=""
      data-state="closed"
      data-orientation={orientation}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md",
        "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]",
        "hover:text-[color:var(--fancy-text,var(--color-zinc-900))] dark:hover:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
        "hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]",
        "transition-colors cursor-pointer",
        orientation === "horizontal" ? "h-8 w-6 mx-0.5" : "w-8 h-6 my-0.5",
        className,
      )}
    >
      <ChevronIcon orientation={orientation} purpose="expand" />
    </button>
  );
}

AccordionPanelTrigger.displayName = "AccordionPanelTrigger";

// ── Internal chevron ────────────────────────────────────────────────────

function ChevronIcon({
  orientation,
  purpose,
  className,
}: {
  orientation: "horizontal" | "vertical";
  /** "expand" → closed section, click to open. "collapse" → open section, click to close. */
  purpose: "expand" | "collapse";
  className?: string;
}) {
  // For horizontal: both states use a left-pointing chevron (matches the
  // screenshot convention — closed sections show ❮, open dividers reveal
  // a ❮ on hover indicating the section will collapse leftward).
  //
  // For vertical: closed shows down ⌄ (click to expand below); open
  // divider on hover shows up ⌃ (click to collapse upward).
  const transform =
    orientation === "horizontal"
      ? "rotate(180deg)"
      : purpose === "expand"
        ? "rotate(90deg)"
        : "rotate(270deg)";

  return (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform }}
      // Horizontal, it points toward the inline start, which is the right in
      // RTL. The mirror composes after the rotation; vertical is symmetric.
      className={cn(className, orientation === "horizontal" && "rtl:-scale-x-100")}
      aria-hidden="true"
    >
      <polyline points="6 4 10 8 6 12" />
    </svg>
  );
}
