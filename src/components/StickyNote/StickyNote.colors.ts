// Colour-prop maps: the host picks the hue (color="violet"), so these stay
// literal by design (.ai/plans/design-tokens-and-theme-packs.md, (f)).
import type { StickyNoteColor } from "./StickyNote.types";
export const colorClasses: Record<StickyNoteColor, string> = {
  yellow: "bg-amber-100 text-amber-950 dark:bg-amber-200 dark:text-amber-950",
  blue: "bg-sky-100 text-sky-950 dark:bg-sky-200 dark:text-sky-950",
  green: "bg-emerald-100 text-emerald-950 dark:bg-emerald-200 dark:text-emerald-950",
  pink: "bg-pink-100 text-pink-950 dark:bg-pink-200 dark:text-pink-950",
  violet: "bg-violet-100 text-violet-950 dark:bg-violet-200 dark:text-violet-950",
};
