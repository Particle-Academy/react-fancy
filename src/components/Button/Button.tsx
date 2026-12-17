import { forwardRef, type AnchorHTMLAttributes, type ElementType, type ForwardedRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";
import { sanitizeComponentHref } from "../../utils/sanitize";
import { resolve } from "../../data/emoji-utils";
import { Icon } from "../Icon/Icon";
import type { ButtonProps } from "./Button.types";
import type { ButtonColor, Size } from "../../utils/types";
import {
  buttonColorClasses as colorClasses,
  buttonGhostClasses as ghostColorClasses,
} from "./Button.colors";

const iconSizeMap: Record<Size, "xs" | "sm" | "md" | "lg" | "xl"> = {
  xs: "xs",
  sm: "xs",
  md: "sm",
  lg: "md",
  xl: "lg",
};

const alertIconSizeMap: Record<Size, "xs" | "sm" | "md" | "lg" | "xl"> = {
  xs: "xs",
  sm: "xs",
  md: "xs",
  lg: "sm",
  xl: "sm",
};

// ---------------------------------------------------------------------------
// Color classes
//
// Solid + ghost color maps live in ./Button.colors (AUTO-GENERATED, all 22
// Tailwind v4 hues as literal strings). The state-color classes below
// (default/active/checked/warn) branch on flags, not specific colors.
// ---------------------------------------------------------------------------

// The default button's fill reads the theme tokens, like its text and border
// already did, so a host palette reaches it. Each fallback is the colour it
// used before: light is the surface (white), dark is the muted surface
// (zinc-800), and the light hover is surface-hover / border-strong. The dark
// hover stays zinc-700: no role defaults to it (surface-hover-dark is a
// translucent zinc-800, which would all but erase the hover on a zinc-800
// button), so tokenising it would change every host that sets nothing.
const defaultClasses =
  "bg-[color:var(--fancy-surface,var(--color-white))] text-[color:var(--fancy-text-soft,var(--color-zinc-700))] border border-[color:var(--fancy-border,var(--color-zinc-200))] hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] hover:border-[color:var(--fancy-border-strong,var(--color-zinc-500))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:hover:bg-[color:var(--fancy-p-neutral-700,var(--color-zinc-700))]";

// Active and checked follow the solid map's shades (scripts/solid-shades.cjs):
// the lightest fill where white text clears 4.5:1, one step darker on hover.
//
// Active (with no `color`) reads the kit accent, the way the success fill reads
// its token: fill, border and hover all take `--fancy-accent`, and each falls
// back to the exact blue it painted before, so a host that sets nothing sees no
// change. An explicit `color` never reaches this branch.
const activeClasses =
  "bg-[color:var(--fancy-accent,var(--color-blue-600))] text-white border border-[color:var(--fancy-accent,var(--color-blue-700))] hover:bg-[color:var(--fancy-accent,var(--color-blue-700))] dark:bg-[color:var(--fancy-accent-dark,var(--color-blue-700))] dark:border-[color:var(--fancy-accent-dark,var(--color-blue-600))] dark:hover:bg-[color:var(--fancy-accent-dark,var(--color-blue-600))]";

const checkedClasses =
  "bg-[color:var(--fancy-p-success-700,var(--color-emerald-700))] text-white border border-[color:var(--fancy-p-success-800,var(--color-emerald-800))] hover:bg-[color:var(--fancy-p-success-800,var(--color-emerald-800))] dark:bg-[color:var(--fancy-p-success-800,var(--color-emerald-800))] dark:border-[color:var(--fancy-p-success-700,var(--color-emerald-700))] dark:hover:bg-[color:var(--fancy-p-success-700,var(--color-emerald-700))]";

const warnClasses =
  "bg-[color:var(--fancy-p-warning-50,var(--color-amber-50))] text-[color:var(--fancy-p-warning-700,var(--color-amber-700))] border border-[color:var(--fancy-p-warning-200,var(--color-amber-200))] hover:bg-[color:var(--fancy-p-warning-100,var(--color-amber-100))] dark:bg-[color:var(--fancy-p-warning-900,var(--color-amber-900))]/30 dark:text-[color:var(--fancy-p-warning-300,var(--color-amber-300))] dark:border-[color:var(--fancy-p-warning-700,var(--color-amber-700))] dark:hover:bg-[color:var(--fancy-p-warning-900,var(--color-amber-900))]/50";

const ghostDefaultClasses =
  "bg-transparent text-[color:var(--fancy-text-soft,var(--color-zinc-700))] hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]";

const ghostActiveClasses =
  "bg-[color:var(--fancy-p-info-50,var(--color-blue-50))] text-[color:var(--fancy-p-info-700,var(--color-blue-700))] hover:bg-[color:var(--fancy-p-info-100,var(--color-blue-100))] dark:bg-[color:var(--fancy-p-info-950,var(--color-blue-950))]/50 dark:text-[color:var(--fancy-p-info-300,var(--color-blue-300))] dark:hover:bg-[color:var(--fancy-p-info-950,var(--color-blue-950))]";

const ghostCheckedClasses =
  "bg-[color:var(--fancy-p-success-50,var(--color-emerald-50))] text-[color:var(--fancy-p-success-700,var(--color-emerald-700))] hover:bg-[color:var(--fancy-p-success-100,var(--color-emerald-100))] dark:bg-[color:var(--fancy-p-success-950,var(--color-emerald-950))]/50 dark:text-[color:var(--fancy-p-success-300,var(--color-emerald-300))] dark:hover:bg-[color:var(--fancy-p-success-950,var(--color-emerald-950))]";

const ghostWarnClasses =
  "bg-transparent text-[color:var(--fancy-p-warning-700,var(--color-amber-700))] hover:bg-[color:var(--fancy-p-warning-50,var(--color-amber-50))] dark:text-[color:var(--fancy-p-warning-300,var(--color-amber-300))] dark:hover:bg-[color:var(--fancy-p-warning-950,var(--color-amber-950))]/50";

// ---------------------------------------------------------------------------
// Size helpers
// ---------------------------------------------------------------------------

const horizontalSize: Record<Size, string> = {
  xs: "px-2 py-1 text-xs",
  sm: "px-2 py-1 text-xs",
  md: "px-3 py-1.5 text-sm",
  lg: "px-4 py-2.5 text-base",
  xl: "px-5 py-3 text-lg",
};

const circleSize: Record<Size, string> = {
  xs: "w-7 h-7 text-xs",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-14 h-14 text-lg",
};

const iconSize: Record<Size, string> = {
  xs: "w-3 h-3",
  sm: "w-3 h-3",
  md: "w-4 h-4",
  lg: "w-5 h-5",
  xl: "w-6 h-6",
};

const avatarSize: Record<Size, string> = {
  xs: "w-4 h-4",
  sm: "w-4 h-4",
  md: "w-5 h-5",
  lg: "w-6 h-6",
  xl: "w-7 h-7",
};

const alertIconSize: Record<Size, string> = {
  xs: "w-2 h-2",
  sm: "w-2.5 h-2.5",
  md: "w-3 h-3",
  lg: "w-4 h-4",
  xl: "w-4 h-4",
};

const badgeSize: Record<Size, string> = {
  xs: "text-[10px] px-1 min-w-[14px] h-3.5",
  sm: "text-[10px] px-1.5 min-w-[16px] h-4",
  md: "text-[11px] px-1.5 min-w-[18px] h-[18px]",
  lg: "text-xs px-2 min-w-[22px] h-5",
  xl: "text-xs px-2 min-w-[24px] h-5",
};

const externalIconOffset: Record<Size, string> = {
  xs: "0.75rem",
  sm: "0.75rem",
  md: "1rem",
  lg: "1.25rem",
  xl: "1.5rem",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isColored(color?: ButtonColor, active?: boolean, checked?: boolean): boolean {
  return !!(color || active || checked);
}

function getColorClasses(
  color?: ButtonColor,
  active?: boolean,
  checked?: boolean,
  warn?: boolean,
  ghost?: boolean,
): string {
  if (ghost) {
    if (color) return ghostColorClasses[color];
    if (checked) return ghostCheckedClasses;
    if (active) return ghostActiveClasses;
    if (warn) return ghostWarnClasses;
    return ghostDefaultClasses;
  }
  if (color) return colorClasses[color];
  if (checked) return checkedClasses;
  if (active) return activeClasses;
  if (warn) return warnClasses;
  return defaultClasses;
}

function getIconColorClasses(
  color?: ButtonColor,
  active?: boolean,
  checked?: boolean,
  warn?: boolean,
  ghost?: boolean,
): string {
  if (ghost) {
    // Ghost variant: icon inherits currentColor from the button text
    return "text-current";
  }
  // A filled button's icon takes the label's colour — whatever that colour class
  // says, including a host's per-mode `text-brand-contrast` and the dark labels on
  // amber / yellow / lime. Hard-coded white was invisible on any light fill.
  if (color || active || checked) return "text-current";
  if (warn) return "text-[color:var(--fancy-p-warning-600,var(--color-amber-600))] dark:text-[color:var(--fancy-p-warning-400,var(--color-amber-400))]";
  return "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]";
}

function getBadgeClasses(
  color?: ButtonColor,
  active?: boolean,
  checked?: boolean,
  warn?: boolean,
  ghost?: boolean,
): string {
  if (ghost) {
    return "bg-current/10 text-current";
  }
  // Tinted with the label's own colour, for the same reason as the icon.
  if (isColored(color, active, checked)) return "bg-current/20 text-current";
  if (warn) return "bg-[color:var(--fancy-p-warning-200,var(--color-amber-200))] text-[color:var(--fancy-p-warning-800,var(--color-amber-800))] dark:bg-[color:var(--fancy-p-warning-800,var(--color-amber-800))] dark:text-[color:var(--fancy-p-warning-200,var(--color-amber-200))]";
  return "bg-[color:var(--fancy-p-neutral-200,var(--color-zinc-200))] text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:bg-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))] dark:text-[color:var(--fancy-p-neutral-200,var(--color-zinc-200))]";
}

// ---------------------------------------------------------------------------
// Placement parsing
// ---------------------------------------------------------------------------

type PlacementAxis = "left" | "right" | "top" | "bottom";

function parsePlacement(iconPlace: string): { primary: PlacementAxis; secondary?: PlacementAxis } {
  const parts = iconPlace.split(" ") as PlacementAxis[];
  return { primary: parts[0], secondary: parts[1] };
}

function isVerticalPrimary(primary: PlacementAxis): boolean {
  return primary === "top" || primary === "bottom";
}

// ---------------------------------------------------------------------------
// Sort parsing
// ---------------------------------------------------------------------------

type ElementKey = "e" | "i" | "a" | "b";
const DEFAULT_SORT = "eiab";

function parseSortOrder(sort?: string): ElementKey[] {
  const chars = (sort ?? DEFAULT_SORT).split("") as ElementKey[];
  const valid: ElementKey[] = [];
  const seen = new Set<string>();
  for (const c of chars) {
    if ("eiab".includes(c) && !seen.has(c)) {
      valid.push(c);
      seen.add(c);
    }
  }
  // Add missing keys in default order
  for (const c of DEFAULT_SORT.split("") as ElementKey[]) {
    if (!seen.has(c)) valid.push(c);
  }
  return valid;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      className,
      variant = "default",
      color,
      size = "md",
      active,
      checked,
      warn,
      alert: alertProp,
      icon,
      iconTrailing,
      iconPlace = "left",
      alertIcon,
      alertIconTrailing,
      emoji,
      emojiTrailing,
      avatar,
      avatarTrailing,
      badge,
      badgeTrailing,
      sort,
      loading = false,
      disabled,
      href,
      as: As,
      responsive,
      labelClassName,
      ...props
    },
    ref,
  ) => {
    const isCircle = variant === "circle";
    const isGhost = variant === "ghost";
    const { primary, secondary } = parsePlacement(iconPlace);
    const isVertical = isVerticalPrimary(primary);
    const isCompound = !!secondary;
    const needsWrapper = isVertical || isCompound;
    const isReversed = iconPlace === "right";

    // -----------------------------------------------------------------------
    // Sizing — always use horizontalSize for the button itself
    // -----------------------------------------------------------------------
    const sizeClass = isCircle ? circleSize[size] : horizontalSize[size];

    // -----------------------------------------------------------------------
    // Build decorative elements
    // -----------------------------------------------------------------------
    const iconColorCls = getIconColorClasses(color, active, checked, warn, isGhost);

    const buildElement = (key: ElementKey, trailing: boolean): ReactNode => {
      switch (key) {
        case "e": {
          const slug = trailing ? emojiTrailing : emoji;
          if (!slug) return null;
          const char = resolve(slug);
          if (!char) return null;
          return (
            <span key={`emoji-${trailing ? "t" : "l"}`} data-action-emoji>
              {char}
            </span>
          );
        }
        case "i": {
          if (loading && !trailing) {
            return (
              <span
                key="spinner"
                className={cn("animate-spin border-2 border-current border-t-transparent rounded-full", iconSize[size])}
              />
            );
          }
          const iconSlug = trailing ? iconTrailing : icon;
          if (!iconSlug) return null;
          // For vertical/compound placements, icons render outside the button — not inside
          if (needsWrapper) return null;
          return (
            <span
              key={`icon-${trailing ? "t" : "l"}`}
              data-action-icon={trailing ? "trailing" : "leading"}
              className={cn("inline-flex items-center flex-shrink-0", iconColorCls)}
            >
              <Icon name={iconSlug} size={iconSizeMap[size]} />
            </span>
          );
        }
        case "a": {
          if (!avatar) return null;
          const isTrailing = avatarTrailing ?? false;
          if (isTrailing !== trailing) return null;
          return (
            <img
              key="avatar"
              src={avatar}
              alt=""
              className={cn(avatarSize[size], "rounded-full object-cover flex-shrink-0")}
              data-action-avatar
            />
          );
        }
        case "b": {
          if (!badge) return null;
          const isTrailing = badgeTrailing ?? false;
          if (isTrailing !== trailing) return null;
          return (
            <span
              key="badge"
              className={cn(
                "inline-flex items-center justify-center font-medium rounded-full",
                badgeSize[size],
                getBadgeClasses(color, active, checked, warn, isGhost),
              )}
              data-action-badge
            >
              {badge}
            </span>
          );
        }
        default:
          return null;
      }
    };

    // Alert icon element
    const renderAlertIcon = (trailing: boolean): ReactNode => {
      if (!alertIcon) return null;
      const isTrailing = alertIconTrailing ?? false;
      if (isTrailing !== trailing) return null;
      const alertIconEl = <Icon name={alertIcon} size={alertIconSizeMap[size]} />;
      return (
        <span
          key="alert-icon"
          className="relative inline-flex flex-shrink-0"
          data-action-alert
        >
          <span className="text-[color:var(--fancy-p-danger-500,var(--color-red-500))] dark:text-[color:var(--fancy-error-dark,var(--color-red-400))] animate-pulse">
            {alertIconEl}
          </span>
          <span className="absolute inset-0 flex items-center justify-center text-[color:var(--fancy-p-danger-400,var(--color-red-400))] dark:text-[color:var(--fancy-p-danger-300,var(--color-red-300))] animate-ping opacity-75">
            {alertIconEl}
          </span>
        </span>
      );
    };

    const sortOrder = parseSortOrder(sort);

    const leadingElements: ReactNode[] = [];
    const trailingElements: ReactNode[] = [];

    for (const key of sortOrder) {
      const leading = buildElement(key, false);
      if (leading) leadingElements.push(leading);
      const trailing = buildElement(key, true);
      if (trailing) trailingElements.push(trailing);
    }

    // Insert alert icon
    const leadingAlert = renderAlertIcon(false);
    if (leadingAlert) leadingElements.push(leadingAlert);
    const trailingAlert = renderAlertIcon(true);
    if (trailingAlert) trailingElements.push(trailingAlert);

    // -----------------------------------------------------------------------
    // Classes
    // -----------------------------------------------------------------------
    const classes = cn(
      // `text-left` overrides the UA <button> center default so a wrapped,
      // width-constrained multi-word label stacks left-aligned. Overridable —
      // twMerge lets a `text-center` / `text-right` in `className` win.
      "inline-flex items-center justify-center text-start font-medium transition-all duration-200",
      // `focus-visible:`, not `focus:` — `:focus` also matches a MOUSE-clicked
      // button, so a clicked Button kept its ring until focus moved, and with no
      // ring colour the ring fell back to currentColor (a thick near-black
      // outline on a highlighted row). The colour + offset come from the same
      // focus / surface tokens FileUpload's dropzone uses, so dark mode gets a
      // blue-400 ring and no white offset gap.
      "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
      "focus-visible:ring-[color:var(--fancy-focus,var(--color-blue-500))] focus-visible:ring-offset-[color:var(--fancy-surface,var(--color-white))]",
      "dark:focus-visible:ring-[color:var(--fancy-focus-dark,var(--color-blue-400))] dark:focus-visible:ring-offset-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
      // Tailwind v4 preflight gives <button> `cursor: default`, so an enabled
      // Button showed the arrow. Disabled / loading keep not-allowed via the
      // `disabled:` variant; a consumer cursor class in `className` wins.
      "cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
      isCircle ? "rounded-full" : "rounded-lg",
      sizeClass,
      getColorClasses(color, active, checked, warn, isGhost),
      !isCircle && !needsWrapper && "gap-2",
      !isCircle && needsWrapper && "gap-2",
      isReversed && !needsWrapper && "flex-row-reverse",
      alertProp && "animate-pulse",
      className,
    );

    // -----------------------------------------------------------------------
    // Content
    // -----------------------------------------------------------------------
    const content = isCircle ? (
      <>
        {loading ? (
          <span
            className={cn(
              "animate-spin border-2 border-current border-t-transparent rounded-full",
              iconSize[size],
            )}
          />
        ) : (
          icon ? <Icon name={icon} size={iconSizeMap[size]} /> : children
        )}
      </>
    ) : (
      <>
        {leadingElements}
        {children != null && (
          <span
            data-react-fancy-button-label=""
            className={cn(
              // A button narrower than its label WRAPS the label inside itself
              // (left-aligned, via the button's `text-left`); the icon is its own
              // shrink-0 flex item, so it stays put beside the text. `min-w-0`
              // lets the span shrink below its text. Words are never split
              // (measured: in the showcase's 104px column `break-words` turned
              // "customer" into "custome/r"). Unconstrained, nothing wraps and
              // the button looks as it always did.
              //
              // No white-space class here, on purpose: `labelClassName="truncate"`
              // must win uncontested to give one line with an ellipsis, and a
              // `whitespace-normal` would fight its nowrap in the cascade.
              // (5.54.0 and earlier forced `whitespace-nowrap`, so a constrained
              // label spilled out of the button and over its neighbours.)
              "min-w-0",
              // `responsive` collapses to icon-only when squeezed, while keeping
              // the label readable to screen readers.
              responsive && "sr-only sm:not-sr-only",
              labelClassName,
            )}
          >
            {children}
          </span>
        )}
        {trailingElements}
      </>
    );

    // -----------------------------------------------------------------------
    // Build the button element
    // -----------------------------------------------------------------------
    const safeHref = sanitizeComponentHref("Button", href);
    // Anchor mode renders `as` when provided (e.g. a router's <Link> for
    // client-side navigation — Inertia, React Router, Next). Previously `as`
    // fell through ...props onto the <a> where React silently DROPS a
    // function-valued unknown attribute — so `<Button as={Link}>` looked fine
    // but did a full page load. `as` only applies in anchor mode; without an
    // href (or when disabled) the plain <button> renders as always.
    const Anchor = (As ?? "a") as ElementType;
    const buttonEl = safeHref && !disabled ? (
      // Anchor mode forwards the same rest props as the <button> branch so
      // onClick / target / rel / ref / ARIA / data-* reach the <a> (issue #7).
      <Anchor
        ref={ref as ForwardedRef<HTMLAnchorElement>}
        href={safeHref}
        className={classes}
        data-react-fancy-button=""
        data-react-fancy-action=""
        aria-busy={loading || undefined}
        {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </Anchor>
    ) : (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || loading}
        data-react-fancy-button=""
        data-react-fancy-action=""
        // Present only while loading (never aria-busy="false"); spread before
        // props so a consumer-passed aria-busy still wins.
        aria-busy={loading || undefined}
        {...props}
        // 6.0.0: `type="button"` unless the caller says otherwise. A bare
        // <button> is `submit` by HTML default, so through 5.x every Button in
        // a <form> (a Cancel, a toolbar toggle, the kit's own internal buttons)
        // submitted it. AFTER the spread, read with `??`, so an explicit
        // `submit` / `reset` / `button` wins and `type={undefined}` still gets
        // the default rather than silently reverting to submit.
        type={props.type ?? "button"}
      >
        {content}
      </button>
    );

    // -----------------------------------------------------------------------
    // Wrap for vertical/compound icon placement
    // The icon is absolutely positioned so it never shifts the button.
    // -----------------------------------------------------------------------
    if (needsWrapper && (icon || iconTrailing)) {
      const iconSlug = icon ?? iconTrailing;
      const offset = externalIconOffset[size];

      // Determine position styles for the icon
      const posStyle: React.CSSProperties = { position: "absolute" };

      // Primary axis: which side of the button
      if (primary === "top") {
        posStyle.bottom = "100%";
        posStyle.marginBottom = "0.125rem";
      } else if (primary === "bottom") {
        posStyle.top = "100%";
        posStyle.marginTop = "0.125rem";
      } else if (primary === "left") {
        posStyle.right = "100%";
        posStyle.marginRight = "0.125rem";
      } else if (primary === "right") {
        posStyle.left = "100%";
        posStyle.marginLeft = "0.125rem";
      }

      // Secondary axis: cross-axis alignment
      if (isVerticalPrimary(primary)) {
        // Vertical primary → secondary controls horizontal position
        if (secondary === "left") {
          posStyle.left = "0";
        } else if (secondary === "right") {
          posStyle.right = "0";
        } else {
          // center (default)
          posStyle.left = "50%";
          posStyle.transform = "translateX(-50%)";
        }
      } else {
        // Horizontal primary → secondary controls vertical position
        if (secondary === "top") {
          posStyle.top = "0";
        } else if (secondary === "bottom") {
          posStyle.bottom = "0";
        } else {
          // center (default)
          posStyle.top = "50%";
          posStyle.transform = "translateY(-50%)";
        }
      }

      const externalIcon = (
        <span
          className={cn("absolute flex-shrink-0", iconColorCls)}
          style={posStyle}
        >
          <Icon name={iconSlug!} size={iconSizeMap[size]} />
        </span>
      );

      return (
        <span
          data-react-fancy-action-group=""
          className="relative inline-flex"
        >
          {buttonEl}
          {externalIcon}
        </span>
      );
    }

    return buttonEl;
  },
);

Button.displayName = "Button";

/**
 * @deprecated Renamed to {@link Button}. `Action` remains as an alias for
 * backward compatibility and will be removed in a future major version.
 * Prefer importing `Button` from "@particle-academy/react-fancy".
 */
export const Action = Button;
