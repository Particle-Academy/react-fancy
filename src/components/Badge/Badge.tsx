import { forwardRef } from "react";
import { cn } from "../../utils/cn";
import type { BadgeProps } from "./Badge.types";
import { badgeSolid, badgeOutline, badgeSoft, badgeDot } from "./Badge.colors";

type BadgeVariant = NonNullable<BadgeProps["variant"]>;
type BadgeSize = NonNullable<BadgeProps["size"]>;

// Full Tailwind v4 palette — see Badge.colors.ts (generated literal class maps).
const variantMap: Record<BadgeVariant, typeof badgeSoft> = {
  solid: badgeSolid,
  outline: badgeOutline,
  soft: badgeSoft,
};

/**
 * A badge with no `color` is neutral interface colour, so it reads the theme.
 * `color="zinc"` is the host's own choice and stays zinc. Unset, both look the same.
 */
const neutralClasses: Record<BadgeVariant, string> = {
  solid: "bg-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))] text-white dark:bg-[color:var(--fancy-p-neutral-500,var(--color-zinc-500))]",
  outline: "border border-[color:var(--fancy-p-neutral-300,var(--color-zinc-300))] text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:border-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]",
  soft: "bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:bg-[color:var(--fancy-p-neutral-900,var(--color-zinc-900))]/30 dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]",
};
const neutralDot = "bg-[color:var(--fancy-p-neutral-500,var(--color-zinc-500))]";

const sizeClasses: Record<BadgeSize, string> = {
  sm: "text-xs px-1.5 py-0.5",
  md: "text-sm px-2 py-0.5",
  lg: "text-base px-2.5 py-1",
};

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      color,
      variant = "soft",
      size = "md",
      dot = false,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <span
        ref={ref}
        data-react-fancy-badge=""
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full font-medium",
          sizeClasses[size],
          color ? variantMap[variant][color] : neutralClasses[variant],
          className,
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              "inline-block h-1.5 w-1.5 rounded-full",
              color ? badgeDot[color] : neutralDot,
            )}
          />
        )}
        {children}
      </span>
    );
  },
);

Badge.displayName = "Badge";
