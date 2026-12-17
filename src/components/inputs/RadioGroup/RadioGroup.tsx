import { useId } from "react";
import { cn } from "../../../utils/cn";
import { useControllableState } from "../../../hooks/use-controllable-state";
import { Field } from "../Field";
import { useFieldMode } from "../mode/FieldMode.context";
import { DisplayValue } from "../mode/DisplayValue";
import { useInlineEdit } from "../mode/useInlineEdit";
import { dirtyRingClasses, fieldAria, optionLabelNode, optionLangProps, resolveOption } from "../inputs.utils";
import type { RadioGroupProps } from "./RadioGroup.types";

export function RadioGroup<V = string>({
  size = "md",
  dirty,
  error,
  label,
  labelHidden,
  description,
  required,
  disabled,
  className,
  name,
  list,
  value: controlledValue,
  defaultValue,
  onValueChange,
  orientation = "vertical",
  mode,
  ...rest
}: RadioGroupProps<V>) {
  const groupId = useId();
  const radioName = name ?? groupId;
  // Same reason as MultiSwitch: a `<label>` cannot name a div[role="radiogroup"].
  // This one did not even pass `htmlFor`, so its label named nothing at all.
  const labelId = label ? `${groupId}-label` : undefined;
  // `aria-invalid` is supported on a radiogroup; the group, not each radio, is
  // the thing that is in error.
  const { errorId, descriptionId, aria } = fieldAria(groupId, {
    error,
    description,
    describedBy: (rest as { "aria-describedby"?: string })["aria-describedby"],
    invalid: (rest as { "aria-invalid"?: unknown })["aria-invalid"],
  });
  const resolvedMode = useFieldMode(mode);
  const { showControl, interactive, enterEdit, exitEdit } = useInlineEdit(resolvedMode, disabled);
  const [value, setValue] = useControllableState(
    controlledValue,
    defaultValue as V,
    onValueChange,
  );

  const sizeClasses = {
    xs: "h-3.5 w-3.5",
    sm: "h-4 w-4",
    md: "h-[18px] w-[18px]",
    lg: "h-5 w-5",
    xl: "h-6 w-6",
  }[size];

  const selectedIndex = list.map(resolveOption).findIndex((o) => o.value === value);

  const content = !showControl ? (
    <DisplayValue size={size} interactive={interactive} onActivate={enterEdit}>
      {optionLabelNode(list.map(resolveOption).find((o) => o.value === value))}
    </DisplayValue>
  ) : (
    <div
      {...rest}
      data-react-fancy-radio-group=""
      role="radiogroup"
      aria-labelledby={labelId}
      {...aria}
      onBlur={(e) => {
        if (interactive && !e.currentTarget.contains(e.relatedTarget as Node)) exitEdit();
      }}
      className={cn(
        "flex gap-3",
        orientation === "vertical" ? "flex-col" : "flex-row flex-wrap",
        className,
      )}
    >
      {list.map((option, index) => {
        const resolved = resolveOption(option);
        const optionId = `${groupId}-${index}`;
        const isSelected = value === resolved.value;
        // Focus the selected radio on entering edit (or the first if none).
        const shouldAutoFocus =
          interactive && (selectedIndex === -1 ? index === 0 : isSelected);

        return (
          <div key={optionId} className="flex items-start gap-2">
            <input
              id={optionId}
              type="radio"
              name={radioName}
              value={String(resolved.value)}
              checked={isSelected}
              disabled={disabled || resolved.disabled}
              autoFocus={shouldAutoFocus}
              onChange={() => setValue(resolved.value)}
              className={cn(
                sizeClasses,
                // Native radios: no author borders or backgrounds (the browser
                // ignores them, 6.15.1 / 6.17.0); themed via accent-color and
                // a dark scheme.
                "cursor-pointer accent-[color:var(--fancy-accent,var(--color-blue-600))] dark:accent-[color:var(--fancy-accent-dark,var(--color-blue-500))] transition-[box-shadow] duration-150 focus:ring-2 focus:ring-[color:var(--fancy-focus,var(--color-blue-500))]/40 focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 dark:[color-scheme:dark]",
                dirtyRingClasses(dirty),
              )}
            />
            <div className="flex flex-col">
              <label
                htmlFor={optionId}
                {...optionLangProps(resolved)}
                className={cn(
                  "cursor-pointer text-sm text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
                  (disabled || resolved.disabled) &&
                    "cursor-not-allowed opacity-50",
                )}
              >
                {resolved.label}
              </label>
              {resolved.description && (
                <span className="text-xs text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]">
                  {resolved.description}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  if (label || error || description) {
    return (
      <Field
        label={label}
        labelHidden={labelHidden}
        labelId={labelId}
        description={description}
        descriptionId={descriptionId}
        error={error}
        errorId={errorId}
        required={required}
        size={size}
      >
        {content}
      </Field>
    );
  }

  return content;
}

RadioGroup.displayName = "RadioGroup";
