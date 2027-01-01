import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../utils/cn";
import { isImeComposing } from "../../utils/ime";
import { Portal } from "../Portal";
import { useControllableState } from "../../hooks/use-controllable-state";
import { useFloatingPosition } from "../../hooks/use-floating-position";
import { useOutsideClick } from "../../hooks/use-outside-click";
import { useListboxName } from "../../hooks/use-listbox-name";
import { useEscapeKey } from "../../hooks/use-escape-key";
import { useFieldMode } from "../inputs/mode/FieldMode.context";
import { useInlineEdit } from "../inputs/mode/useInlineEdit";
import { Field } from "../inputs/Field";
import { errorClasses, fieldAria, optionLangProps } from "../inputs/inputs.utils";
import type { AutocompleteProps } from "./Autocomplete.types";

export const Autocomplete = forwardRef<HTMLInputElement, AutocompleteProps>(
  function Autocomplete(
    {
      id,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": ariaDescribedBy,
      label,
      labelHidden,
      description,
      error,
      required,
      name,
      value: controlledValue,
      defaultValue = "",
      onChange,
      onSearch,
      options,
      placeholder,
      loading = false,
      emptyMessage = "No results found.",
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
    const matchingOption = value ? options.find((option) => option.value === value) : undefined;
    const selectedText = matchingOption?.label ?? value;
    const [query, setQuery] = useState(selectedText);
    // Display synchronization is not a search. Keep the historical raw-value
    // mount call, then request searches only for edits and explicit selections.
    const [searchRequest, setSearchRequest] = useState(() => ({ query: value }));
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    const anchorRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const listId = useId();
    const hasField = !!(label || description || error);
    const inputId = id ?? (hasField ? `${listId}-input` : undefined);
    const [submission, setSubmission] = useState(() => ({
      value,
      label: selectedText,
      edited: false,
    }));
    // A new app-selected value starts untouched. Keep its label until the next
    // selection, even if an async search replaces the available options.
    if (submission.value !== value) {
      setSubmission({ value, label: selectedText, edited: false });
      setQuery(selectedText);
    } else if (!submission.edited && matchingOption && query !== selectedText) {
      // Resolve an untouched selection when its option arrives later. Retain
      // the last label if a search removes that option from the results.
      setSubmission({ value, label: selectedText, edited: false });
      setQuery(selectedText);
    }
    const submittedValue = !submission.edited || query === submission.label ? value : "";
    const listName = useListboxName(() => anchorRef.current, open && showControl, placeholder ?? "");

    const position = useFloatingPosition(anchorRef, listRef, {
      placement: "bottom-start",
      offset: 4,
      enabled: open,
    });

    const close = useCallback(() => {
      setOpen(false);
      setActiveIndex(-1);
    }, []);

    // The list renders through a Portal, outside the wrapper, so it must count
    // as inside too: otherwise pressing an option closes the list on
    // `mousedown`/`touchstart` and the option's `click` never fires.
    useOutsideClick(wrapperRef, close, open, listRef);
    useEscapeKey(close, open);

    const selected = matchingOption;

    const filtered = options.filter((o) =>
      o.label.toLowerCase().includes(query.toLowerCase()),
    );

    const hasOptions = !loading && filtered.length > 0;
    const activeId = open && hasOptions && filtered[activeIndex] ? `${listId}-option-${activeIndex}` : undefined;
    useLayoutEffect(() => {
      if (activeId) listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
    }, [open, activeId]);

    const select = useCallback(
      (val: string) => {
        setValue(val);
        const opt = options.find((o) => o.value === val);
        setSubmission({ value: val, label: opt?.label ?? val, edited: false });
        setQuery(opt?.label ?? val);
        // Picking the option whose label was just searched for is not a new search.
        const next = opt?.label ?? val;
        setSearchRequest((previous) => (previous.query === next ? previous : { query: next }));
        close();
      },
      [setValue, options, close],
    );

    // Fires for a requested search, never because the callback's identity did.
    // An inline `onSearch` that sets the options (the documented usage) is a new
    // function every render; in the dependency array it re-fired the effect on
    // each render it caused, an update loop (React error #185).
    const onSearchRef = useRef(onSearch);
    useLayoutEffect(() => {
      onSearchRef.current = onSearch;
    });
    useEffect(() => {
      onSearchRef.current?.(searchRequest.query);
    }, [searchRequest]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!open) {
        if (e.key === "ArrowDown") {
          setOpen(true);
          return;
        }
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && activeIndex >= 0 && !isImeComposing(e)) {
        e.preventDefault();
        const item = filtered[activeIndex];
        if (item && !item.disabled) select(item.value);
      }
    };

    const withField = (control: ReactNode) => hasField ? (
      <Field label={label} labelHidden={labelHidden} description={description} error={error} required={required} htmlFor={inputId}>
        {control}
      </Field>
    ) : control;

    if (!showControl) {
      const matched = options.find((o) => o.value === value);
      return withField(
        <div
          data-react-fancy-autocomplete=""
          data-mode="view"
          ref={wrapperRef}
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          title={interactive ? "Click to edit" : undefined}
          {...optionLangProps(matched)}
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
            "text-sm text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
            !value && "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]",
            interactive &&
              "cursor-pointer rounded-md outline-none transition-colors hover:bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] focus-visible:ring-2 focus-visible:ring-[color:var(--fancy-focus,var(--color-blue-500))]/40 dark:hover:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]",
            className,
          )}
        >
          {matched?.label ?? value ?? "—"}
        </div>
      );
    }

    return withField(
      <div
        data-react-fancy-autocomplete=""
        ref={wrapperRef}
        className={cn("relative", className)}
        onBlur={(e) => {
          // The list renders in a Portal, so look for the new focus there too.
          const next = e.relatedTarget as Node | null;
          if (e.currentTarget.contains(next) || listRef.current?.contains(next)) return;
          // Switching to another window blurs the field but leaves it the
          // active element; the person has not left it, so keep the list.
          if (open && !next && document.activeElement === e.target) return;
          if (open) close();
          if (interactive) exitEdit();
        }}
      >
        <input
          ref={(node) => {
            (anchorRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
            if (typeof ref === "function") ref(node);
            else if (ref) (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
          }}
          type="text"
          id={inputId}
          value={query}
          onChange={(e) => {
            setSubmission((previous) => ({ ...previous, edited: true }));
            if (e.target.value !== query) setSearchRequest({ query: e.target.value });
            setQuery(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          autoFocus={interactive}
          // While the field shows the selected option's label, it carries that
          // option's `lang` / `dir`; once the text is edited away it does not.
          {...(selected && query === selected.label ? optionLangProps(selected) : {})}
          role="combobox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          {...fieldAria(inputId ?? `${listId}-input`, { error, description, describedBy: ariaDescribedBy }).aria}
          // Loading and empty are a status message, not a list to move into.
          aria-expanded={open && hasOptions}
          aria-autocomplete="list"
          aria-controls={open && hasOptions ? listId : undefined}
          aria-activedescendant={activeId}
          className={cn("w-full rounded-lg border border-[color:var(--fancy-border-strong,var(--color-zinc-500))] bg-[color:var(--fancy-input,var(--color-white))] px-3 py-2 text-sm text-[color:var(--fancy-text,var(--color-zinc-900))] placeholder:text-[color:var(--fancy-text-muted,var(--color-zinc-500))] outline-none transition-[border-color,box-shadow] duration-150 focus:border-[color:var(--fancy-focus,var(--color-blue-500))] focus:ring-2 focus:ring-[color:var(--fancy-focus,var(--color-blue-500))]/40 dark:border-[color:var(--fancy-border-strong-dark,var(--color-zinc-500))] dark:bg-[color:var(--fancy-input-dark,#1e1e24)] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))] dark:placeholder:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))] dark:focus:border-[color:var(--fancy-focus-dark,var(--color-blue-400))] dark:focus:ring-[color:var(--fancy-focus-dark,var(--color-blue-400))]/20", errorClasses(error))}
        />
        {name && <input type="hidden" name={name} value={submittedValue} disabled={disabled} />}
        {open && (
          <Portal>
            <div
              ref={listRef}
              id={hasOptions ? listId : undefined}
              role={hasOptions ? "listbox" : "status"}
              {...(hasOptions ? listName : {})}
              dir={position.dir}
              // Keep focus in the field while an option is pressed, so the
              // input does not blur mid-selection.
              onMouseDown={(e) => e.preventDefault()}
              className="fixed z-50 max-h-60 min-w-[8rem] overflow-y-auto rounded-xl border border-[color:var(--fancy-border,var(--color-zinc-200))] bg-[color:var(--fancy-surface,var(--color-white))] p-1 shadow-lg dark:border-[color:var(--fancy-border-dark,var(--color-zinc-700))] dark:bg-[color:var(--fancy-surface-dark,var(--color-zinc-900))] dark:shadow-[color:var(--fancy-p-neutral-950,var(--color-zinc-950))]/50 fancy-scale-in"
              style={{
                left: position.x,
                top: position.y,
                width: anchorRef.current?.offsetWidth,
              }}
            >
              {!loading && (
                filtered.map((option, i) => (
                  <button
                    key={option.value}
                    id={`${listId}-option-${i}`}
                    type="button"
                    role="option"
                    // Options are reached with the arrow keys, never with Tab.
                    tabIndex={-1}
                    aria-selected={i === activeIndex}
                    {...optionLangProps(option)}
                    disabled={option.disabled}
                    onClick={() => select(option.value)}
                    className={cn(
                      // Not a flex row: the parts of a highlighted label would
                      // each become a column of it.
                      "block w-full rounded-lg px-3 py-2 text-start text-sm text-[color:var(--fancy-text-soft,var(--color-zinc-700))] transition-colors dark:text-[color:var(--fancy-p-neutral-200,var(--color-zinc-200))]",
                      i === activeIndex
                        ? "bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))]"
                        : "hover:bg-[color:var(--fancy-surface-hover,var(--color-zinc-50))] dark:hover:bg-[color:var(--fancy-surface-hover-dark,color-mix(in_oklab,var(--color-zinc-800)_50%,transparent))]",
                      option.disabled && "cursor-not-allowed opacity-50",
                    )}
                  >
                    <HighlightMatch text={option.label} query={query} />
                  </button>
                ))
              )}
              {loading ? (
                <div className="px-3 py-2 text-sm text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]">Loading...</div>
              ) : filtered.length === 0 ? (
                <div className="px-3 py-2 text-sm text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]">
                  {emptyMessage}
                </div>
              ) : null}
            </div>
          </Portal>
        )}
      </div>
    );
  },
);

function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;

  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, idx)}
      <span className="font-semibold text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-white">
        {text.slice(idx, idx + query.length)}
      </span>
      {text.slice(idx + query.length)}
    </>
  );
}

Autocomplete.displayName = "Autocomplete";
