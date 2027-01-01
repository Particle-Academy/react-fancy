import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "../../../utils/cn";
import { isImeComposing } from "../../../utils/ime";
import { Field } from "../Field";
import { InputWrapper } from "../InputWrapper";
import { Portal } from "../../Portal";
import { useFloatingPosition } from "../../../hooks/use-floating-position";
import { useOutsideClick } from "../../../hooks/use-outside-click";
import { useListboxName } from "../../../hooks/use-listbox-name";
import { useEscapeKey } from "../../../hooks/use-escape-key";
import {
  dirtyClasses,
  errorClasses,
  fieldAria,
  inputBaseClasses,
  inputSizeClasses,
  optionLabelList,
  optionLabelNode,
  optionLangProps,
  resolveOption,
} from "../inputs.utils";
import { useFieldMode } from "../mode/FieldMode.context";
import { DisplayValue } from "../mode/DisplayValue";
import { useInlineEdit } from "../mode/useInlineEdit";
import type { InputOption, InputOptionGroup } from "../inputs.types";
import type { SelectProps } from "./Select.types";

function isOptionGroup(
  item: InputOption | InputOptionGroup,
): item is InputOptionGroup {
  return typeof item === "object" && "options" in item;
}

function flattenOptions(list: (InputOption | InputOptionGroup)[]): InputOption[] {
  const flat: InputOption[] = [];
  for (const item of list) {
    if (isOptionGroup(item)) {
      flat.push(...item.options);
    } else {
      flat.push(item);
    }
  }
  return flat;
}

function renderNativeOption(option: InputOption, index: number) {
  const resolved = resolveOption(option);
  return (
    <option
      key={`${resolved.value}-${index}`}
      value={resolved.value as string}
      disabled={resolved.disabled}
      {...optionLangProps(resolved)}
    >
      {resolved.label}
    </option>
  );
}

// ── Native variant ──────────────────────────────────────────────────────

const NativeSelect = forwardRef<HTMLSelectElement, SelectProps>(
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
      list,
      placeholder,
      prefix,
      suffix,
      prefixPosition,
      suffixPosition,
      mode,
      onValueChange,
      onChange,
      value,
      defaultValue,
      ...props
    },
    ref,
  ) => {
    const autoId = useId();
    const selectId = id ?? autoId;
    const resolvedMode = useFieldMode(mode);
    const { showControl, interactive, enterEdit, exitEdit } = useInlineEdit(resolvedMode, disabled);

    if (!showControl) {
      const current = (value ?? defaultValue) as string | undefined;
      const opt = flattenOptions(list)
        .map((o) => resolveOption(o))
        .find((o) => o.value === current);
      const display = (
        <DisplayValue
          size={size}
          leading={prefix}
          trailing={suffix}
          interactive={interactive}
          onActivate={enterEdit}
        >
          {optionLabelNode(opt, current)}
        </DisplayValue>
      );
      if (label || error || description) {
        return (
          <Field
            label={label}
            labelHidden={labelHidden}
            description={description}
            error={error}
            required={required}
            htmlFor={selectId}
            size={size}
          >
            {display}
          </Field>
        );
      }
      return display;
    }

    // When a placeholder is provided but no value/defaultValue, default to ""
    // so the disabled placeholder <option> is the initial selection instead of
    // the browser auto-picking the first real option.
    const isControlled = value !== undefined;
    const resolvedDefault =
      !isControlled && defaultValue === undefined && placeholder ? "" : defaultValue;
    // Field derives the message ids from `htmlFor`, the same `${id}-error` shape.
    const { aria } = fieldAria(selectId, {
      error,
      description,
      describedBy: props["aria-describedby"],
      invalid: props["aria-invalid"],
    });

    const select = (
      <InputWrapper
        prefix={prefix}
        suffix={suffix}
        prefixPosition={prefixPosition}
        suffixPosition={suffixPosition}
        size={size}
      >
        <select
          data-react-fancy-select=""
          ref={ref}
          id={selectId}
          disabled={disabled}
          required={required}
          className={cn(
            inputBaseClasses,
            inputSizeClasses[size],
            dirtyClasses(dirty),
            errorClasses(error),
            "w-full appearance-none bg-no-repeat bg-[length:16px] bg-[right_8px_center]",
            "bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22%236b7280%22%3E%3Cpath%20fill-rule%3D%22evenodd%22%20d%3D%22M5.23%207.21a.75.75%200%20011.06.02L10%2011.168l3.71-3.938a.75.75%200%20111.08%201.04l-4.25%204.5a.75.75%200%2001-1.08%200l-4.25-4.5a.75.75%200%2001.02-1.06z%22%20clip-rule%3D%22evenodd%22%2F%3E%3C%2Fsvg%3E')]",
            "pe-8",
            className,
          )}
          onChange={(e) => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          {...props}
          {...aria}
          {...(isControlled ? { value } : { defaultValue: resolvedDefault })}
          autoFocus={interactive || props.autoFocus}
          onBlur={(e) => {
            props.onBlur?.(e);
            if (interactive) exitEdit();
          }}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {list.map((item, index) =>
            isOptionGroup(item) ? (
              <optgroup key={`group-${index}`} label={item.label}>
                {item.options.map((opt, optIndex) =>
                  renderNativeOption(opt, optIndex),
                )}
              </optgroup>
            ) : (
              renderNativeOption(item, index)
            ),
          )}
        </select>
      </InputWrapper>
    );

    if (label || error || description) {
      return (
        <Field
          label={label}
          labelHidden={labelHidden}
          description={description}
          error={error}
          required={required}
          htmlFor={selectId}
          size={size}
        >
          {select}
        </Field>
      );
    }

    return select;
  },
);

NativeSelect.displayName = "NativeSelect";

// ── Listbox variant ─────────────────────────────────────────────────────

const ListboxSelect = forwardRef<HTMLSelectElement, SelectProps>(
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
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      list,
      placeholder = "Select...",
      multiple = false,
      values: controlledValues,
      defaultValues,
      onValueChange,
      onValuesChange,
      searchable = false,
      creatable = false,
      onCreate,
      createLabel = "Create",
      selectedSuffix = "selected",
      indicator = "check",
      mode,
      value: controlledSingleValue,
      defaultValue: defaultSingleValue,
    },
    _ref,
  ) => {
    const autoId = useId();
    const selectId = id ?? autoId;
    const listId = `${autoId}-list`;
    const resolvedMode = useFieldMode(mode);
    const { showControl, interactive, enterEdit, exitEdit } = useInlineEdit(resolvedMode, disabled);

    // Creatable implies a text input, which is also the search input.
    const textInputEnabled = searchable || creatable;

    // ── State ──────────────────────────────────────────────
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [activeIndex, setActiveIndex] = useState(-1);
    const [createdOptions, setCreatedOptions] = useState<InputOption[]>([]);

    // Single-select state
    const [singleValue, setSingleValue] = useState<string>(
      (controlledSingleValue as string) ?? (defaultSingleValue as string) ?? "",
    );
    const currentSingle = (controlledSingleValue as string) ?? singleValue;

    // Multi-select state
    const [multiValues, setMultiValues] = useState<string[]>(
      controlledValues ?? defaultValues ?? [],
    );
    const currentMulti = controlledValues ?? multiValues;

    // Sync controlled values
    useEffect(() => {
      if (controlledValues) setMultiValues(controlledValues);
    }, [controlledValues]);
    useEffect(() => {
      if (controlledSingleValue !== undefined) setSingleValue(controlledSingleValue as string);
    }, [controlledSingleValue]);

    // ── Refs ───────────────────────────────────────────────
    const anchorRef = useRef<HTMLButtonElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const listName = useListboxName(() => anchorRef.current, open && showControl, placeholder);

    const position = useFloatingPosition(anchorRef, listRef, {
      placement: "bottom-start",
      offset: 4,
      enabled: open,
    });

    const close = useCallback(() => {
      setOpen(false);
      setSearch("");
      setActiveIndex(-1);
    }, []);

    // Outside-click guards the dropdown (in a Portal) against its own clicks,
    // with the trigger button ignored since it toggles open/closed itself.
    useOutsideClick(listRef, close, open, anchorRef);
    useEscapeKey(close, open);

    // Focus text input on open
    useEffect(() => {
      if (open && textInputEnabled) {
        requestAnimationFrame(() => searchRef.current?.focus());
      }
    }, [open, textInputEnabled]);

    // ── Options ────────────────────────────────────────────
    const resolvedOptions = useMemo(() => {
      const base = flattenOptions(list).map(resolveOption);
      const created = createdOptions.map(resolveOption);
      return [...base, ...created];
    }, [list, createdOptions]);

    const filtered = search
      ? resolvedOptions.filter((o) =>
          o.label.toLowerCase().includes(search.toLowerCase()),
        )
      : resolvedOptions;

    const hasOptions = filtered.length > 0;
    const activeId = open && hasOptions && filtered[activeIndex] ? `${listId}-option-${activeIndex}` : undefined;
    useLayoutEffect(() => {
      if (activeId) document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
    }, [open, activeId]);

    // Exact-match check to decide whether to show the "Create X" row
    const canCreate =
      creatable &&
      search.trim().length > 0 &&
      !resolvedOptions.some(
        (o) =>
          o.label.toLowerCase() === search.trim().toLowerCase() ||
          o.value === search.trim(),
      );

    // ── Selection ──────────────────────────────────────────
    const isSelected = (value: string): boolean => {
      if (multiple) return currentMulti.includes(value);
      return currentSingle === value;
    };

    const toggleOption = useCallback(
      (value: string) => {
        if (multiple) {
          const next = currentMulti.includes(value)
            ? currentMulti.filter((v) => v !== value)
            : [...currentMulti, value];
          setMultiValues(next);
          onValuesChange?.(next);
        } else {
          setSingleValue(value);
          onValueChange?.(value);
          close();
        }
      },
      [multiple, currentMulti, onValuesChange, onValueChange, close],
    );

    const handleCreate = useCallback(() => {
      const label = search.trim();
      if (!label) return;
      const value = label;
      const newOption: InputOption = { value, label };
      setCreatedOptions((prev) => [...prev, newOption]);
      onCreate?.(label);
      setSearch("");
      if (multiple) {
        const next = [...currentMulti, value];
        setMultiValues(next);
        onValuesChange?.(next);
        // Keep dropdown open for multi-select; refocus input
        requestAnimationFrame(() => searchRef.current?.focus());
      } else {
        setSingleValue(value);
        onValueChange?.(value);
        close();
      }
    }, [search, multiple, currentMulti, onCreate, onValuesChange, onValueChange, close]);

    // ── Display text ───────────────────────────────────────
    // The one option the trigger is showing, if any: its label carries the
    // option's `lang` / `dir`. A placeholder or an "N selected" count has none.
    const displayedOption = multiple
      ? currentMulti.length === 1
        ? resolvedOptions.find((o) => o.value === currentMulti[0])
        : undefined
      : currentSingle
        ? resolvedOptions.find((o) => o.value === currentSingle)
        : undefined;

    const getDisplayText = (): string => {
      if (multiple) {
        if (currentMulti.length === 0) return placeholder;
        if (currentMulti.length === 1) {
          const opt = resolvedOptions.find((o) => o.value === currentMulti[0]);
          return opt?.label ?? currentMulti[0];
        }
        return `${currentMulti.length} ${selectedSuffix}`;
      }
      if (!currentSingle) return placeholder;
      const opt = resolvedOptions.find((o) => o.value === currentSingle);
      return opt?.label ?? currentSingle;
    };

    const hasValue = multiple ? currentMulti.length > 0 : !!currentSingle;

    // ── Keyboard ───────────────────────────────────────────
    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!open) {
        if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setOpen(true);
        }
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        // Confirming an IME composition in the search box is not a pick.
        if (isImeComposing(e)) return;
        if (activeIndex >= 0) {
          e.preventDefault();
          const item = filtered[activeIndex];
          if (item && !item.disabled) toggleOption(item.value as string);
        } else if (canCreate) {
          e.preventDefault();
          handleCreate();
        }
      }
    };

    // ── View mode ──────────────────────────────────────────
    if (!showControl) {
      const shown = multiple
        ? currentMulti.map((v) => resolvedOptions.find((o) => o.value === v) ?? v)
        : currentSingle
          ? [resolvedOptions.find((o) => o.value === currentSingle) ?? currentSingle]
          : [];
      const display = (
        <DisplayValue size={size} interactive={interactive} onActivate={enterEdit}>
          {optionLabelList(shown)}
        </DisplayValue>
      );
      if (label || error || description) {
        return (
          <Field
            label={label}
            labelHidden={labelHidden}
            description={description}
            error={error}
            required={required}
            htmlFor={selectId}
            size={size}
          >
            {display}
          </Field>
        );
      }
      return display;
    }

    // ── Render ─────────────────────────────────────────────
    const trigger = (
      <button
        ref={anchorRef}
        type="button"
        id={selectId}
        disabled={disabled}
        autoFocus={interactive}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? (hasOptions ? listId : `${listId}-popup`) : undefined}
        aria-activedescendant={activeId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        {...fieldAria(selectId, { error, description }).aria}
        data-react-fancy-select=""
        data-variant="listbox"
        className={cn(
          inputBaseClasses,
          inputSizeClasses[size],
          dirtyClasses(dirty),
          errorClasses(error),
          "flex w-full cursor-pointer items-center justify-between gap-2 text-start",
          !hasValue && "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]",
          className,
        )}
      >
        <span className="truncate" {...optionLangProps(displayedOption)}>{getDisplayText()}</span>
        <svg
          aria-hidden="true"
          className={cn("h-4 w-4 shrink-0 transition-transform", "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]", open && "rotate-180")}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    );

    const optionNodes = filtered.map((option, i) => {
              const selected = isSelected(option.value as string);
              return (
                <button
                  key={option.value as string}
                  id={`${listId}-option-${i}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={option.disabled}
                  onClick={() => toggleOption(option.value as string)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm transition-colors",
                    i === activeIndex
                      ? "bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
                      : "hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] dark:hover:bg-[color:var(--fancy-surface-hover-dark,color-mix(in_oklab,var(--color-zinc-800)_50%,transparent))]",
                    selected
                      ? "text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]"
                      : "text-[color:var(--fancy-text-soft,var(--color-zinc-700))] dark:text-[color:var(--fancy-text-soft-dark,var(--color-zinc-300))]",
                    option.disabled && "cursor-not-allowed opacity-50",
                  )}
                >
                  {/* Indicator */}
                  {indicator === "checkbox" ? (
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                        selected
                          ? "border-[color:var(--fancy-p-info-500,var(--color-blue-500))] bg-[color:var(--fancy-p-info-500,var(--color-blue-500))] text-white dark:border-[color:var(--fancy-p-info-400,var(--color-blue-400))] dark:bg-[color:var(--fancy-p-info-400,var(--color-blue-400))]"
                          : "border-[color:var(--fancy-border-strong,var(--color-zinc-500))] dark:border-[color:var(--fancy-border-strong-dark,var(--color-zinc-500))]",
                      )}
                    >
                      {selected && (
                        <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="2.5 6 5 8.5 9.5 3.5" />
                        </svg>
                      )}
                    </span>
                  ) : (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                      {selected && (
                        <svg className="h-4 w-4 text-[color:var(--fancy-p-info-500,var(--color-blue-500))] dark:text-[color:var(--fancy-p-info-400,var(--color-blue-400))]" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                        </svg>
                      )}
                    </span>
                  )}

                  {/* Label + description */}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate" {...optionLangProps(option)}>{option.label}</span>
                    {option.description && (
                      <span className="block truncate text-xs text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]">{option.description}</span>
                    )}
                  </span>
                </button>
              );
            });

    const dropdown = open && (
      <Portal>
        <div
          ref={listRef}
          id={!textInputEnabled && hasOptions ? listId : `${listId}-popup`}
          role={textInputEnabled ? "dialog" : hasOptions ? "listbox" : "status"}
          {...(textInputEnabled || hasOptions ? listName : {})}
          aria-multiselectable={!textInputEnabled && hasOptions ? multiple || undefined : undefined}
          dir={position.dir}
          className="fixed z-50 max-h-60 min-w-[8rem] overflow-y-auto rounded-xl border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] p-1 shadow-lg dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))] dark:shadow-[color:var(--fancy-p-neutral-950,var(--color-zinc-950))]/50 fancy-scale-in"
          style={{
            left: position.x,
            top: position.y,
            width: anchorRef.current?.offsetWidth,
          }}
        >
          {textInputEnabled && (
            <div className="px-2 pb-1 pt-1">
              <input
                ref={searchRef}
                type="text"
                role="combobox"
                {...listName}
                aria-expanded={hasOptions}
                aria-autocomplete="list"
                aria-controls={hasOptions ? listId : undefined}
                aria-activedescendant={activeId}
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder={creatable && !searchable ? "Type to add…" : "Search…"}
                className="w-full rounded-md border-0 bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] px-2.5 py-1.5 text-sm text-[color:var(--fancy-text,var(--color-zinc-900))] placeholder:text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] outline-none dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))] dark:placeholder:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]"
              />
            </div>
          )}

          {canCreate && (
            <button
              type="button"
              onClick={handleCreate}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm text-[color:var(--fancy-p-info-600,var(--color-blue-600))] hover:bg-[color:var(--fancy-p-info-50,var(--color-blue-50))] dark:text-[color:var(--fancy-p-info-400,var(--color-blue-400))] dark:hover:bg-[color:var(--fancy-p-info-500,var(--color-blue-500))]/10"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 3a.75.75 0 01.75.75v5.5h5.5a.75.75 0 010 1.5h-5.5v5.5a.75.75 0 01-1.5 0v-5.5h-5.5a.75.75 0 010-1.5h5.5v-5.5A.75.75 0 0110 3z" clipRule="evenodd" />
              </svg>
              <span className="truncate">{createLabel} &quot;{search.trim()}&quot;</span>
            </button>
          )}

          {filtered.length === 0 && !canCreate && (
            <div role={textInputEnabled ? "status" : undefined} className="px-3 py-2 text-sm text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]">No results found</div>
          )}
          {textInputEnabled ? hasOptions && (
            <div id={listId} role="listbox" {...listName} aria-multiselectable={multiple || undefined}>
              {optionNodes}
            </div>
          ) : optionNodes}
        </div>
      </Portal>
    );

    const content = (
      <div
        className="relative"
        onBlur={(e) => {
          // The popover is portaled (focus moves out of this wrapper), so only
          // exit edit when the dropdown is closed and focus has truly left.
          if (interactive && !open && !e.currentTarget.contains(e.relatedTarget as Node)) {
            exitEdit();
          }
        }}
      >
        {trigger}
        {dropdown}
      </div>
    );

    if (label || error || description) {
      return (
        <Field
          label={label}
          labelHidden={labelHidden}
          description={description}
          error={error}
          required={required}
          htmlFor={selectId}
          size={size}
        >
          {content}
        </Field>
      );
    }

    return content;
  },
);

ListboxSelect.displayName = "ListboxSelect";

// ── Public component ────────────────────────────────────────────────────

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (props, ref) => {
    const variant = props.variant ?? (props.multiple ? "listbox" : "native");

    if (variant === "listbox") {
      return <ListboxSelect {...props} ref={ref} />;
    }
    return <NativeSelect {...props} ref={ref} />;
  },
);

Select.displayName = "Select";
