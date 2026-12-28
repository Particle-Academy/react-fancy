import { cloneElement, Fragment, isValidElement, useMemo, type ReactElement, type Ref } from "react";
import { composeRefs } from "../../utils/compose-refs";
import { triggerChildRef } from "../../utils/trigger-child";
import { usePopover } from "./Popover.context";
import type { PopoverAnchorProps } from "./Popover.types";

/**
 * Where the popover appears, and nothing else: no button, no popup ARIA, no tab
 * stop, no press or hover handler. For a popover the app opens itself, such as a
 * message beside a control that does its own work. `Popover.Trigger` would turn
 * that control into (or wrap it in) a button that claims to open a dialog.
 *
 * Beside a Trigger, the Anchor decides the position and the Trigger still opens.
 */
export function PopoverAnchor({ children }: PopoverAnchorProps) {
  const { setAnchor } = usePopover();

  const element =
    isValidElement(children) && children.type !== Fragment
      ? (children as ReactElement<Record<string, unknown>>)
      : null;
  const childRef = element
    ? triggerChildRef({ mode: "clone", element, aria: false })
    : undefined;
  const ref = useMemo(() => composeRefs<HTMLElement>(childRef, setAnchor), [childRef, setAnchor]);

  if (element) {
    return cloneElement(element, { ref, "data-react-fancy-popover-anchor": "" });
  }
  return (
    <span ref={ref as Ref<HTMLSpanElement>} data-react-fancy-popover-anchor="">
      {children}
    </span>
  );
}

PopoverAnchor.displayName = "PopoverAnchor";
