import { cn } from "../../utils/cn";
import type { TableBodyProps } from "./Table.types";

export function TableBody({ children, className, ...rest }: TableBodyProps) {
  return (
    <tbody
      {...rest}
      data-react-fancy-table-body=""
      className={cn("divide-y divide-[color:var(--fancy-p-neutral-100,var(--color-zinc-100))] dark:divide-[color:var(--fancy-p-neutral-800,var(--color-zinc-800))]", className)}
    >
      {children}
    </tbody>
  );
}
