// Literal Tailwind class strings for every color in the v4 palette so the
// scanner can detect them in the published dist (template-built names are
// invisible to Tailwind's JIT). Shades follow badgeSolid: 600 / dark 500 for
// the thumb, never lighter than the shade where white clears 4.5:1
// (scripts/solid-shades.cjs; one shade in both modes where they meet, 6.19.1),
// with dark label text on the light hues (amber, yellow, lime).
import type { Color } from "../../../utils/types";

export type MultiSwitchColorClasses = {
  /** The selected thumb's fill. */
  thumb: string;
  /** The selected option's label, readable on the thumb. */
  text: string;
  /** The container border while this option is selected. */
  border: string;
};

export const multiSwitchColorClasses: Record<Color, MultiSwitchColorClasses> = {
  // The host's colour, from CSS variables -- no dark: variant, because a
  // host that themes per mode scopes the variables themselves.
  brand: { thumb: "bg-brand", text: "text-brand-contrast", border: "border-brand" },
  slate: { thumb: "bg-slate-600 dark:bg-slate-500", text: "text-white", border: "border-slate-500 dark:border-slate-400" },
  gray: { thumb: "bg-gray-600 dark:bg-gray-500", text: "text-white", border: "border-gray-500 dark:border-gray-400" },
  zinc: { thumb: "bg-zinc-600 dark:bg-zinc-500", text: "text-white", border: "border-zinc-500 dark:border-zinc-400" },
  neutral: { thumb: "bg-neutral-600 dark:bg-neutral-500", text: "text-white", border: "border-neutral-500 dark:border-neutral-400" },
  stone: { thumb: "bg-stone-600 dark:bg-stone-500", text: "text-white", border: "border-stone-500 dark:border-stone-400" },
  red: { thumb: "bg-red-600", text: "text-white", border: "border-red-500 dark:border-red-400" },
  orange: { thumb: "bg-orange-700", text: "text-white", border: "border-orange-500 dark:border-orange-400" },
  amber: { thumb: "bg-amber-400 dark:bg-amber-300", text: "text-amber-950", border: "border-amber-500 dark:border-amber-400" },
  yellow: { thumb: "bg-yellow-400 dark:bg-yellow-300", text: "text-yellow-950", border: "border-yellow-500 dark:border-yellow-400" },
  lime: { thumb: "bg-lime-400 dark:bg-lime-300", text: "text-lime-950", border: "border-lime-500 dark:border-lime-400" },
  green: { thumb: "bg-green-700", text: "text-white", border: "border-green-500 dark:border-green-400" },
  emerald: { thumb: "bg-emerald-700", text: "text-white", border: "border-emerald-500 dark:border-emerald-400" },
  teal: { thumb: "bg-teal-700", text: "text-white", border: "border-teal-500 dark:border-teal-400" },
  cyan: { thumb: "bg-cyan-700", text: "text-white", border: "border-cyan-500 dark:border-cyan-400" },
  sky: { thumb: "bg-sky-700", text: "text-white", border: "border-sky-500 dark:border-sky-400" },
  blue: { thumb: "bg-blue-600", text: "text-white", border: "border-blue-500 dark:border-blue-400" },
  indigo: { thumb: "bg-indigo-600 dark:bg-indigo-500", text: "text-white", border: "border-indigo-500 dark:border-indigo-400" },
  violet: { thumb: "bg-violet-600", text: "text-white", border: "border-violet-500 dark:border-violet-400" },
  purple: { thumb: "bg-purple-600", text: "text-white", border: "border-purple-500 dark:border-purple-400" },
  fuchsia: { thumb: "bg-fuchsia-600", text: "text-white", border: "border-fuchsia-500 dark:border-fuchsia-400" },
  pink: { thumb: "bg-pink-600", text: "text-white", border: "border-pink-500 dark:border-pink-400" },
  rose: { thumb: "bg-rose-600", text: "text-white", border: "border-rose-500 dark:border-rose-400" },
  // intents:start (scripts/add-intent-colors.cjs)
  accent: { thumb: "bg-[color:var(--fancy-p-accent-600,var(--color-violet-600))]", text: "text-white", border: "border-[color:var(--fancy-p-accent-500,var(--color-violet-500))] dark:border-[color:var(--fancy-p-accent-400,var(--color-violet-400))]" },
  info: { thumb: "bg-[color:var(--fancy-p-info-600,var(--color-blue-600))]", text: "text-white", border: "border-[color:var(--fancy-p-info-500,var(--color-blue-500))] dark:border-[color:var(--fancy-p-info-400,var(--color-blue-400))]" },
  success: { thumb: "bg-[color:var(--fancy-p-success-700,var(--color-emerald-700))]", text: "text-white", border: "border-[color:var(--fancy-p-success-500,var(--color-emerald-500))] dark:border-[color:var(--fancy-p-success-400,var(--color-emerald-400))]" },
  warning: { thumb: "bg-[color:var(--fancy-p-warning-400,var(--color-amber-400))] dark:bg-[color:var(--fancy-p-warning-300,var(--color-amber-300))]", text: "text-[color:var(--fancy-p-warning-950,var(--color-amber-950))]", border: "border-[color:var(--fancy-p-warning-500,var(--color-amber-500))] dark:border-[color:var(--fancy-p-warning-400,var(--color-amber-400))]" },
  danger: { thumb: "bg-[color:var(--fancy-p-danger-600,var(--color-red-600))]", text: "text-white", border: "border-[color:var(--fancy-p-danger-500,var(--color-red-500))] dark:border-[color:var(--fancy-p-danger-400,var(--color-red-400))]" },
  // intents:end
};
