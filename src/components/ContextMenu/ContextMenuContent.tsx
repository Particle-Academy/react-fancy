import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "../../utils/cn";
import { Portal } from "../Portal";
import { useContextMenu } from "./ContextMenu.context";
import { useOutsideClick } from "../../hooks/use-outside-click";
import { useEscapeKey } from "../../hooks/use-escape-key";
import { floatingScrollStyle } from "../../hooks/use-floating-position";
import { useAnimation } from "../../hooks/use-animation";
import { MenuGroupProvider, MenuScrollsProvider } from "./ContextMenuSub";
import type { ContextMenuContentProps } from "./ContextMenu.types";

export function ContextMenuContent({
  children,
  className,
}: ContextMenuContentProps) {
  const { open, setOpen, position } = useContextMenu();
  const menuRef = useRef<HTMLDivElement>(null);
  // The element as STATE too: it mounts renders after `open` turns true (the
  // animation, then the Portal), so an effect keyed on `open` alone found no
  // menu and never kept it inside the viewport.
  const [menuEl, setMenuEl] = useState<HTMLDivElement | null>(null);
  const [adjusted, setAdjusted] = useState<{ x: number; y: number }>(position);
  const [maxHeight, setMaxHeight] = useState<number | undefined>(undefined);
  const rtl = position.dir === "rtl";

  const close = useCallback(() => setOpen(false), [setOpen]);
  const closeOutside = useCallback((event: MouseEvent | TouchEvent) => {
    // A submenu of a scrolling menu is in its own Portal, outside `menuRef`.
    const target = event.target;
    if (target instanceof Element && target.closest("[data-react-fancy-context-menu-sub-content]")) return;
    close();
  }, [close]);
  useOutsideClick(menuRef, closeOutside, open);
  useEscapeKey(close, open);

  // Clamp position to viewport after mount
  useEffect(() => {
    const node = menuEl;
    if (!open || !node) {
      setAdjusted(position);
      setMaxHeight(undefined);
      return;
    }
    const frame = requestAnimationFrame(() => {
      const box = node.getBoundingClientRect();
      const pad = 8;
      // Taller than the viewport: scroll. Its submenus then render in a Portal,
      // or this box's overflow would clip them.
      const limit = window.innerHeight - pad * 2;
      // Layout size, not the box: the menu is measured while it scales in.
      const full = node.offsetHeight || box.height;
      const cap = limit > 0 && full > limit ? limit : undefined;
      setMaxHeight(cap);
      const rect = { width: node.offsetWidth || box.width, height: cap ?? full };
      let x = position.x;
      let y = position.y;
      if (position.dir === "rtl") {
        // In RTL `x` is the menu's RIGHT edge (see the translate below).
        if (x - rect.width < pad) x = rect.width + pad;
        if (x > window.innerWidth - pad) x = window.innerWidth - pad;
      } else {
        if (x + rect.width > window.innerWidth - pad) x = window.innerWidth - rect.width - pad;
        if (x < pad) x = pad;
      }
      if (y + rect.height > window.innerHeight - pad) y = window.innerHeight - rect.height - pad;
      if (y < pad) y = pad;
      setAdjusted({ x, y });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, position, menuEl]);

  const { mounted, className: animClass, ref: animRef } = useAnimation({
    open,
    enterClass: "fancy-scale-in",
    exitClass: "fancy-fade-out",
  });

  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      menuRef.current = node;
      (animRef as React.MutableRefObject<HTMLElement | null>).current = node;
      setMenuEl(node);
    },
    [animRef],
  );

  if (!mounted) return null;

  return (
    <Portal>
      <div
        ref={attach}
        data-react-fancy-context-menu=""
        role="menu"
        className={cn(
          "fixed z-50 min-w-[8rem] rounded-xl border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] p-1 shadow-lg dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
          animClass,
          className,
        )}
        dir={position.dir}
        // The menu opens toward the inline END of the pointer: rightward in
        // LTR, leftward in RTL. Translating by its own width anchors the RIGHT
        // edge at the pointer with no measurement, so the first frame is
        // already on the correct side.
        style={{ ...floatingScrollStyle({ maxHeight }), left: adjusted.x, top: adjusted.y, translate: rtl ? "-100% 0" : undefined }}
      >
        <MenuScrollsProvider value={maxHeight !== undefined}>
          <MenuGroupProvider>
            {children}
          </MenuGroupProvider>
        </MenuScrollsProvider>
      </div>
    </Portal>
  );
}

ContextMenuContent.displayName = "ContextMenuContent";
