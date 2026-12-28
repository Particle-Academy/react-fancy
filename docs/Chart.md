# Chart

A collection of SVG chart components: Bar, HorizontalBar, StackedBar, Line, Area, Pie, Donut, and Sparkline.

## Import

```tsx
import { Chart } from "@particle-academy/react-fancy";
```

## Missing values

Pass `null` where there is no value. Every chart accepts `number | null`, and never draws a missing value as 0.

```tsx
<Chart.Line labels={["Mon", "Tue", "Wed"]} series={[{ label: "Visits", data: [12, null, 0] }]} />
```

| Chart | A missing value |
|-------|-----------------|
| Line, Area, Sparkline | The line and the fill stop and start again. A single value beside a gap is drawn as a dot |
| Bar, HorizontalBar | No bar. The label keeps its place, and `showValues` prints a dash |
| StackedBar | The part is left out. The total covers the known parts, the column gets a dash on top, and the tooltip says "incomplete" (the legend does with `tooltip={false}`) |
| Pie, Donut | No slice. The legend prints a dash and says "incomplete". Percentages cover the known parts |

- Tooltips print a dash. Screen readers hear "no value", and a chart with a missing value reads out its other values too, so a gap and a real 0 are never confused.
- The axis range ignores missing values. A chart with only missing values draws its axes.
- A `Chart.StackedBar` series shorter than `labels` has no value for the remaining labels.

**Values that are not numbers.** A string holding a plain decimal number (`"5.50"`, `"-3"`, `"1e3"`) is read as that number, so it prints as `5.5`. Everything else is a missing value: `undefined`, `NaN`, `Infinity`, `""`, `"-"`, `"1,200"`, a string with spaces. In development, each of the two cases logs one warning per chart type.

**Wording.** Every chart takes `valueLabels`. Set any of the three:

| Key | Default | Used for |
|-----|---------|----------|
| `missing` | `"–"` | Printed in place of the number, hidden from screen readers |
| `noValue` | `"no value"` | What screen readers hear instead |
| `incomplete` | `"incomplete"` | Beside a total or percentages that cover only the known parts |

```tsx
<Chart.Donut data={data} valueLabels={{ noValue: "kein Wert", incomplete: "unvollständig" }} />
```

## Chart Types

### Chart.Bar

```tsx
<Chart.Bar
  data={[
    { label: "Jan", value: 30 },
    { label: "Feb", value: 45 },
    { label: "Mar", value: 28 },
  ]}
  height={200}
  showValues
/>
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| data | `ChartBarData[]` | - | Array of `{ label, value, color? }`; `value` is `number \| null` |
| height | `number` | - | Chart height in px |
| showValues | `boolean` | - | Display values above bars |
| xLabelInterval | `number \| "auto"` | `"auto"` | See [X-axis labels](#x-axis-labels). `"auto"` thins against the measured width once mounted |
| xTickFormat | `((label, index) => string) \| "date-short"` | - | See [X-axis labels](#x-axis-labels) |
| valueLabels | `Partial<ChartValueLabels>` | English | Words for a missing value. See [Missing values](#missing-values) |
| className | `string` | - | Additional CSS classes |

### Chart.HorizontalBar

`data`, `height`, `showValues`, `valueLabels` and `className` as `Chart.Bar`, rendered horizontally. Its labels sit on the y-axis, one row each, so it has no x-label props.

### Chart.Line

```tsx
<Chart.Line
  labels={["Jan", "Feb", "Mar", "Apr"]}
  series={[
    { label: "Revenue", data: [100, 200, 150, 300], color: "#3b82f6" },
    { label: "Costs", data: [80, 120, 100, 180], color: "#ef4444" },
  ]}
  height={300}
  showDots
  tooltip
/>
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| labels | `string[]` | - | X-axis labels |
| series | `ChartSeries[]` | - | Array of `{ label, data, color? }`; `data` is `(number \| null)[]` |
| curve | `"linear" \| "monotone"` | - | Line interpolation |
| showDots | `boolean` | - | Show data points |
| fill | `boolean` | - | Fill area under line |
| fillOpacity | `number` | - | Opacity of fill area |
| height | `number` | - | Chart height in px |
| xAxis | `boolean \| { label?, tickCount? }` | - | X-axis config |
| yAxis | `boolean \| { label?, tickCount? }` | - | Y-axis config |
| grid | `boolean \| { horizontal?, vertical? }` | - | Grid lines |
| tooltip | `boolean` | - | Show tooltip on hover |
| animate | `boolean` | - | Enable animations |
| responsive | `boolean` | - | Responsive width |
| xLabelInterval | `number \| "auto"` | `"auto"` | See [X-axis labels](#x-axis-labels) |
| xTickFormat | `((label, index) => string) \| "date-short"` | - | See [X-axis labels](#x-axis-labels) |
| valueLabels | `Partial<ChartValueLabels>` | English | Words for a missing value. See [Missing values](#missing-values) |
| className | `string` | - | Additional CSS classes |

### Chart.Area

Same as `Chart.Line` without the `fill` prop (area fill is always enabled).

### Chart.StackedBar

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| labels | `string[]` | - | X-axis labels |
| series | `ChartSeries[]` | - | Stacked data series |
| *(plus ChartCommonProps)* | | | height, xAxis, yAxis, grid, tooltip, animate, responsive, xLabelInterval, xTickFormat, valueLabels |

### X-axis labels

`Chart.Line`, `Chart.Area`, `Chart.StackedBar` and `Chart.Bar` draw one category per label. With many categories, say 30 days, drawing every label makes them run together, so two props control what the x-axis draws:

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| xLabelInterval | `number \| "auto"` | `"auto"` | A number draws every Nth label, starting with the first (`1` draws all). `"auto"` draws as many as fit without overlapping, from each label's estimated width against the room per category; small charts show every label |
| xTickFormat | `((label, index) => string) \| "date-short"` | - | Changes the drawn tick only. `"date-short"` draws a date as `MM-DD` (`2026-10-01` becomes `10-01`); a label that is not a date is left as is |

The full label still heads the tooltip and keys the bar, so shorten the tick, not the data:

```tsx
<Chart.StackedBar
  labels={days}              // "2026-10-01" ... "2026-10-30"
  series={series}
  xTickFormat="date-short"   // ticks read 10-01, 10-04, ...; the tooltip reads 2026-10-01
/>

<Chart.Line labels={days} series={series} xLabelInterval={7} />   // one label a week

<Chart.Line labels={days} series={series} xTickFormat={(label, i) => (i === 0 ? label : label.slice(8))} />
```

`"auto"` thins against the width the formatted tick needs, so a shorter `xTickFormat` also means more labels fit. It uses an estimate rather than a measurement, so the server and the browser draw the same ticks. `Chart.Bar` lays its labels out in HTML; it measures its own width once mounted and draws every label until then.

**Accessibility.** Each of these charts also renders its labels, in full and in order, as a visually hidden list (`[data-react-fancy-chart-x-labels]`), and hides the drawn ticks from assistive tech. A screen reader hears every full label once, whatever the axis draws.

### Chart.Pie

```tsx
<Chart.Pie
  data={[
    { label: "Desktop", value: 60 },
    { label: "Mobile", value: 35 },
    { label: "Tablet", value: 5 },
  ]}
  size={200}
  showLabels
/>
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| data | `ChartPieData[]` | - | Array of `{ label, value, color? }`; `value` is `number \| null` |
| size | `number` | - | Diameter in px |
| showLabels | `boolean` | - | Display labels |
| tooltip | `boolean` | - | Show tooltip on hover |
| valueLabels | `Partial<ChartValueLabels>` | English | Words for a missing value. See [Missing values](#missing-values) |
| className | `string` | - | Additional CSS classes |

### Chart.Donut

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| data | `ChartDonutData[]` | - | Array of `{ label, value, color? }`; `value` is `number \| null` |
| size | `number` | - | Diameter in px |
| strokeWidth | `number` | - | Ring thickness |
| showLegend | `boolean` | - | Show legend |
| valueLabels | `Partial<ChartValueLabels>` | English | Words for a missing value. See [Missing values](#missing-values) |
| className | `string` | - | Additional CSS classes |

### Chart.Sparkline

```tsx
<Chart.Sparkline data={[5, 10, 8, 15, 12, 20]} width={120} height={32} color="#22c55e" />
```

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| data | `(number \| null)[]` | - | Data points |
| width | `number` | - | Chart width in px |
| height | `number` | - | Chart height in px |
| color | `string` | - | Line color |
| min | `number` | data minimum | The value the bottom edge stands for. `min={0}` scales from zero, as `Chart.Line` / `Chart.Bar` do. A value below `min` extends the scale. |
| valueLabels | `Partial<ChartValueLabels>` | English | Words for a missing value. See [Missing values](#missing-values) |
| className | `string` | - | Additional CSS classes |

```tsx
// Activity per minute: a busy-but-quiet minute should not sit on the floor.
<Chart.Sparkline data={perMinute} min={0} />
```
