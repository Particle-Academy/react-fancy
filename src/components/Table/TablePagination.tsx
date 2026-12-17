import { cn } from "../../utils/cn";
import { useTable } from "./Table.context";
import type { TablePaginationProps } from "./Table.types";

export function TablePagination({
  className,
  total,
  pageSize = 10,
}: TablePaginationProps) {
  const { page, setPage } = useTable();
  const totalPages = Math.ceil(total / pageSize);

  if (totalPages <= 1) return null;

  return (
    <div data-react-fancy-table-pagination="" className={cn("flex items-center justify-between px-4 py-3 text-sm", className)}>
      <span className="text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]">
        Page {page + 1} of {totalPages}
      </span>
      <div className="flex gap-1">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => setPage(page - 1)}
          className="rounded border px-2 py-1 disabled:opacity-50 dark:border-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))]"
        >
          Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages - 1}
          onClick={() => setPage(page + 1)}
          className="rounded border px-2 py-1 disabled:opacity-50 dark:border-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))]"
        >
          Next
        </button>
      </div>
    </div>
  );
}
