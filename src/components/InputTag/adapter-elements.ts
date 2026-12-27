import type { InputTagAdapter } from "./InputTag";

// An implementation detail of the built-in adapters, never a requirement on a
// custom adapter. Do not infer someone else's editable from focus or key events.
const elements = new WeakMap<InputTagAdapter, () => HTMLElement | null>();

export function withAdapterElement<T extends InputTagAdapter>(adapter: T, element: () => HTMLElement | null): T {
  elements.set(adapter, element);
  return adapter;
}

export function adapterElement(adapter: InputTagAdapter): HTMLElement | null {
  return elements.get(adapter)?.() ?? null;
}
