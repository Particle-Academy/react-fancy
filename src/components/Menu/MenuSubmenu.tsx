import { useCallback, useId, useRef, useState, type FocusEvent, type MouseEvent } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../utils/cn";
import { concealed } from "../../utils/concealed";
import { useEscapeKey } from "../../hooks/use-escape-key";
import { useOutsideClick } from "../../hooks/use-outside-click";
import { useMenu } from "./Menu.context";
import type { MenuSubmenuProps } from "./Menu.types";

export function MenuSubmenu(props: MenuSubmenuProps) {
  const { orientation } = useMenu();
  return orientation === "vertical" ? <VerticalSubmenu {...props} /> : <HorizontalSubmenu {...props} />;
}

/**
 * A dropdown under its button. It opens on hover with a mouse, and on a click
 * for everyone else: a touch screen has no hover, and Enter and Space click.
 */
function HorizontalSubmenu({ children, label, icon, className }: MenuSubmenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const close = useCallback(() => setOpen(false), []);
  useOutsideClick(rootRef, close, open);
  useEscapeKey(() => {
    buttonRef.current?.focus();
    close();
  }, open);

  // No related target means the window lost the focus, not the menu.
  const onBlur = (event: FocusEvent) => {
    if (event.relatedTarget && !rootRef.current?.contains(event.relatedTarget)) close();
  };

  const onChoose = (event: MouseEvent) => {
    if (!open || !(event.target as Element).closest("[data-react-fancy-menu-item]")) return;
    // The item is about to be hidden, which would drop its focus on the page.
    if (event.currentTarget.contains(document.activeElement)) buttonRef.current?.focus();
    close();
  };

  return (
    <div
      ref={rootRef}
      data-react-fancy-menu-submenu=""
      onBlur={onBlur}
      className={cn("group relative", className)}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
          "text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] hover:text-[color:var(--fancy-text,var(--color-zinc-900))]",
          "dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))] dark:hover:bg-[color:var(--fancy-surface-hover-dark,color-mix(in_oklab,var(--color-zinc-800)_50%,transparent))] dark:hover:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
        )}
      >
        {icon && <span className="flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>}
        <span>{label}</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-60" />
      </button>
      <div
        id={panelId}
        onClick={onChoose}
        className={cn(
          "absolute start-0 top-full z-50 min-w-[180px] pt-1 transition-all",
          open ? "visible opacity-100" : "invisible opacity-0 group-hover:visible group-hover:opacity-100",
        )}
      >
        <div className="rounded-lg border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] py-1 shadow-lg dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]">
          {children}
        </div>
      </div>
    </div>
  );
}

/** An accordion: the items open below the button and push the rest down. */
function VerticalSubmenu({
  children,
  label,
  icon,
  defaultOpen = false,
  className,
}: MenuSubmenuProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div data-react-fancy-menu-submenu="" className={className}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
          "text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] hover:text-[color:var(--fancy-text,var(--color-zinc-900))]",
          "dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))] dark:hover:bg-[color:var(--fancy-surface-hover-dark,color-mix(in_oklab,var(--color-zinc-800)_50%,transparent))] dark:hover:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
        )}
      >
        {icon && <span className="flex h-5 w-5 shrink-0 items-center justify-center">{icon}</span>}
        <span className="flex-1 text-start">{label}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 opacity-60 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      <div
        {...concealed(!open)}
        className={cn(
          "grid transition-[grid-template-rows] duration-200",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <div className="ms-4 border-s border-[color:var(--fancy-border,var(--color-zinc-200))] ps-2 pt-1 dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))]">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

MenuSubmenu.displayName = "MenuSubmenu";
