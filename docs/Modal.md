# Modal

A dialog overlay with backdrop, focus trapping, escape-to-close, and body scroll locking. Renders via a portal.

## Import

```tsx
import { Modal } from "@particle-academy/react-fancy";
```

## Basic Usage

```tsx
const [open, setOpen] = useState(false);

<button onClick={() => setOpen(true)}>Open Modal</button>

<Modal open={open} onClose={() => setOpen(false)}>
  <Modal.Header>Confirm Action</Modal.Header>
  <Modal.Body>
    <p>Are you sure you want to proceed?</p>
  </Modal.Body>
  <Modal.Footer>
    <button onClick={() => setOpen(false)}>Cancel</button>
    <button onClick={handleConfirm}>Confirm</button>
  </Modal.Footer>
</Modal>
```

## Props

### Modal (root)

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| open | `boolean` | - | Whether the modal is visible (required) |
| onClose | `() => void` | - | Callback to close the modal (required) |
| size | `"sm" \| "md" \| "lg" \| "xl" \| "full"` | `"md"` | Max width of the modal panel |
| returnFocusTo | `() => HTMLElement \| null` | - | Where the focus goes on close when the opener cannot take it back; see [Focus on close](#focus-on-close) |
| className | `string` | - | Additional CSS classes for the panel |

### Modal.Header

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| children | `ReactNode` | - | Header content |
| className | `string` | - | Additional CSS classes |

### Modal.Body

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| children | `ReactNode` | - | Body content |
| className | `string` | - | Additional CSS classes |

### Modal.Footer

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| children | `ReactNode` | - | Footer content (typically action buttons) |
| className | `string` | - | Additional CSS classes |

## Long content

A modal is never taller than the window. When its content is, `Modal.Body` scrolls
and the header and footer stay in view. You need no `max-height` or `overflow` of
your own, also not when a form wraps the body and footer:

```tsx
<Modal open={open} onClose={close}>
  <Modal.Header>Edit profile</Modal.Header>
  <form onSubmit={save}>
    <Modal.Body>{/* any number of fields */}</Modal.Body>
    <Modal.Footer><Button type="submit">Save</Button></Modal.Footer>
  </form>
</Modal>
```

Without a `Modal.Body` the whole panel scrolls, header included. `Drawer` works the
same way.

## Focus on close

Closing gives the focus back to the element that opened the dialog. If a save
removed that element, or it is now disabled or hidden, the focus would fall to the
page body. `returnFocusTo` names the element to use then:

```tsx
<Modal
  open={open}
  onClose={() => setOpen(false)}
  returnFocusTo={() => document.querySelector<HTMLElement>("#result-heading")}
>
```

- It is called at most once per close, and only when the opener cannot take the
  focus. It runs after the closing render is in the page, so it can return an
  element that render added. Content that arrives later, such as after a request,
  is not there yet: move the focus yourself when it arrives.
- The element must be focusable. A heading needs `tabIndex={-1}`.
- Return `null` to focus nothing.
- With this prop set, focus that has already moved to another element outside the
  dialog stays there.
- **Do not return a button that approves, pays or deletes.** Someone who closed the
  dialog with Enter or Space could press it again by accident. A heading or a
  container is the safe choice.

`Drawer` takes the same prop. A drawer with `attach="container"` never moves the
focus, so it does not use it.

## Theming

The panel's corners and the header read theme tokens. Set nothing and the Modal
looks exactly as before.

| Token | Default | Paints |
|-------|---------|--------|
| `--fancy-radius-modal` | `var(--radius-2xl)` (`rounded-2xl`, 1rem) | the panel's corner radius |
| `--fancy-modal-header-bg` / `--fancy-modal-header-bg-dark` | transparent (the panel's surface shows through) | the header's fill, and the close button's hover fill |
| `--fancy-modal-header-text` / `--fancy-modal-header-text-dark` | the `text` token on the title; `text-muted`, hovering to `text-soft`, on the close button | the title and the close button, at rest and on hover |

```css
:root {
  --fancy-radius-modal: 0.5rem;
  --fancy-modal-header-bg: #1d3557;       --fancy-modal-header-bg-dark: #0b1a2e;
  --fancy-modal-header-text: #f1faee;     --fancy-modal-header-text-dark: #e8f1ff;
}
```

- Keep the title at 4.5:1 and the close icon at 3:1 against the header fill.
  The defaults clear both in each mode.
- With a header fill set, the close button's hover fill is that same fill, so
  the header text stays on the colour it was chosen for. The button has no
  focus styling of its own; the browser's focus ring is unchanged.
- The handles `[data-react-fancy-modal]`, `[data-react-fancy-modal-header]`,
  `[data-react-fancy-modal-close]`, `[data-react-fancy-modal-body]` and
  `[data-react-fancy-modal-footer]` are unchanged.

## Large Modal

```tsx
<Modal open={open} onClose={() => setOpen(false)} size="xl">
  <Modal.Header>Large Content</Modal.Header>
  <Modal.Body>
    <p>This modal uses the xl size variant for wider content.</p>
  </Modal.Body>
  <Modal.Footer>
    <button onClick={() => setOpen(false)}>Close</button>
  </Modal.Footer>
</Modal>
```
