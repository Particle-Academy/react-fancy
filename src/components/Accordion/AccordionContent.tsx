import { useEffect, useRef, type FormEvent } from "react";
import { cn } from "../../utils/cn";
import { concealed } from "../../utils/concealed";
import { useAccordion, useAccordionItem } from "./Accordion.context";
import type { AccordionContentProps } from "./Accordion.types";

/** Whether this is the field a browser focuses when it refuses the form. */
function isFirstInvalid(field: HTMLInputElement, form: HTMLFormElement): boolean {
  const fields = Array.from(form.elements) as HTMLInputElement[];
  return fields.find((el) => el.willValidate && !el.validity.valid) === field;
}

/**
 * The form someone is submitting right now, if any. `invalid` events are the
 * same for a submit and for an app that only calls `checkValidity()`, perhaps on
 * every keystroke. A submit comes right after a click on a submit button; the
 * Enter key makes that click too.
 */
function useFormBeingSubmitted(watch: boolean) {
  const form = useRef<HTMLFormElement | null>(null);
  useEffect(() => {
    if (!watch) return;
    const onClick = (event: MouseEvent) => {
      const button = (event.target as Element | null)?.closest?.<HTMLButtonElement | HTMLInputElement>("button, input");
      if (!button?.form || (button.type !== "submit" && button.type !== "image")) return;
      form.current = button.form;
      setTimeout(() => (form.current = null));
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [watch]);
  return form;
}

export function AccordionContent({
  children,
  className,
}: AccordionContentProps) {
  const { openItems, toggle } = useAccordion();
  const value = useAccordionItem();
  const isOpen = openItems.includes(value);
  const submitting = useFormBeingSubmitted(!isOpen);

  // The browser cannot focus an invalid field in a closed section, so the form
  // would do nothing and say nothing. Open the section and focus the field.
  const openForInvalid = (event: FormEvent) => {
    const field = event.target as HTMLInputElement;
    if (isOpen || !field.form || field.form !== submitting.current || !isFirstInvalid(field, field.form)) return;
    toggle(value);
    requestAnimationFrame(() => field.focus());
  };

  return (
    <div
      data-react-fancy-accordion-content=""
      {...concealed(!isOpen)}
      onInvalidCapture={openForInvalid}
      className={cn(
        "grid transition-all duration-200",
        isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
      )}
    >
      <div className="overflow-hidden">
        <div className={cn("pb-4 text-sm text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]", className)}>
          {children}
        </div>
      </div>
    </div>
  );
}

AccordionContent.displayName = "AccordionContent";
