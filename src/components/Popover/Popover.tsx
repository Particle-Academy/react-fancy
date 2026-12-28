import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { PopoverContext } from "./Popover.context";
import { PopoverTrigger } from "./PopoverTrigger";
import { PopoverAnchor } from "./PopoverAnchor";
import { PopoverContent } from "./PopoverContent";
import type { PopoverProps } from "./Popover.types";

function PopoverRoot({
  children,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  placement = "bottom",
  offset = 8,
  hover = false,
  hoverDelay = 200,
  hoverCloseDelay = 300,
  haspopup = "dialog",
}: PopoverProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const anchorRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLElement>(null);
  const floatingRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A Popover.Anchor holds the position while it is mounted, whichever of the
  // two comes first in the tree; without one, the trigger does.
  const ownAnchorRef = useRef<HTMLElement | null>(null);
  const setTrigger = useCallback((node: HTMLElement | null) => {
    (triggerRef as React.MutableRefObject<HTMLElement | null>).current = node;
    if (!ownAnchorRef.current) (anchorRef as React.MutableRefObject<HTMLElement | null>).current = node;
  }, []);
  const setAnchor = useCallback((node: HTMLElement | null) => {
    ownAnchorRef.current = node;
    (anchorRef as React.MutableRefObject<HTMLElement | null>).current = node ?? triggerRef.current;
  }, []);

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  const onHoverEnter = useCallback(() => {
    if (!hover) return;
    clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => setOpen(true), hoverDelay);
  }, [hover, hoverDelay, setOpen]);

  const onHoverLeave = useCallback(() => {
    if (!hover) return;
    clearTimeout(hoverTimeoutRef.current);
    hoverTimeoutRef.current = setTimeout(() => setOpen(false), hoverCloseDelay);
  }, [hover, hoverCloseDelay, setOpen]);

  // Without this, unmounting mid-hover still reports an open to the host.
  useEffect(() => () => clearTimeout(hoverTimeoutRef.current), []);

  // The content's id: generated, unless Popover.Content was given its own.
  const autoContentId = useId();
  const [customContentId, setContentId] = useState<string | undefined>(undefined);
  const contentId = customContentId ?? autoContentId;

  const ctx = useMemo(
    () => ({
      open,
      setOpen,
      anchorRef,
      triggerRef,
      setTrigger,
      setAnchor,
      floatingRef,
      placement,
      offset,
      hover,
      onHoverEnter,
      onHoverLeave,
      contentId,
      setContentId,
      haspopup,
    }),
    [open, setOpen, setTrigger, setAnchor, placement, offset, hover, onHoverEnter, onHoverLeave, contentId, haspopup],
  );

  return (
    <PopoverContext.Provider value={ctx}>{children}</PopoverContext.Provider>
  );
}

export const Popover = Object.assign(PopoverRoot, {
  Trigger: PopoverTrigger,
  Anchor: PopoverAnchor,
  Content: PopoverContent,
});
