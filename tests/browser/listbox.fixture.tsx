import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createRoot } from "react-dom/client";
import { Autocomplete } from "../../dist/autocomplete.js";
import { Select } from "../../dist/select.js";
import { InputTag, inputAdapter, textareaAdapter, contentEditableAdapter } from "../../dist/input-tag.js";
import { PromptInput } from "../../dist/prompt-input.js";

const options = Array.from({ length: 60 }, (_, i) => ({ value: `item-${i}`, label: `Option ${i}` }));
const commands = options.map((item, i) => ({ name: `/command-${i}`, hint: item.label }));

function Tag({ label, editable = false, input = false }: { label: string; editable?: boolean; input?: boolean }) {
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLDivElement>(null);
  const adapter = useMemo(() => editable ? contentEditableAdapter(ref as RefObject<HTMLDivElement | null>) : input ? inputAdapter(ref as RefObject<HTMLInputElement | null>) : textareaAdapter(ref as RefObject<HTMLTextAreaElement | null>), [editable, input]);
  return <section data-example={label}>
    {editable ? <div ref={ref as RefObject<HTMLDivElement | null>} contentEditable aria-label={label} /> : input ? <label>{label}<input ref={ref as RefObject<HTMLInputElement | null>} /></label> : <label>{label}<textarea ref={ref as RefObject<HTMLTextAreaElement | null>} /></label>}
    <InputTag adapter={adapter} maxItems={60} triggers={{ "/": { items: options, keyOf: (item) => item.label, render: (item) => <span>{item.label}</span>, insert: (item) => item.label } }} />
  </section>;
}

function App() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("rerenders")) return;
    const timer = setInterval(() => setTick((value) => value + 1), 100);
    return () => clearInterval(timer);
  }, []);
  const freshOptions = options.map((option) => ({ ...option }));
  const freshCommands = commands.map((command) => ({ ...command }));
  return <main data-tick={tick}>
  <section data-example="auto-city"><label>City<Autocomplete options={freshOptions} placeholder="Find city" /></label></section>
  <section data-example="auto-town"><Autocomplete options={freshOptions} placeholder="Town" /></section>
  <section data-example="select-city"><Select variant="listbox" label="Selected city" list={freshOptions} /></section>
  <section data-example="select-country"><Select variant="listbox" label="Country" searchable creatable multiple list={freshOptions} /></section>
  <Tag label="Message" /><Tag label="Reply" /><Tag label="Subject" input /><Tag label="Editor" editable />
  <section data-example="prompt"><label htmlFor="prompt-message">Question</label><PromptInput inputId="prompt-message" budgetTokens={1000} placeholder="Question" commands={freshCommands} /></section>
  <section data-example="prompt-inline"><PromptInput budgetTokens={1000} placeholder="Draft" pasteThreshold={50} commands={freshCommands} /></section>
</main>;
}
createRoot(document.getElementById("app")!).render(<App />);
