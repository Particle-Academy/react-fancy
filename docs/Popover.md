# Popover

A floating content panel anchored to a trigger element. Supports click and hover activation with configurable placement.

## Import

```tsx
import { Popover } from "@particle-academy/react-fancy";
```

## Basic Usage

```tsx
<Popover>
  <Popover.Trigger>
    <button>Open popover</button>
  </Popover.Trigger>
  <Popover.Content>
    <p>Popover content here</p>
  </Popover.Content>
</Popover>
```

## Props

### Popover (root)

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| open | `boolean` | - | Controlled open state |
| defaultOpen | `boolean` | `false` | Default open state (uncontrolled) |
| onOpenChange | `(open: boolean) => void` | - | Callback when open state changes |
| placement | `Placement` | `"bottom"` | Position relative to trigger. One of: `"top"`, `"bottom"`, `"left"`, `"right"`, `"top-start"`, `"top-end"`, `"bottom-start"`, `"bottom-end"`. `-start` / `-end` follow the trigger's writing direction (`bottom-start` lines up with its right edge under `dir="rtl"`); `left` / `right` are physical |
| offset | `number` | `8` | Pixel offset from the trigger |
| hover | `boolean` | `false` | Open on hover instead of click |
| hoverDelay | `number` | `200` | Delay in ms before opening on hover |
| hoverCloseDelay | `number` | `300` | Delay in ms before closing after hover leaves |
| haspopup | `"dialog" \| "menu" \| "listbox" \| "tree" \| "grid"` | `"dialog"` | The trigger's `aria-haspopup`: what a screen reader announces the panel as. Pass `"menu"` when the content is a menu. Not set with `hover` |

### Popover.Trigger

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| children | `ReactNode` | - | Trigger element |
| className | `string` | - | Additional CSS classes, joined onto the child's. With a `Tooltip` child they reach the element the Tooltip wraps, not the bubble |

**When it adds a button.** When its child is not one element that can take the focus: text, an icon, a `<div>`, several nodes. A `<button>`, a link, an input or a component is used as it is. If pressing the child should not open the popover, use `Popover.Anchor`.

**Which element `className` reaches.** The trigger's own element when it wraps (text, a non-focusable child); otherwise the child. With a `Tooltip` child, the trigger passes it to the Tooltip's `triggerClassName`, so it lands on the button inside, not the tooltip bubble. Any other component child must apply `className` to the element its ref reaches; if none of the classes end up there, a development build logs a warning.

The trigger renders no element of its own around an element child. It merges onto that child (keeping the child's own props, handlers and ref): `aria-haspopup`, `aria-expanded`, `aria-controls` (the content's id, or the `id` you gave `Popover.Content`, while it is open) and the `data-react-fancy-popover-trigger` handle. Other attributes passed to `Popover.Trigger` fill only what the child leaves unset. A component child must forward its props and ref to the element it renders. A focusable `<span tabIndex={0}>` also gets `role="button"` and opens on Enter / Space. A child nothing can focus, such as plain text, is wrapped in a `<button type="button">` that carries the ARIA.

With `hover`, activation does not open the popover, so the trigger sets no popup ARIA at all. An element child is not wrapped; a text child is wrapped in a `<span>` with no ARIA.

### Popover.Anchor

Says where the popover appears, and does nothing else. Use it when no press opens
the popover: a control does its own work, and your app shows something beside it.

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| children | `ReactNode` | - | The element to appear beside. It gets a ref and the `data-react-fancy-popover-anchor` handle, and keeps its own props and ref. A component child must forward both. Text, or several nodes, is wrapped in a `<span>` |

It adds no button, role, `aria-*`, tab stop or handler. You open and close the
popover with `open` and `onOpenChange`; Escape and a press outside ask to close it.
Opening it does not move the focus, and closing it leaves the focus where it is.
See [A message beside a control](#a-message-beside-a-control).

With a `Popover.Trigger` in the same Popover, the Anchor sets the position and the
Trigger opens and closes it.

### Popover.Content

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| children | `ReactNode` | - | Content to display |
| className | `string` | - | Additional CSS classes |
| role | `string` | `"dialog"` | The panel's role. It is the element portalled into `<body>`, so it carries the popup role itself. Pass `"menu"` (with `haspopup="menu"` on the Popover) for a menu. Name a dialog with `aria-label` or `aria-labelledby` |

Every other attribute (`id`, `aria-*`, `data-*`) reaches the panel.

## A message beside a control

The panel is a `dialog` by default, which is wrong for text that only informs. Many
screen readers also skip a `role="status"` that is added to the page with its text
already in it. So keep one status element on the page, change its text, and hide the
visible copy from screen readers:

```tsx
const [message, setMessage] = useState("");

<Popover open={message !== ""} onOpenChange={(open) => !open && setMessage("")}>
  <Popover.Anchor>
    <Button onClick={async () => setMessage(await save())}>Save</Button>
  </Popover.Anchor>
  <Popover.Content role="presentation" aria-hidden="true">{message}</Popover.Content>
</Popover>
<span role="status" className="sr-only">{message}</span>
```

Use this for text only. A panel with a link or button in it must not be
`aria-hidden`: leave its role as `dialog` and give it an `aria-label`.

## Long content

Content taller than the window scrolls inside the popover. For a lower limit, set
your own: `<Popover.Content className="max-h-80 overflow-y-auto">`.

## Hover Mode

The `hover` prop switches from click-to-toggle to hover-to-open behavior. When enabled, the popover opens after `hoverDelay` ms and closes after `hoverCloseDelay` ms once the cursor leaves both the trigger and content. Moving from the trigger into the content keeps the popover open.

```tsx
<Popover hover hoverDelay={100} hoverCloseDelay={400}>
  <Popover.Trigger>
    <button>Hover me</button>
  </Popover.Trigger>
  <Popover.Content>
    <p>Tooltip-like popover</p>
  </Popover.Content>
</Popover>
```

## Controlled Example

```tsx
const [open, setOpen] = useState(false);

<Popover open={open} onOpenChange={setOpen} placement="right">
  <Popover.Trigger>
    <button>Info</button>
  </Popover.Trigger>
  <Popover.Content className="p-4 w-64">
    <h3>Details</h3>
    <p>Some additional information.</p>
  </Popover.Content>
</Popover>
```
