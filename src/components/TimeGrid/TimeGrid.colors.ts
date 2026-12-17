// Colour-prop maps: the host picks the hue (color="violet"), so these stay
// literal by design (.ai/plans/design-tokens-and-theme-packs.md, (f)).
import type { TimeGridTone } from "./TimeGrid.types";
export const TONE_CLASSES: Record<TimeGridTone, string> = {
  violet: "bg-violet-500 hover:bg-violet-600",
  emerald: "bg-emerald-500 hover:bg-emerald-600",
  sky: "bg-sky-500 hover:bg-sky-600",
  rose: "bg-rose-500 hover:bg-rose-600",
  amber: "bg-amber-500 hover:bg-amber-600",
  indigo: "bg-indigo-500 hover:bg-indigo-600",
  blue: "bg-blue-500 hover:bg-blue-600",
  zinc: "bg-zinc-500 hover:bg-zinc-600",
};
