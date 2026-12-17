import { cn } from "../../utils/cn";
import { useContextMenu } from "./ContextMenu.context";
import type { ContextMenuItemProps } from "./ContextMenu.types";

export function ContextMenuItem({
  children,
  onClick,
  disabled = false,
  danger = false,
  className,
}: ContextMenuItemProps) {
  const { setOpen } = useContextMenu();

  return (
    <button
      type="button"
      data-react-fancy-context-menu-item=""
      role="menuitem"
      disabled={disabled}
      aria-disabled={disabled}
      className={cn(
        "flex w-full items-center rounded-lg px-3 py-2 text-start text-sm transition-colors",
        danger
          ? "text-[color:var(--fancy-error,var(--color-red-600))] hover:bg-[color:var(--fancy-p-danger-50,var(--color-red-50))] dark:text-[color:var(--fancy-error-dark,var(--color-red-400))] dark:hover:bg-[color:var(--fancy-p-danger-950,var(--color-red-950))]"
          : "text-[color:var(--fancy-text-soft,var(--color-zinc-700))] hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
      onClick={() => {
        if (disabled) return;
        onClick?.();
        setOpen(false);
      }}
    >
      {children}
    </button>
  );
}

ContextMenuItem.displayName = "ContextMenuItem";
