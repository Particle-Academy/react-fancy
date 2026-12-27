import { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "../../utils/cn";
import { useDrawer } from "./Drawer.context";
import type { DrawerHeaderProps } from "./Drawer.types";

/**
 * The close button draws at 26px (18px icon + `p-1`) and HITS at 44px (WCAG
 * 2.5.5, AAA): a `::before` overhangs it by 9px, inside the header's `py-3`. The
 * look is unchanged; see ModalHeader for why this over a size option.
 */
export function DrawerHeader({ children, closable = true, className, closeLabel = "Close" }: DrawerHeaderProps) {
  const { close, titleId, registerTitle } = useDrawer();
  // The title (not the whole header, which holds the close button) names the dialog.
  useEffect(() => registerTitle(), [registerTitle]);

  return (
    <div
      data-react-fancy-drawer-header=""
      className={cn(
        "flex shrink-0 items-center justify-between border-b border-[color:var(--fancy-border,var(--color-zinc-200))] px-4 py-3 dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))]",
        className,
      )}
    >
      <div id={titleId} data-react-fancy-drawer-title="" className="min-w-0 flex-1 [overflow-wrap:anywhere] whitespace-normal [&_*]:whitespace-normal! text-sm font-semibold text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]">{children}</div>
      {closable ? (
        <button
          type="button"
          onClick={close}
          data-react-fancy-drawer-close=""
          className="shrink-0 relative rounded-lg p-1 text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] before:absolute before:-inset-[9px] before:content-[''] transition-colors hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] hover:text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:hover:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
          aria-label={closeLabel}
        >
          <X size={18} />
        </button>
      ) : null}
    </div>
  );
}

DrawerHeader.displayName = "DrawerHeader";
