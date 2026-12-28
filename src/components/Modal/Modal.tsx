import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { cn } from "../../utils/cn";
import { Portal } from "../Portal";
import { ModalContext } from "./Modal.context";
import { ModalHeader } from "./ModalHeader";
import { ModalBody } from "./ModalBody";
import { ModalFooter } from "./ModalFooter";
import { useDialogFocusTrap } from "../../hooks/use-dialog-focus-trap";
import { useEscapeKey } from "../../hooks/use-escape-key";
import { useAnimation } from "../../hooks/use-animation";
import { useInertOutside } from "../../hooks/use-inert-outside";
import type { ModalProps } from "./Modal.types";

/**
 * Every size is capped against the VIEWPORT, not just the width.
 *
 * Only `full` used to carry a max-height. The other four were width-constrained
 * and vertically unbounded, so a modal with long content simply grew past the
 * bottom of the screen and the rest became unreachable — no scrollbar, because
 * there was no overflow to scroll: the box got taller instead.
 *
 * With the cap, `Modal.Body` (`flex-1 min-h-0 overflow-y-auto`) scrolls and the
 * header and footer stay put. That holds when elements sit between the panel
 * and the body, typically a `<form>` around the body and footer: the rule in
 * `styles.css` ("Dialog scrolling") passes the height down through them.
 *
 * The panel itself is `overflow-y-auto`, not `hidden`, for everything else: a
 * dialog with no `Modal.Body`, or a wrapper laid out in a way that rule does
 * not reach. Then the whole panel scrolls. It never shows a scrollbar while the
 * body does the scrolling, because then the panel's content fits.
 *
 * `dvh` over `vh` deliberately: on mobile browsers `100vh` is the tallest the
 * viewport ever gets, ignoring the address bar, so a `vh`-capped modal still
 * runs under the chrome on exactly the devices with least room. `dvh` tracks
 * the visible height. The `vh` fallback is listed first for any engine that
 * does not know `dvh` yet — an unknown unit drops the declaration, so ordering
 * is what keeps the old behaviour rather than none.
 */
const VIEWPORT_CAP = "max-h-[calc(100vh-2rem)] max-h-[calc(100dvh-2rem)]";

const SIZE_MAP = {
  sm: `max-w-sm ${VIEWPORT_CAP}`,
  md: `max-w-lg ${VIEWPORT_CAP}`,
  lg: `max-w-2xl ${VIEWPORT_CAP}`,
  xl: `max-w-4xl ${VIEWPORT_CAP}`,
  full: `max-w-[calc(100vw-2rem)] ${VIEWPORT_CAP}`,
} as const;

function ModalRoot({
  children,
  open,
  onClose,
  size = "md",
  keepMounted = false,
  returnFocusTo,
  className,
  ...rest
}: ModalProps) {
  const close = useCallback(() => onClose(), [onClose]);
  useEscapeKey(close, open);

  // Body scroll lock
  useEffect(() => {
    if (open) {
      const original = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [open]);

  const { mounted, className: animClass, ref: animRef } = useAnimation({
    open,
    enterClass: "fancy-slide-up",
    exitClass: "fancy-fade-out",
  });

  // While open, everything outside the dialog's ancestor chain is inert.
  // Before the focus trap: closing must end this first, or the opener is still
  // inert when the trap gives it the focus back; see useDialogFocusTrap.
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  useInertOutside(frame, open);

  // The panel mounts renders after `open` flips; see useDialogFocusTrap.
  const attachTrap = useDialogFocusTrap(open, true, mounted, returnFocusTo);
  const attachPanel = useCallback(
    (node: HTMLDivElement | null) => {
      (animRef as React.MutableRefObject<HTMLElement | null>).current = node;
      attachTrap(node);
    },
    [animRef, attachTrap],
  );

  // The dialog is named by Modal.Header's title (axe `aria-dialog-name`),
  // unless the host names it. Only while a header is mounted, so the reference
  // never points at an id that does not exist.
  const titleId = useId();
  const [hasTitle, setHasTitle] = useState(false);
  const registerTitle = useCallback(() => {
    setHasTitle(true);
    return () => setHasTitle(false);
  }, []);
  const hostNamed = rest["aria-label"] != null || rest["aria-labelledby"] != null;

  const ctx = useMemo(() => ({ open, close, titleId, registerTitle }), [open, close, titleId, registerTitle]);

  if (!mounted && !keepMounted) return null;

  // keepMounted: once the exit has played, the frame stays in the tree but is
  // `hidden` (display: none, so not painted, no tab stops and no live-region
  // chatter), `inert` and `aria-hidden`. Same as Drawer.
  const concealed = keepMounted && !mounted;

  return (
    <ModalContext.Provider value={ctx}>
      <Portal>
        <div
          ref={setFrame}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          hidden={concealed || undefined}
          inert={concealed || undefined}
          aria-hidden={concealed || undefined}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={close}
            aria-hidden="true"
          />
          {/* Panel */}
          <div
            ref={attachPanel}
            data-react-fancy-modal=""
            role="dialog"
            aria-modal="true"
            aria-labelledby={!hostNamed && hasTitle ? titleId : undefined}
            {...rest}
            className={cn(
              "relative flex w-full flex-col overflow-x-hidden overflow-y-auto rounded-[var(--fancy-radius-modal,var(--radius-2xl))] border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] shadow-xl dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
              SIZE_MAP[size],
              animClass,
              className,
            )}
          >
            {children}
          </div>
        </div>
      </Portal>
    </ModalContext.Provider>
  );
}

export const Modal = Object.assign(ModalRoot, {
  Header: ModalHeader,
  Body: ModalBody,
  Footer: ModalFooter,
});
