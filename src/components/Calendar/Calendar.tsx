import { forwardRef, useCallback, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../../utils/cn";
import type { CalendarDayContext, CalendarProps, DateRange } from "./Calendar.types";

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

/** `YYYY-MM-DD` in LOCAL time — never `toISOString()`, which shifts the day east of UTC. */
function defaultDateId(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function getDaysInMonth(year: number, month: number): Date[] {
  const days: Date[] = [];
  const firstDay = new Date(year, month, 1);
  const startDayOfWeek = firstDay.getDay();

  // Fill leading days from previous month
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    days.push(new Date(year, month, -i));
  }

  // Fill current month
  const lastDate = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= lastDate; d++) {
    days.push(new Date(year, month, d));
  }

  // Fill trailing days to complete 6 rows
  while (days.length < 42) {
    days.push(new Date(year, month + 1, days.length - startDayOfWeek - lastDate + 1));
  }

  return days;
}

export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(
  function Calendar(
    {
      mode = "single",
      value,
      onChange,
      minDate,
      maxDate,
      disabledDates = [],
      className,
      dateId = defaultDateId,
      renderDay,
      dayClassName,
      dayAriaLabel,
      visibleMonth,
      onVisibleMonthChange,
    },
    ref,
  ) {
    const today = useMemo(() => new Date(), []);
    const [innerMonth, setInnerMonth] = useState(
      () => new Date(today.getFullYear(), today.getMonth(), 1),
    );
    const [rangeHover, setRangeHover] = useState<Date | null>(null);

    const shown = visibleMonth ?? innerMonth;
    const viewMonth = shown.getMonth();
    const viewYear = shown.getFullYear();

    const days = useMemo(
      () => getDaysInMonth(viewYear, viewMonth),
      [viewYear, viewMonth],
    );

    const goToMonth = useCallback(
      (delta: number) => {
        const next = new Date(viewYear, viewMonth + delta, 1);
        if (visibleMonth === undefined) setInnerMonth(next);
        onVisibleMonthChange?.(next);
      },
      [viewYear, viewMonth, visibleMonth, onVisibleMonthChange],
    );
    const prevMonth = useCallback(() => goToMonth(-1), [goToMonth]);
    const nextMonth = useCallback(() => goToMonth(1), [goToMonth]);

    const isDisabled = useCallback(
      (date: Date): boolean => {
        if (minDate && date < minDate) return true;
        if (maxDate && date > maxDate) return true;
        return disabledDates.some((d) => isSameDay(d, date));
      },
      [minDate, maxDate, disabledDates],
    );

    const isSelected = useCallback(
      (date: Date): boolean => {
        if (!value) return false;
        if (mode === "single" && value instanceof Date) {
          return isSameDay(date, value);
        }
        if (mode === "multiple" && Array.isArray(value)) {
          return value.some((v) => isSameDay(date, v));
        }
        if (mode === "range" && value && typeof value === "object" && "start" in value) {
          const range = value as DateRange;
          if (range.start && isSameDay(date, range.start)) return true;
          if (range.end && isSameDay(date, range.end)) return true;
        }
        return false;
      },
      [value, mode],
    );

    const isInRange = useCallback(
      (date: Date): boolean => {
        if (mode !== "range" || !value || typeof value !== "object" || !("start" in value))
          return false;
        const range = value as DateRange;
        if (!range.start) return false;
        const end = range.end ?? rangeHover;
        if (!end) return false;
        const [s, e] = range.start <= end ? [range.start, end] : [end, range.start];
        return date > s && date < e;
      },
      [value, mode, rangeHover],
    );

    const handleSelect = useCallback(
      (date: Date) => {
        if (isDisabled(date)) return;

        if (mode === "single") {
          onChange?.(date);
        } else if (mode === "multiple") {
          const arr = (Array.isArray(value) ? value : []) as Date[];
          const exists = arr.findIndex((d) => isSameDay(d, date));
          if (exists >= 0) {
            onChange?.(arr.filter((_, i) => i !== exists));
          } else {
            onChange?.([...arr, date]);
          }
        } else if (mode === "range") {
          const range = (value && typeof value === "object" && "start" in value
            ? value
            : { start: null, end: null }) as DateRange;

          if (!range.start || range.end) {
            onChange?.({ start: date, end: null });
          } else {
            const [s, e] =
              date >= range.start ? [range.start, date] : [date, range.start];
            onChange?.({ start: s, end: e });
          }
        }
      },
      [mode, value, onChange, isDisabled],
    );

    const btnBase =
      "flex h-8 w-8 items-center justify-center rounded-lg text-sm transition-colors";

    return (
      <div
        data-react-fancy-calendar=""
        ref={ref}
        className={cn(
          "inline-block w-72 rounded-xl border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] p-4 dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
          className,
        )}
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            className="rounded-lg p-1 text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] hover:text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:hover:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
            aria-label="Previous month"
          >
            <ChevronLeft size={16} className="rtl:-scale-x-100" />
          </button>
          <span className="text-sm font-semibold" data-react-fancy-calendar-month="">
            {MONTHS[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            className="rounded-lg p-1 text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] hover:text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:hover:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
            aria-label="Next month"
          >
            <ChevronRight size={16} className="rtl:-scale-x-100" />
          </button>
        </div>

        {/* Day headers */}
        <div className="mb-1 grid grid-cols-7 gap-1">
          {DAYS.map((d) => (
            <div
              key={d}
              className="flex h-8 items-center justify-center text-xs font-medium text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Day grid */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((date, i) => {
            const isCurrentMonth = date.getMonth() === viewMonth;
            const selected = isSelected(date);
            const inRange = isInRange(date);
            const disabled = isDisabled(date);
            const isToday = isSameDay(date, today);
            const ctx: CalendarDayContext = {
              date,
              id: dateId(date),
              selected,
              disabled,
              inRange,
              outsideMonth: !isCurrentMonth,
              today: isToday,
            };

            return (
              <button
                key={i}
                type="button"
                disabled={disabled}
                data-react-fancy-calendar-day={ctx.id}
                data-outside-month={isCurrentMonth ? undefined : ""}
                aria-label={dayAriaLabel?.(ctx) || undefined}
                onClick={() => handleSelect(date)}
                onMouseEnter={() =>
                  mode === "range" && setRangeHover(date)
                }
                className={cn(
                  btnBase,
                  !isCurrentMonth && "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]",
                  isCurrentMonth &&
                    !selected &&
                    !inRange &&
                    "text-[color:var(--fancy-text-soft,var(--color-zinc-700))] hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]",
                  inRange &&
                    "bg-[color:var(--fancy-p-info-50,var(--color-blue-50))] text-[color:var(--fancy-p-info-700,var(--color-blue-700))] dark:bg-[color:var(--fancy-p-info-950,var(--color-blue-950))] dark:text-[color:var(--fancy-p-info-300,var(--color-blue-300))]",
                  selected &&
                    "bg-[color:var(--fancy-p-neutral-900,var(--color-zinc-900))] text-white dark:bg-white dark:text-[color:var(--fancy-p-neutral-900,var(--color-zinc-900))]",
                  isToday && !selected && "font-bold",
                  disabled && "cursor-not-allowed opacity-30",
                  dayClassName?.(ctx),
                )}
              >
                {renderDay ? renderDay(ctx) : date.getDate()}
              </button>
            );
          })}
        </div>
      </div>
    );
  },
);

Calendar.displayName = "Calendar";
