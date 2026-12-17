import { useId, useState, useRef, type ElementType, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../utils/cn";
import { disclosureAria } from "../../utils/trigger-child";
import { useOutsideClick } from "../../hooks/use-outside-click";
import { useEscapeKey } from "../../hooks/use-escape-key";

interface BreadcrumbsDropdownItem {
  label: ReactNode;
  href?: string;
  as?: ElementType;
  onClick?: () => void;
  active?: boolean;
  title?: string;
}

interface BreadcrumbsDropdownProps {
  items: BreadcrumbsDropdownItem[];
  activeLabel: ReactNode;
}

export function BreadcrumbsDropdown({ items, activeLabel }: BreadcrumbsDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useOutsideClick(ref, () => setOpen(false), open);
  useEscapeKey(() => setOpen(false), open);

  return (
    <div ref={ref} data-react-fancy-breadcrumbs-dropdown="" className="relative flex md:hidden">
      <button
        type="button"
        // A disclosure, not a menu button: the panel is a plain list of links
        // with no menu roles or menu keyboard model.
        {...disclosureAria(open, menuId)}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-[color:var(--fancy-text,var(--color-zinc-900))] hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:text-white dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
      >
        {activeLabel}
        <ChevronDown size={14} className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div
          id={menuId}
          data-react-fancy-breadcrumbs-dropdown-menu=""
          className="absolute top-full start-0 z-50 mt-1 min-w-[180px] rounded-lg border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] py-1 shadow-lg dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]">
          {items.map((item, i) => {
            const cls = cn(
              "block w-full px-3 py-1.5 text-start text-sm",
              item.active
                ? "font-medium text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-white"
                : "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] hover:text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:hover:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]",
            );

            // Mirrors BreadcrumbsItem: href / `as` wins, then onClick, and the
            // active crumb stays inert whatever it carries.
            if ((item.href || item.as) && !item.active) {
              const Link = (item.as ?? "a") as ElementType;
              return (
                <Link
                  key={i}
                  {...(item.href ? { href: item.href } : {})}
                  title={item.title}
                  className={cls}
                  onClick={() => {
                    item.onClick?.();
                    setOpen(false);
                  }}
                >
                  {item.label}
                </Link>
              );
            }

            if (item.onClick && !item.active) {
              const onClick = item.onClick;
              return (
                <button
                  key={i}
                  type="button"
                  title={item.title}
                  className={cn(cls, "cursor-pointer border-0 bg-transparent")}
                  onClick={() => {
                    onClick();
                    setOpen(false);
                  }}
                >
                  {item.label}
                </button>
              );
            }

            return (
              <span key={i} title={item.title} className={cls}>
                {item.label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

BreadcrumbsDropdown.displayName = "BreadcrumbsDropdown";
