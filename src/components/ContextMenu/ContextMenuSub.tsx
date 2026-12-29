import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { cn } from "../../utils/cn";
import { directionOf, isRtl, type Direction } from "../../utils/direction";
import { floatingScrollStyle } from "../../hooks/use-floating-position";
import { Portal } from "../Portal";
import type { ContextMenuSubProps, ContextMenuSubTriggerProps, ContextMenuSubContentProps } from "./ContextMenu.types";

// ---------------------------------------------------------------------------
// Sibling coordination: parent tracks which sub is active so opening one
// immediately closes any previously-open sibling.
// ---------------------------------------------------------------------------

interface MenuGroupContextValue {
  activeSubId: string | null;
  setActiveSub: (id: string | null) => void;
}

const MenuGroupContext = createContext<MenuGroupContextValue>({
  activeSubId: null,
  setActiveSub: () => {},
});

/** Wrap sibling Subs so only one is open at a time. Placed inside Content/SubContent. */
export function MenuGroupProvider({ children }: { children: React.ReactNode }) {
  const [activeSubId, setActiveSub] = useState<string | null>(null);
  return (
    <MenuGroupContext.Provider value={{ activeSubId, setActiveSub }}>
      {children}
    </MenuGroupContext.Provider>
  );
}

/**
 * Whether the menu around a Sub scrolls. A scrolling box clips what hangs
 * outside it, so its submenus render in a Portal instead of inside it.
 */
const MenuScrollsContext = createContext(false);
export const MenuScrollsProvider = MenuScrollsContext.Provider;

/** Room kept between a submenu and the viewport's edge. */
const EDGE = 8;
/** Gap between a submenu and the menu it opens from. */
const GAP = 4;

// ---------------------------------------------------------------------------
// Sub components
// ---------------------------------------------------------------------------

interface SubContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  cancelClose: () => void;
  anchorRef: RefObject<HTMLDivElement | null>;
}

const ContextMenuSubContext = createContext<SubContextValue>({
  open: false,
  setOpen: () => {},
  cancelClose: () => {},
  anchorRef: { current: null },
});

export function ContextMenuSub({ children }: ContextMenuSubProps) {
  const id = useId();
  const { activeSubId, setActiveSub } = useContext(MenuGroupContext);
  const open = activeSubId === id;
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(activeSubId);
  activeRef.current = activeSubId;

  const setOpen = useCallback((v: boolean) => {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
    setActiveSub(v ? id : null);
  }, [id, setActiveSub]);

  const scheduleClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      if (activeRef.current === id) setActiveSub(null);
    }, 150);
  }, [id, setActiveSub]);

  const cancelClose = useCallback(() => {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
  }, []);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  return (
    <div
      ref={anchorRef}
      className="relative"
      onMouseEnter={cancelClose}
      onMouseLeave={scheduleClose}
      data-react-fancy-context-menu-sub=""
    >
      <ContextMenuSubContext.Provider value={{ open, setOpen, cancelClose, anchorRef }}>
        {children}
      </ContextMenuSubContext.Provider>
    </div>
  );
}

ContextMenuSub.displayName = "ContextMenuSub";

export function ContextMenuSubTrigger({ children, className }: ContextMenuSubTriggerProps) {
  const { open, setOpen, cancelClose } = useContext(ContextMenuSubContext);

  return (
    <button
      type="button"
      data-react-fancy-context-menu-sub-trigger=""
      role="menuitem"
      aria-haspopup="menu"
      aria-expanded={open}
      className={cn(
        "flex w-full items-center justify-between rounded-lg px-3 py-2 text-start text-sm transition-colors",
        "text-[color:var(--fancy-text-soft,var(--color-zinc-700))] hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]",
        open && "bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]",
        className,
      )}
      onMouseEnter={() => {
        cancelClose();
        setOpen(true);
      }}
      onClick={() => setOpen(!open)}
    >
      <span>{children}</span>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ms-2 opacity-50 rtl:-scale-x-100">
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </button>
  );
}

ContextMenuSubTrigger.displayName = "ContextMenuSubTrigger";

const SUB_CONTENT_CLASS =
  "z-50 min-w-[8rem] rounded-xl border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] p-1 shadow-lg dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]";

export function ContextMenuSubContent(props: ContextMenuSubContentProps) {
  const { open } = useContext(ContextMenuSubContext);
  const parentScrolls = useContext(MenuScrollsContext);

  // The panels mount per opening, so each one measures itself from scratch: a
  // leftover offset would be measured as "it fits" and dropped.
  if (!open) return null;
  return parentScrolls ? <FloatingSubPanel {...props} /> : <InlineSubPanel {...props} />;
}

ContextMenuSubContent.displayName = "ContextMenuSubContent";

/** The submenu inside its menu: the usual case, a menu that does not scroll. */
function InlineSubPanel({ children, className }: ContextMenuSubContentProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [flipLeft, setFlipLeft] = useState(false);
  const [topOffset, setTopOffset] = useState(0);
  const [maxHeight, setMaxHeight] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();

    // Horizontal: the submenu opens toward the inline END; flip it to the
    // inline start if that edge overflows (the right in LTR, the left in RTL).
    setFlipLeft(
      isRtl(ref.current) ? rect.left < EDGE : rect.right > window.innerWidth - EDGE,
    );

    // Vertical: shift up if overflowing bottom, cap height if still too tall
    const overflow = rect.bottom - (window.innerHeight - EDGE);
    if (overflow > 0) {
      const shifted = Math.min(overflow, rect.top - EDGE);
      setTopOffset(-shifted);
      if (overflow > shifted) setMaxHeight(window.innerHeight - EDGE * 2);
    }
  }, []);

  return (
    <div
      ref={ref}
      data-react-fancy-context-menu-sub-content=""
      role="menu"
      className={cn(
        "absolute",
        SUB_CONTENT_CLASS,
        flipLeft ? "end-full me-1" : "start-full ms-1",
        className,
      )}
      style={{ ...floatingScrollStyle({ maxHeight }), top: topOffset }}
    >
      <MenuScrollsProvider value={maxHeight !== undefined}>
        <MenuGroupProvider>
          {children}
        </MenuGroupProvider>
      </MenuScrollsProvider>
    </div>
  );
}

interface FloatingSubPosition {
  left: number;
  top: number;
  maxHeight?: number;
  dir: Direction;
}

/** The submenu of a menu that scrolls: in a Portal, beside its trigger. */
function FloatingSubPanel({ children, className }: ContextMenuSubContentProps) {
  const { anchorRef } = useContext(ContextMenuSubContext);
  // State, not a ref: the Portal mounts its content a render later.
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [position, setPosition] = useState<FloatingSubPosition | null>(null);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!panel || !anchor) return;
    const place = () => {
      const at = anchor.getBoundingClientRect();
      const dir = directionOf(anchor);
      const width = panel.offsetWidth;
      // The content's own height, also while the panel is already capped.
      const full = Math.max(panel.offsetHeight, panel.scrollHeight + panel.offsetHeight - panel.clientHeight);
      const limit = window.innerHeight - EDGE * 2;
      const maxHeight = limit > 0 && full > limit ? limit : undefined;

      const right = at.right + GAP;
      const left = at.left - width - GAP;
      const fitsRight = right + width <= window.innerWidth - EDGE;
      const fitsLeft = left >= EDGE;
      const x = dir === "rtl" ? (fitsLeft ? left : right) : fitsRight ? right : left;
      const y = Math.min(at.top, window.innerHeight - EDGE - (maxHeight ?? full));
      setPosition({
        left: Math.max(EDGE, Math.min(x, window.innerWidth - width - EDGE)),
        top: Math.max(EDGE, y),
        maxHeight,
        dir,
      });
    };
    place();
    // Stay beside the trigger while the menu scrolls under the pointer.
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [panel, anchorRef]);

  return (
    <Portal>
      <div
        ref={setPanel}
        data-react-fancy-context-menu-sub-content=""
        role="menu"
        dir={position?.dir}
        className={cn("fixed", SUB_CONTENT_CLASS, className)}
        style={{
          ...floatingScrollStyle({ maxHeight: position?.maxHeight }),
          left: position?.left ?? 0,
          top: position?.top ?? 0,
          visibility: position ? undefined : "hidden",
        }}
      >
        <MenuScrollsProvider value={position?.maxHeight !== undefined}>
          <MenuGroupProvider>
            {children}
          </MenuGroupProvider>
        </MenuScrollsProvider>
      </div>
    </Portal>
  );
}
