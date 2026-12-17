import { forwardRef, useId } from "react";
import { cn } from "../../../utils/cn";
import { useControllableState } from "../../../hooks/use-controllable-state";
import { Field } from "../Field";
import { useFieldMode } from "../mode/FieldMode.context";
import { DisplayValue } from "../mode/DisplayValue";
import { useInlineEdit } from "../mode/useInlineEdit";
import { dirtyRingClasses } from "../inputs.utils";
import type { SliderProps } from "./Slider.types";

export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  (props, ref) => {
    const {
      size = "md",
      dirty,
      error,
      label,
      labelHidden,
      description,
      required,
      disabled,
      className,
      id,
      name,
      min = 0,
      max = 100,
      step = 1,
      showValue,
      marks,
    } = props;

    const autoId = useId();
    const sliderId = id ?? autoId;

    if (props.range) {
      return (
        <RangeSlider
          {...props}
          id={sliderId}
          ref={ref}
        />
      );
    }

    return (
      <SingleSlider
        {...props}
        range={false}
        id={sliderId}
        ref={ref}
      />
    );
  },
);

Slider.displayName = "Slider";

const SingleSlider = forwardRef<HTMLInputElement, SliderProps & { range?: false }>(
  (
    {
      size = "md",
      dirty,
      error,
      label,
      labelHidden,
      description,
      required,
      disabled,
      className,
      id,
      name,
      min = 0,
      max = 100,
      step = 1,
      showValue,
      marks,
      prefix,
      suffix,
      mode,
      ...rest
    },
    ref,
  ) => {
    const singleProps = rest as { value?: number; defaultValue?: number; onValueChange?: (v: number) => void };
    const resolvedMode = useFieldMode(mode);
    const { showControl, interactive, enterEdit, exitEdit } = useInlineEdit(resolvedMode, disabled);
    const [value, setValue] = useControllableState(
      singleProps.value,
      singleProps.defaultValue ?? min,
      singleProps.onValueChange,
    );

    const slider = !showControl ? (
      <DisplayValue
        size={size}
        className={className}
        interactive={interactive}
        onActivate={enterEdit}
      >
        {`${prefix ?? ""}${value}${suffix ?? ""}`}
      </DisplayValue>
    ) : (
      <div data-react-fancy-slider="" className={cn("flex flex-col gap-1", className)}>
        <div className="flex items-center gap-3">
          <input
            ref={ref}
            id={id}
            type="range"
            name={name}
            min={min}
            max={max}
            step={step}
            value={value}
            disabled={disabled}
            autoFocus={interactive}
            onBlur={() => {
              if (interactive) exitEdit();
            }}
            onChange={(e) => setValue(Number(e.target.value))}
            className={cn(
              "w-full cursor-pointer accent-[color:var(--fancy-p-info-600,var(--color-blue-600))] disabled:cursor-not-allowed disabled:opacity-50",
              dirtyRingClasses(dirty),
              {
                xs: "h-1",
                sm: "h-1.5",
                md: "h-2",
                lg: "h-2.5",
                xl: "h-3",
              }[size],
            )}
          />
          {showValue && (
            <span className="min-w-[3ch] shrink-0 whitespace-nowrap text-end text-sm font-medium text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]">
              {prefix}{value}{suffix}
            </span>
          )}
        </div>
        {marks && marks.length > 0 && <SliderMarks marks={marks} min={min} max={max} />}
      </div>
    );

    if (label || error || description) {
      return (
        <Field label={label} labelHidden={labelHidden} description={description} error={error} required={required} htmlFor={id} size={size}>
          {slider}
        </Field>
      );
    }

    return slider;
  },
);

SingleSlider.displayName = "SingleSlider";

const RangeSlider = forwardRef<HTMLInputElement, SliderProps & { range: true }>(
  (
    {
      size = "md",
      dirty,
      error,
      label,
      labelHidden,
      description,
      required,
      disabled,
      className,
      id,
      name,
      min = 0,
      max = 100,
      step = 1,
      showValue,
      marks,
      prefix,
      suffix,
      mode,
      ...rest
    },
    ref,
  ) => {
    const rangeProps = rest as { value?: [number, number]; defaultValue?: [number, number]; onValueChange?: (v: [number, number]) => void };
    const resolvedMode = useFieldMode(mode);
    const { showControl, interactive, enterEdit, exitEdit } = useInlineEdit(resolvedMode, disabled);
    const [value, setValue] = useControllableState(
      rangeProps.value,
      rangeProps.defaultValue ?? [min, max] as [number, number],
      rangeProps.onValueChange,
    );

    const handleMin = (n: number) => {
      setValue([Math.min(n, value[1]), value[1]]);
    };

    const handleMax = (n: number) => {
      setValue([value[0], Math.max(n, value[0])]);
    };

    const leftPercent = ((value[0] - min) / (max - min)) * 100;
    const rightPercent = ((value[1] - min) / (max - min)) * 100;

    const slider = !showControl ? (
      <DisplayValue
        size={size}
        className={className}
        interactive={interactive}
        onActivate={enterEdit}
      >
        {`${prefix ?? ""}${value[0]}${suffix ?? ""}–${prefix ?? ""}${value[1]}${suffix ?? ""}`}
      </DisplayValue>
    ) : (
      <div
        data-react-fancy-slider=""
        className={cn("flex flex-col gap-1", className)}
        onBlur={(e) => {
          if (interactive && !e.currentTarget.contains(e.relatedTarget as Node)) exitEdit();
        }}
      >
        <div className="flex items-center gap-3">
          <div className="relative w-full">
            <div className="pointer-events-none absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-[color:var(--fancy-border-strong,var(--color-zinc-500))] dark:bg-[color:var(--fancy-border-strong-dark,var(--color-zinc-500))]" />
            <div
              className="pointer-events-none absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-[color:var(--fancy-p-info-500,var(--color-blue-500))]"
              // A native range runs right-to-left in RTL, so the fill is
              // placed from the inline start to match it.
              style={{ insetInlineStart: `${leftPercent}%`, width: `${rightPercent - leftPercent}%` }}
            />
            <input
              ref={ref}
              type="range"
              min={min}
              max={max}
              step={step}
              value={value[0]}
              disabled={disabled}
              autoFocus={interactive}
              onChange={(e) => handleMin(Number(e.target.value))}
              className={cn(
                "pointer-events-none absolute w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[color:var(--fancy-p-info-600,var(--color-blue-600))] [&::-webkit-slider-thumb]:shadow",
                dirtyRingClasses(dirty),
              )}
            />
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={value[1]}
              disabled={disabled}
              onChange={(e) => handleMax(Number(e.target.value))}
              className="pointer-events-none absolute w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[color:var(--fancy-p-info-600,var(--color-blue-600))] [&::-webkit-slider-thumb]:shadow"
            />
            <div className="h-6" />
          </div>
          {showValue && (
            <span className="min-w-[6ch] shrink-0 whitespace-nowrap text-end text-sm font-medium text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]">
              {prefix}{value[0]}{suffix}–{prefix}{value[1]}{suffix}
            </span>
          )}
        </div>
        {marks && marks.length > 0 && <SliderMarks marks={marks} min={min} max={max} />}
      </div>
    );

    if (label || error || description) {
      return (
        <Field label={label} labelHidden={labelHidden} description={description} error={error} required={required} htmlFor={id} size={size}>
          {slider}
        </Field>
      );
    }

    return slider;
  },
);

RangeSlider.displayName = "RangeSlider";

function SliderMarks({
  marks,
  min,
  max,
}: {
  marks: { value: number; label?: string }[];
  min: number;
  max: number;
}) {
  return (
    <div className="relative h-5 w-full">
      {marks.map((mark) => {
        const percent = ((mark.value - min) / (max - min)) * 100;
        return (
          <span
            key={mark.value}
            // Centred on its value, measured from the inline start like the
            // native range above it; the centring shift flips with it.
            className="absolute -translate-x-1/2 rtl:translate-x-1/2 text-xs text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]"
            style={{ insetInlineStart: `${percent}%` }}
          >
            {mark.label ?? mark.value}
          </span>
        );
      })}
    </div>
  );
}
