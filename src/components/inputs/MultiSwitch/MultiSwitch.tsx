import { useRef, useState, useEffect, useCallback, useId, useMemo, type Ref } from "react";
import { cn } from "../../../utils/cn";
import { composeRefs } from "../../../utils/compose-refs";
import { isRtl } from "../../../utils/direction";
import { useControllableState } from "../../../hooks/use-controllable-state";
import { Field } from "../Field";
import { useFieldMode } from "../mode/FieldMode.context";
import { DisplayValue } from "../mode/DisplayValue";
import { useInlineEdit } from "../mode/useInlineEdit";
import { optionLabelNode, optionLangProps, resolveOption } from "../inputs.utils";
import type { Color, Size } from "../../../utils/types";
import type { MultiSwitchProps } from "./MultiSwitch.types";
import { multiSwitchColorClasses } from "./MultiSwitch.colors";

const BORDER_DEFAULT =
  "border-[color:var(--fancy-border-strong,var(--color-zinc-500))] dark:border-[color:var(--fancy-border-strong-dark,var(--color-zinc-500))]";

// No option colour: the selected thumb reads the kit accent. The fallback is
// the blue-600 it always painted, in BOTH modes, so a host that sets nothing
// sees no change (the accent's own dark default is blue-500).
const THUMB_ACCENT =
  "bg-[color:var(--fancy-accent,var(--color-blue-600))] dark:bg-[color:var(--fancy-accent-dark,var(--color-blue-600))]";

/**
 * An option's own `attributes`, filtered to `data-*` keys. Anything else
 * (role, aria-checked, a handler) is the component's to set, and letting an
 * option override it would break the radio semantics the group depends on.
 */
function optionDataAttributes(attributes: unknown): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!attributes || typeof attributes !== "object") return out;
  for (const [key, value] of Object.entries(attributes as Record<string, unknown>)) {
    if (!key.startsWith("data-")) continue;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") out[key] = value;
  }
  return out;
}

/** `data-value` only where the value has a faithful string form. */
function dataValue(value: unknown): string | undefined {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : undefined;
}

const sizeClasses: Record<Size, string> = {
  xs: "px-2 py-1 text-xs",
  sm: "px-2.5 py-1.5 text-sm",
  md: "px-3 py-2 text-sm",
  lg: "px-4 py-2.5 text-base",
  xl: "px-5 py-3 text-lg",
};

export function MultiSwitch<V = string>({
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
  list,
  value: controlledValue,
  defaultValue,
  onValueChange,
  linear,
  mode,
  ...rest
}: MultiSwitchProps<V>) {
  const reactId = useId();
  // A `<label for>` cannot name a div[role="radiogroup"], so the group points at
  // the label instead. Needs an id the label and the group both agree on.
  const labelId = label ? `${id ?? reactId}-label` : undefined;

  // resolveOption hands an object option back as-is, so `color` and
  // `attributes` survive it.
  const resolvedOptions = list.map(resolveOption) as Array<
    ReturnType<typeof resolveOption<V>> & { color?: Color; attributes?: unknown }
  >;
  const fallback = defaultValue ?? resolvedOptions[0]?.value;
  const resolvedMode = useFieldMode(mode);
  const { showControl, interactive, enterEdit, exitEdit } = useInlineEdit(resolvedMode, disabled);
  const [value, setValue] = useControllableState(controlledValue, fallback as V, onValueChange);

  const containerRef = useRef<HTMLDivElement>(null);
  const externalRef = (rest as { ref?: Ref<HTMLDivElement> }).ref;
  const containerSetRef = useMemo(() => composeRefs(externalRef, containerRef), [externalRef]);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{ left: number; width: number; rtl?: boolean } | null>(null);

  const selectedIndex = resolvedOptions.findIndex(
    (o) => o.value === value,
  );
  const selectedColor = resolvedOptions[selectedIndex]?.color;
  const colorClasses = selectedColor ? multiSwitchColorClasses[selectedColor] : undefined;

  const updateIndicator = useCallback(() => {
    const container = containerRef.current;
    const activeItem = itemRefs.current[selectedIndex];
    if (!container || !activeItem) {
      setIndicator(null);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const itemRect = activeItem.getBoundingClientRect();
    // Offset from the inline START edge. In RTL that is the right edge, and
    // measuring from the left there would put the thumb a border-width off the
    // item, since the container's border is on the other side.
    const rtl = isRtl(container);
    setIndicator({
      left: rtl ? containerRect.right - itemRect.right : itemRect.left - containerRect.left,
      width: itemRect.width,
      rtl,
    });
  }, [selectedIndex]);

  useEffect(() => {
    updateIndicator();
  }, [updateIndicator]);

  // The selected option can change size without the selection changing: a
  // label carrying a live count ("Changed 4" -> "Changed 12"), a font loading
  // late, the container reflowing. Watch the selected option and the container
  // and re-measure. Without ResizeObserver (SSR, older jsdom) the thumb is
  // measured on selection only, as it always was.
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const container = containerRef.current;
    const activeItem = itemRefs.current[selectedIndex];
    if (!container || !activeItem) return;
    const observer = new ResizeObserver(() => updateIndicator());
    observer.observe(container);
    observer.observe(activeItem);
    return () => observer.disconnect();
  }, [updateIndicator, selectedIndex, showControl]);

  const control = !showControl ? (
    <DisplayValue size={size} interactive={interactive} onActivate={enterEdit}>
      {optionLabelNode(resolvedOptions.find((o) => o.value === value))}
    </DisplayValue>
  ) : (
    <div
      {...rest}
      // React 19 passes `ref` to a function component as a plain prop, so a
      // caller's ref (Tooltip's anchor, or anyone's) arrives in `rest`. Spread
      // after `ref={containerRef}` it REPLACED the ref the thumb is measured
      // from, and the selected thumb never rendered. Feed both instead.
      ref={containerSetRef}
      data-react-fancy-multi-switch=""
      role="radiogroup"
      id={id}
      aria-labelledby={labelId}
      onBlur={(e) => {
        if (interactive && !e.currentTarget.contains(e.relatedTarget as Node)) exitEdit();
      }}
      className={cn(
        "relative inline-flex rounded-lg border bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]",
        colorClasses ? colorClasses.border : BORDER_DEFAULT,
        dirty && "ring-2 ring-[color:var(--fancy-p-warning-400,var(--color-amber-400))]/50",
        error && "ring-2 ring-[color:var(--fancy-p-danger-500,var(--color-red-500))]/50",
        disabled && "opacity-50 cursor-not-allowed",
        className,
      )}
    >
      {indicator && (
        <span
          data-react-fancy-multi-switch-thumb=""
          data-color={selectedColor}
          className={
            colorClasses
              ? `absolute top-0 bottom-0 rounded-lg ${colorClasses.thumb} transition-all duration-200 ease-out`
              : `absolute top-0 bottom-0 rounded-lg ${THUMB_ACCENT} transition-all duration-200 ease-out`
          }
          style={indicator.rtl ? { right: indicator.left, width: indicator.width } : { left: indicator.left, width: indicator.width }}
        />
      )}
      {resolvedOptions.map((option, index) => {
        const isSelected = option.value === value;
        return (
          <button
            {...optionDataAttributes(option.attributes)}
            key={String(option.value)}
            data-react-fancy-multi-switch-option=""
            data-value={dataValue(option.value)}
            ref={(el) => { itemRefs.current[index] = el; }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            {...optionLangProps(option)}
            disabled={disabled || option.disabled}
            autoFocus={interactive && (selectedIndex === -1 ? index === 0 : isSelected)}
            onClick={() => {
              if (linear) {
                const nextIndex = (selectedIndex + 1) % resolvedOptions.length;
                setValue(resolvedOptions[nextIndex].value as V);
              } else {
                setValue(option.value as V);
              }
            }}
            className={cn(
              "relative z-10 font-medium transition-colors duration-200",
              sizeClasses[size],
              isSelected
                ? (colorClasses?.text ?? "text-white")
                : "text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] hover:text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))] dark:hover:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
              (disabled || option.disabled) && "cursor-not-allowed",
            )}
          >
            {option.label}
          </button>
        );
      })}
      {name && <input type="hidden" name={name} value={String(value)} />}
    </div>
  );

  if (label || error || description) {
    return (
      <Field
        label={label}
        labelHidden={labelHidden}
        labelId={labelId}
        description={description}
        error={error}
        required={required}
        htmlFor={id}
        size={size}
      >
        {control}
      </Field>
    );
  }

  return control;
}

MultiSwitch.displayName = "MultiSwitch";
