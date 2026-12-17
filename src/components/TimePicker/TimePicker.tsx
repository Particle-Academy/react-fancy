import { forwardRef, useCallback } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "../../utils/cn";
import { useControllableState } from "../../hooks/use-controllable-state";
import { useFieldMode } from "../inputs/mode/FieldMode.context";
import { useInlineEdit } from "../inputs/mode/useInlineEdit";
import type { TimePickerProps } from "./TimePicker.types";

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

function parseTime(val: string): { hours: number; minutes: number } {
  const [h, m] = val.split(":").map(Number);
  return { hours: h || 0, minutes: m || 0 };
}

export const TimePicker = forwardRef<HTMLDivElement, TimePickerProps>(
  function TimePicker(
    {
      value: controlledValue,
      defaultValue = "12:00",
      onChange,
      format = "12h",
      minuteStep = 1,
      disabled = false,
      className,
      mode,
    },
    ref,
  ) {
    const [value, setValue] = useControllableState(
      controlledValue,
      defaultValue,
      onChange,
    );
    const resolvedMode = useFieldMode(mode);
    const { showControl, interactive, enterEdit, exitEdit } = useInlineEdit(resolvedMode, disabled);

    const { hours: h24, minutes } = parseTime(value);
    const isPM = h24 >= 12;
    const displayHour = format === "12h" ? (h24 % 12 || 12) : h24;

    // These four MUST stay above the view-mode early return below.
    //
    // They used to sit after it, which meant view mode ran three hooks and edit
    // mode ran seven. Clicking "Click to edit" flipped `showControl` and React
    // hit a different hook count on the very next render — the classic
    // desync, which surfaces as a crash from inside React naming none of this
    // code. Nothing caught it because no test ever crossed the boundary.
    const updateTime = useCallback(
      (hours: number, mins: number) => {
        setValue(`${pad(hours)}:${pad(mins)}`);
      },
      [setValue],
    );

    const changeHour = useCallback(
      (delta: number) => {
        const newHour = (h24 + delta + 24) % 24;
        updateTime(newHour, minutes);
      },
      [h24, minutes, updateTime],
    );

    const changeMinute = useCallback(
      (delta: number) => {
        const newMin = (minutes + delta + 60) % 60;
        updateTime(h24, newMin);
      },
      [h24, minutes, updateTime],
    );

    const toggleAmPm = useCallback(() => {
      updateTime((h24 + 12) % 24, minutes);
    }, [h24, minutes, updateTime]);

    if (!showControl) {
      const formatted =
        format === "12h"
          ? `${pad(displayHour)}:${pad(minutes)} ${isPM ? "PM" : "AM"}`
          : `${pad(displayHour)}:${pad(minutes)}`;
      return (
        <div
          data-react-fancy-time-picker=""
          data-mode="view"
          ref={ref}
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          title={interactive ? "Click to edit" : undefined}
          onClick={interactive ? enterEdit : undefined}
          onKeyDown={
            interactive
              ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    enterEdit();
                  }
                }
              : undefined
          }
          className={cn(
            "text-sm font-medium tabular-nums text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
            interactive &&
              "cursor-pointer rounded-md outline-none transition-colors hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] focus-visible:ring-2 focus-visible:ring-[color:var(--fancy-focus,var(--color-blue-500))]/40 dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]",
            className,
          )}
        >
          {formatted}
        </div>
      );
    }

    const spinBtnClass =
      "flex h-7 w-full items-center justify-center rounded text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] transition-colors hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] hover:text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:hover:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))] dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] disabled:opacity-50";
    const displayClass =
      "flex h-10 w-12 items-center justify-center text-lg font-medium tabular-nums";

    return (
      <div
        data-react-fancy-time-picker=""
        ref={ref}
        onBlur={(e) => {
          if (interactive && !e.currentTarget.contains(e.relatedTarget as Node)) exitEdit();
        }}
        className={cn(
          "inline-flex items-center gap-1 rounded-lg border border-[color:var(--fancy-border-strong,var(--color-zinc-500))] bg-[color:var(--fancy-surface,var(--color-white))] p-2 dark:border-[color:var(--fancy-border-strong-dark,var(--color-zinc-500))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))]",
          disabled && "opacity-50",
          className,
        )}
      >
        {/* Hour column */}
        <div className="flex flex-col items-center">
          <button type="button" autoFocus={interactive} onClick={() => changeHour(1)} disabled={disabled} className={spinBtnClass} aria-label="Increase hour">
            <ChevronUp size={14} />
          </button>
          <div className={displayClass}>{pad(displayHour)}</div>
          <button type="button" onClick={() => changeHour(-1)} disabled={disabled} className={spinBtnClass} aria-label="Decrease hour">
            <ChevronDown size={14} />
          </button>
        </div>

        <span aria-hidden="true" className="text-lg text-[color:var(--fancy-text-faint,var(--color-zinc-400))] dark:text-[color:var(--fancy-text-faint-dark,var(--color-zinc-500))]">:</span>

        {/* Minute column */}
        <div className="flex flex-col items-center">
          <button type="button" onClick={() => changeMinute(minuteStep)} disabled={disabled} className={spinBtnClass} aria-label="Increase minute">
            <ChevronUp size={14} />
          </button>
          <div className={displayClass}>{pad(minutes)}</div>
          <button type="button" onClick={() => changeMinute(-minuteStep)} disabled={disabled} className={spinBtnClass} aria-label="Decrease minute">
            <ChevronDown size={14} />
          </button>
        </div>

        {/* AM/PM toggle */}
        {format === "12h" && (
          <button
            type="button"
            onClick={toggleAmPm}
            disabled={disabled}
            className="ms-1 rounded-lg bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] px-2 py-1 text-sm font-medium transition-colors hover:bg-[color:var(--fancy-p-neutral-200,var(--color-zinc-200))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:hover:bg-[color:var(--fancy-p-neutral-700,var(--color-zinc-700))]"
          >
            {isPM ? "PM" : "AM"}
          </button>
        )}
      </div>
    );
  },
);

TimePicker.displayName = "TimePicker";
