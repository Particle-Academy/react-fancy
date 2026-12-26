import { forwardRef, type CSSProperties } from "react";
import { cn } from "../../utils/cn";
import type { AvatarProps } from "./Avatar.types";

const glowColors = {
  on: "#a855f7", // violet — neutral
  xp: "#22c55e", // green
  achievement: "#f59e0b", // amber
} as const;

type AvatarSize = NonNullable<AvatarProps["size"]>;
type AvatarStatus = NonNullable<AvatarProps["status"]>;

const containerSizeClasses: Record<AvatarSize, string> = {
  xs: "h-6 w-6",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-16 w-16",
};

const fallbackTextSize: Record<AvatarSize, string> = {
  xs: "text-xs",
  sm: "text-xs",
  md: "text-sm",
  lg: "text-base",
  xl: "text-lg",
};

const statusSizeClasses: Record<AvatarSize, string> = {
  xs: "h-1.5 w-1.5",
  sm: "h-2 w-2",
  md: "h-2.5 w-2.5",
  lg: "h-3 w-3",
  xl: "h-4 w-4",
};

const statusColorClasses: Record<AvatarStatus, string> = {
  online: "bg-[color:var(--fancy-p-success-500,var(--color-green-500))]",
  offline: "bg-[color:var(--fancy-p-neutral-400,var(--color-zinc-400))]",
  busy: "bg-[color:var(--fancy-p-danger-500,var(--color-red-500))]",
  away: "bg-[color:var(--fancy-p-warning-500,var(--color-amber-500))]",
};

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  (
    {
      src,
      alt = "",
      fallback,
      size = "md",
      status,
      glow,
      className,
    },
    ref,
  ) => {
    const glowKey = glow === true ? "on" : glow || null;
    return (
      <div
        ref={ref}
        data-react-fancy-avatar=""
        className={cn(
          "relative inline-flex items-center justify-center rounded-full",
          containerSizeClasses[size],
          !src && "bg-[color:var(--fancy-border,var(--color-zinc-200))] dark:bg-[color:var(--fancy-border-dark,var(--color-zinc-700))]",
          className,
        )}
      >
        {glowKey && (
          <span
            aria-hidden
            data-react-fancy-avatar-glow={glowKey}
            className="fancy-avatar-glow"
            style={{ "--fancy-glow": glowColors[glowKey] } as CSSProperties}
          />
        )}
        {src ? (
          <img
            src={src}
            alt={alt}
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <span
            className={cn(
              "font-medium text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] select-none",
              fallbackTextSize[size],
            )}
          >
            {fallback}
          </span>
        )}
        {status && (
          <span
            className={cn(
              "absolute bottom-0 end-0 rounded-full ring-2 ring-[color:var(--fancy-surface,var(--color-white))] dark:ring-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
              statusSizeClasses[size],
              statusColorClasses[status],
            )}
          />
        )}
      </div>
    );
  },
);

Avatar.displayName = "Avatar";
