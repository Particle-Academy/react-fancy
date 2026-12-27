import { useMemo, useRef, type RefObject } from "react";
import { createRoot } from "react-dom/client";
import { Autocomplete } from "../../dist/autocomplete.js";
import { Select } from "../../dist/select.js";
import { InputTag, inputAdapter, textareaAdapter, contentEditableAdapter } from "../../dist/input-tag.js";
import { PromptInput } from "../../dist/prompt-input.js";

const options = Array.from({ length: 30 }, (_, i) => ({ value: `item-${i}`, label: `Option ${i}` }));
const commands = options.map((item, i) => ({ name: `/command-${i}`, hint: item.label }));

function Tag({ label, editable = false, input = false }: { label: string; editable?: boolean; input?: boolean }) {
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLDivElement>(null);
  const adapter = useMemo(() => editable ? contentEditableAdapter(ref as RefObject<HTMLDivElement | null>) : input ? inputAdapter(ref as RefObject<HTMLInputElement | null>) : textareaAdapter(ref as RefObject<HTMLTextAreaElement | null>), [editable, input]);
  return <section data-example={label}>
    {editable ? <div ref={ref as RefObject<HTMLDivElement | null>} contentEditable aria-label={label} /> : input ? <label>{label}<input ref={ref as RefObject<HTMLInputElement | null>} /></label> : <label>{label}<textarea ref={ref as RefObject<HTMLTextAreaElement | null>} /></label>}
    <InputTag adapter={adapter} triggers={{ "/": { items: options, keyOf: (item) => item.label, render: (item) => <span>{item.label}</span>, insert: (item) => item.label } }} />
  </section>;
}

createRoot(document.getElementById("app")!).render(<main>
  <section data-example="auto-city"><label>City<Autocomplete options={options} placeholder="Find city" /></label></section>
  <section data-example="auto-town"><Autocomplete options={options} placeholder="Town" /></section>
  <section data-example="select-city"><Select variant="listbox" label="Selected city" list={options} /></section>
  <section data-example="select-country"><Select variant="listbox" label="Country" searchable creatable multiple list={options} /></section>
  <Tag label="Message" /><Tag label="Reply" /><Tag label="Subject" input /><Tag label="Editor" editable />
  <section data-example="prompt"><label htmlFor="prompt-message">Question</label><PromptInput inputId="prompt-message" budgetTokens={1000} placeholder="Question" commands={commands} /></section>
  <section data-example="prompt-inline"><PromptInput budgetTokens={1000} placeholder="Draft" pasteThreshold={50} commands={commands} /></section>
</main>);
