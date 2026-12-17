// Colour-prop maps: the host picks the hue (color="violet"), so these stay
// literal by design (.ai/plans/design-tokens-and-theme-packs.md, (f)).
import type { TimeGridTone } from "./TimeGrid.types";
export const TONE_FILL: Record<TimeGridTone, string> = {
  violet: "bg-violet-500",
  emerald: "bg-emerald-500",
  sky: "bg-sky-500",
  rose: "bg-rose-500",
  amber: "bg-amber-500",
  indigo: "bg-indigo-500",
  blue: "bg-blue-500",
  zinc: "bg-zinc-500",
};
