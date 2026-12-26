import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "../../utils/cn";
import { inlineStep } from "../../utils/direction";
import { useControllableState } from "../../hooks/use-controllable-state";
import { Portal } from "../Portal";
import { Badge } from "../Badge";
import type { ToastPosition } from "./Toast.types";

export interface ToastStackProps<T> {
  /**
   * Everything to show — the stack is a VIEW of this list and owns none of it.
   * There is no limit and no timer: an item leaves only when you remove it.
   */
  items: readonly T[];
  /** One card's content, actions included. Only the front card is interactive. */
  renderItem: (item: T, state: { index: number; isFront: boolean }) => ReactNode;
  /** A stable key per item. Defaults to `item.id`, then the index. */
  getKey?: (item: T, index: number) => string;
  /** How many cards show behind the front one. Default 2. */
  depth?: number;
  /** How far each card behind peeks out above the one in front, in px. Default 8. */
  offset?: number;
  /** How much smaller each card behind is than the one in front. Default 0.05. */
  scaleStep?: number;
  /** Which item is in front, if you want to own it. Wraps; out-of-range values are clamped. */
  frontIndex?: number;
  defaultFrontIndex?: number;
  onFrontIndexChange?: (index: number) => void;
  /** A screen corner, or `"inline"` to render where it is placed. Default `"bottom-end"`: the right in LTR, the left in RTL. */
  position?: ToastPosition | "inline";
  /** The stack's accessible name. Default "Notifications". */
  label?: string;
  /** Classes for each card's shell, merged onto the defaults. */
  cardClassName?: string;
  className?: string;
}

const POSITION_STYLES: Record<ToastPosition, string> = {
  "top-start": "top-4 start-4",
  "top-end": "top-4 end-4",
  "bottom-start": "bottom-4 start-4",
  "bottom-end": "bottom-4 end-4",
  "top-right": "top-4 right-4",
  "top-left": "top-4 left-4",
  "bottom-right": "bottom-4 right-4",
  "bottom-left": "bottom-4 left-4",
};

/** Pixels of wheel travel that count as one step. A mouse notch is ~100; a trackpad sends many small ones. */
const WHEEL_STEP = 50;

const CARD =
  "rounded-xl border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] p-4 shadow-lg dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]";

function defaultKey(item: unknown, index: number): string {
  const id = (item as { id?: unknown } | null)?.id;
  return typeof id === "string" || typeof id === "number" ? String(id) : String(index);
}

function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.getAttribute("contenteditable") === "true" ||
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
  );
}

/**
 * A controlled stack of actionable toasts — approval requests, say — that the
 * person walks through rather than races.
 *
 * Built for react-fancy#33. The owner's requirements were that requests stack
 * behind each other with a slight top offset, that scrolling over the stack
 * walks through them, and that a pending request NEVER expires or disappears.
 * The last is why this is a view of the caller's list rather than a queue it
 * keeps: there is nothing here that can drop an item, because nothing here owns
 * one. (The imperative provider's `maxToasts` silently drops the oldest.)
 */
export function ToastStack<T>({
  items,
  renderItem,
  getKey = defaultKey,
  depth = 2,
  offset = 8,
  scaleStep = 0.05,
  frontIndex: controlledFront,
  defaultFrontIndex = 0,
  onFrontIndexChange,
  position = "bottom-end",
  label = "Notifications",
  cardClassName,
  className,
}: ToastStackProps<T>) {
  const [rawFront, setFront] = useControllableState(
    controlledFront,
    defaultFrontIndex,
    onFrontIndexChange,
  );
  const count = items.length;
  // Clamped for display rather than corrected through onChange: a list that
  // shrinks under a far-forward index must not make render report a change.
  const front = count === 0 ? 0 : ((rawFront % count) + count) % count;

  const stackRef = useRef<HTMLDivElement>(null);
  const wheelTravel = useRef(0);
  const live = useRef({ front, count });
  live.current = { front, count };

  const step = (by: number) => {
    const { front: current, count: n } = live.current;
    if (n < 2) return;
    setFront((((current + by) % n) + n) % n);
  };
  const stepRef = useRef(step);
  stepRef.current = step;

  /*
   * A native listener, because React's wheel listener is passive and cannot stop
   * the page scrolling underneath — and a stack that cycles AND scrolls the page
   * moves two things at once under the person's hand.
   */
  useEffect(() => {
    const el = stackRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (live.current.count < 2 || e.deltaY === 0) return;
      e.preventDefault();

      // Line or page mode: every event is a notch.
      if (e.deltaMode !== 0) {
        wheelTravel.current = 0;
        stepRef.current(Math.sign(e.deltaY));
        return;
      }
      // A notch-sized event steps at once; small trackpad deltas add up first.
      if (Math.abs(e.deltaY) >= WHEEL_STEP) {
        wheelTravel.current = 0;
        stepRef.current(Math.sign(e.deltaY));
        return;
      }
      wheelTravel.current += e.deltaY;
      if (Math.abs(wheelTravel.current) >= WHEEL_STEP) {
        stepRef.current(Math.sign(wheelTravel.current));
        wheelTravel.current = 0;
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // Re-bound when the element can change: it appears with the first item, and
    // moving between a corner and inline remounts it.
  }, [count > 0, position]);

  if (count === 0) return null;

  const visibleBehind = Math.min(Math.max(0, depth), count - 1);
  const hidden = count - 1 - visibleBehind;

  const card = (index: number, k: number) => {
    const item = items[index];
    const isFront = k === 0;
    return (
      <div
        key={getKey(item, index)}
        data-react-fancy-toast-stack-card={isFront ? "front" : "behind"}
        aria-hidden={isFront ? undefined : true}
        inert={isFront ? undefined : true}
        className={cn(
          CARD,
          "origin-top transition-transform duration-200",
          isFront ? "relative" : "pointer-events-none absolute inset-0 overflow-hidden",
          cardClassName,
        )}
        style={{
          zIndex: depth + 1 - k,
          transform: isFront ? undefined : `translateY(-${k * offset}px) scale(${1 - k * scaleStep})`,
        }}
      >
        {renderItem(item, { index, isFront })}
      </div>
    );
  };

  const stackEl = (
    <div
      ref={stackRef}
      data-react-fancy-toast-stack=""
      role="region"
      aria-label={label}
      tabIndex={0}
      onKeyDown={(e) => {
        if (isTextField(e.target)) return;
        // Left / right follow the reading direction: ArrowLeft is "next" in RTL.
        const inline = inlineStep(e.key, e.currentTarget);
        if (e.key === "ArrowDown" || inline === 1) {
          e.preventDefault();
          step(1);
        } else if (e.key === "ArrowUp" || inline === -1) {
          e.preventDefault();
          step(-1);
        }
      }}
      className={cn(
        "pointer-events-auto relative w-80 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--fancy-p-accent-500,var(--color-violet-500))] focus-visible:ring-offset-2",
        className,
      )}
      style={{ paddingTop: visibleBehind * offset }}
    >
      <div className="relative">
        {/*
         * z-index decides what paints on top; the front card sizes the box.
         * The front card comes FIRST in the DOM, then the cards behind in walk
         * order: the ones behind are absolutely positioned against this box, so
         * their place in the source changes nothing visible -- but it is what
         * a DOM query, `textContent` and copy-paste read.
         */}
        {card(front, 0)}
        {Array.from({ length: visibleBehind }, (_, i) => i + 1).map((k) =>
          card((front + k) % count, k),
        )}
      </div>
      {hidden > 0 && (
        /*
         * Opaque in BOTH themes, because it sits over the cards peeking out
         * behind the front one -- often a light image header. The soft zinc
         * Badge is `dark:bg-zinc-900/30`, which let that image through and left
         * zinc-300 text on a light screenshot (fancy-app-update#1). The dark
         * pair is overridden here, not in Badge, so every other soft badge
         * keeps its look; the ring separates it from a zinc-900 card edge.
         */
        <Badge
          data-react-fancy-toast-stack-more=""
          size="sm"
          variant="soft"
          className="absolute -top-2 end-2 z-20 bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] text-[color:var(--fancy-text-soft,var(--color-zinc-700))] shadow-sm ring-1 ring-[color:var(--fancy-border,var(--color-zinc-200))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))] dark:ring-[color:var(--fancy-border-dark,var(--color-zinc-700))]"
        >
          +{hidden}
        </Badge>
      )}
      <span data-react-fancy-toast-stack-status="" aria-live="polite" className="sr-only">
        {count > 1 ? `${front + 1} of ${count}` : ""}
      </span>
    </div>
  );

  if (position === "inline") return stackEl;

  return (
    <Portal>
      <div
        data-react-fancy-toast-stack-position={position}
        className={cn("pointer-events-none fixed z-[100]", POSITION_STYLES[position])}
      >
        {stackEl}
      </div>
    </Portal>
  );
}

ToastStack.displayName = "ToastStack";
