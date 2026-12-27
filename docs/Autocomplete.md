# Autocomplete

Text input with a filterable dropdown of suggestions, supporting async search and keyboard navigation.

## Import

```tsx
import { Autocomplete } from "@particle-academy/react-fancy";
```

## Basic Usage

```tsx
<Autocomplete
  options={[
    { value: "react", label: "React" },
    { value: "vue", label: "Vue" },
    { value: "angular", label: "Angular" },
  ]}
  placeholder="Search frameworks..."
/>
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `options` | `AutocompleteOption[]` | **required** | `{ value: string; label: string; disabled?: boolean; lang?: string; dir?: "ltr" \| "rtl" \| "auto" }`. `lang` / `dir` go on the option and on the field while it shows that option's label (6.13.0) |
| `id` | `string` | - | Input id; generated when a Field label or message needs one |
| `aria-label`, `aria-labelledby` | `string` | - | Name the input and its open suggestion list |
| `aria-describedby` | `string` | - | Additional description ids, joined with the active Field message |
| `label` | `string` | - | Associated Field label |
| `labelHidden` | `boolean` | `false` | Visually hide the label while keeping its accessible name |
| `description` | `string` | - | Field help text, hidden when an error is present |
| `error` | `string` | - | Field error text; marks the input invalid and describes it with the error |
| `required` | `boolean` | `false` | Native required validation on the visible input |
| `name` | `string` | - | Submit the selected value through a hidden input, never the typed query |
| `value` | `string` | - | Controlled selected value |
| `defaultValue` | `string` | `""` | Default value (uncontrolled) |
| `onChange` | `(value: string) => void` | - | Callback when an option is selected |
| `onSearch` | `(query: string) => void` | - | Callback fired as the user types (for async fetching) |
| `placeholder` | `string` | - | Input placeholder |
| `loading` | `boolean` | `false` | Show a loading indicator in the dropdown |
| `emptyMessage` | `ReactNode` | `"No results found."` | Message when no options match |
| `disabled` | `boolean` | `false` | Disables the input |
| `className` | `string` | - | Additional CSS classes |

Matching text in dropdown options is automatically highlighted in bold.

The field displays the selected option's label, or the raw value when there is
no match. App-driven `value` changes update that display; a late option resolves
an untouched value without replacing active typing. `onSearch` keeps its initial
raw-value call and selection-label calls, but display updates caused by the app
or a late option do not create searches.

The open list uses `aria-labelledby`, then `aria-label`, then the associated
label, then the placeholder, with `Suggestions` as its final name fallback.
Without the new Field/form props, the existing markup and selection behavior
are unchanged.

## Forms and validation

```tsx
<Autocomplete
  id="city"
  label="City"
  description="Choose a city from the suggestions."
  name="city_id"
  required
  options={cities}
/>
```

`name` belongs to a hidden field carrying the selected option's `value`.
The untouched initial selection is submitted. Typing does not change the
selection or call `onChange`; after an edit the submitted value is empty until
an option is chosen or the text exactly matches the cached selected label again.
That label is kept even when `onSearch` replaces the options and the selected
option is no longer in them. A changed controlled `value` becomes the submitted
value. Disabled fields submit nothing. View mode, like Select, renders display
text and no submitted field.

`required` applies to the visible text input only. **Typed but unselected text
passes the browser's native required check and submits an empty selected value.**
The server must validate the selected value and whether it is allowed. The
component does not add a custom validity rule or change existing selection
events.

## Examples

### Async search

```tsx
const [options, setOptions] = useState([]);
const [loading, setLoading] = useState(false);

<Autocomplete
  options={options}
  loading={loading}
  placeholder="Search users..."
  onSearch={async (query) => {
    setLoading(true);
    const results = await fetchUsers(query);
    setOptions(results.map((u) => ({ value: u.id, label: u.name })));
    setLoading(false);
  }}
  onChange={(userId) => console.log("Selected:", userId)}
/>
```

### Controlled

```tsx
const [city, setCity] = useState("");

<Autocomplete
  options={cities}
  value={city}
  onChange={setCity}
  placeholder="Pick a city"
/>
```
