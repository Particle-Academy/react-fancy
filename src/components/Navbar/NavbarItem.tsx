import type { ElementType } from "react";
import { cn } from "../../utils/cn";
import type { NavbarItemProps } from "./Navbar.types";

export function NavbarItem({
  children,
  href,
  as: As,
  active = false,
  className,
  ...rest
}: NavbarItemProps) {
  const baseClass = cn(
    "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
    active
      ? "bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] text-[color:var(--fancy-text,var(--color-zinc-900))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:text-white"
      : "text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] hover:text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:hover:text-white",
    className,
  );

  // Link mode engages on `href` OR `as`: a `to`-based router (TanStack Router,
  // React Router) passes no href, and without this the item fell through to the
  // inert <div> below — a nav entry that renders correctly and navigates nowhere.
  if (href || As) {
    const Link = (As ?? "a") as ElementType;

    // `href` is spread only when set. Passing `href={undefined}` to a `to`-based
    // router's Link overwrites the href it derives for itself, which renders an
    // anchor with no destination.
    return (
      <Link
        data-react-fancy-navbar-item=""
        {...(href ? { href } : {})}
        className={baseClass}
        {...rest}
      >
        {children}
      </Link>
    );
  }

  return (
    <div data-react-fancy-navbar-item="" className={baseClass} {...rest}>
      {children}
    </div>
  );
}

NavbarItem.displayName = "NavbarItem";
