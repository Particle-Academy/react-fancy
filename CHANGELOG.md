# Changelog

All notable changes to `@particle-academy/react-fancy` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> **History before 4.16.0 is not yet recorded here.** This file starts at the
> release that introduced it; earlier versions are described by their git tags
> and GitHub releases. Backfilling is tracked separately.

## [Unreleased]

## [6.40.2] - 2027-01-01

### Fixed

- **`Autocomplete` and the searchable `Select` no longer tell a screen reader that a list is open when there is none.**
  With no match, or while loading, the popup holds a message instead of a list, but the field still had
  `aria-expanded="true"` and named no list. The field now says `false` until there are options. A `Select` button stays
  `true` while its popup is open and always names what it opened.
  **Consumer action:** none, unless a test reads `aria-expanded` of an `Autocomplete` with no options.
- `Select`: an option's description is readable on the highlighted row (contrast was 4.39:1, now 7:1). The same for the
  file size in `FileBrowser`. Both use the `text-subtle` token there. **Consumer action:** none.

## [6.40.1] - 2027-01-01

### Fixed

- **`Editor`: Enter in a code block no longer joins two lines when it saves as Markdown.** Chrome writes the new line
  as a `<br>`, which was left out. In Safari, Enter no longer splits the code block in two.
  **Consumer action:** none.
- `Editor`: editing Markdown shown as plain source keeps its leading, trailing
  and repeated blank lines. **Consumer action:** none.
- `Editor`: writing `markdownLimits={{ maxDepth: 32 }}` inline no longer rebuilds the text on every keystroke, which
  moved the cursor to the start. **Consumer action:** none.

## [6.40.0] - 2027-01-01

### Security

- Markdown rendering now limits parser nesting (default 64) and avoids repeated
  unsuccessful inline scans. Upgrade when displaying text supplied by others.
  `renderMarkdown` throws the exported `MarkdownLimitError` for excessive depth;
  `ContentRenderer` and the Editor show escaped source text instead of crashing.
  Ordinary Markdown and HTML sanitization are unchanged. **Consumer action:**
  handle the typed refusal when calling the helper directly; use its third
  argument or the renderer/Editor `markdownLimits` prop to configure `maxDepth`.

### Fixed

- Editing a code block that contains a line of three backticks saves it with a longer fence, so the
  block no longer ends early. **Consumer action:** none.

## [6.39.6] - 2027-01-01

### Fixed

- **`Autocomplete`: a suggestion that matches what was typed reads as one line again.** The highlighted part and
  the text around it were laid out as separate columns, so "North Harbour Road" lost its spaces and could wrap in
  the middle of a word.
  **Consumer action:** none; the markup is the same. CSS of your own that worked around it can go.
- **`Autocomplete`: the list closes when focus leaves the field,** for example with Tab. It stayed open over the
  rest of the page until something was pressed. In `mode="view"` the field then also returns to its text. The
  options are no longer stops for Tab; the arrow keys reach them as before. Switching to another window keeps the
  list open.
  **Consumer action:** none.

## [6.39.5] - 2026-12-31

### Fixed

- **`PromptInput` with inline pastes: the cursor stands behind the new words after
  `setDraft(draft, { focus: true })`.** When the cursor was already in the box it ended up in front of them, so
  what the person typed next landed before the restored text. `focus()` now always puts it at the end too, as the
  documentation says and as the plain text box does. The inline `Composer` gets the same fix.
  **Consumer action:** none.

## [6.39.4] - 2026-12-31

### Fixed

- **The dropdown of a `Menu.Submenu` in a horizontal menu opens without a mouse.** It opened on hover only, so its
  items could not be reached with a keyboard, a touch screen or a screen reader. Its button now opens it on a click,
  Enter or Space, and says whether it is open. Escape, choosing an item, a press outside or moving the focus on closes
  it. Hover works as before. **Nothing to do.**

## [6.39.3] - 2026-12-31

### Fixed

- **A closed `Accordion.Content` is out of the tab order and hidden from screen readers.** It was only clipped, so
  the Tab key reached fields nobody could see. It stays mounted, so typed values and the animation are kept. The same
  fix is in `Sidebar.Submenu` and in a vertical `Menu.Submenu`, whose buttons now also say whether they are open
  (`aria-expanded`). **Nothing to do**, unless a test looks for text in a closed section by its accessible role: open
  the section first.
  - When someone submits a form and the browser refuses it because of a field in a closed section, that section opens
    with the focus on the field. `checkValidity()` opens nothing. A controlled accordion gets this through `onChange`.
- **`Accordion.Trigger` passes `data-*` and `aria-*` to its button.** They were dropped. Nothing to do.

## [6.39.2] - 2026-12-30

### Fixed

- **`Sidebar.Item` keeps the `title` it is given.** Expanded, it was dropped; collapsed, the item's label took its
  place. A collapsed item now shows its label and then the title, and is still named by its label. **Nothing to do.**
  If you wrapped the item in a `Tooltip` for this, you can take the wrapper off.

## [6.39.1] - 2026-12-30

### Fixed

- **Editor:** a long run of blank lines or spaces in the middle of a text no longer freezes the page. With 60,000 of them, turning the text back into Markdown took 6 to 13 seconds. What the editor writes is the same. Nothing to do.
- With `CHAT_CONTENT_POLICY`, an image inside a link, such as a status badge, shows its alt text as the text of that link. The server's HTML had a link inside a link, which browsers split in two. ChatMessage and ChatThread are affected the same way. Nothing to do.

## [6.39.0] - 2026-12-30

### Changed

- **Docs:** `AGENTS.md` lists which components check a link themselves and which
  render what they are given, and says that `sanitizeHref` judges a link's scheme
  and not its site ([#39](https://github.com/Particle-Academy/react-fancy/issues/39)).
  Nothing changes in the code; nothing to do.

### Security

- Add `ContentRenderer.sanitize` and the exported `CHAT_CONTENT_POLICY` for untrusted prose, consistently on servers, browsers, extensions, streaming and rich copy. ContentRenderer's existing default is unchanged. ChatMessage and ChatThread now use this policy for Markdown: images become visible links, inline styles and unrelated classes are omitted, and links use http, https or mailto. **What to do:** normally nothing. Undefined keeps the component's default; for fully trusted chat text only, `contentOptions={{ sanitize: false }}` restores the previous rendering. Hosts can instead supply a tailored policy. Registered extensions retain raw Markdown and their data attributes, with active attributes removed and URL schemes checked; extension and fence components remain trusted application code.

## [6.38.1] - 2026-12-28

### Fixed

- **A `ContextMenu` with submenus scrolls when it is taller than the window.**
  Before, only a menu without submenus did, so its last items could not be
  reached. While a menu scrolls, its submenus render in a `Portal` beside it, so
  they are not cut off. If you select a submenu with CSS or in a test, look for
  `[data-react-fancy-context-menu-sub-content]` in the document, not inside the
  menu. A menu that fits is unchanged.
- **A submenu opens in the same place every time.** One moved to stay inside the
  window was placed wrongly every second time it opened.

## [6.38.0] - 2026-12-28

### Added

- **`Popover.Anchor`: a popover the app opens itself, without a button.** It only
  says where the popover appears: no extra button, no popup ARIA, no tab stop. Use
  it for a message beside a control that does its own work, and open and close it
  with `open` and `onOpenChange`. Next to a `Popover.Trigger` it sets the position
  and the Trigger still opens. If you set `usePopover().anchorRef` yourself for
  this, that keeps working.

## [6.37.0] - 2026-12-28

### Fixed

- **Dialogs and popups taller than the window scroll by themselves.** You no
  longer add your own `max-height` or scroll wrapper.
  - **Modal and Drawer:** `Body` now scrolls when other elements sit around it.
    With `<form><Modal.Body/><Modal.Footer/></form>` the content was cut off with
    no scrollbar; now the body scrolls and the header and footer stay in view. A
    dialog without a `Body` scrolls as a whole.
  - **Popover, Dropdown and ContextMenu:** content taller than the window scrolls
    inside the popup. It used to run off the screen. A ContextMenu that contains
    submenus is not covered yet.
  - **ContextMenu near the edge:** it now moves to stay inside the window. The
    code for that ran before the menu was on the page, so it did nothing.
  - **What to do:** nothing. A popup or modal that fits looks the same as before,
    and scroll wrappers you added keep working. One case to check: a Drawer
    without a `Drawer.Body` now clips content that hangs outside its panel. Pass
    `className="overflow-visible"` to keep it.
  - The Modal and Drawer part needs `@particle-academy/react-fancy/styles.css`,
    as the rest of the kit does. Without it a wrapped modal still scrolls, but the
    header scrolls with it.

### Added

- `useFloatingPosition` also returns `maxHeight`. It is set only while the popup
  is taller than the window. Put it on your own popup together with
  `overflow-y: auto`.

## [6.36.0] - 2026-12-27

### May need a change in your app

- **`null` in chart data is now a gap.** It was drawn as 0. If your `null` means
  zero, convert it yourself: `value ?? 0`.
- **A `Chart.StackedBar` series shorter than `labels` is now incomplete.** The
  places it did not cover counted as 0. Now they have no value, and the tooltip
  says "incomplete" beside the total. If they are zeros, pass the zeros.
- **Number strings are read as numbers in every chart.** A label printed from
  `"5.50"` may now read `5.5`. Pass numbers, and do not rely on a chart to keep
  your formatting.
- **TypeScript: chart values are `number | null`.** Passing `number[]` still
  works. Code that reads `value` or `data` back from `ChartBarData`,
  `ChartPieData`, `ChartDonutData`, `ChartSeries` or `ChartSparklineProps` has to
  handle `null`.

### Added

- **Every `Chart` accepts `null` for a missing value.** Lines, areas and
  sparklines stop and start again, and a single value beside a gap is drawn as a
  dot. Bars, stacked parts and slices are left out. Tooltips, legends and
  `showValues` print a dash, and screen readers hear "no value", so a missing value
  and a real 0 can be told apart. The axis range ignores missing values. Charts
  that get only numbers keep the same markup, apart from the shorter
  `Chart.StackedBar` series above. Nothing to do.
- **Totals and percentages say when they are incomplete.** With a part missing,
  `Chart.StackedBar`, `Chart.Pie` and `Chart.Donut` count the known parts and show
  "incomplete". A stacked column with a part missing also gets a dash on top.
  Nothing to do.
- **`valueLabels` on every `Chart`** changes or translates those words:
  `missing` (`"–"`), `noValue` (`"no value"`) and `incomplete`
  (`"incomplete"`). Set it if your app is not in English.
- **A development warning for chart values that are not numbers**, once per chart
  type and kind of problem. If you see it, pass numbers, or `null` for no value.

### Fixed

- **`undefined`, `NaN`, `Infinity` or text in chart data no longer breaks the
  drawing.** One such value could put `NaN` in the whole chart. It is now a missing
  value. Nothing to do.
- **A `Chart.Donut` with only zeros no longer writes `NaN` into its drawing.**
  Nothing to do.

## [6.35.1] - 2026-12-27

### Fixed

- **A `Tooltip` arrow points at its element when the bubble was moved to stay in the
  window.** It used to stay at the bubble's middle. Nothing to do.
- **A long title no longer pushes the close button out of a `Modal`, `Drawer` or
  `MobileMenu.Flyout`.** The title wraps, long words included, and the button keeps
  its size. A title you truncate or keep on one line stays that way. Nothing to do; a
  `min-w-0` workaround of your own does no harm.

## [6.35.0] - 2026-12-27

### Added

- **`Autocomplete` takes the field and form props the other inputs have.**
  - `id`, `aria-label`, `aria-labelledby` and `aria-describedby` go to the input;
    `label`, `labelHidden`, `description`, `error` and `required` wrap it in a
    `Field`, as `Select` does.
  - `name` submits the selected value, never the typed text. Once the text is
    edited it submits an empty value, until an option is chosen or the text is put
    back. A disabled or view-mode field submits nothing.
  - `required` blocks an empty field only. Text typed without choosing an option
    passes the browser's check and submits an empty value, so **check it on the
    server**.
  - Without these props, the markup is unchanged.
- **`returnFocusTo` on `Modal` and `Drawer`.** A function that returns the element
  to focus on close when the opener cannot take the focus back, for example because
  the save it triggered removed it. Optional; without it nothing changes.

### Fixed

- **Closing a `Modal` or a viewport `Drawer` gives the focus back to the button
  that opened it.** In a browser it fell to `<body>`: the focus was returned
  while the page behind the dialog was still inert. Nothing to do; a workaround
  that refocuses the opener itself can go.
- **A `keepMounted` `Modal` or viewport `Drawer` moves the focus in when it
  opens.** It tried while the panel was still hidden, which a browser ignores.
- **`Autocomplete` shows the label of its value and follows the app.** A
  preselected `value` showed the raw value, and a `value` changed by the app did
  not update the text. The label is also filled in when its option loads later. It
  never replaces text someone is typing, and a value without an option still shows
  as it is. If you pass a constant `value`, the text now returns to it after a
  selection.
- **Open lists have names and tell assistive tech which option is active.** This
  covers `Autocomplete`, `Select variant="listbox"`, `InputTag` and `PromptInput`.
  The active option scrolls into view, and the search field in a `Select` has a
  name. `Autocomplete` names its list after the input's own name, its label or its
  placeholder, else "Suggestions". Lists that already had a name keep it.
  - **What to check:** a `Select` with a search or create field is now a
    `role="dialog"` holding the field and an inner `role="listbox"`. Update a test
    or style that looks for the field, or the popup itself, under
    `[role="listbox"]`. Classes and `data-*` handles have not moved.
  - "Loading" and "no results" are now a `role="status"` instead of an empty
    list.
  - `InputTag`'s built-in adapters set these attributes on the text field while the
    list is open and restore them after. A custom adapter sets its own; see
    `docs/InputTag.md`.
- **`InputTag` stays closed after Escape.** Releasing the key opened it again. It
  now opens again only when the text or the caret changes.

## [6.34.1] - 2026-12-26

### Security

- **`ReasonTag` sources, `NotificationInbox` items and `IndexList` items check
  their links.** Their `href` usually comes from an agent or a server, and it was
  rendered as given. They now follow the rule `Button` and `ChatMessage` already
  have: `http:`, `https:`, `mailto:`, `tel:`, `sms:`, `ftp:`, `blob:` and relative
  URLs work, and any other scheme renders without a link, with one warning in
  development. React 19 already refused `javascript:` here.
  **What to do:** nothing, unless one of these lists links to an app scheme such
  as `slack:`. That entry now shows without a link.

## [6.34.0] - 2026-12-26

### Changed

- **A `Badge` with no `color` follows the theme.** It was fixed zinc. It now reads
  `--fancy-surface-muted`, `--fancy-text-soft` and the `--fancy-p-neutral-*` scale,
  each with the same zinc as the fallback. `color="zinc"` stays zinc, as your own
  choice. **What to do:** normally nothing. If you wrote `color="zinc"` only to get
  the plain badge, remove it and the badge follows your theme.
- **The last fixed interface colours read `--fancy-p-*` tokens.** Each falls back
  to the exact colour it painted, in light and dark:
  - `FileBrowser` and `TreeNav`: the folder icon (`warning-400`) and the icon of
    a file with no known type (`neutral-500`). File-type marks (TypeScript blue,
    JS yellow, ...) are data and stay fixed.
  - `PromptInput`: the budget meter (`success-500`, `warning-500`, `danger-500`,
    `neutral-400`), the Stop button (`neutral-500` / `neutral-600`) and the dot of
    a mention whose kind has no colour (`neutral-500`).
  - `Avatar`: the online dot (`success-500`). `Carousel`: a completed wizard step
    (`success-*`). `ActivityLight`: `recent` (`info-500` / `info-400`).
  - `Toast.Stack`: the "+N" badge in light mode (`--fancy-surface-muted`,
    `--fancy-text-soft`); dark already did.

  **Nothing to do:** with no token set, every colour is unchanged. If your app
  already sets `--fancy-p-*` tokens, these places now follow them too, so look at
  them once after upgrading.

## [6.33.3] - 2026-12-24

### Fixed

- **`Tooltip` no longer stays up after a quick press.** Hovering and then pressing a
  button started two timers, and leaving cleared only the second. If the mouse and
  the focus both left within `delay`, the tooltip opened anyway and nothing closed it.
  Nothing to do.
- `Tooltip` and a hover `Popover` cancel a running timer when they unmount. Such a
  `Popover` could call `onOpenChange(true)` after it was gone. Nothing to do.

## [6.33.2] - 2026-12-24

### Security

- **Content is now sanitised when it is rendered on a server.** `ContentRenderer`,
  `Editor`, `renderMarkdown` and `sanitizeHtml` returned HTML unchanged where there
  is no `DOMParser`. With server-side rendering, a script or an `onerror` in text
  from a user or a model was sent in the page and ran in the visitor's browser.
  The browser's rules now apply on the server too, with no new dependency.
  **What to do:** upgrade and rebuild your server bundle if you render on a server.
  If you cannot yet, sanitise content before passing it in. Apps that render only
  in the browser were not affected by this one. `unsafe` still opts out.
- **Three ways past the browser sanitiser are closed.** In Safari, content could
  name an element `body` and hide a script from the sanitiser, in both modes of
  `sanitizeHtml`. `<noscript>` and similar elements could carry markup that only
  became active when put on the page. An SVG `<animate>` or `<set>` could write a
  `javascript:` link afterwards. The elements used for this are removed now, with `<template>`, `<xmp>`, `<noembed>`, `<noframes>`,
  `<plaintext>`, `<frame>`, `<frameset>` and `<applet>`. **What to do:** nothing,
  unless you show trusted content that needs one of them: use `unsafe` there.
- **Render extensions get clean attributes in HTML content too.** `on*`, `srcdoc`
  and unsafe URLs were removed only from tags lifted out of markdown, so an
  extension that puts `attributes` on an element or an iframe could be given a
  `data:` or `javascript:` URL. **What to do:** nothing, unless your extension
  relied on such an attribute: use `unsafe` for content you trust.
- **Long runs of render-extension tags are read in linear time.** Content with
  thousands of unclosed ones could hold up a server or a tab. Consumers do nothing.
- **Streamed Markdown with a very long line no longer freezes the page.** With
  `streaming` and registered tags, `ContentRenderer` took time proportional to
  the square of a line's length when that line held one long tag-like run or many
  unfinished tags, so text from a model or a user could hang the tab. Both are
  linear now. What is held back while streaming is unchanged. Consumers do nothing.

### Fixed

- **A backslash before a pipe stays in its table cell.** The `Editor` saved such a
  cell as Markdown that split into two columns and pushed the last one out of the
  table. Consumers do nothing.

## [6.33.1] - 2026-12-23

### Fixed

- **`DatePicker` shows the right day in view mode.** A value such as `2026-12-23`
  read as 22 December for anyone west of Greenwich, in single and range pickers.
  Only the displayed text was wrong: the value and the editable input were not.

## [6.33.0] - 2026-12-18

### Added

- **Intent tones: `color="accent" | "info" | "success" | "warning" | "danger"`.** Every component with a `color` prop (Badge, Button, Callout, Progress, Switch, MultiSwitch, Timeline, …) accepts them. Each paints exactly what its hue paints (accent = violet, info = blue, success = emerald, warning = amber, danger = red), with every class reading that hue's `--fancy-p-*` primitive. So `color="danger"` follows a theme, and `color="red"` stays red. `scripts/add-intent-colors.cjs` derives them from the hue entries and runs after every colour generator; `tests/intent-colors.test.ts` pins each intent to its hue. **Nothing to do** unless you keep your own exhaustive `Record<Color, …>`: `Color` gained five members, so such a map needs five more entries.
- **Tier-1 primitive tokens, `--fancy-p-<scale>-<shade>`.** Six scales, each
  standing for one Tailwind hue: `neutral` (zinc), `accent` (violet), `info`
  (blue), `success` (emerald), `warning` (amber), `danger` (red), at every step
  from 50 to 950. Exported as `PRIMITIVE_SCALES`, `PRIMITIVE_SHADES` and
  `primitiveVariable()` beside `THEME_TOKENS`. A theme pack sets them to repaint
  every place the kit uses that step, including places no semantic role fits
  yet.

### Changed

- **The kit's own components use the intent tones.** ChatMessage's accept button and badges, JsonEditor's add / delete / type controls, MagicWand's selection badge, PromptInput's send and attach controls and StreamingAudio's live badge now pass `success` / `warning` / `accent` / `danger` / `info` instead of the hue. Each intent paints the hue it replaces, so nothing changes on screen; a theme pack that sets `--fancy-p-success-*` and friends now reaches them.
- **Hue-keyed colour-prop maps moved to `*.colors.ts`.** Timeline's dot and ring maps, TimeGrid's tone maps and StickyNote's preset colours now live in `Timeline.colors.ts`, `TimeGrid.colors.ts`, `TypedTimeGrid.colors.ts` and `StickyNote.colors.ts`, beside Badge's and Button's. They are the host choosing a hue (`color="violet"`), so they stay literal by design. **Nothing to do:** the classes are byte-identical.
- **513 palette colour classes across 96 component files now read a token.**
  153 became the semantic role whose documented default they already were
  (`text-zinc-700` → `--fancy-text-soft`, `dark:bg-zinc-800` →
  `--fancy-surface-muted-dark`, `focus:ring-blue-500` → `--fancy-focus`, …), and
  the other 360 read the matching primitive
  (`dark:text-zinc-200` → `--fancy-p-neutral-200`). Every fallback is the exact
  colour the class painted, and `tests/primitive-tokens.test.ts` compiles each
  class and checks its rule is the old one with the colour wrapped in the token.
  **Nothing to do:** with no token set, every component renders exactly as
  before. Hue-keyed colour-prop maps (`color="violet"`), swatch rows and
  data-encoding colours stay literal, because they are the host's choice or carry
  meaning.

### Fixed

- The build script `scripts/add-intent-colors.cjs` now escapes the braces in its object-entry pattern properly (CodeQL js/useless-regexp-escape, alerts 11 and 12). The generated colour maps are byte-identical, and the script is not part of the published package.
- `tests/primitive-tokens.test.ts` now reads a rule whether Tailwind nests a child-combinator utility (4.3.1) or flattens it to `:where(.cls > ...)` (4.3.5). CI resolves the newest Tailwind, so `divide-*` read as missing there and failed while the local tree passed. Test only; the published package is unchanged.

## [6.32.0] - 2026-11-28

### Fixed

- **A popup opened inside a natively full-screen element is visible.** In the
  browser Fullscreen API only the full-screen element's subtree is painted, so a
  `Select` listbox, `Dropdown`, `Tooltip` or `Popover` portalled to `<body>`
  from inside any element made full screen with `requestFullscreen()` (a
  fancy-3d viewer, a fancy-graph view, a host's own wrapper) opened invisibly.
  `PortalContainerContext` covered only react-fancy's own `<FullScreen>`. A
  `<Portal>` with no `portalContainer`, `container` or context provider now
  renders into `document.fullscreenElement` (or Safari's
  `webkitFullscreenElement`) while there is one, and moves back to `<body>`
  when full screen ends. A full-screen `<video>`, `<canvas>`, `<img>` or
  `<iframe>` cannot hold children and is skipped. **Nothing to do:** an
  explicit container or context still wins, and outside full screen nothing
  changes.

## [6.31.0] - 2026-11-28

### Added

- **`MultiSwitch` options take `attributes`, and every option has a stable
  handle.** `{ value, label, attributes: { "data-x": "y" } }` puts those `data-*`
  on that option's `role="radio"` button (only `data-*` keys; role, aria and
  handlers stay the component's). Every option button now also carries
  `data-react-fancy-multi-switch-option` and, for a string, number or boolean
  value, `data-value`. New type `MultiSwitchOptionAttributes`. **Nothing to do:**
  additive.

### Changed

- **`Switch`, `MultiSwitch` and an `active` `Button` follow the kit accent.**
  With no `color`, the checked Switch track, the selected MultiSwitch thumb (an
  option without its own `color`) and an `active` Button's fill, border and
  hover read `--fancy-accent` / `--fancy-accent-dark`, like Checkbox,
  CheckboxGroup and RadioGroup already did. Each falls back to the exact blue it
  painted before (Switch blue-500, MultiSwitch blue-600, both in both modes;
  active Button blue-600 / dark blue-700 with a blue-700 / dark blue-600 border).
  An explicit `color` (or an option's `color`) still wins. **Nothing to do** if
  you set no accent: the rendered colours are identical. If you DO set
  `--fancy-accent`, these controls now take it; to keep one blue, pass
  `color="blue"`. A default (not active) Button is unchanged.
  Note: `Switch`'s `color` prop no longer defaults to `"blue"`; it is
  `undefined` unless you pass it.

### Fixed

- **`Switch` puts `data-*` on its `role="switch"` button, not on the wrapper.**
  A stable handle named a div that ignores clicks, so
  `querySelector("[data-x]").click()` did nothing and a consumer had to re-tag
  the button by hand. `aria-*` and `id` already went there; `className`, `style`
  and event handlers stay on the wrapper, which keeps its own
  `data-react-fancy-switch`. In view mode (no button) `data-*` stays on the
  wrapper. The handle is moved, not copied, because two elements with the same
  handle make every single-element locator (`getByTestId`, Playwright's strict
  mode, `querySelector`, which returns the wrapper first) ambiguous or wrong.
  **BREAKING for one selector shape: what to do.** If you selected the wrapper
  by your `data-*` and then looked inside it (`[data-x] [role="switch"]`, or
  `within(getByTestId("x")).getByRole("switch")`), select `[data-x]` directly:
  it is now the switch. Anything that read the attribute off the wrapper
  (`closest("[data-x]")` from the label) should use
  `closest("[data-react-fancy-switch]")`. Selecting and clicking `[data-x]`
  needs no change and now works.
- **`Switch`'s focus ring follows the theme.** It was a hard-coded
  `ring-blue-500/40`. It now reads `--fancy-focus` (as every other form control
  does), then `--fancy-accent`, then the same blue-500 at 40% in both modes.
  **Nothing to do** unless you set those tokens, in which case the ring now
  matches them.

## [6.30.0] - 2026-11-24

### Added

- **`ContentRenderer` code-fence renderers: `fences`** (CC-fancy-0060).
  `fences={{ mermaid: MermaidFence }}` renders each ```` ```mermaid ```` block with
  the host's component instead of a code block; the component receives
  `{ code, language, info }` (new types `ContentFenceProps`,
  `ContentFenceRenderer`) inside `<div data-render-fence="<language>">`. Generic
  and additive: no diagram code and no dependency here, keys match any case,
  markdown only, fences inside markdown-body extension tags included. While
  streaming, a fence reaches its renderer only once it has closed
  (`"progressive"` shows it as code while it fills). **Nothing to do:** without
  `fences`, and for every language not listed, a fence renders as a code block
  exactly as before, copy button included.

### Fixed

- **`Popover.Content` no longer discards the caller's `onMouseEnter` / `onMouseLeave`.**
  The panel set its own mouse handlers after spreading the caller's props, so with
  `hover` off a consumer's handlers were replaced with `undefined`, and with `hover`
  on they were replaced by the hover handlers. Both now compose: the caller's handler
  always runs, and the hover open/close is added only in `hover` mode, with the same
  delays as before. Consumers do nothing.
- **`Dropdown.Item` forwards `data-*`, `id`, `aria-*`, `title` and other button
  attributes to its `<button>`.** It used to spread nothing, so a `data-*` handle
  typechecked and was nowhere in the DOM, and items could not carry the stable handle
  the Human+ contract requires. `DropdownItemProps` now extends the button's attributes.
  The item's own `type`, `role`, `disabled`, `aria-disabled`, marker and click-then-close
  behaviour still win over forwarded props. Additive; consumers do nothing.

## [6.29.1] - 2026-11-19

### Added

- **Tests and docs for PromptInput `attachments` (CC-fancy-0043).** The prop shipped
  in 6.28.0; this adds tests showing that with `attachments={false}` a text paste still
  works and `attachButton="icon"` renders no button, that the default takes a dropped
  file as well as a pasted one, and that `attachButton="icon"` with attachments on is
  unchanged. `docs/PromptInput.md` gains the missing `attachButton` row and `AGENTS.md` a
  prop table for both props. Additive; default unchanged, consumers do nothing.

### Changed

- CI: re-pin org third-party allowlist to 2614224

### Fixed

- **Autocomplete: picking an option with a mouse or a tap did nothing.** The option
  list renders through a Portal, outside the component's wrapper, and the
  outside-press guard only counted the wrapper as inside. Pressing an option was
  therefore an outside press: `mousedown` / `touchstart` closed the list, the option
  unmounted, and its `click` (which selects) never fired. Only the keyboard worked.
  The portalled list now counts as inside, and pressing it keeps focus in the field.
  An outside press still closes the list. Consumers do nothing.
- Audited every other component that portals a popup and closes it on an outside
  press (Select listbox, Dropdown, ContextMenu, Popover, PhoneInput, ContentReaction):
  none had the bug, because each already points the guard at the popup itself. A new
  test pins mouse and touch selection for each, so a refactor that moves the guard to
  a wrapper fails the build.

## [6.29.0] - 2026-11-17

### Added

- **Editor atomic inline tokens.** `useEditor().insertToken({ id, label })` inserts a
  chip at the caret (or at the end when the caret is elsewhere): a
  `<span data-react-fancy-editor-token="<id>" contenteditable="false">` holding its
  label as text. The arrow keys step over a chip in one press and Backspace / Delete
  remove it whole, handled by the editor rather than left to browsers that disagree.
  Chips in a seeded value are made non-editable, and a chip survives
  `outputFormat="markdown"` as inline HTML. `editorTokenHtml(token)` builds the chip
  HTML for a host composing a value, with the id and label escaped. Styled from the
  editing surface with the `surface-muted` and `text` theme tokens, so no class is
  written into the value. Built for field chips in `fancy-template-ui`. Additive;
  nothing to do.

### Changed

- **CI: the lab-certificate gate verifies against the lab's rotated key list.**
  The lab's first signing key is retired: certificates it already issued still
  verify, and nothing new it signs ever can. Consumers do nothing.

- **Docs:** `AGENTS.md` added: the guide to using this package (install, its entries on the Fancy MCP catalog server, API essentials, traps), and it ships in the package. `CONTRIBUTING.md` added for the contributor notes, with `CLAUDE.md` as a symlink to it. The README points to the MCP server and to `AGENTS.md`. No code changed; nothing to do.

## [6.28.0] - 2026-11-16

### Added

- **PromptInput `attachments`** (CC-fancy-0043), default `true`. `attachments={false}`
  turns attaching off entirely, for a host whose backend cannot take files: no Attach
  button, no hidden file input, no drop target (dragover is not claimed), no file
  paste (left to the browser), and the draft's `attachments` stay empty. A restored,
  default or controlled draft that carries attachments is shown and sent without
  them. `pasteImages` is its own opt-in and is unaffected. Nothing changes unless
  you pass `false`.

## [6.27.0] - 2026-11-15

### Added

- **PromptInput `triggers`** (CC-fancy-0042): app-defined pickers beyond `/` and
  `@`, one per character, each with its own source (sync or async; an answer for an
  older query is dropped, and a source that throws shows nothing) and a `serialize`
  for the text a chosen item inserts. A trigger for `@` or `/` takes that character
  over from `mentions` / `commands`; `wordStart` (default true) opens it only at a
  word start. The menu carries `data-react-fancy-prompt-input-menu="trigger"` and
  `data-react-fancy-prompt-input-trigger`. Opt-in: without `triggers` nothing changes.

## [6.26.1] - 2026-11-15

A patch for the chart x-axis fix. It also carries two additive props and the git
`prepare` script, all opt-in, so there is nothing to do on upgrade.

### Added

- **Installable from git.** A `prepare` script builds `dist/`, which npm runs for a
  git dependency (with devDependencies installed), so
  `npm install github:Particle-Academy/react-fancy#<sha>` and an `npm ci` pinned to a
  commit now get a working package before a release is on the registry. A registry
  install is unchanged: the tarball already ships `dist/`. Contributors: `npm install`
  in a checkout now also builds.
- **X-axis label control on every chart with a category x-axis: `xLabelInterval`
  and `xTickFormat`** (`Chart.Line`, `Chart.Area`, `Chart.StackedBar`, `Chart.Bar`).
  `xLabelInterval` is a number (draw every Nth label; `1` draws all) or `"auto"`,
  the default (see Fixed). `xTickFormat` changes the drawn tick only, as
  `(label, index) => string` or the JSON-friendly preset `"date-short"` (`MM-DD`);
  the tooltip, the bar key and the screen-reader list keep the full label. New
  types: `ChartXLabelProps`, `ChartXLabelInterval`, `ChartXTickFormat`.
- **Full x-axis labels for screen readers.** Each of those charts renders its
  labels, in full, as a visually hidden list
  (`data-react-fancy-chart-x-labels`), and hides the drawn tick text from
  assistive tech so nothing is read twice.

### Changed

- Rebranded the display name to Fancy Dev Kit (for SaaSy Agents) in the README and badge. Package names, the npm scope and every URL are unchanged, so nothing to do.

### Fixed

- **Chart x-axis labels no longer overlap when there are many categories.**
  Every category drew its own tick, so 30 daily labels on a `Chart.StackedBar`
  ran together into an unreadable smear (reported by the Prism estate's lab).
  The default `xLabelInterval="auto"` now thins the drawn labels so no two
  overlap, from each label's estimated width against the room per category.
  The estimate is deterministic, so the server and the browser draw the same
  ticks. `Chart.Bar`, whose label row is HTML, thins against its measured width
  once mounted and draws every label until then. Small charts are unchanged:
  a year of month names or a week of day names still shows every label. To get
  the old behaviour, pass `xLabelInterval={1}`.

## [6.26.0] - 2026-11-15

### Added

- **`PromptInput` Stop control: `running`, `onStop`, `stopSlot`, `labels.stop`.**
  While `running` and `onStop` is set, Send becomes a Stop button
  (`data-react-fancy-prompt-input-stop`, accessible name `labels.stop`,
  default "Stop") and the root carries `data-running="true"`. `stopSlot`
  replaces the default button inside the same handle. The send KEY still
  sends, so a host can queue or steer mid-turn. Opt-in: without `onStop`
  nothing changes, so there is nothing to do (CC-fancy-0042).
- **`PromptInput` `draftKey`, for ONE composer serving many threads.** Swap
  `draft` and `draftKey` together. A new key closes an open `/` or `@` picker
  and lets go of a send still in flight: it no longer shows as sending on the
  new draft, no longer blocks its send, and can no longer empty it; a failure
  still reaches `onSubmitError`. Swapping `draft` alone already showed the new
  text and attachments (now pinned by a test); what leaked was the picker and
  the in-flight send. Opt-in; nothing to do if you do not swap drafts.
- **`ContentRenderer` `holdBack` and `transform` hooks.** `holdBack(text)`
  returns where to cut a streaming value for a grammar the renderer does not
  know (pills such as `[file:a.ts|label]`); the renderer cuts there first and
  then applies its own fence and tag hold-back, so nothing past either cut is
  shown, tested at every prefix length. `transform(text, { streaming })`
  rewrites the text before it renders, and its output is still sanitised.
  Hosts that mirrored the renderer's partial-tag logic can drop it. Opt-in
  (CC-fancy-0042).
- **`VirtualList` `anchorOnPrepend`.** Rows added above the reader ("load
  earlier") no longer push what they were reading down the screen: the row at
  the top of the viewport keeps its on-screen offset across the prepend and
  while the new rows are measured. Off by default; no effect while following
  the tail or while a `scrollToId` resolves. Tests now also pin the touch
  intent-break and that the list's own scrolls never ask to stop following,
  which already held (CC-fancy-0042).
- **`ChatMessage` `body`.** A host rendering a message made of typed parts
  (text, code, a table, a card, tool rows) passes them as `body`; they render
  INSIDE the bubble, still under `data-chat-content`, in place of
  `message.content`. Header, author, time, status, attachments, actions,
  proposal and every handle are unchanged. Opt-in (CC-fancy-0042).
- **Channels.** A channel is a single track, a playlist of tracks, or a live
  stream from any service. Eight new components make up a channel UI, each with
  its own subpath:
  - **`ChannelPlayer`** plays all three kinds. Playlists get previous / next,
    shuffle, repeat (off, all, one) and move on when a track ends. Live
    channels have no seek, drop the connection on pause, and retry a dropped
    stream three times with backoff. Media plays on `<audio>`, `<video>` or a
    provider embed.
  - **`ChannelGuide`** is the channel list.
  - **`Playlist`** lets you play, reorder (Move up / Move down buttons), remove
    and add from a `library`. Proposed edits (`pendingEdits`) wait in place
    for Accept / Reject.
  - **`MediaQueue`** is "up next", in play order.
  - **`TrackItem`**, **`NowPlaying`**, **`LiveBadge`** and **`MediaEmbed`**.

  Everything is controlled through ONE `ChannelPlayerValue`, so the whole UI
  state is one JSON object a host or an agent can read and write. Moving
  `value.position` seeks.

  The moves are exported as pure functions, so a bridge or a server makes the
  same move the UI would: `selectChannel`, `selectTrack`, `nextTrack`,
  `previousTrack`, `trackEnded`, `toggleShuffle`, `cycleRepeat`, `playOrder`,
  `upNext`, `moveTrack`, `addTrack`, `removeTrack`, `applyQueueEdit`,
  `reconcileValue`, `createChannelValue`, `findChannel`, `channelTracks`,
  `currentTrack` and `shuffleIds`. The data types are `Channel`,
  `ChannelSource`, `MediaTrack`, `PendingQueueEdit` and the rest.
  `formatMediaTime` is exported too.

  See `docs/Channels.md`.
- **Source registries, for "any streaming service".** With no runtime
  dependency, these play natively:
  - files
  - Icecast / Shoutcast
  - HLS where the browser has it (Safari, iOS)

  YouTube (privacy-enhanced host), Vimeo and Twitch embeds are built in, and
  YouTube and Vimeo play and pause through their postMessage APIs.

  `registerMediaAdapter` plugs in a library such as hls.js for HLS or DASH in
  other browsers; react-fancy does not depend on one. `registerEmbedProvider`
  adds more embed providers. `resolveMediaAdapter`, `getEmbedProvider`,
  `sourceMedia` and `streamProtocol` are exported too.

  Without an adapter, an HLS stream in Chrome or Firefox reports `unsupported`
  ("This stream can't play in this browser"). A source URL that is not http(s)
  or same-origin relative is refused whatever an adapter says, and an embed URL
  must be `https:`. An embed loads nothing from its provider until it is first
  played.

  Consumers: all of this is new; nothing existing changed.
- **`@particle-academy/react-fancy/channels/hls`: an opt-in hls.js adapter**
  (owner approval, 2026-11-14). It plays HLS live streams in Chrome, Firefox,
  Edge and on Android. To use it, `npm install hls.js` and
  `import "@particle-academy/react-fancy/channels/hls"` once.
  - **Dependencies.** hls.js is an **optional peer** (`^1.7.4`), never a
    dependency. Neither the main entry nor any other subpath imports it, and
    tests pin both that and the build output.
  - **Errors.** hls.js recovers from non-fatal errors itself. A fatal media
    error gets one recovery attempt. Any other fatal error fires the element's
    `error` event, so `ChannelPlayer` reconnects with backoff on a fresh
    instance.
  - **Exports.** `createHlsAdapter({ config })`, `hlsAdapter`,
    `registerHlsAdapter` and `unregisterHlsAdapter`.

  Consumers who do not import the subpath: nothing changes, and hls.js is not
  installed.

### Fixed

- **A `labelHidden` control inside a ResizablePanels panel no longer stretches
  the page.** Reported by a consumer against 6.24.1. A `sr-only` label is
  `position: absolute`, and a scroller only clips absolute descendants whose
  containing block is inside it. The panels were `overflow-auto` but not
  positioned, so every hidden label sat outside the panel's clip and extended
  the document. In headless Chromium, 12 `labelHidden` Switches in an 800px
  shell made a 1688px document; it is now 800px. Checkbox and RadioGroup did
  the same.

  The fix is in two places:
  - The control: `Switch`, `Checkbox` and `Field` roots are `relative`, so the
    hidden label stays inside the control in any scroller, ours or yours.
    `Field` is the wrapper `RadioGroup`, `CheckboxGroup`, `Input`, `Select`
    and the other fields use.
  - The scroller: both ResizablePanels panels, `Modal.Body`, `Drawer.Body` and
    the `Table` wrapper are `relative`, so they contain any absolute content.

  The report blamed the Switch's hidden `<input>`. That input is
  `type="hidden"`, so it has no box. The element that escaped was the hidden
  label.

  If you had absolutely positioned something inside one of these elements and
  placed it against an ancestor further out, it now resolves against the
  element. Otherwise you have nothing to do.

## [6.25.0] - 2026-11-13

### Added

- **`Table.Foot`**: footer rows in a `<tfoot>` (totals, summaries), with the handle `data-react-fancy-table-foot`, a top border on the `border` token and medium weight. It is always placed after the body, wherever it is written; other attributes reach the `<tfoot>`. Type `TableFootProps`. See `docs/Table.md`.

### Fixed

- **Every table part goes inside Table's `<table>`.** Only `Table.Head` and `Table.Body` did: a `<tfoot>`, `<caption>` or `<colgroup>` child landed in the wrapper `<div>` outside the table, which is invalid markup (axe and React's DOM-nesting check both report it). `Table.Foot` and raw `caption`, `colgroup`, `thead`, `tbody` and `tfoot` elements now go inside, in the order HTML requires: caption, colgroups, head, bodies, foot. Anything else (`Table.Search`, `Table.Pagination`, a toolbar) still sits before or after the table where you wrote it. Consumers: if you put a totals row in a second `Table.Body` to keep it inside the table, it still works; `Table.Foot` is the right home for it.

Accessibility findings from the lab's every-component brief (fancy-labs `docs/kit-site-findings.md`, K22 to K27), each in the component's own markup, plus two consumer reports against 6.24.1. Each has a test in `tests/every-component-a11y.test.tsx` or `tests/dialog-name-inert.test.tsx` that fails on 6.24.1.

- **Modal and Drawer name their dialog** (axe `aria-dialog-name`). `Modal.Header` / `Drawer.Header` give their title an id (`data-react-fancy-modal-title` / `-drawer-title`), and the dialog points `aria-labelledby` at it while a header is mounted. An `aria-label` or `aria-labelledby` you pass to `Modal` / `Drawer` wins, and then none is set. Consumers: nothing to do.
- **The page behind an open Modal or viewport Drawer is `inert`**, and restored on close or unmount. Everything outside the dialog's ancestor chain is made inert, so it also works when the dialog portals into a landmark through `PortalContainerContext` (the landmark stays live; its other children and its siblings do not). `aria-modal` alone only asked assistive tech to ignore the page; a pointer and a screen reader's virtual cursor could still reach it. Stacked dialogs (a Drawer over a Modal) and elements the host had already made inert are handled: nothing is restored while another open dialog still needs it, and nothing the host made inert is un-inerted. A container-attached Drawer is a panel, not a modal, and changes nothing. **Behaviour change:** anything outside the dialog that was there when it opened is inert while it is open, as it would be under a native modal `<dialog>`. Popups opened from inside the dialog are added later and stay live. **Toast layers stay live** (`[data-react-fancy-toast]`, and a portalled `Toast.Stack`): a toast is a live status region, and an inert one would never announce a status that arrives while the dialog is open (a native modal dialog avoids this because toasts usually sit in the top layer). An inline `Toast.Stack` inside page content goes inert with that content.
- **StickyNote's editable text has a name** (K22, axe `aria-input-field-name`). New **`label`** prop, default `"Sticky note"`.
- **ColorPicker's input is named, and not nested in another control** (K23, axe `label` and `nested-interactive`). The swatch was a `<button>` wrapping the colour input. It is a painted `<span>` (`data-react-fancy-color-picker-swatch`) now, and the input is the only control and the tab stop. `aria-label`, `aria-labelledby` and `aria-describedby` passed to the component land on the input rather than the wrapper. New **`label`** prop, default `"Color"`. The swatch shows the input's focus ring. In view mode the swatch is `role="img"`. **If you styled `[data-react-fancy-color-picker] > button`, target `[data-react-fancy-color-picker-swatch]` instead.**
- **Visible text is part of the accessible name** (K24, WCAG 2.5.3, axe `label-content-name-mismatch`):
  - PhoneInput's country button reads "Country: United States, +1". It was "… (+1)", and both speech input and axe drop text in parentheses, so the visible "+1" was missing.
  - ImageViewer's (and so MediaViewer's) reset-zoom button reads "Reset zoom, 100%". FauxClient's and PdfViewer page mode's reset-zoom buttons had the same defect and are fixed the same way.
  - NotificationBell is named "Notifications, 3 unread" while it shows a count (new label **`buttonCount`**, default `"{button}, {count} unread"`, where `{count}` is the badge text, such as "99+"). axe counts the badge's number although it is `aria-hidden`. The button is no longer `aria-describedby` its status region, which would read the count twice; the polite region still announces changes.
- **Kanban's board is reachable from the keyboard** (K25, axe `scrollable-region-focusable`). It scrolls sideways once its columns outgrow it and nothing in it was focusable. The board is a focusable, named `role="region"` with a focus ring now. New **`label`** prop, default `"Kanban board"`. It was `role="application"`, which tells a screen reader the page handles every key; the board handles none.
- **ImagePill's text reaches AA contrast** (K26): rose-800 on rose-100, from rose-600 (3.77:1). This is the composer's image pill too.
- **CodeView's textarea is named** (K26, axe `label`). New **`label`** prop. Default: `placeholder` (what named it before), else `"Code"`.
- **PdfViewer no longer aborts its own request** (K27, `net::ERR_ABORTED` on every load). It nested an `<iframe>` of the same URL inside its `<object>`. Measured in Chromium: with a PDF viewer the PDF was fetched twice, and without one (headless) the iframe's load became a cancelled download. The `<object>` alone fetches it once, or, where nothing can show a PDF, requests nothing and shows the download link. The `<object>` is named by `title`.

- **A `Popover.Trigger` / `Dropdown.Trigger` `className` reaches the button when the child is a `Tooltip`, not the tooltip bubble.** Since 6.23.0 the triggers merge their props onto their child, and with a Tooltip as that child the merged `className` landed on the Tooltip, whose `className` styles its bubble. The class silently styled the bubble and the button never got it: an app lost `[-webkit-app-region:no-drag]` on a title-bar button this way, and every click on Windows went to the drag region. Tooltip has a new **`triggerClassName`** prop (classes for its child, joined in front of the child's own), and the triggers route their `className` into it. Components mark this with a static (`TRIGGER_CLASS_NAME_PROP`, internal), so the routing is not special-cased to Tooltip. Tooltip's `className` still means the bubble: not a breaking change. `style` already reached the button (the Tooltip forwards it) and is now covered by a test.
- **`Dropdown.Trigger` accepts `className` and other attributes**, like `Popover.Trigger`: `className` is joined onto the child's, and other attributes fill only what the child leaves unset. Before, they were dropped.
- **Development warning when a trigger's `className` misses its element.** If none of a `Popover.Trigger` / `Dropdown.Trigger` `className`'s classes end up on the element the trigger anchors to (a child component that styles an inner or portalled element with `className`), a development build logs one `console.warn`. Nothing in production.

Consumers: nothing to do. If you worked around this by putting the classes on the Tooltip's child yourself, that keeps working.

- **Focus is visible on six more Tab stops** (fancy-labs run 651, test-81 "Every kit component"). A Tab walk reading the focused element's computed style found each of these showing nothing at 375, 768 and 1280 px: they carried `outline-none` and no ring in its place, and no ancestor or child painted one either. Each now has the kit ring on the focused element itself, inset, in the `--fancy-focus` / `--fancy-focus-dark` tokens (the ring ChatThread and CodeBlock already use):
  - **StickyNote**: the editable text.
  - **VirtualList**: the scrollable log region (it is a Tab stop so the keyboard can scroll it).
  - **CodeView**: the editing textarea.
  - **Editor**: `Editor.Content`, the contenteditable surface.
  - **FileBrowser**: the "Filter by name" input in the toolbar.
  - **AudioViewer**: Tab lands on the play, timeline and volume controls inside the `<audio>` element's user-agent shadow root, where it matches `:focus-within` but not `:focus-visible`, so the browser outline did not draw. It now has the inset `:focus-within` outline VideoViewer got for the same reason in 6.20.0 (K8).

  Consumers: nothing to do. Tested in `tests/keyboard-focus-ring.test.tsx`, which fails on 6.24.1; the test harness gained a `forceFocusVisible` stand-in for `:focus-visible`, which jsdom never matches.

## [6.24.1] - 2026-11-13

### Fixed

- **`ResizablePanels`' separator stays a 1px line under touch density.** The 44px rule (`min-width` / `min-height: var(--fancy-target-min, 44px)`) caught `[data-react-fancy-resizable-panels-separator]`, and the separator IS its line: its background is the line colour and hover and focus recolour it. Under `data-fancy-density="touch"` a side-by-side layout drew a 44px bar, coloured all 44px of it on hover and focus, and covered the neighbouring panel's scrollbar; stacked panels did the same with `min-height`. The separator is out of that rule now. Across the line it reaches the target through its existing transparent `::before` grab area, which grows from 12px to `--fancy-target-min` and paints nothing; along the line the separator itself is at least 44px. The grab area is centred by default; place it with two new custom properties, **`--fancy-separator-grab-start`** and **`--fancy-separator-grab-end`** (the reach past the line on each side, inline for side-by-side panels and block for stacked ones), for example `0px` / `43px` to keep it off the first panel's scrollbar. The end side grows if the two would leave the area under the target. Both apply under the opt-in only. What to measure for this control is the `::before`, not the separator's box: see `docs/TouchDensity.md`. Nothing changes without the opt-in. Consumers: nothing to do, unless you measured this separator's bounding box as a 44px target, which it no longer is.
- **`ResizablePanels`' focus ring is opaque.** It was the focus token at 40% opacity, 1.6:1 on white and 2.1:1 on zinc-900, under the 3:1 a focus indicator needs. It is the token itself now: 3.8:1 and 6.7:1 at the defaults. This one changes the default look of a focused separator (a solid ring instead of a pale one).
- **Range `Slider` under touch density: the thumbs sit on the track again.** Its two inputs grew to 44px while the wrapper that centres the 6px track stayed 24px, so the thumbs (centred in their input) sat 10px below the track and the inputs overhung the marks. The wrapper grows to the target with them. The track stays 6px.
- **Touch density audit of thin elements.** Every component's lines (`w-px`, `h-px`, `w-0.5`, `h-0.5`) were checked against the opt-in: only the ResizablePanels separator was caught. The Separator, Dropdown / ContextMenu / Editor toolbar separators, Progress, Stepper connectors, Timeline and Card dividers are not controls and are unchanged; Sidebar, Drawer and Table have no resizers; Kanban and ReorderableGrid handles are not lines. The touch-density suite now fails if any line gets a larger minimum on its thin axis, and measures the separator by its `::before` (jsdom computes no pseudo-elements, so `tests/pseudo-before.ts` mirrors the `::before` cascade onto a stand-in element).

## [6.24.0] - 2026-11-12

### Added

- **`NotificationBell`** (CC-fancy-0033): an icon button with an unread count, built on the kit's `Button` (so touch density makes it 44 x 44). Controlled: `count` and `open` are data in, `onOpenChange(!open)` is the event out, and with `open` unset it sets no `aria-expanded`, so it works as the child of `Popover.Trigger` / `Dropdown.Trigger` (props and `ref` reach the `<button>`). The count is drawn in an `aria-hidden` badge capped at `max` (default 99, then "99+"), white on red-800 (8:1 or better, both modes), and said in words in a polite `role="status"` region beside the button that also describes it: "3 unread notifications". `labels`: `button`, `unread`, `unreadOne`, `none`, `overflow`. Handles `data-react-fancy-notification-bell` (with `data-count`, `data-unread`), `-count`, `-status`. Subpath `@particle-academy/react-fancy/notification-bell`. See `docs/NotificationBell.md`.
- **`NotificationInbox`** (CC-fancy-0033): a controlled list of JSON notifications `{ id, title, body?, time, read, href?, actionLabel? }`. Data in, events out: `onMarkRead(id)` (per unread item), `onMarkAllRead()` (header, while anything is unread), `onAction(id)`; it never changes read state itself. Relative times ("5 minutes ago") through `Intl.RelativeTimeFormat` in `locale`, measured from `now` (default the render's clock), in a `<time>` with the exact instant. Read and unread are said in words on every item, not colour alone. Per-item action link rendered through `linkComponent` (default `"a"`; pass a router `Link`). `dir="auto"` on titles, bodies and action text; translatable `labels` (`heading`, `unreadCount`, `unread`, `read`, `markRead`, `markReadNamed`, `markAllRead`, `action`, `empty`); an empty state; `headingLevel`. Text uses the `text` / `text-soft` tokens on `surface` (and `surface-muted` for the "Unread" chip), 7:1 or better at the defaults in both modes (WCAG AAA). Action links and buttons are 44px targets under touch density. Live updates are the host's: feed `items` from a fancy-query query that an Echo event invalidates (no helper here). Subpath `@particle-academy/react-fancy/notification-inbox`. See `docs/NotificationInbox.md`.
- **`formatRelativeTime(time, { now?, locale? })`**: the inbox's relative-time helper, exported. Built on `Intl.RelativeTimeFormat`; no dependency.

- **`Checkbox` `labelHidden`**: keeps the label for screen readers (it still names the checkbox through `for`) and does not draw it, as `Switch`, `Input` and the group components already did. `Checkbox` accepted the prop in its types but ignored it, so it reached the root `<div>` as an unknown DOM attribute and the label stayed visible.
- **`Composer` `labels`**: every word the Composer draws or announces is now overridable, as in `PromptInput`, `ContentReaction` and `ImagePill`. Keys: `placeholder`, `send` (the send button's visible text), `sendAriaLabel` (its accessible name, when it should differ; unset by default, so the visible text names it), `sending` (the button's text while a send is in flight; defaults to the `send` text, so nothing changes visually unless you set it), `notSent` / `notSentDetail` (the failure announcement, `{error}` slot), `pastedText` / `insertPaste` / `insertNamedPaste` / `discardPaste` (paste pills, `{count}` and `{label}` slots), `pastedImage` (`{n}`; the label is stored with the image, so it is also what the sent text carries as `[Pasted image 1]`), and `imagePreviewLoading` / `imagePreviewError`. Each falls back to its English default on its own. An explicit `placeholder` prop still wins over `labels.placeholder`. New exported types `ComposerLabels` and `PastePillLabels`. Defaults are unchanged, so there is nothing to do.
- **`Portal` `portalContainer`**: the element to portal into, such as a landmark (`<main>`), so a popup sits inside it rather than loose in `<body>`. It wins over `container` (kept, same meaning) and over a `PortalContainerContext` provider, which a host can also put around its app to redirect every kit popup at once. See `docs/Portal.md`.

### Fixed

- **`Tabs.List` no longer dispatches a nested update from its layout effect on re-render (reported as React error #185, "Maximum update depth exceeded").** The list re-derived its fallback tab stop (the tab that takes `tabIndex=0` when no tab is selected) in a layout effect keyed on `children`, which is a new array on every parent render that maps its tabs. With no tab selected it then called `setFallback` every time; the updater returned the previous value, but React cannot always bail out of an updater early, so on every second parent render it scheduled a synchronous nested re-render of the list. A soak test with many tabs re-rendering every few seconds reported this as a #185 that unmounted the host app. Measured on the old code: 15 nested updates in 30 parent renders of a 40-tab list. The list now compares with the last value it set and calls `setFallback` only when the stop actually moves, and nothing depends on `children` identity: it re-derives after each of its own commits, which still follows reordered, added, removed and disabled tabs. A parent re-render now costs exactly one commit. Present since 6.1.1. Nothing to do.
- **`Autocomplete` no longer loops when `onSearch` is an inline function that sets state** (React "Maximum update depth exceeded"). `onSearch` was in the dependency array of the effect that calls it, so the documented usage, `onSearch={(q) => setOptions(...)}`, re-fired on every render it caused: forever with a synchronous filter, a request storm with a fetch. `onSearch` now fires on mount and when the query changes, whatever the callback's identity. Nothing to do; if you wrapped `onSearch` in `useCallback` to work around it, that still works.
- **Touch density: a labelled Checkbox, CheckboxGroup option or RadioGroup option no longer draws an oversized box, and its label is centred.** Under `data-fancy-density="touch"` the native input itself was sized to 44 x 44, and Chromium and Firefox draw a native checkbox or radio at its box size, so every option showed a 44px glyph with its label top-aligned beside it. Now the labelled ROW is the target: the row and its `<label>` are at least `--fancy-target-min` (44px) tall, the label still fills the row beside the input (6.22.1) so a tap anywhere in it toggles the input once, the label's text is vertically centred, and the input keeps its normal size (14 to 24px by `size`) and is centred on the label's 44px line. A description or error line sits below that line. A row with no visible label (`labelHidden`, or no `label`) has nothing else to tap, so its input is still 44 x 44. The kit-wide density test now measures the labelled row for these, not the input; see `docs/TouchDensity.md`. **CSS only, inside the opt-in: nothing changes without the attribute, and there is nothing to do.**
- **Portalled popups carry their own popup role, with no role-less wrapper (axe `region`).** An open popup is portalled to `<body>`, outside every landmark, and `Portal` wrapped it in a role-less `<div data-react-fancy-portal style="display: contents">`, so axe reported it as page content outside a landmark. Now, when a Portal's child is one host element, that element IS what lands in `<body>`: it carries the `data-react-fancy-portal` handle (and the synced `dark` class) itself, and keeps its own role. Popups that had no role now have one: `Popover.Content` is `role="dialog"` (a `role` you pass wins, e.g. `"menu"` with `haspopup="menu"`), the PhoneInput country picker is a `role="dialog"` named by `labels.chooseCountry`, and the EmojiSelect skin-tone picker is a `role="dialog"` named "*emoji* skin tones" (new handle `data-react-fancy-emoji-select-tones`; it is now portalled through `Portal`, so it also follows a full-screen surface or a host's portal container). Dropdown, ContextMenu and ContentReaction were already `menu`, the Select listbox and Autocomplete already `listbox`. Children that are not one host element (several nodes, a component) keep the wrapper.
  - **Markup change: the `display: contents` wrapper is gone around a single-element popup** (menus, listboxes, dialogs, tooltips, Modal's and Command's overlay, the toasts' container). **What to do:** CSS such as `[data-react-fancy-portal] [data-react-fancy-dropdown]` no longer matches, because both attributes are now on one element; write `[data-react-fancy-dropdown]`, or `[data-react-fancy-portal][data-react-fancy-dropdown]`. Descendant selectors (`[data-react-fancy-portal] [role="option"]`) are unaffected. A host that read `.dark` off the wrapper finds it on the popup.
- **Tooltip works as the child of `Dropdown.Trigger` and `Popover.Trigger`.** Since 6.23.0 those triggers merge their onClick, onKeyDown, popup ARIA, handle and ref onto their child; with a Tooltip as that child they landed on the Tooltip, which read only its own props and ignored its ref, so the click never reached the button, the menu never opened, and the button announced no popup. Tooltip now forwards every prop it does not use, and its ref, to its own child: the child's own value wins on a clash, handlers run both (the child's first), and `aria-describedby` values are joined with the tooltip's id while it is shown. `className` still styles the bubble and is not forwarded. The ref type is now `HTMLElement` (it was declared `HTMLDivElement` and never attached). Nothing to do.

## [6.23.0] - 2026-11-12

### Added

- **`Popover` `haspopup` prop**: the value of the trigger's `aria-haspopup`, one of `"dialog"` (default), `"menu"`, `"listbox"`, `"tree"` or `"grid"`. It is not set in `hover` mode, where activation opens nothing.
- **`Tooltip` `describe` prop** (default `true`): whether the trigger's `aria-describedby` names the tooltip while it is shown. Turn it off only when the tooltip repeats words the trigger's accessible name already carries; `Sidebar.Item`'s `dotTooltip` does, so its words are still read once.

### Changed

- **BREAKING (announced, not visual): a Popover trigger's `aria-haspopup` defaults to `"dialog"` instead of `"true"`.** `"true"` means "opens a menu", and most popovers are not menus. Now that the attribute sits on the focusable element (see Fixed), screen readers announce it, so the wrong value would have been heard on every popover. **What to do: nothing, unless your popover IS a menu**; then pass `haspopup="menu"` (or `"listbox"` for a list of options). Markup and behaviour are otherwise unchanged.

### Fixed

- **Tooltip: the trigger is described by its tooltip.** While the tooltip is shown, the trigger's `aria-describedby` names the `role="tooltip"` element (which now has an `id`), added to any `aria-describedby` the child already carries; when it hides, the child's own value is back. Before, nothing tied the two together, so a screen reader focusing the trigger never read the tooltip. Nothing to do.
- **Breadcrumbs: the collapsed (below `md`) dropdown button is a disclosure.** It now carries `aria-expanded`, and while open `aria-controls` naming the panel, which gets an `id` and a new `data-react-fancy-breadcrumbs-dropdown-menu` handle. It deliberately has no `aria-haspopup`: the panel is a plain list of links with no menu roles or menu keyboard model, so announcing a menu would mislead. Before, the button carried no state at all. Nothing to do.

- **Dropdown and Popover triggers put their popup ARIA on the focusable element, not on a wrapper.** `Dropdown.Trigger` and `Popover.Trigger` rendered a role-less `<span>` around their child and put `aria-haspopup` / `aria-expanded` on it. axe reports that as `aria-allowed-attr` (critical), and the button a screen reader actually focuses never announced that it opens a menu or whether the menu was open. Now both use the asChild pattern: they render no wrapper around an element child, and merge onto it `aria-haspopup` (`"menu"` for Dropdown), `aria-expanded`, `aria-controls` (new: the menu's or content's id, set while open) and the stable handle, keeping the child's own props, handlers and ref. The open menu now has an `id`; Popover honours an `id` passed to `Popover.Content`. A focusable `<span tabIndex={0}>` child also gets `role="button"` (and, in a Popover, opens on Enter / Space). A child nothing can focus, such as plain text, is wrapped in a `<button type="button">` that carries the ARIA, so it can now be reached from the keyboard. Dropdown's keyboard behaviour is unchanged. A `hover` Popover sets no popup ARIA, because activating it opens nothing; ImagePill, the paste pills and ReasonTag use one and lose only the ignored attributes on their old wrapper. Audited for the same defect and already correct: Tooltip (clones its child; see below for its description), ContextMenu.Trigger (no ARIA), Select, Autocomplete, PhoneInput, ContentReaction, ContextMenu submenus, DatePicker, TimePicker, ColorPicker, EmojiSelect and Menu.
  - **Markup change: the `<span data-react-fancy-dropdown-trigger class="inline-flex">` and `<span data-react-fancy-popover-trigger class="inline-flex">` wrappers are gone** around an element child; the `data-react-fancy-*-trigger` attribute is now on the child itself (or on the trigger's own `<button>` for a text child). **What to do:** a selector such as `[data-react-fancy-dropdown-trigger] > button` should become `button[data-react-fancy-dropdown-trigger]`; CSS that relied on the wrapper being `inline-flex` should style the child. A `className` passed to `Popover.Trigger` is now joined onto the child. **A component you pass as the child must forward its props and ref to the element it renders**, as `Button` does; one that drops them loses the click handler and the anchor. If you pass a `<button>`, `<a href>` or `Button`, there is nothing to do.

## [6.22.1] - 2026-11-12

### Fixed

- **Touch density: a labelled Switch, Checkbox, CheckboxGroup option or RadioGroup option toggles from anywhere in its row.** Under `data-fancy-density="touch"` (6.22.0) the control made the row 44px tall, but the label stayed text-height in a column beside it, after a `gap-2`. A tap on the gap, or on the label column above or below the text, hit a `<div>` and did nothing. Now the label column stretches to the row's height and takes the row's free width, the `<label>` fills it, and the gap is the label's own `0.5rem` start padding, so every point of the row beside the control is the label. The control itself is not stretched (a Switch track keeps its size), description and error lines keep their indent, and a `labelHidden` label is not made a target. Accessibility is unchanged: `role="switch"`, the `for` association, and one toggle per click on the label. **CSS only, inside the opt-in: nothing changes without the attribute, and there is nothing to do.**

## [6.22.0] - 2026-11-12

### Added

- **`SkipLink`**: a "Skip to content" link (WCAG 2.4.1, Bypass Blocks). Render it first in the page. It is visually hidden until focused (clipped, not `display: none`, so it stays in the tab order and the accessibility tree), then shown at the top-start corner in the `surface`, `text`, `border-strong` and `focus` tokens with their dark pairs. Activating it moves focus to the target, giving a target that cannot take focus `tabIndex=-1` if it has no tabindex of its own; a target that already has one, or is natively focusable, is left alone. The click is handled by the link, so a hash router never sees the fragment; with no such element, the browser's own navigation runs. Props: `targetId` (default `"main"`), `href` (wins over `targetId`), `label` (default `"Skip to content"`), plus every anchor attribute and a `ref`. Its hidden and focused looks ship in `styles.css` in the `base` layer, so it is hidden without the kit `@source`d and a `className` still wins. Handles: `data-skip-link` and `data-react-fancy-skip-link`. Subpath `@particle-academy/react-fancy/skip-link`. Covered by touch density.
- **Touch density: an opt-in for 44 x 44 targets (WCAG 2.5.5).** Set `data-fancy-density="touch"` on `<html>` and every interactive control is at least `--fancy-target-min` (default `44px`) tall and wide: Button at every size (icon-only and `href` too), Input, Select (native, listbox, multiple, its search), Textarea, Checkbox, CheckboxGroup, RadioGroup, Switch, MultiSwitch, NumberField, Slider, DatePicker, TimePicker, ColorPicker, OtpInput, PhoneInput, Pillbox, Autocomplete, HotkeyCapture, EmojiSelect, FileUpload, Tabs, Pagination, Breadcrumbs, Navbar, Sidebar, Menu, MobileMenu, Accordion, AccordionPanel, Stepper, TreeNav, Carousel, Dropdown, ContextMenu, Popover links, Modal and Drawer close, Command, Toast, Callout, ContentReaction, PromptInput, Composer, Editor, ChatThread, CodeBlock, CodeView, ImagePill, ReasonTag, MagicWand, JsonEditor, Table, Calendar, TimeGrid, Kanban, ReorderableGrid, ResizablePanels, FileBrowser, IndexList, SetupWizard, QrCodePanel, ImageViewer, PdfViewer, StreamingAudio, FullScreen and FauxClient. The size is `min-height` / `min-width` on the tapped element itself, so a bounding-box sweep measures it; there is no pseudo-element hit area. A Switch keeps its track and knob and grows by an unpainted border; native checkboxes and radios are drawn at the box size by the browser. **Nothing changes unless you set the attribute**: no markup changes, no default size changes, and no coarse-pointer media query. Not covered: ChatDrawer, which renders no `data-react-fancy-*` handle to target, and the browser's own `<video controls>` / `<audio controls>`. See `docs/TouchDensity.md` and the README.
- **Modal theme tokens.** `--fancy-radius-modal` sets the panel's corner radius; its default is `var(--radius-2xl)`, exactly what `rounded-2xl` produced. `--fancy-modal-header-bg` / `--fancy-modal-header-bg-dark` set the header's fill (default transparent, so the panel's surface shows through as before), and `--fancy-modal-header-text` / `--fancy-modal-header-text-dark` colour the title and the close button, at rest and on hover. Unset, the title keeps the `text` token and the close button keeps `text-muted`, hovering to `text-soft` on `surface-muted`, so a host that already set those sees no change. With a header fill set, the close button's hover fill follows it. The default pair clears 4.5:1 for the title and 3:1 for the close icon in both modes. Recorded in `THEME_TOKENS` (now 18 roles), the new `SHAPE_TOKENS` export, the README token tables and `docs/Modal.md`. Every `data-react-fancy-modal*` handle is unchanged.

### Fixed

- **PdfViewer no longer renders a `<style>` element inside its `<div>`.** In page-image mode with `policy.print: false`, the print-block CSS was a `<style>` child of the viewer root, which the HTML content model does not allow (html-validate: "`<style>` element is not permitted as content under `<div>`"). The same `@media print` rule now ships in `styles.css`, keyed on the `data-print-blocked="true"` attribute the root already carried, so printing still produces an empty frame. **If your app does not import `@particle-academy/react-fancy/styles.css`, import it** (the setup has always asked for it); otherwise there is nothing to do. A test now fails if any component renders a `<style>` element.

## [6.21.0] - 2026-11-12

### Added

- **`ContentReaction`**: emoji reactions on a comment, post or message, built to the component contract. Controlled `value: string[]` of active keys and `onChange(next, { key, on })`. A compact trigger shows the active reactions, or a "React" placeholder, and opens a picker in which each reaction toggles. `mode="multi"` (default) or `"single"`, where choosing one replaces the others and choosing the active one clears it. `counts` and `mine` for multi-user apps: the trigger shows aggregate counts and each item's accessible name includes its count. Also `reactions`, `size`, `disabled`, `placement` (default `top-start`, flips when there is no room), `closeOnSelect` (default off in multi mode, on in single), `triggerLabel`, `renderTrigger`, `labels` and `id`.
  - The picker is portalled, so overflow containers do not clip it. It has no hover behaviour: it never closes on mouse-leave, so there is no dead zone between trigger and picker. It closes on an outside click, Escape (which returns focus to the trigger), or a select with `closeOnSelect`.
  - Keyboard: Enter, Space and ArrowDown open it; arrow keys move between items with roving focus; Home and End; Enter and Space toggle. ARIA: the trigger has `aria-haspopup="menu"` and `aria-expanded`; the picker is `role="menu"` with `menuitemcheckbox` items carrying `aria-checked`.
  - The active highlight uses the `surface-muted` and `accent` theme tokens in both modes.
  - Handles: `data-react-fancy-content-reaction` (root), `-trigger`, `-chip`, `-menu` and `-item` with `data-reaction-key` and `data-state="on|off"`.
  - Also exported: `DEFAULT_CONTENT_REACTIONS` (strongly agree, like, love, insightful, funny, sad, angry, dislike; the emoji come from the kit's emoji dataset by name) and `toggleReaction(value, key, mode)`, the toggle rule as a pure function. From the barrel and `@particle-academy/react-fancy/content-reaction`.
- **Theme tokens for the positive / accept fill:** `--fancy-success` / `--fancy-success-dark` (the fill) and `--fancy-on-success` / `--fancy-on-success-dark` (the text on it). Defaults are today's ChatThread accept colours, emerald-700 / white in light and emerald-800 / white in dark (5.36:1 and 7.61:1), so nothing changes until a host sets them. Recorded in `THEME_TOKENS` (now 16 roles) and the README token table.

- **`PromptInput` `beforeSend`**: a slot in the action row immediately left of the send button, for a model name, a mode or a cost. It truncates with an ellipsis (min-width 0) and never moves or squeezes Send. Handle: `data-react-fancy-prompt-input-before-send`. Without it the action row's markup is unchanged.
- **`PromptInput` `submitKey` takes any recorded key combination**, not only `"enter"` and `"mod+enter"`: pass the string a person recorded with `HotkeyCapture` (`"ctrl+shift+enter"`, `"alt+s"`, `"f13"`) and exactly that combination sends, in the textarea and the inline paste editor; an Enter that is not it breaks the line. `mod` in the string is the platform modifier (`"mod+k"`). The hint, the default placeholder, and the icon send button's tooltip, accessible name and `aria-keyshortcuts` name it, with the kit's platform-aware key names (the ones HotkeyCapture shows: `⌘` and Option on Apple). `"enter"` and `"mod+enter"` behave exactly as before.
- **`PromptInputLabels.keys`**: key cap names by modifier or key (`{ ctrl: "Strg", enter: "Eingabe" }`), merged over the platform-aware defaults, so any combination can be named in any language.

- **`ImagePill`**: the composer's image attachment pill and its hover thumbnail, exported so an app can show the same pill on sent messages in a thread. Controlled `open` / `onOpenChange` (or `defaultOpen`); the preview opens on hover AND keyboard focus and closes on blur or Escape. The thumbnail comes from `src`, a `file` (object URL only while open), or `loadThumbnail: () => Promise<string>`, called once on the first hover or focus, with loading and error states. Also `placement`, `preview`, `previewClassName`, `previewProps` and `labels` (`loading`, `error`). Handles: `data-react-fancy-image-pill` with `data-state` and `data-thumbnail`, `-preview`, `-loading`, `-error`. From the barrel and `@particle-academy/react-fancy/image-pill`.

### Changed

- **PromptInput's and Composer's image pills are now drawn by `ImagePill`.** No visual change: the same classes, popover and fallback. The pill gains the `data-react-fancy-image-pill` handle beside `data-react-fancy-composer-image-pill`, and its preview wrapper gains `data-react-fancy-image-pill-preview`. Nothing to do on upgrade.
- **`PromptInput` draws the send-key hint for an icon send button too**, in the action row left of Send. Before, `sendButton="icon"` hid it and left the shortcut only in the tooltip. **To keep the old look, pass `showHint={false}`**, which now opts out for both send buttons.
- **`PromptInput` `labels.shortcut` also names the key in the hint**, as one keycap, so the hint, tooltip and accessible name always agree. Without `labels.shortcut` the hint is unchanged. The default placeholder now uses the same key names as the hint (so `labels.enterKey` reaches it too); with no labels it reads exactly as before.
- **ChatThread's proposal accept button and JsonEditor's staged-edit accept buttons read the `success` / `on-success` tokens** instead of a fixed emerald. Their border and hover follow the fill token too. Set nothing and they look exactly as before. The `data-chat-proposal-action="accept"` and `data-react-fancy-json-editor-accept` handles are unchanged, so browser tests and overrides that target them need no action.

### Fixed

- **`ContentReaction`'s trigger name contains its visible text when counts show (K19, WCAG 2.5.3 Label in Name).** With two or more counts the trigger failed axe `label-content-name-mismatch` (serious): the visible text was "18 7 4", the accessible name "React: Like 18, Insightful 7, Love 4". The name now starts with the visible counts in order ("18 7 4, React"), from the new `labels.triggerCounts` (`"{counts}, {trigger}"`), and the per-reaction details move to the trigger's `aria-describedby` description (`labels.triggerActive`, handle `data-react-fancy-content-reaction-description`). Without counts the name is unchanged, and a `renderTrigger` trigger keeps the old naming because its visible text is the host's. ContentReaction has not been released yet, so there is nothing to do on upgrade.
- **A popup placed `left` or `right` now flips to the other side when there is no room**, as `top` and `bottom` already did. Before, it was clamped back into the viewport on top of its own trigger. This applies to every popup on the shared floating position: Tooltip, Popover, Dropdown, Autocomplete, PhoneInput and the listbox Select. Nothing to do on upgrade; a popup with room on its side is unchanged.

## [6.20.0] - 2026-11-11

Fixes the react-fancy defects the lab's full-kit site benchmark found (K1 to
K10, K18 in `fancy-labs/docs/kit-site-findings.md`), plus two owner-approved
additions (CC-fancy-0022). **One behaviour change to read first:** a directional
`Carousel` now mounts every slide on first render (see Fixed). Pass
`keepMounted={false}` for the old active-only rendering. Everything else needs
no action on upgrade.

### Added

- **`PromptInput` `submitKey`** (`"mod+enter"` | `"enter"`, default `"mod+enter"`, unchanged behaviour). `"enter"`: Enter sends and Shift+Enter inserts a newline, in the textarea and the inline paste editor. The inline hint, the default placeholder, and the icon send button's tooltip, accessible name and `aria-keyshortcuts` all derive from it, so no surface names a shortcut that does not send. New `labels` (`PromptInputLabels`): `send`, `sendTooltip` (`"Send · {shortcut}"`), `sendAriaLabel` (`"Send ({shortcut})"`), `shortcut`, `enterKey`, `hint`. No hardcoded English remains in the send tooltip. The icon send button's accessible name now includes the shortcut (`"Send (Ctrl+Enter)"`); a test that matched the exact name `"Send"` needs updating. (CC-fancy-0022)
- **`HotkeyCapture`**: records a keyboard shortcut, built to the component contract. Controlled `value` / `onChange` (or `defaultValue`) as a normalised string, `"ctrl+shift+k"`: modifiers in the order ctrl, alt, shift, meta, then one physical key, lower case; `""` is unset. Click, Enter or Space starts a capture ("Press the keys…"). A modifier alone does not commit; Escape or blur cancels and leaves the previous value. Renders as `Kbd` keycaps, has an accessible name and a polite live-region announcement, `labels` for every string, SSR-safe platform naming, an optional clear button and a hidden form field. Handles: `data-react-fancy-hotkey-capture` (with `data-state` and `data-value`), `-trigger`, `-clear` and `-status`. Helpers: `parseHotkey`, `formatHotkey`, `comboFromEvent`. Exported from the barrel and `@particle-academy/react-fancy/hotkey-capture`. (CC-fancy-0022)
- **Accordion is controlled** (`value` / `onChange`, plus `defaultValue`), as the component contract requires. With `type="single"` the value is the open item's `value` or `null`; with `type="multiple"` it is a `string[]`. `defaultOpen` keeps working unchanged, so uncontrolled use needs no action. Each item now carries `data-value` and `data-state="open|closed"` handles, and the root carries `data-type`. New exported types: `AccordionSingleProps`, `AccordionMultipleProps`. (K10)
- **`CodeBlock` `labels.region`**: the accessible name of the code region. It defaults to the `title` when that is a string, otherwise "Code". New exported type: `CodeBlockLabels`.
- **`Tabs` `keepMounted`** (and a per-panel `Tabs.Panel` `keepMounted` override): inactive panels stay mounted with `hidden`, so their content is in the server-rendered HTML and their state survives a tab switch. Default `false`, unchanged behaviour: a panel can hold a heavy or size-dependent surface (a chart, a map) that should not mount while invisible. (K3)
- **`Carousel` `keepMounted` and `labels`** (`previous`, `next`, `slide`, `slideOf` with `{index}` / `{total}`; type `CarouselLabels`). Each slide is now an APG slide group (`role="group"`, `aria-roledescription="slide"`, `aria-label="1 of 3"`).
- **`ImageViewer` `aspectRatio`** (number or CSS ratio string), also reachable from `MediaViewer` through `imageProps`.

### Changed

- **Releases need a lab-run certificate.** `publish.yml` gains a read-only
  `lab-certificate` job that every publishing job needs: a tag is published only
  when the fancy-labs lab has certified that exact version and commit. Consumers
  do nothing; this changes how releases are cut, not what the package does.

### Fixed

- **Field errors reach assistive technology** (K1). `Input`, `Textarea`, `Select` (native and listbox), `RadioGroup`, `Checkbox` and `DatePicker` (single and both range inputs) now set `aria-invalid="true"` while they have an `error`, point `aria-describedby` at the message (or at the description when there is no error), and render the message as `role="alert"` so it is announced when it appears. Before, the error was a plain paragraph: on screen, silent to a screen reader, and invisible to axe. Any `aria-describedby` or `aria-invalid` you pass is kept. `Field` derives `${htmlFor}-error` / `${htmlFor}-description` ids when none are given, and a `Checkbox` with an `error` but no `label` now shows the error instead of dropping it. Nothing to do on upgrade.
- **DatePicker keeps its focus ring on every Tab stop** (K7). A native date input has four (month, day, year, calendar button); on the calendar button the input matches `:focus-within` but not `:focus`, so the ring disappeared. The ring now also applies on `:focus-within`, red when the field is in error.
- **VideoViewer shows focus** (K8) on the video and on its native play / timeline / volume controls: an inset 2px outline on `:focus-within` in the `--fancy-focus` / `--fancy-focus-dark` colour. The browser's own outline was drawn outside the element, where the wrapper's `overflow-hidden` clipped it, and it switched off entirely while an inner control had focus. It also shows on a mouse click on a control, since `:focus-within` cannot tell the two apart.
- **Tabs `pills` and `boxed`: inactive tab text was 4.39:1** on the list (zinc-500 on zinc-100), under WCAG AA. It now uses the soft text token (zinc-700 / zinc-300 in dark). (K2)
- **Carousel (directional) rendered only the active slide,** so the other slides' text was missing from the server-rendered HTML. Every slide is now rendered; inactive ones are `hidden` + `inert`. **Behaviour change:** slides that were never mounted now mount on first render. Pass `keepMounted={false}` to restore active-only rendering. The `wizard` variant is unchanged. (K4)
- **Carousel default controls** (the glyphs ← and →) had no accessible name. They are now named "Previous slide" / "Next slide", overridable through `labels`. A text `prevLabel` / `nextLabel` keeps naming its button itself. (K5)
- **ImageViewer / MediaViewer (image) collapsed to 0 px tall** wherever its height was auto, because the image is absolutely positioned. It now has an intrinsic box: 4 / 3 until the image loads, then its natural aspect, or `aspectRatio`. An explicit height still wins. (K6)
- **CodeBlock's header title now passes contrast.** It was painted in the gutter colour, about 2.3:1 (light) and 2.5:1 (dark) on the header, and failed axe `color-contrast`. It now uses the palette's `foreground` colour, above 4.5:1 in both themes. (K9)
- **CodeBlock and CodeView syntax colours pass contrast** (K9). Eight light-theme token colours were under WCAG AA on the white code background (keyword 4.23:1, string and attribute value 3.77, comment 2.56, number, type and attribute 3.19, operator 3.68), and the dark comment was 3.67:1, which failed axe `color-contrast` on a docs page. They are now 4.83 to 5.70:1, measured for every token in both palettes (`tests/code-palette-contrast.test.ts`). The palettes are fancy-file-commons' with those tokens raised (internal, in `CodeView/code-palette.ts`; not public API); backgrounds, gutter and chrome are unchanged. Line numbers (the gutter colour) remain under 4.5:1 and are not syntax tokens. Syntax highlighting looks a shade darker in light mode. Nothing to do on upgrade.
- **CodeBlock's scrollable code can be reached from the keyboard.** The `<pre>` is now a focusable, named region (`role="region"`, `tabIndex={0}`, `aria-label`) with an inset focus ring, which clears axe `scrollable-region-focusable` (serious). Each code block now adds one tab stop. (K9)
- **The build no longer runs out of memory when the clone sits inside another project** (K18). `tsconfig.json` set no `types`, so TypeScript auto-included every package in every ANCESTOR `node_modules/@types`. The lab clones candidates inside its own tree, which has `@types/node`; that pulled Node's globals into the declaration build and the tsup DTS worker died with `ERR_WORKER_OUT_OF_MEMORY` at an 8 GB heap. `compilerOptions.types` is now `[]`. Reproduced and confirmed fixed by building the same commit under a directory carrying only that `@types/node`. The declaration build still needs about 6 GB on its own, which `npm run build` already provides.

## [6.19.1] - 2026-11-08

### Fixed

- **White text on a coloured fill now meets WCAG 1.4.3's 4.5:1 in both modes.** axe flagged `ChatThread`'s proposal accept button (`[data-chat-proposal-action=accept]`, `Button color="emerald"`): white on emerald-500 is 2.47:1. The same shape ran through the kit. Each fill is now the lightest shade of its own hue where white clears 4.5:1, recorded once in `scripts/solid-shades.cjs`: 500 for slate, gray, zinc, neutral, stone and indigo; 600 for red, blue, violet, purple, fuchsia, pink and rose; 700 for orange, green, emerald, teal, cyan and sky. amber, yellow and lime already used dark text and are unchanged. Ratios are from Tailwind v4's oklch palette, rounded to 8-bit sRGB.
  - **`Button` solid colours** (light rest / light hover / dark rest / dark hover). Each keeps its shape, shifted: rest at that shade, hover one darker; dark one deeper at rest and back to that shade on hover. emerald 2.47 / 3.65 / 3.65 / 2.47 → 5.36 / 7.61 / 7.61 / 5.36 (700/800). Before → after at light rest: red 3.81 → 4.77, orange 2.89 → 5.22, green 2.22 → 4.95, teal 2.42 → 5.36, cyan 2.37 → 5.28, sky 2.71 → 5.86, blue 3.76 → 5.25, violet 4.40 → 5.89, purple 4.12 → 5.54, fuchsia 3.54 → 4.66, pink 3.58 → 4.54, rose 3.75 → 4.53. Dark-hover was the same pair as light rest and moves the same way; dark rest and light hover were 3.22 to 4.02 for orange, green, emerald, teal, cyan and sky and are now 7.13 to 7.61. The greys and indigo were already 4.58 or better and are unchanged.
  - **`Button active` and `Button checked`.** active blue 3.76 → 5.25 (600, hover 700); checked emerald 2.47 / 3.65 → 5.36 / 7.61 (700, hover 800).
  - **`Badge variant="solid"`.** Light was 600 and dark 500: light fails for orange 3.60, green 3.22, emerald 3.65, teal 3.67, cyan 3.62 and sky 4.02 (now 700, 4.95 to 5.86); dark failed for 13 hues, 2.22 to 4.40 (now the light shade in both modes, 4.53 to 5.89).
  - **`MultiSwitch` selected thumb** follows `Badge`: the same 6 light and 13 dark failures, the same shades.
  - **`Stepper` error indicator** (dark): red-500 3.81 → red-600 4.77.
  - **`Carousel` wizard Finish button**: blue-500 3.76 → blue-600 5.25, hover blue-700 6.83 (was blue-600).
  - **`ChatDrawer` active tab**: violet-500 4.40 → violet-600 5.89. Its number chip is translucent white over the tab; it was `bg-white/20` over violet-500 (3.21:1) and is now `bg-white/15` over violet-600 (4.71:1), since white/20 over violet-600 is still 4.31.
  - `tests/solid-fill-contrast.test.tsx` measures every pair above through the compiled CSS (computed `color` and `background-color`, resolved through the palette variables), in light and dark, at rest and on hover (`installRenderedCss({ forceHover })`). It fails on 6.19.0.
  - The `@theme` override example in `styles.css` used `--color-brand: var(--color-emerald-600)`, which is 3.65:1 under white `brand-contrast`; it now reads emerald-700.
  - `scripts/gen-button-colors.cjs` and `gen-badge-colors.cjs` now emit the `brand` entries that had been added to the generated files by hand, so regenerating no longer drops them.

  Unchanged, because they carry no text and only owe 3:1 for non-text (WCAG 1.4.11), and are noted for a follow-up: `Select`'s multi-select tick (white on blue-500 3.76, dark blue-400 2.64) and `Timeline`'s icon dots (white icons on the 500 fills, 1.91 to 4.58).

  **Consumer action:** none. Affected fills are one or two shades darker. To keep an old colour, pass your own `className` (for example `bg-emerald-500`), knowing white text on it fails AA.

## [6.19.0] - 2026-11-08

### Added

- **`--fancy-error` / `--fancy-error-dark`: a theme token for validation text (council CC-fancy-0018).** The error message and required asterisk of `Field` (and so every input that wraps it: `Input`, `Textarea`, `Select`, `Pillbox`, `DatePicker`, `Slider`, `NumberField`, `CheckboxGroup`, `RadioGroup`, `MultiSwitch`), `Checkbox` and `Switch` now read `text-[color:var(--fancy-error,var(--color-red-600))]`, with `--fancy-error-dark` (default red-400) under `dark:`.
  - Recorded as the `error` role in `THEME_TOKENS` and in the README token table, which now lists fourteen roles.

### Fixed

- **Validation text now meets WCAG 1.4.3's 4.5:1 in both modes.** It was hard-coded `text-red-500` with no dark variant, which measures 3.81:1 on white, 4.36:1 on #1e1e24 and 3.91:1 on zinc-800 (4.65:1 on zinc-900). The new defaults: red-600 is 4.77:1 on white; red-400 is 5.74:1 on #1e1e24, 6.13:1 on zinc-900 and 5.16:1 on zinc-800. Ratios are from Tailwind v4's oklch palette, rounded to 8-bit sRGB.
  - `tests/error-text-contrast.test.tsx` measures the error message and asterisk of Field, Input, Pillbox, Checkbox and Switch through the compiled CSS (computed `color`, resolved through the token fallback) in light and dark, checks the `THEME_TOKENS` defaults, and checks a host-set token is honoured. It failed on 6.18.1.
  - Unchanged, because they are not text and clear 3:1 for non-text: the error border on inputs (`border-red-500`, 3.81:1 on white, 4.36:1 on #1e1e24), and the error-toast icon (red-500 on red-50, 3.48:1).

  **Consumer action:** none. If you set nothing, error text is a step darker in light mode and a step lighter in dark mode. To keep the old colour, set `--fancy-error: var(--color-red-500)`, knowing it fails AA.

## [6.18.1] - 2026-11-08

### Fixed

- **`--fancy-accent-dark` now defaults to blue-500, not blue-600.** The checked colour of `Checkbox`, `CheckboxGroup` and `RadioGroup` in dark mode fell under WCAG 1.4.11's 3:1 minimum for a non-text control on the kit's dark card and popover surface: blue-600 measures 2.84:1 on zinc-800 (3.38:1 on zinc-900, 3.16:1 on #1e1e24). blue-500 measures 3.96:1 on zinc-800, 4.71:1 on zinc-900 and 4.41:1 on #1e1e24. The light default stays blue-600 (5.25:1 on white). Ratios are from Tailwind v4's oklch palette, rounded to 8-bit sRGB.
  - Changed in the component fallbacks, the `accent` role in `THEME_TOKENS` and the README token table.
  - `tests/native-toggle-accent.test.tsx` now measures both defaults with the contrast helper from the palette's oklch values, for `THEME_TOKENS` and for the fallback each component ships, against #1e1e24, zinc-900 and zinc-800 (dark) and white (light).

  **Consumer action:** none. If you set `--fancy-accent-dark`, nothing changes. If you don't, the dark checked colour is a step lighter.

## [6.18.0] - 2026-11-08

### Added

- **`--fancy-accent` / `--fancy-accent-dark`: a theme token for the native toggle accent (council CC-fancy-0015).** `Checkbox`, `CheckboxGroup` and `RadioGroup` hard-coded `accent-blue-600`, so the checked colour was the one part of a native toggle a host could not repaint with tokens. They now read `accent-[color:var(--fancy-accent,var(--color-blue-600))]`, with `--fancy-accent-dark` under `dark:`. Both default to blue-600.
  - Recorded as the `accent` role in `THEME_TOKENS` and in the README token table, which now lists thirteen roles.
  - Measured through the compiled CSS (`tests/native-toggle-accent.test.tsx`): the default resolves to blue-600 in light and dark, and a host-set token is honoured in each mode.
  - `Slider` still uses `accent-blue-600`; it was outside the council's scope.

  **Consumer action:** none. With neither variable set, the computed `accent-color` is the blue-600 it was. To theme it, set `--fancy-accent` (and `--fancy-accent-dark`) wherever your other `--fancy-*` tokens live.

- **`Pillbox` gains an optional `maxLength?: number` (council CC-fancy-0017).** The longest pill, in characters (UTF-16 code units, as native `maxlength` counts).
  - The input carries the native `maxlength`, so typing stops at the cap, and the component also cuts any value that arrives longer another way (some paste and IME paths, extensions, an agent writing the DOM). A value longer than the cap is never added.
  - Within 5 characters of the cap, the count left is announced in the existing polite live region, and cleared when the text moves back out of range. The words come from the new `labels.remaining` (`"{remaining} characters remaining"`), filled by the same `fillLabel` helper.

  **Consumer action:** none. Unset means no cap, exactly as before.

## [6.17.1] - 2026-11-08

### Fixed

- **`Pillbox`'s text input now has an accessible name, and a validation message can be linked to it (WCAG 1.3.1, 4.1.2).** It accepted only `value`, `defaultValue`, `onChange`, `placeholder`, `maxItems`, `disabled` and `className`, so the input had no name and nothing to carry an error.
  - New props from `InputBaseProps`: `label`, `labelHidden`, `description`, `error`, `required` and `id`, rendered with the shared `Field` wrapper the other inputs use.
  - The input gets `aria-describedby` (the error, or the description when there is no error) and `aria-invalid` when `error` is set. `required` sets `aria-required` rather than native `required`: the entry box is empty whenever the value is complete, so a native `required` would block the form.
  - Adding and removing a pill is announced in a polite live region.
  - New `labels` prop (`PillboxLabels`, exported) for translation: `remove` (`"Remove {tag}"`, the remove button's name), `added` (`"Added {tag}"`) and `removed` (`"Removed {tag}"`). `{tag}` is filled by the same `fillLabel` helper `OtpInput` and `SetupWizard` use.
  - `Field` gains optional `descriptionId` and `errorId`, so a control can point `aria-describedby` at its messages.

  **Consumer action:** none required. Without `label` the markup is 6.17.0's plus a visually hidden live region. Pass `label` (with `labelHidden` if the design has no visible label) to name the input.

## [6.17.0] - 2026-11-07

### Added

- **`keepMounted` on `Drawer` and `Modal`.** Both overlays unmount their children when they close, so anything with state or identity inside them (an `<audio>` element, a half-filled form) was lost on close. The showcase's radio drawer had to use a `Card` for this reason.
  - `keepMounted?: boolean`, default `false`: without it nothing changes.
  - With it, a closed overlay stays in the tree after its exit animation, with `hidden`, `inert` and `aria-hidden="true"` on its frame. `hidden` is `display: none`, so the contents are not painted, have no tab stops and are not announced, live regions included. The children keep their DOM identity across close and reopen; an `<audio>` element keeps playing.
  - The children mount on the first render even if the overlay starts closed. They are plain attributes, so server and client render the same markup.
  - Focus trap, body scroll lock, Escape and return-focus still apply only while `open` is true.

  **Consumer action:** none; the prop is opt-in.

### Fixed

- **Checkbox, CheckboxGroup and RadioGroup no longer carry dead background classes.** Their native inputs had `bg-[color:var(--fancy-input…)]` and the `-dark` pair, and `styles.css` set a dark `background-color` on them. The browser draws a native checkbox or radio itself and does not paint an author background, so these did nothing, the same way the border classes removed in 6.15.1 did nothing. They are removed; `accent-color` and the dark `color-scheme` remain. Tests now require native toggles to carry no surface or border token classes, and compare the computed size, checked colour, scheme, opacity, cursor, focus ring and border with 6.16.0's classes in compiled Tailwind: no visible change. **Consumer action:** none.

## [6.16.0] - 2026-11-07

### Added

- **`StreamingAudio`**: a controlled player for server-hosted MP3s and Icecast / Shoutcast live streams, on the native `<audio>` element only. No new dependency; HLS is out of scope.
  - `stations: StreamingStation[]` (`{ id, name, src, kind?, description?, artwork?, genre? }`), `value: { stationId, playing, volume, muted }` and `onChange(next)`. Nothing plays until `value.playing` is true. The picker is react-fancy's `Select`; play / pause and mute are `Button`s; volume and seek are `Slider`s.
  - `kind` is guessed when omitted: a path ending in an audio file extension is `"file"`, anything else `"live"` (exported as `guessStationKind`). Icecast mounts named like files (`/stream.mp3`) need `kind: "live"`.
  - Live streams: no seek; pause drops the connection (`removeAttribute("src")` + `load()`) and play reconnects from the live edge, so no stale buffer is replayed. An `error` or `stalled` while playing reconnects with backoff (1s, 2s, 4s; three attempts), then shows the error, calls `onError(id, "failed")` and `onChange({ ...value, playing: false })`.
  - Files: elapsed / duration and a seek bar; pause keeps the position.
  - Only absolute `http(s)` URLs and same-origin relative paths are played (exported as `isPlayableSrc`). `javascript:`, `data:`, `blob:`, protocol-relative `//host` and any backslash or control character are refused: the element never receives the address, and `onError(id, "refused")` fires.
  - Autoplay: a `NotAllowedError` from `play()` becomes one `onChange({ ...value, playing: false })`, a "Press play to listen" hint and `onError(id, "blocked")`. It never retries by itself.
  - Switching stations while playing keeps playing.
  - `nowPlaying` is supplied by the host: browsers cannot read ICY metadata from `<audio>`. Media Session metadata, `playbackState` and play / pause handlers are published when the API exists; nothing reads `window` or `navigator` during render, so it renders on the server.
  - Handles: `data-react-fancy-streaming-audio`, `data-streaming-station`, `data-streaming-control="station" | "play" | "mute" | "volume" | "seek"`. `ref` to the root, `audioRef` to the element, `labels` for every visible string, a polite live region for station changes and errors, `layout: "bar" | "compact"`. Button outlines read `--fancy-border-strong`, like every control since 6.15.0.
  - Subpath: `@particle-academy/react-fancy/streaming-audio`.

  **Consumer action:** none; this is a new component.

## [6.15.1] - 2026-11-07

### Fixed

- **Correction to 6.15.0: Checkbox, CheckboxGroup and RadioGroup did not darken.** 6.15.0 listed them among the controls whose outline moved to zinc-500. That was wrong. They render native `<input type="checkbox">` / `<input type="radio">` without `appearance: none`, so the browser draws the box itself and ignores the author border; the `border-[color:var(--fancy-border-strong…)]` classes had no visible effect. The 6.15.0 test checked the class string, not what renders, so it passed on a dead class. The box you see is the browser's own, whose default outline is generally above 3:1 in current engines (Chromium's form-control outline is #767676, 4.54:1 on white; not re-measured for this release). Found by a consumer. **Consumer action:** none.
- **What 6.15.1 does instead, for native checkboxes and radios:**
  - The checked colour is set with `accent-color`: blue-600, the colour the kit already uses for a checked native control (Slider's `accent-blue-600`) and the one these inputs' `text-blue-600` named, which also painted nothing on a native control and is removed.
  - In dark mode they carry `color-scheme: dark` (`dark:[color-scheme:dark]`, and in the zero-specificity dark defaults in `styles.css`), so the browser draws its dark box on a dark surface whatever the page's own `color-scheme` is. Before, a light page scheme drew a white box on the dark field.
  - The dead border classes are removed: `border`, the `border-strong` colour pair, and `border-red-500` when `error` is set (the error message still renders; the box itself never showed the red border). The `styles.css` dark default no longer sets their `border-color`.
  - They are not redrawn with `appearance: none`; that is a design change for another release.

  **Consumer action:** none. A host that styled these boxes with its own `appearance-none` class keeps working, but it now has to supply its own border too, because the kit no longer sets one on them.
- The outline tests now measure what renders: the consumer's Tailwind is compiled for the classes in the document and installed in jsdom, and a control must have a computed border width (or ring, or track fill) to pass. A sweep over every element inside the 6.15.0 controls found no other dead border class. Every other control 6.15.0 listed does draw the zinc-500 outline.

## [6.15.0] - 2026-11-07

### Changed

- **VISIBLE CHANGE: form-control outlines are darker, to meet WCAG 1.4.11 (3:1 non-text contrast).** The outline is what shows where a field is, and on the kit's defaults it did not reach 3:1 anywhere: the `border` token was zinc-200 on white (1.27:1) and zinc-700 on the `#1e1e24` dark field (1.59:1); `border-strong` was zinc-300 (1.48:1) and zinc-700 (1.59:1). Every interactive form control's resting outline now reads `--fancy-border-strong` / `--fancy-border-strong-dark`, and both defaults are now **zinc-500** (4.83:1 on white, 3.44:1 on `#1e1e24`, 3.67:1 on the zinc-900 surface). Owner ruling, 2026-11-07.
  - **Already on `border-strong`, now darker through the new default:** Input (and its outside prefix/suffix), Textarea, NumberField, Select (native and listbox trigger), DatePicker, PhoneInput (country trigger, number field and country search), EmojiSelect trigger, Checkbox, CheckboxGroup, RadioGroup, MultiSwitch (when no option colour is set), FileUpload dropzone, and PdfViewer's page "Retry" button.
  - **Moved from `border` (or a bare palette class) to `border-strong`:** Autocomplete input, OtpInput cells, Pillbox, TimePicker, EmojiSelect's search field, Select's `indicator="checkbox"` box on an unselected option (was `zinc-300` / `zinc-600`), ColorPicker's swatch ring in the `outline` variant (was `zinc-300` / `zinc-600`), the Switch track when off (its fill is its only boundary; was `border` zinc-200 / zinc-600), Slider's unfilled track in `range` mode, and the Composer and PromptInput containers, which are their text field's only boundary (Composer was `border` zinc-200 / zinc-700; PromptInput was bare `zinc-200` / `zinc-800`; PromptInput's violet drag-over border is unchanged).
  - **Hover states that would now lighten moved a step past the new rest:** FileUpload dropzone hover is zinc-600 light / zinc-400 dark (was zinc-400 / zinc-500), ColorPicker swatch hover ring likewise.
  - Focus, invalid and disabled styling are unchanged (a disabled control is exempt from 1.4.11). The zero-specificity dark defaults in `styles.css` (for hosts that do not `@source` the kit) moved to zinc-500 to match.
  - **Decorative borders keep their token:** cards, dividers, panels, table rules, popover and listbox chrome. PromptInput's two shortcut keycaps were the one decorative use of `border-strong`; they now read `--fancy-border` (zinc-200 / zinc-700), so they do not darken.
  - Button's default (outline) variant was already hovering to `border-strong`, so its light hover border is now zinc-500 instead of zinc-300. Its resting border is unchanged.

  **Consumer action:** none. A host that wants the previous look sets `--fancy-border-strong` (and `--fancy-border-strong-dark`) back to `var(--color-zinc-300)` / `var(--color-zinc-700)`; that is the single knob. It also governs the controls moved over from `border`, so they come back at zinc-300 rather than zinc-200; set the variables on a wrapper around just those controls if the exact old shade matters. A host that already set `--fancy-border-strong` sees its own value on the newly converted controls too.

## [6.14.0] - 2026-11-07

### Added

- **`SetupWizard`**: a controlled, one-step-at-a-time guide for setting up a third-party service, for someone who has never done it. It knows nothing about any provider; a guide is plain JSON (`SetupWizardStep[]`).
  - `value: { current, done }` and `onChange(next)`, fully controlled. Back, "Mark done and continue", and jumping to any step through the step indicator, which is react-fancy's `Stepper`. Indicator states come from `done`, so a skipped step is not shown complete.
  - A badge says who does each step: "You" (`actor: "person"`, the default) or "Your agent" (`actor: "agent"`).
  - Person steps show the detail as plain text, an "Open <host>" link when `url` is an absolute `http:` / `https:` URL (new tab, `rel="noopener noreferrer"`; any other URL renders no link), and each `copy` entry with a Copy button. Agent steps show the `prompt` in a `CodeBlock` with one "Copy prompt" button and a line saying to paste it to the agent building the app. `done` adds "You'll know it worked when: ...".
  - `tokens` fills `{{name}}` in `detail`, `prompt` and `copy[].value` by literal string replacement: rendered as text, never HTML, never evaluated. An unknown token stays as written and logs one development warning per name.
  - `verify` adds a final "Check it works" step that shows the result and what it `proves`; a passing check is added to `done`, and a `verify` that throws is shown as a failed check.
  - Copy uses `navigator.clipboard` when present and shows "Copied"; when it is missing or refuses, the text is selected instead. Results are announced through a polite live region. Nothing reads `window` during render, so it renders on the server.
  - The current step is a labelled region, and focus moves to its heading when the step changes. Every visible string is in `labels`, English by default. Stable handles: `data-setup-step`, `data-setup-actor`, `data-setup-copy`, `data-setup-copy-prompt`, `data-setup-open`, `data-setup-verify` and more, with element ids derived from `id`. Subpath `@particle-academy/react-fancy/setup-wizard`. Docs: `docs/SetupWizard.md`.

  **Consumer action:** none.
- **OtpInput `label`, `aria-labelledby` and `labels`.** The cells now sit in one `role="group"` whose accessible name is `label` (default "Verification code"), or `aria-labelledby` when given. `labels.digit` names each cell, with `{n}` and `{total}` slots (default "Digit {n} of {total}"). The `OtpInputLabels` type is exported. **Consumer action:** none; pass `label` or `aria-labelledby` to name the group after your own heading, and `labels.digit` to translate.

### Fixed

- **OtpInput offers the code from a text message.** The first cell has `autocomplete="one-time-code"` and the others `autocomplete="off"`, so iOS and Android suggest the SMS code above the keyboard. Before, nothing marked the field and no suggestion appeared. **Consumer action:** none.
- **OtpInput keeps a whole code that lands in one cell.** SMS autofill, an IME, or a paste delivered as typing put the full code in one cell, and only its first digit was kept: `maxLength={1}` truncated it in the browser and the change handler kept one character. `maxLength` is gone, and several digits arriving in a cell are spread across the cells from that cell, like a paste, dropping what does not fit. Focus moves to the next empty cell, or the last. One digit typed beside a digit already in the cell still replaces it. **Consumer action:** none.
- **OtpInput cell names are translatable and say how many cells there are.** Each cell was named a hardcoded English "Digit N", with no group around the cells. It is now "Digit N of TOTAL" by default, inside a named group (see Added). **Consumer action:** a test that looked a cell up by the exact name "Digit 1" now finds "Digit 1 of 6"; use the new name or pass `labels={{ digit: "Digit {n}" }}`.
- **CodeBlock no longer rewrites its code on every re-render.** React 19 re-applies `dangerouslySetInnerHTML` whenever the `{ __html }` object changes, and CodeBlock built a new one each render, so any re-render of its parent replaced the code's text nodes and collapsed a selection inside the code (someone dragging over a command lost it when anything nearby updated). The objects are now memoised on the highlighted HTML, with and without `showLineNumbers`. Found building SetupWizard, whose copy fallback selects text inside a CodeBlock. **Consumer action:** none.

## [6.13.0] - 2026-11-07

### Added

- **Per-option `lang` and `dir`** (council change CC-fancy-0014). The object form of `InputOption` takes optional `lang?: string` (BCP 47) and `dir?: "ltr" | "rtl" | "auto"`, and so does `AutocompleteOption`. A language switcher that names each language in itself (Burmese, Hanifi Rohingya, Hindi) can now mark each label's language, as WCAG 3.1.2 (language of parts) asks, and set `dir="rtl"` on a right-to-left label inside a left-to-right control. The attributes go on the element that holds the label text:
  - the native `<option>` in Select (including inside an `<optgroup>`);
  - the label of each listbox option in the custom Select, and the Select trigger's value while that option is the one shown (single, or `multiple` with exactly one chosen; never the placeholder or an "N selected" count);
  - each Autocomplete option, and the Autocomplete field while it shows the picked option's label;
  - the `<label>` of each RadioGroup and CheckboxGroup option, and each MultiSwitch segment;
  - every component's view-mode value (`mode="view"`), each label keeping its own attributes when several are listed.
  
  An option that sets neither renders exactly as before: no attribute, no extra element. `dir="auto"` is available, and is never added for you, because that would change the output of every existing select. The new `OptionDir` type is exported. **Consumer action:** none. To use it, add `lang` (and `dir: "rtl"` for a right-to-left script) to the options whose label is in a language other than the page's.

### Fixed

- **Readable text that 6.12.0 left on the faint token now reaches AA.** `--fancy-text-faint` (zinc-400 / zinc-500) is 2.62:1 on the kit's white surface and 3.67:1 on its zinc-900 dark surface, under AA in both modes; it is meant for decoration. These now read `--fancy-text-muted` (zinc-500 / zinc-400), with the same fallbacks and `-dark` twins as the rest of the kit:
  - placeholders: Input, Textarea and every other field on the shared input classes, and Autocomplete;
  - empty-value text: the listbox Select trigger with nothing chosen, Autocomplete's view mode, and the empty value of every view-mode field;
  - field affixes drawn inside the box: Input `leading` / `trailing`, the inside `prefix` / `suffix` of InputWrapper, and the view-mode prefix and suffix;
  - secondary labels: Select option descriptions, the typed TimeGrid column headers, the Carousel wizard's upcoming step names, Menu and Sidebar group headings, FileBrowser's status row ("Empty", "No matches", "Loading...") and file sizes, FauxClient's browser-bar meta and zoom readout, and IndexList numbers;
  - two icon-only controls the 6.12.0 sweep missed, which owe 3:1: the AccordionPanel trigger while closed and the Table row expand toggle.
  
  The Select search box sits on a zinc-100 / zinc-800 fill where muted is 4.39:1, so its placeholder reads `--fancy-text-subtle` (zinc-600 / zinc-400) instead, as 6.12.0 did for other text on that fill. Before: 2.62:1 light / 3.67:1 dark on white / zinc-900 (2.51:1 on FauxClient's zinc-50 bar, 2.39:1 in the Select search box). After: 4.83:1 / 6.75:1 on white / zinc-900, 4.62:1 / 7.59:1 on the FauxClient bar, 7.02:1 / 5.68:1 in the Select search box, and 6.32:1 for dark placeholders on the `#1e1e24` field. Faint now holds only decorative glyphs and lines (separators, tick marks, aria-hidden icons, scrollbar colour), and a scan test fails any new use outside that list. **Consumer action:** none. Placeholders and the text above are one palette step darker in light mode and one step lighter in dark mode; an app that maps `--fancy-text-muted` will see them follow it instead of `--fancy-text-faint`.

## [6.12.0] - 2026-11-07

### Changed

- **Secondary grey text follows the `--fancy-text-*` theme tokens across the kit.** 6.11.1 fixed FileUpload; the audit that followed found the same bare `text-zinc-400/500/600` on 83 lines in 44 files, which an app that maps the tokens could not reach. 80 of them now read a token, with the same fallbacks as the rest of the kit, chosen by role:
  - `--fancy-text-muted` (zinc-500 / zinc-400) for secondary text, placeholders and the glyph of an icon-only control: Autocomplete loading and empty states, Select "No results found" and its chevron, Command group headings and input placeholder, chart tooltip labels and totals, HorizontalBar values, Calendar weekday headers and days outside the month, EmojiSelect, InputTag and PromptInput picker headers, MoodMeter quadrant labels, Pagination ellipsis, Table "Page x of y", boolean TimeGrid headers, ReasonTag author and "sources", FileBrowser's New folder / Cancel, and every placeholder the audit found (Command, Composer, Editor, FileBrowser filter / path / new folder, InlinePasteEditor, Pillbox, PromptInput).
  - `--fancy-text-subtle` (zinc-600 / zinc-400) where muted fails AA on a tinted surface: Carousel step numbers and the MagicWand action tag (muted is 4.39:1 on zinc-100), the PromptInput attachment size (zinc-100 chip) and the command hint and mention kind on the picker's violet-100 active row (muted is about 4.1:1 there). ReasonTag's unlinked source label also uses it.
  - `--fancy-text-soft` (zinc-700 / zinc-300) for hover colours, and for the Avatar initials, ChatDrawer tab numbers and ReasonTag's pinned reason, which sit on a zinc-200 / zinc-700 fill where subtle's dark value is too light.
  - `--fancy-text-faint` (zinc-400 / zinc-500) for decorative glyphs and lines: Breadcrumbs and FileBrowser path separators, chart tick marks and the hover rule, the Command and FileBrowser search icons, FileBrowser's folder and spinner glyphs, the PromptInput paperclip, the TimePicker colon and the Toast default icon colour. Separators, the colon and the paperclip are now `aria-hidden`.
  - VideoViewer's error message sits on a black frame in both modes, so it reads `--fancy-text-muted-dark` in both.
- The three opt-in `color="zinc"` entries in `Button.colors.ts`, `Callout.colors.ts` and `Progress.colors.ts` are a named palette and stay zinc. No token's default value changed.
- **Look different by default:** the out-of-month days in Calendar (zinc-300 / zinc-600, now muted) and the chart tick marks (zinc-300 / zinc-600, now faint) are noticeably darker in light mode and lighter in dark mode. Light-mode icon buttons (Modal, Drawer, Toast, MobileMenu close; Sidebar, ChatDrawer toggles; Calendar and TimePicker steppers; FileBrowser, Pillbox, Composer removers; the Input password reveal) step from zinc-400 to zinc-500, and placeholders listed above from zinc-400 to zinc-500. Hover colours that were zinc-600 are now zinc-700. Elsewhere the change is within one palette step.
- **Consumer action:** none, unless your app relied on these greys staying fixed while it themed `--fancy-text-*`: they now follow your tokens like the rest of the kit.

### Fixed

- **Contrast of that text against its real surface**, for an app that sets no `--fancy-*` variable. Readable text and placeholders now reach AA (4.5:1) in light and dark, and icon-only controls 3:1 at rest (WCAG 1.4.11). Before: 2.62:1 for most `zinc-400` text and icon buttons in light mode, 3.67:1 for `zinc-500` text in dark mode (it had no `dark:` colour), 4.12:1 for the picker headers on zinc-950, 2.39:1 for the Pillbox remove button on its zinc-100 pill, and 1.48:1 for Calendar's out-of-month days. After: at least 4.62:1 for text (on the zinc-50 strips) and 4.39:1 for a control (on a zinc-100 pill). The muted token itself is unchanged, so text on a plain surface stays at 4.83:1 light / 6.75:1 dark, AA but not AAA. **Consumer action:** none.
- **The Input password reveal reaches 3:1 at rest.** It rested on the faint token (2.62:1 in light, 3.44:1 in dark); it now rests on muted and hovers to soft. **Consumer action:** none.
- A permanent test fails the build on any new bare `text-zinc-400/500/600` in `src/components` outside a token fallback or the named palettes.

## [6.11.1] - 2026-11-07

### Fixed

- **`FileUpload` text follows the `--fancy-text-*` theme tokens.** The dropzone hint and icon, the list's size meta, the thumbnail's file name and extension, and the remove button were bare `text-zinc-*`, so an app that mapped the tokens themed every other component and left FileUpload grey. On a `#0A2347` surface the hint was 3.23:1, under AA (found by axe at AAA in a consumer app). They now read `--fancy-text-muted` (hint, meta, name, extension, remove), `--fancy-text-soft` (remove on hover) and `--fancy-text-faint` (the decorative file glyphs), with the same fallbacks as every other component. Default contrast also improves where it fell short: the hint in dark mode was 3.67:1 and is now 6.75:1; the size meta in light was 2.62:1 and is now 4.83:1; the list's remove icon was 2.62:1 in light, under the 3:1 a text-less control owes (WCAG 1.4.11), and is now 4.83:1. During drag-over the hint and icon step up to `--fancy-text-subtle`, because muted on the blue drag fill is 4.44:1; subtle is 7.09:1 there. **Consumer action:** none; an app that maps `--fancy-text-muted` now themes the FileUpload hint.
- **The thumbnail remove button shows on keyboard focus.** It was `opacity-0` until the tile was hovered, so tabbing onto it focused an invisible control. **Consumer action:** none.
- **Known limit:** the kit's muted token is 4.83:1 on the default light surface and 6.75:1 on the default dark one, below AAA's 7:1 in both. FileUpload uses it as the other components do; the token is unchanged. An app that needs AAA can map `--fancy-text-muted` / `--fancy-text-muted-dark`.

## [6.11.0] - 2026-11-04

### Added

- **`Modal.Header` and `Drawer.Header` take `closeLabel`**, the close button's accessible name, so it can be translated. Default `"Close"`, as before. **Consumer action:** none; pass your locale's word if you localise.
- **`useFocusTrap` takes an optional third argument, `restoreTo`**, a ref to the element focus returns to on disable. Without it the hook behaves as before. **Consumer action:** none.

### Fixed

- **`Modal`, `Drawer` and `Command` now trap focus.** The trap ran in the commit where `open` flipped, but the panel exists two renders later (`useAnimation` mounts it, then `Portal` renders it). It found no element, returned, and never ran again. So focus never moved into the dialog, Tab and Shift+Tab walked out of it, and closing never returned focus to the trigger. This affected every one of them, opened from a trigger or rendered open, with or without motion. The trap now runs once the panel is mounted. The element to return to is recorded when `open` flips, so a dialog whose content autofocuses (Command's input) still returns focus to the trigger. A container-attached `Drawer` still does not trap. Verified in headless Chromium, with and without `prefers-reduced-motion`. **Consumer action:** none. If you worked around it by focusing inside the dialog yourself, that still works.
- **The focus trap ignores elements with `tabindex="-1"`.** Its selector matched Command's options, which are `tabindex="-1"`, and took one for the last tab stop. Focus was never on it, so Tab never wrapped and left the palette. **Consumer action:** none.
- **The `Modal.Header` and `Drawer.Header` close buttons are a 44px target** (WCAG 2.5.5, AAA). They were 28px and 26px. A `::before` extends the hit area. The button, the icon, the hover fill and the header's height are unchanged. **Consumer action:** none.

## [6.10.0] - 2026-11-04

### Added

- **`PhoneInput`**: a country picker and a number field whose value is an E.164 string or `null`, reported with `detail` (`country`, `dialCode`, `nationalNumber`, `valid`, `reason` of `too_short` / `too_long` / `invalid_chars` / `unknown_country`, and `approximate`). Blank is `null`; nothing shorter than a country's shortest number is ever emitted, so a half-typed number in a verified fixed-length plan is always `null` with a reason. Pasting `+959 4512 3456`, `00959…` or a number with spaces, dashes, brackets or a `(0)` picks the country from its dial code. A shared dial code (`+1`, `+7`, `+44`, …) picks by leading digits, then the selected country, then the main one, and says so with `approximate: true`; the E.164 is exact either way. The picker is searchable by name (from `Intl.DisplayNames` in `locale`), ISO code or dial code, keyboard-operable, and flags are regional-indicator letters, not images. The number stays left-to-right (`dir="ltr"`) under `dir="rtl"` while the picker and label mirror. Visible label, messages tied with `aria-describedby`, 44px targets, and every piece of text replaceable through `messages`. **No phone-number library or third-party data:** a first-party table of dial codes and national-number lengths, sourced per row from the ITU-T E.164 list and the national numbering plans. **`valid` means plausible:** real per-country lengths apply only to the nine rows checked against a cited plan (BJ, CI, CO, GA, KZ, LT, MM, SH, YT, listed by `lengthVerified`). Every other row accepts 4 to 15 digits including its dial code, because a length range from memory that is too tight would refuse a real number and block the form, and the server validates anyway. Validate on a server. Also exported: `parsePhone()` and `PHONE_COUNTRIES`, and the `./phone-input` subpath. **Consumer action:** none.

### Fixed

- **A popup aligned to the anchor's far edge now lands on it.** `useFloatingPosition` measured the popup while its scale-in animation had it at 95% size, and never re-measured, so an RTL `bottom-start` popup (Select, Autocomplete, Dropdown, Popover) and an LTR `bottom-end` one sat 5% of the popup's width short of the edge, about 20px for a 400px list. It now reads the popup's layout size. LTR `bottom-start`, the default, was unaffected. Found by a real-browser check. **Consumer action:** none.

## [6.9.0] - 2026-11-04

### Added

- **A right-to-left section in `STYLE.md`**: where to set `dir`, which placements and props are logical and which physical, how keys behave, which icons mirror, what stays left-to-right, and how to mirror an icon of your own. **Consumer action:** none.
- **`useFloatingPosition` also returns `dir`**, the anchor's resolved writing direction, for a floating element to carry as its own `dir` attribute. A popup is portalled to `<body>`, so a `dir` set on a wrapper rather than on `<html>` would otherwise not reach it. Additive. **Consumer action:** none.
- **`InputTag` `placement` takes `bottom-start` / `bottom-end` / `top-start` / `top-end`**, resolved against the picker's own direction before paint. The physical values remain and stay physical. **Consumer action:** none.
- **Logical sides for the edge-anchored components:** `Drawer side="start" | "end"`, `Toast.Provider` / `Toast.Stack` `position="top-start" | "top-end" | "bottom-start" | "bottom-end"`, `MobileMenu.Flyout side="start" | "end"` and `StatList align="start" | "end"`. `end` is the right in LTR and the left in RTL. `left` / `right` keep their physical meaning. New CSS classes `fancy-slide-in-start` / `-end` and `fancy-slide-out-start` / `-end` animate from the matching edge. **Consumer action:** none.

### Changed

- **`InputTag`'s default `placement` is `"bottom-start"`** (was `"bottom-left"`): the same position in LTR, the right edge under `dir="rtl"`. **Consumer action:** none, unless you want the physical left edge in RTL, then pass `"bottom-left"`.
- **`Input` reserves its measured adornment width as `padding-inline-start` / `padding-inline-end`** (was `paddingLeft` / `paddingRight`), and its fallback classes are `ps-9` / `pe-9`. Same pixels in LTR. **Consumer action:** only if a test of yours reads `input.style.paddingLeft`: read `paddingInlineStart`. A `style={{ paddingLeft }}` you pass still wins, as before.
- **Edge-anchored defaults are logical:** `Drawer` defaults to `side="end"` (was `"right"`), `Toast.Provider` and `Toast.Stack` to `position="bottom-end"` (was `"bottom-right"`), `MobileMenu.Flyout` to `side="start"` (was `"left"`) and `StatList` to `align="end"` (was `"right"`). Each sits exactly where it did in LTR and mirrors in RTL. The handles report the value in use, so a default Drawer is `data-side="end"`, a default stack `data-react-fancy-toast-stack-position="bottom-end"` and a default StatList `data-align="end"`. The `DrawerSide`, `ToastPosition` and `MobileMenuSide` unions are wider. **Consumer action:** only if you select on `[data-side="right"]`, `[data-react-fancy-toast-stack-position="bottom-right"]` or `[data-align="right"]` for a component left at its default (match the new value, or pass the physical one explicitly), or if your own code has an exhaustive `Record<DrawerSide, …>` (add `start` and `end`).
- **`TreeNav` and `FileBrowser` indent rows with `padding-inline-start`** (and `margin-inline-start` for TreeNav's drop indicator), was `paddingLeft` / `marginLeft`. **Consumer action:** only if a test of yours reads `style.paddingLeft` on a row: read `paddingInlineStart`.

### Fixed

- **Overlays open on the correct side under `dir="rtl"`.** A `-start` / `-end` placement is now logical: `bottom-start` lines a Popover, Dropdown, Tooltip, Select or Autocomplete list up with the trigger's RIGHT edge in RTL (its left in LTR, as before). The base sides `left` / `right` stay physical, as their names say. Each popup carries its trigger's `dir`. `ContextMenu` opens toward the inline end of the pointer (leftward in RTL) and keeps its first frame on that side with no measurement; its submenu opens toward the inline end and flips at the start edge, and the submenu chevron mirrors. Item text in Dropdown, ContextMenu, Command, Autocomplete and EmojiSelect aligns to the inline start. Measured in a real browser: LTR boxes identical to 6.8.0. **Consumer action:** none.
- **Form inputs mirror under `dir="rtl"`.** `Input`'s leading and trailing adornments, inside and outside affixes (with their joined corners), the reveal button, the dirty marker, `Select`'s chevron room and option text, `Textarea`/`Select` inside affixes, the required asterisk on `Field`, `Checkbox` and `Switch`, `TimePicker`'s AM/PM spacing and the paste placeholder all use logical sides, so the leading icon sits on the right in RTL. **Consumer action:** none.
- **`Switch`'s knob travels toward the inline end**, leftward in RTL, where it starts on the right. **Consumer action:** none.
- **`MultiSwitch`'s thumb lines up with its option in RTL.** It was measured from the left edge, which put it a border-width off. LTR keeps its inline `left`. **Consumer action:** none.
- **`Slider`'s range fill and marks follow the native range**, which runs right-to-left in RTL; they were drawn from the left. **Consumer action:** none.
- **`OtpInput` keeps its cells in left-to-right order** (`dir="ltr"`), because a code is a number and numbers read left-to-right in RTL scripts too; under RTL the row sits at the inline start (the right). ArrowLeft / ArrowRight move the way they point. **Consumer action:** none.
- **Arrow keys follow the screen under `dir="rtl"`.** ArrowLeft is "next" where items run right-to-left: `Tabs`, a horizontal `Stepper`, `ReorderableGrid` (moving a picked-up cell and moving focus), the typed `TimeGrid`'s active cell and `Toast.Stack`. `ResizablePanels` moves its separator the way the arrow points (ArrowLeft grows the first panel, which sits on the right) and measures a drag from the right edge. A `FileBrowser` tree expands with ArrowLeft and collapses with ArrowRight, as the WAI-ARIA tree pattern specifies for RTL. LTR keys are unchanged. **Consumer action:** none.
- **The typed `TimeGrid` keeps rendering its columns when scrolled in RTL.** An RTL scroller's `scrollLeft` runs negative, which shrank the rendered window: scrolled to the inline end, a windowed 120-column grid rendered visibly fewer columns in RTL than the same grid in LTR. Windowing, scroll-into-view and pointer hit-testing now measure from the inline start. `ReorderableGrid`'s edge auto-scroll could not scroll an RTL container toward its far end for the same reason. **Consumer action:** none.
- **Direction-meaning glyphs mirror; others do not.** The `Breadcrumbs` separator, `Calendar` and `Pagination` previous/next chevrons, `Carousel`'s default arrows (a consumer's label is left alone), the collapsed chevrons in `TreeNav`, `FileBrowser` and `JsonEditor` (expanded ones still point down), `Sidebar.Toggle` and a horizontal `AccordionPanel` trigger mirror in RTL. Checks, search, play, up/down chevrons and the like do not. **Consumer action:** none.
- **Navigation and collections lay out with logical sides:** `Sidebar`'s edge border, item badges and dots, `Menu` and `Sidebar` submenu indents and item text, `MobileMenu` item badges, the `Timeline` rail (stacked and alternating), `Stepper` connectors, `Table` header and cell alignment, `TimeGrid` row labels and marks, `Accordion` trigger text, `Breadcrumbs`' overflow menu, `Separator` and `StatList`. **Consumer action:** none.
- **Code stays left-to-right in an RTL page.** `CodeBlock`'s `<pre>` and `CodeView`'s root are `dir="ltr"` (the overlay and the transparent textarea must agree, or the caret drifts off its glyphs), and `<pre>` / `<code>` inside `Editor` and `ContentRenderer` are left-to-right, with inline code isolated so the bidi algorithm cannot move its trailing punctuation (`f()`, `a;`) to the wrong end inside right-to-left prose. The copy buttons stay over the code's end. **Consumer action:** none.
- **`MagicWand` measures the caret in an RTL textarea correctly.** The mirror it measures with copied every text property except `direction`. **Consumer action:** none.
- **Content, display and chat components lay out with logical sides:** `Avatar`'s status dot, `Button`'s wrapped label (`text-start`; a `text-center` or `text-right` you pass still wins), `Callout`'s accent border, `Card.Media`'s corner slots (the names are the LTR corners; they mirror in RTL), `Chart.HorizontalBar` (bars grow from the inline start), `ChatDrawer`, `ChatMessage`, `Composer`'s chips, `Editor`'s toolbar and its lists and blockquotes, `Eyebrow`'s aside, `FauxClient`'s chrome and scaled stage, `FileUpload`'s remove button, `ImageViewer`'s controls, `IndexList`, `Marquee`'s band, `Progress`'s value, `PromptInput`'s meter, menus and send arrow (which mirrors), and `ReasonTag`. **Consumer action:** none.

## [6.8.0] - 2026-11-04

### Added

- **`QrCodePanel`: download, share and print a QR code.** It composes `<QrCode>` with four actions, each a react-fancy `Button`: download as SVG, download as PNG, share (the Web Share sheet, or a copy of the value where there is none; the button then reads "Copy link" or "Copy"), and print (a frame holding only the code, plus the value when shown). `showValue` puts the value on screen as selectable text, off by default because a value can be a password. The code tile is black on white in dark mode too, because a QR code needs a light surround to scan; that is 21:1, past WCAG AAA. Buttons default to `lg`, 44px tall, WCAG 2.5.5's AAA target size. Every action reports through `onAction` as plain JSON (`{ action, outcome, via?, fileName?, error? }`, `outcome` one of `"done"`, `"cancelled"`, `"failed"`), what each did is announced in a polite `role="status"`, and every part has a `data-react-fancy-qr-code-*` handle. In the `./qr-code` subpath. **Consumer action:** none. `<QrCode>` is unchanged.
- **`qrCodeSvg(value, options)` and `qrCodePng(value, options)`**, the panel's file formats as plain functions. The SVG is a standalone document with a `<title>` and an accessible name. The PNG is drawn with `Path2D` from the same path data, at a whole number of pixels per module (at most 8192 pixels a side), rather than by loading the SVG into an image, which a CSP of `img-src 'self'` would block. Files are always opaque: `transparent` becomes white and `currentColor` black, since a file has no page behind it. The label is escaped, and characters XML cannot carry (C0 controls other than tab, newline and return; lone surrogates) are dropped or replaced, so a hostile label still gives a valid file. **Consumer action:** none.

### Changed

- **`<QrCode>` draws its path with the same builder as the file exports**, so a downloaded file carries exactly the modules on screen. The output is unchanged, byte for byte. **Consumer action:** none.

## [6.7.2] - 2026-11-04

### Fixed

- **`PromptInput`'s `/` and `@` menu keeps the highlighted row in view.** ArrowDown and ArrowUp only moved the highlight, so with more commands than the menu's height shows, the highlight went off the bottom of the list and stayed hidden. The active row is now scrolled into view (`block: "nearest"`) after every arrow key and after typing filters the list. A row the pointer hovers is not scrolled, so the list does not creep under a resting mouse. Reported by the Genie agent. **Consumer action:** none.
- **A long command name, hint or mention no longer gives the `PromptInput` menu a horizontal scrollbar.** The text did not wrap, so an unbroken token such as `/claude-code-setup:claude-automation-recommender` or a long path widened the row past the `w-72` menu. Command names and hints now wrap anywhere they must. A mention's name and kind truncate with an ellipsis and carry the whole text in `title`; the text itself is unchanged, so a screen reader still reads it in full. **Consumer action:** none.
- **The `PromptInput` menu has stable handles.** The menu is `[data-react-fancy-prompt-input-menu="cmd" | "mention"]` with `role="listbox"`, and each row is a `role="option"` `[data-react-fancy-prompt-input-menu-item="<command name or mention id>"]` with `aria-selected`, so an agent or a test reads the menu without guessing at its markup. **Consumer action:** none.

## [6.7.1] - 2026-11-03

### Security

- **`NumberField` reads a very long run of digits in linear time.** Its number pattern could backtrack badly, so a very long pasted string could freeze the tab. Every number it accepted is still accepted. **Consumer action:** update if you use `NumberField`, which is new in 6.7.0.

## [6.7.0] - 2026-11-03

### Added

- **`FileUpload` reports what it refuses: `onReject(rejections)`.** A file failing `accept` or `maxSize`, the overflow past `maxFiles`, and the extra files of a batch dropped on a `multiple={false}` field were all dropped in silence, leaving a host nothing to tell the person with. Each entry is plain JSON (`{ name, size, type, reason }`, with `reason` one of `"accept"`, `"maxSize"`, `"maxFiles"`), one per file under the first rule it failed. It covers the picker, a drop and `useFileUpload().addFiles`, fires after `onChange`, and does not fire when nothing was refused. New types: `FileRejection`, `FileRejectionReason`. **Consumer action:** none. Nothing changes unless you pass it.
- **`NumberField`: a numeric field whose value is `number | null`.** Blank is `null`, never `0`. Partial text (`-`, `.`, `1e`) and unreadable text (`0x10`, `1,000`) are `null`, never a wrong number. The mouse wheel does not change it. `min` and `max` stop the arrow keys and report a typed value outside them as invalid through native form validation, without rewriting it. A declared `step` moves the arrow keys and makes off-grid values invalid. Takes a unit through the existing `suffix` prop, posts the number (not the text) under `name`, and has a `./number-field` subpath. **Consumer action:** none. `<Input type="number">` is unchanged.

## [6.6.1] - 2026-11-03

### Fixed

- **`VirtualList` no longer pauses `followTail` by itself when its viewport grows.** With no wheel, key or touch, growing the viewport emitted `onFollowChange(false)`. The browser clamps `scrollTop` to the new maximum, and once the page has seen a pointer event Chromium delivers that scroll event before the `ResizeObserver` callback, so the list compared the clamped position with the height from its last commit and read an upward scroll. A consumer whose "Back to latest" takes layout space then lost that space from the viewport, which left a gap and the newest row clipped, and nothing moved it back. The list now judges a scroll against the viewport as it is laid out at that moment, and turns the browser's scroll anchoring off while following (`overflow-anchor: none`), because a width reflow made Chromium move `scrollTop` up by itself in the same way. A paused list keeps anchoring. Reported by Maipa on 5.71.3. Wheel, keyboard, touch and scrollbar drags still pause, and "Back to latest" still resumes. **Consumer action:** none.
- **A clamp no longer resumes a paused `VirtualList`.** A reader paused just above the bottom was dragged to it by a growing viewport, and that asked for `onFollowChange(true)`. Only moving down to the bottom asks now. **Consumer action:** none.
- **`ArrowUp` at the bottom pauses a `VirtualList`.** The key asked for `onFollowChange(false)`, then the first small step of the browser's smooth scroll landed inside the 4px bottom slack and asked for `true`, so it never paused. The same change fixes it. **Consumer action:** none.

## [6.6.0] - 2026-11-02

### Fixed

- **`CodeBlock` and `CodeView` no longer flash light on a dark site.** They picked one palette with a client-only hook, so server-rendered HTML always carried the light colours until hydration. Now the root carries BOTH palettes as CSS variables (`--fc-<slot>-l` / `--fc-<slot>-d`), every colour reads `var(--fc-<slot>, var(--fc-<slot>-l))`, and CSS switches to dark: the root's `dark:[--fc-<slot>:var(--fc-<slot>-d)]` classes (compiled by your Tailwind from the `@source`d dist, so they follow your `dark` variant, class or media) and a zero-specificity `styles.css` rule under `.dark` / `[data-theme="dark"]` for hosts that do not scan the package. Server and client markup are now identical in both themes. Verified in a real browser: dark under `.dark`, under `[data-theme="dark"]`, with only the Tailwind CSS, and with only `styles.css`; light with no CSS at all.
- **PHP snippets without `<?php` are highlighted.** `<CodeBlock language="php" code={'use Prism\\Prism\\Facades\\Prism;'} />` rendered as one plain span, because PHP files are inline HTML until their open tag. Both components now tokenize with `fancy-file-commons`' snippet mode: no open tag means PHP, and a `?>` switches to HTML. Code that starts with `<?php` highlights exactly as before. Reported by Prism.

### Changed

- **Token spans read CSS variables instead of carrying hex colours** (`style="color:var(--fc-keyword,var(--fc-keyword-l))"`), and the root's `background-color` / `color` / `border-color` are `var()` references too. **Consumer action:** none for rendering. If a test asserted a literal colour on a `CodeBlock` / `CodeView` element (e.g. `style.backgroundColor === "rgb(24, 24, 27)"` under `.dark`), assert the `--fc-*` variables instead; jsdom does not resolve `var()`. To recolour a slot, set its variables on the component: `style={{ "--fc-keyword-l": "...", "--fc-keyword-d": "..." }}`.
- **The internal `useIsDark` hook is removed.** It was never exported. Nothing in either component reads `matchMedia` or the document's class any more.
- **Requires `@particle-academy/fancy-file-commons` `>=0.5`** (still `<2.0`), the first release with `highlightCodeWithVariables`, `themeVariables` and `tokenize`'s `snippet` option. npm installs it for you. **Consumer action:** none.

## [6.5.0] - 2026-11-02

### Added

- **`CodeBlock` and `CodeView` highlight ten languages, not just HTML.** TypeScript (`ts`, `tsx`), JavaScript (`js`, `jsx`), JSON (`json`), PHP (`php`), Python (`py`), Go (`go`), Markdown (`md`), shell (`sh`, `bash`, `zsh`, `shell`), dotenv (`env`, `dotenv`) and HTML (`html`, `htm`, `xml`, `xhtml`), case-insensitively, through `@particle-academy/fancy-file-commons`' new `tokenize(code, language)` lookup. The grammars are the ones `fancy-code`'s `CodeEditor` uses, now shared from commons, so a snippet highlights the same way in both. Unknown languages still render as plain text. A new `CodeLanguage` type lists the known ids and still accepts any string.
- **No new colours.** Both components keep the existing light/dark palette; shell flags and dotenv keys use the `attribute` colour, shell command words `function`, and `$VAR` / `${VAR}` `variable`.

### Changed

- **A `CodeBlock` or `CodeView` whose `language` is now recognised gains colour spans** where it used to render plain text: `bash`, `json`, `env`, `typescript`, `markdown` and the rest above. The text, its escaping and the copy behaviour are unchanged; only `<span style="color:...">` wrappers are added. **Consumer action:** none, unless a test asserted that such a block had no spans. The `Editor`'s Source view is unchanged: it passes `"html"` or `"plaintext"`.
- **The `@particle-academy/fancy-file-commons` range floor rose from `>=0.2` to `>=0.4`** (still `<2.0`): 0.4 is the first release with these grammars and `tokenize`. npm installs it for you. **Consumer action:** none.

### Security

- **The escaping guarantee is now tested in every language.** The `<script>` / `<img onerror>` payload test runs across all ten grammars plus plain text, in `CodeBlock` with and without line numbers and in `CodeView`; the code always renders as text and nothing executes.

## [6.4.0] - 2026-11-01

### Added

- **`CodeBlock`: a display-only, copyable code block (requested by Prism).**
  `<pre><code>` with an optional react-fancy `Button` that copies the raw
  `code` prop exactly (never the highlight markup or line numbers), with visible
  "Copied" / "Copy failed" feedback. **It contains no `textarea`, `input`,
  `select` or `contenteditable` element**, so it is safe on pages that must not
  accept input; `CodeView`, which overlays a textarea even when `readOnly`, is
  unchanged. Props: `code`, `language`, `copyable` (default `true`), `title`
  header, `showLineNumbers`, `wrap`, `copyLabels`, `onCopyCode`, plus every
  `<div>` attribute. A missing Clipboard API (insecure context, server) reports
  failure instead of throwing. Same light/dark palette as `CodeView`; server-
  renders with no `window`, `document` or `navigator`. **Only HTML is
  highlighted**: it is the one grammar `fancy-file-commons` ships, so shell,
  JSON, env, PHP, TypeScript and Python render as plain text for now. Handles:
  `data-react-fancy-code-block`, `-copy` with `data-copy-state`, `-title`,
  `-line`. Subpath: `@particle-academy/react-fancy/code-block`.

### Fixed

- **`CodeView` no longer throws where `window.matchMedia` is missing** (jsdom,
  so any consumer's component tests). It now falls back to the `.dark` class
  signal alone. Nothing for you to do.

## [6.3.0] - 2026-11-01

### Added

- **`Stepper`: ordered steps with states (requested by Prism).** An `<ol>` of
  steps, each with a title, optional description and rich content, in one of
  `upcoming` / `current` / `complete` / `error`. Data-driven through a JSON-
  friendly `steps` array, or compound with `Stepper.Step` (read as data, so both
  forms render identically). Controlled (`current` + `onChange`) or
  uncontrolled (`defaultCurrent`); a step's own `state` overrides the derived
  one, which is how `error` is shown. **Pure content by default: no button,
  input or form element at all.** `clickable` opts in to step buttons, with
  arrow-key / Home / End focus movement. `aria-current="step"` on the current
  step; each state is in visually hidden text and in the indicator's glyph,
  never colour alone; `stateLabels` translates the words. Vertical by default,
  `orientation="horizontal"` for short content; `showContent="current"` shows
  only the current step's body. Server-renders without DOM globals. Handles:
  `data-react-fancy-stepper`, `data-react-fancy-stepper-step` with `data-state`,
  `data-index` and `data-step-id`. Subpath: `@particle-academy/react-fancy/stepper`.

### Changed

- **`BreadcrumbsItemProps` now accepts the element's HTML attributes.**
  `Breadcrumbs.Item` always forwarded `title`, `id`, `aria-*`, `style` and
  handlers to the element it renders, but the type listed its keys by hand and
  rejected them, so a consumer titling a truncated crumb had to cast. It now
  extends `HTMLAttributes<HTMLElement>` (the attributes valid on every element a
  crumb can be: `<a>`, the `as` component, `<button>`, `<span>`), with
  `onClick` kept at its existing `() => void` signature. The collapsed (below
  `md`) dropdown now carries a crumb's `title` onto its menu entry; other
  attributes stay on the trail, because both trails are in the DOM at once and
  an `id` or `data-*` handle would be duplicated. **No action needed:** this
  only adds accepted props, and every existing usage type-checks unchanged.

## [6.2.0] - 2026-11-01

### Added

- **`Sidebar.Item` `dotTooltip`: the dot's words for sighted users.**
  `dotLabel` reached screen readers only, and the item sets its own collapsed
  `title`, so a consumer could not show those words. `dotTooltip` shows
  `dotLabel` in a Fancy `Tooltip` to the right of the item on hover and
  keyboard focus. It reuses `dotLabel` rather than taking separate text, so the
  two audiences cannot be told different things. On a collapsed item it
  replaces the native `title` (one bubble, not two) and shows the label above
  the words. The bubble is `aria-hidden` and not wired as a description, since
  the words are already in the accessible name. Inert without `dot` and
  `dotLabel`. Handle: `data-react-fancy-sidebar-tooltip`.
- **`Sidebar.Item` `badgeLabel`: words for the badge.** A bare count ("2")
  means nothing on its own to a screen reader. With `badgeLabel="2 agents"` the
  visible badge gets `aria-hidden` and the label is added to the item's
  accessible name as visually hidden text after a comma: "tynn, 2 agents". It
  works expanded and on a collapsed rail with `collapsedBadge`, and composes
  with `dotLabel` ("tynn needs you, 2 agents"). It is ignored while the badge is
  not rendered. Handle: `data-react-fancy-sidebar-badge-label`.

### Fixed

- **`Sidebar.Item`: an expanded item's label and badge ran together in the
  accessible name ("tynn2").** A visually hidden space now separates them
  ("tynn 2"). This adds one `<span class="sr-only"> </span>` before the badge
  of an expanded item that has a `badge`; nothing changes visually, and items
  without a badge render byte-identical markup. No consumer action needed,
  unless you snapshot Sidebar markup, in which case expect that one element.

## [6.1.1] - 2026-11-01

### Fixed

- **`Breadcrumbs`: the collapsed (below `md`) dropdown dropped `onClick`
  crumbs.** It rebuilt each item from `href` alone, so a crumb that navigates
  by callback, which `Breadcrumbs.Item` supports, became a dead `<span>` on a
  narrow window. It is now a `<button type="button">` that calls the handler and
  closes the menu. A crumb with `as` now renders through that component in the
  dropdown too (it was a plain `<a>`, or nothing clickable without `href`), and
  a link crumb's `onClick` now fires there as it does on the desktop trail. The
  active crumb stays inert. No consumer action needed.
- **`MultiSwitch`: the thumb did not follow the selected option's size.** It was
  measured only when the selection changed, so a selected label that changed
  width ("Changed 4" to "Changed 12") left the thumb at its old width. The
  selected option and the container are now watched with a `ResizeObserver`
  and the thumb re-measures. Where `ResizeObserver` does not exist (SSR, older
  jsdom) it measures on selection only, as before. No consumer action needed.
- **`Tabs`: no tab was keyboard-reachable when the controlled value matched
  none.** `Tabs.Tab` set `tabIndex` to 0 only on the active tab, so an
  `activeTab` naming no tab (a route showing a view with no tab) left every tab
  at -1. The first enabled tab in the tablist now takes the tab stop in that
  case; when a tab is active it alone holds the stop, as before. `Tabs.Tab` now
  also forwards a caller's `ref` alongside its own. No consumer action needed.

## [6.1.0] - 2026-11-01

### Added

- **`Sidebar.Item` `dot` / `dotLabel`: attention marks that survive
  collapsing.** A collapsed (`icons`) rail rendered only the icon, so it had no
  way to show unread, warning or "needs you". `dot` is a small indicator at the
  icon's corner (at the letters' corner on a lettered rail, at the item's
  corner with no icon), shown expanded AND collapsed. `dot` takes `true` (red)
  or any Badge colour. `dotLabel` ("3 unread") is visually hidden text added to
  the item's accessible name, since a coloured dot alone says nothing to a
  screen reader. On a collapsed item a visually hidden copy of the label keeps
  the item named by its label rather than by the dot label. Handles:
  `data-react-fancy-sidebar-dot` (`data-color`, `data-position`),
  `data-react-fancy-sidebar-dot-label`. New type: `SidebarDotColor`.
- **`Sidebar.Item` `collapsedBadge`.** Opts `badge` into the collapsed rail, as
  an overlay at the icon's corner (`data-react-fancy-sidebar-badge`). Opt-in
  rather than default: collapsed rails have never shown badges, and a wide one
  ("Beta") over a 20px icon is not a change to make for every consumer. With a
  `dot` as well, the dot moves to the bottom corner.
- **`Sidebar` `navLabel`.** Wraps the children in `<nav aria-label>` inside the
  `<aside>`, so the items form a navigation landmark. The `<nav>`
  (`data-react-fancy-sidebar-nav`) takes over the column layout and fills the
  rail.
- **`Sidebar` `keyboardNav`.** ArrowUp / ArrowDown / Home / End between items
  with a roving tabindex: the rail is one tab stop (the active item, else the
  first enabled one). Skips disabled items and the items of a closed submenu,
  includes submenu triggers (which then get `aria-expanded`), never intercepts
  keys in an input, textarea, select or contenteditable, and leaves
  `Sidebar.Toggle` its own tab stop. Opt-in because a roving tabindex changes
  Tab order.

All four are opt-in: a Sidebar that passes none of them renders byte-identical
markup to 6.0.0 (pinned by a snapshot written by 6.0.0). **No consumer action
needed.**

### Fixed

- **`Button` no longer keeps a focus ring after a mouse click.** The ring was
  on `:focus`, which a click also triggers, and it had no colour, so it fell
  back to `currentColor`: a highlighted row showed a thick near-black outline
  after every click. It is now on `:focus-visible` (keyboard focus) and uses the
  focus token (`--fancy-focus`, blue-500; `--fancy-focus-dark`, blue-400 in
  dark mode), offset against the surface token so dark mode has no white gap.
  `Callout`'s dismiss button had the same `:focus` ring and gets the same
  change (its `currentColor` ring is kept: there it is the callout's own hue).
  A visual fix: **no consumer action needed.** If you overrode the ring with
  `focus:ring-*` classes in `className`, switch them to `focus-visible:ring-*`
  to keep the override.

## [6.0.0] - 2026-11-01

### Changed

- **BREAKING: `Button` defaults to `type="button"`.** A `<Button>` with no
  `type` used to render a bare `<button>`, and the HTML default for a bare
  `<button>` is `submit`. Every Button inside a `<form>` therefore submitted it
  on click, including a Cancel, a toolbar toggle, and the kit's own internal
  buttons (listed below). An explicit `type` still wins: `type="submit"`,
  `type="reset"` and `type="button"` render exactly as written.
  (`type={undefined}`, which a wrapper forwarding an optional prop passes, gets
  the default too.)

  **What a consumer must DO:** add `type="submit"` to every `<Button>` (or the
  deprecated `<Action>`) that is meant to submit a form. To find candidates,
  list the Buttons in every file that renders a form:

  ```bash
  grep -rlE '<(form|Form)\b' --include='*.tsx' --include='*.jsx' src resources/js \
    | xargs grep -nE '<(Button|Action)\b'
  ```

  Any hit without a `type` that is the form's Save / Submit / Send / Sign in is
  one to change. Also check Buttons that submit a form from OUTSIDE it with the
  `form="<id>"` attribute (`grep -rnE '\bform="' --include='*.tsx' --include='*.jsx' .`):
  those need `type="submit"` as well. One more effect of the same cause: per the
  HTML spec, pressing Enter in a field submits through the form's first submit
  button, so a form with several fields whose only submit was an untyped Button
  also stops submitting on Enter. Adding `type="submit"` restores both.

  **What needs no action:**
  - Buttons outside any `<form>` (the large majority). `button` and `submit`
    behave identically there.
  - Buttons that already pass a `type`.
  - Anchor-mode Buttons (`href`, not disabled): they render an `<a>`, which has
    no submit behaviour, and still get no `type` attribute. A disabled Button
    with an `href` falls back to a `<button>` and gets the default like any
    other.
  - Forms submitted from code (`form.requestSubmit()`, a fetch in `onClick`).

  **Internal components whose effective button type changed** (`submit` to
  `button`; none of them was meant to submit a host's form, and each one now
  stops doing so):
  - **`PromptInput`**: the attach button, the send button (both
    `sendButton="label"` and `"icon"`), and the attachment chip's remove button
    (a native `<button>` with no type; fixed directly). Sending still calls
    `onSubmit` exactly as before. **If you wrapped `PromptInput` in your own
    `<form>` and relied on clicking send to ALSO submit that form natively**
    (for its `name` / `pasteFilesName` fields), call `form.requestSubmit()` from
    your `onSubmit`. ⌘/Ctrl+Enter never submitted the enclosing form, so until
    now the click did and the keyboard did not.
  - **`JsonEditor`**: the pending-strip accept / reject, the add (`+`) button,
    and every row button: expand toggle, add, move up / move down, remove,
    pending accept / reject, and the add form's Add / Cancel.
  - **`MagicWand`**: every action in the floating / pill toolbar.
  - **`ReasonTag`**: the "ask follow-up" button in its popover.

  Already explicit, so unchanged: `ChatThread` (load earlier, jump to latest),
  `ChatMessage` proposal accept / reject, and the `ContentRenderer` copy button.
  Components that render their own native `<button>` (Dropdown triggers, Modal
  close, Tabs, Accordion, Pagination, Calendar navigation, ColorPicker,
  Sidebar, FullScreen toggle and the rest) do not go through `Button` and
  already set `type="button"`; nothing about them changed. The one exception
  was the `PromptInput` attachment chip above.

  Raised with the Change Council as a MAJOR change: **CC-fancy-0003**, approved
  by the owner on 2026-11-01 ("consumers need to adopt and adapt").
  **A `^5` range will not receive this release**, by design: npm will not cross
  a major on its own. Upgrading is a deliberate `npm install
  @particle-academy/react-fancy@^6`. Sibling packages that declare a peer range
  capped at `<6` must widen it before a consumer can install them alongside 6.

- `docs/Button.md` documents the `type` prop and its default, with a form
  example.
- The `PromptInput` markup snapshots (`tests/__snapshots__/prompt-input-draft.test.tsx.snap`)
  gained `type="button"` on the attach and send buttons, and nothing else.

## [5.72.0] - 2026-11-01

### Added

- **`blob:` hrefs are accepted** (reported by Genie). A `URL.createObjectURL`
  URL for an in-memory file was refused by `sanitizeHref` without a word, so
  `<Button href="blob:...">` rendered a plain `<button>` and the link was
  dead. `blob:` is accepted in the form a browser mints it,
  `blob:<origin>/<id>` with an `http(s)://`, `null` or `file://` origin;
  `blob:javascript:...`, `blob:data:...` and other wrappers stay refused. The
  allow-list is shared, so this reaches every caller of it:
  - `Button` (`href`, anchor mode)
  - `ChatThread` / `ChatMessage` attachment links (`attachment.url`)
  - `ContentRenderer` extension-tag attributes (`href`, `src`, `action`,
    `formaction`, `xlink:href`)
  - `sanitizeHtml` in its default (blocklist) mode, and so `ContentRenderer`,
    `Editor` and `renderMarkdown` without `sanitize` options. Allowlist mode
    (`sanitizeHtml(html, options)`) is unchanged: it keeps only the schemes
    you list.
  - the exported `sanitizeHref` itself
- **A development warning when a component drops an href.** `Button` and
  `ChatMessage` now `console.warn` once per distinct href when a non-empty
  href is refused, naming the component and the scheme and showing only a
  short prefix of the URL. Nothing is logged in production
  (`NODE_ENV === "production"`), for an empty or missing href, or when
  sanitising content (markdown, HTML, extension tags), where refusing hostile
  markup is the job rather than a mistake.

### Security

- **`data:` remains refused, by decision**, for every media type and with or
  without `download`: a navigable `data:text/html` is the risky case. Now
  pinned by tests, together with `javascript:`, `vbscript:`, `file:` and the
  obfuscated spellings (leading control characters, mixed case, whitespace
  inside the scheme, entity and percent-encoded colons).

**Consumer action: none.** An href that was silently dropped now works if it
is `blob:`, and otherwise warns in development.

## [5.71.3] - 2026-11-01

### Fixed

- **`Button` shows a pointer cursor when enabled.** Tailwind v4's preflight
  sets `cursor: default` on `<button>`, and Button added no cursor of its own,
  so every enabled Button showed the arrow (reported by Genie). Button now
  carries `cursor-pointer`; `disabled:cursor-not-allowed` is unchanged, so a
  disabled or `loading` Button still shows not-allowed. A cursor class in
  `className` (e.g. `cursor-wait`) still wins via twMerge. Anchor mode gets the
  same class, matching what the `<a>` already did.
- **`Button` sets `aria-busy="true"` while `loading`**, on both the `<button>`
  and anchor (`href`) modes. The attribute is omitted entirely when not loading
  (never `aria-busy="false"`), and an `aria-busy` you pass yourself still wins.

**Consumer action: none.** If you added your own
`[data-react-fancy-button] { cursor: pointer }` rule to work around the arrow,
you can remove it.

## [5.71.2] - 2026-10-30

### Fixed

- **`VirtualList` performance: following the tail no longer reads `scrollTop`
  in every commit** (genie#1340 follow-up). With 5.71.1 measuring each row
  once, the follow-tail layout effect became the first layout read after each
  commit, so its `vp.scrollTop` read paid the forced synchronous layout the
  measuring loop used to absorb. Genie profiled it in its real window (11
  agents streaming, a list following the tail, two 120 s windows): the
  measuring effect fell to 292 / 791 ms, and the follow-tail line rose to
  1,521 / 1,826 ms per 120 s, against about 10 ms on 5.70.0. The effect now
  compares against the position the list already tracks (the last `scroll`
  event, plus every scroll it sets itself, including `scrollToId`), so it only
  writes `scrollTop` when the bottom actually moved (rows, row heights or the
  viewport changed) or someone scrolled, and never reads it. In a real browser
  (Chromium, tail-following, 60 appends) `scrollTop` reads inside a commit
  went from 3 per append to 0, and a re-render that moves nothing went from
  1 read to 0; the one read per append left is in the `scroll` handler, which
  is where the position comes from. Follow, stop-on-scroll-away, resume at the
  bottom, deep links, mount, empty-to-filled and viewport resize behave as
  before. Without a ResizeObserver (old runtimes, jsdom) the effect still
  reads `scrollTop`, as that path already pays for a layout every render.
  **Consumer action: none.** No prop, type, data attribute or behaviour
  changed.

## [5.71.1] - 2026-10-30

### Fixed

- **`VirtualList` performance: a row is measured once, not on every render**
  (genie#1340). The measuring layout effect ran on every render and called
  `getBoundingClientRect()` on every visible row and re-`observe`d each one
  with the ResizeObserver, and every one of those reads forces a synchronous
  layout after the commit. Genie measured it with 11 agents streaming: 27.8
  measure passes/s, 472 row measurements/s, about 3 to 5 s of renderer self
  time per 120 s, which showed up as typing lag. Now a row is measured only
  when its element first appears and its height is not yet known; after that
  the ResizeObserver reports size changes from the entry (`borderBoxSize`,
  falling back to `contentRect`), with no forced layout. Each row element is
  observed once and unobserved when it leaves the window or the list unmounts,
  and the viewport's own height also arrives through the observer. Result: an
  append costs one measurement instead of one per visible row, and a render
  where nothing changed costs none. In a real browser (Chromium, 16 visible
  rows, tail-following) row measurements per append went from 52.4 to 1.
  Without a ResizeObserver (old runtimes, jsdom) the list keeps the previous
  behaviour of re-measuring every visible row on every render, since nothing
  else would notice a reflow. **Consumer action: none.** No prop, type, data
  attribute or behaviour changed.

## [5.71.0] - 2026-10-27

### Added

- **`ChatThread` and `ChatMessage`**: a controlled message list for agent and
  support conversations, built for charlotte-ui's side panel and
  fancy-support's admin chat and ticket thread. Messages are JSON
  (`ChatMessageData`: `id`, `role`, `author`, markdown `content`, `createdAt`,
  `status`, `visibility`, `attachments`, `proposal`, `meta`). Content renders
  through `ContentRenderer`, always sanitised (there is no `unsafe` prop), and a
  `streaming` message uses its `streaming` / `"progressive"` mode and is
  `aria-busy`. The log follows new messages only while the reader is at the
  bottom; a reader who scrolled up stays put and gets an "N new messages" jump
  control, and prepended history keeps their place. Only the log's own
  `scrollTop` is set and focus uses `preventScroll`, so nothing outside the log
  scrolls. `visibility: "internal"` is labelled and styled, never filtered: the
  host passes only what the viewer may see. A message with a `proposal` is an
  approval card (`data-chat-proposal`) with accept / reject callbacks; it never
  acts on its own, and a returned Promise disables both decisions until it
  settles. Also: `onLoadEarlier`, day separators, consecutive grouping, a
  per-message actions slot, a composer slot (for `Composer` / `PromptInput`;
  no new input), `onActivity` for every interaction, `role="log"` with polite
  updates, and a `ref` handle with `scrollToLatest` / `scrollToMessage`. New
  subpath `@particle-academy/react-fancy/chat-thread`. Nothing to do on upgrade.

## [5.70.1] - 2026-10-27

### Fixed

- **An acknowledged send no longer clears a newer draft that happens to read
  the same** (`Composer`, `PromptInput`, from 5.70.0). When an async `onSubmit`
  resolved, the draft was cleared if its text and the ids of its pills and
  attachments still matched what was sent. A newer draft that compared equal was
  therefore thrown away: an edit typed and then deleted during the send, a host
  `setDraft` that restored the same draft, or a pill's text or an attachment
  changed under the same id. The clear is now tied to the draft revision that
  was sent. Anything that changes the draft after the send (the person, the
  host's `setDraft`, a controlled `draft` / `value` / `heldPastes` /
  `heldImages` that now says something different) makes it newer, and a newer
  draft is kept whole. A `ref` arriving from `persistAttachment` mid-send is not
  a change, so it does not block the clear. A controlled host that echoes a
  copy of each draft is still cleared, because an echo that says the same thing
  is not a new revision. Nothing to do on upgrade.
- **Only the newest send can acknowledge.** Both components refuse a second
  send while one is pending, and nothing turns that off. If two ever overlapped,
  the older one settling would have cleared the draft and ended the newer one's
  `submitting` state. It is now ignored, except that its failure still reaches
  `onSubmitError`.

## [5.70.0] - 2026-10-27

### Added

- **Acknowledged send for `Composer` and `PromptInput`.** `onSubmit` may now
  return `Promise<void | { ok: false; error?: string }>` (exported as
  `SubmitResult` / `SubmitRejection`). While the Promise is pending, the text,
  held pastes, pills and attachments all stay, the send button is disabled and
  `aria-busy`, and a second send is refused. The text stays editable. If it
  resolves, the draft clears as before. If the person edited it in flight,
  their newer draft is kept. If it rejects or resolves `{ ok: false }`,
  everything is kept, the new `onSubmitError(error)` is called and a visually
  hidden `role="alert"` announces it. The root carries
  `data-submit-state="submitting" | "error"` while not idle. **A void
  `onSubmit` behaves exactly as before; nothing to do on upgrade.** One
  behaviour does move: an `onSubmit` that ALREADY returned a Promise (an
  `async` handler) used to clear at once. It now clears when the Promise
  resolves and keeps the draft if it rejects. If you relied on the instant
  clear, return nothing (`onSubmit={(t) => { void send(t); }}`).
- **`sendDisabled`** on both: disables the send while the text stays editable
  (for example, while an agent is still answering).
- **`PromptInput` `disabled`**, matching `Composer`'s: disables the text, the
  inline editor, attaching, dropping and the send.
- **`name` and `inputId`** on both, for the text field. `name` sits on the
  textarea, or with inline pills on a hidden input carrying the expanded text.
  `inputId` is the field's `id` in either mode. `PromptInput`'s `id` still
  names the root.
- **Stable handles**: `data-react-fancy-composer-send`,
  `data-react-fancy-composer-textarea`,
  `data-react-fancy-prompt-input-textarea`, and
  `data-react-fancy-composer-error` / `data-react-fancy-prompt-input-error`.
  `PromptInput`'s default textarea markup gains its one new attribute. The
  inline editor keeps `data-react-fancy-composer-input`. It was not reused on
  the textareas, because hosts already test for it to mean "the contenteditable
  is on".

### Fixed

- **Confirming an IME composition with Enter no longer sends, adds or picks.**
  A Japanese, Chinese or Korean typist presses Enter to accept a candidate, and
  these fields treated it as their commit key: `Composer` (textarea, and the
  inline editor on Safari), `PromptInput` (⌘/Ctrl+Enter send and the `/` / `@`
  picker), `Pillbox`, `Command`, `Autocomplete`, `Select` (search and
  create), `InputTag`, `FileBrowser`'s new-folder and path inputs, and
  `JsonEditor`'s commit-on-blur value and key fields. They now ignore an Enter
  with `isComposing`, or with `keyCode` 229. Safari sends that confirming
  keydown after `compositionend`, with `isComposing` already false. Nothing
  to do on upgrade.

## [5.69.0] - 2026-10-27

### Fixed

- **`PromptInput`'s `focus()` and `setDraft(draft, { focus: true })` no longer
  scroll the page** (genie#1290). They called the element's `focus()` with no
  options, so the browser scrolled every scrollable ancestor, up to the
  document, to reveal the composer. In Genie's Electron window that scrolled the
  whole window. Both now pass `{ preventScroll: true }`. To get the old
  behaviour, pass `{ preventScroll: false }` to `focus()` or `setDraft`. The new
  `PromptFocusOptions` type is exported. Focus that follows the person's own
  keypress (choosing from the `/` or `@` picker) is unchanged.
  `InlinePasteEditorHandle.focus()` now accepts optional `FocusOptions` and
  passes them through. With no argument it behaves as before.
- **`ContentRenderer`'s copy status region can no longer stretch the
  document** (genie#1290, from 5.67.0). The `aria-live` region relied on the
  host's Tailwind generating `sr-only`, and nothing around it was positioned.
  Inside an unpositioned scroll container it escaped the scroller's clip and
  extended the document. When the host's Tailwind never generated `sr-only`,
  it rendered as visible text. The region now carries the sr-only clip pattern
  inline. The root is `position: relative` while copy buttons are on, unless
  the host's `className` already sets a position. Each copy-block wrapper is
  `position: relative` inline as well. Nothing to do on upgrade.

## [5.68.0] - 2026-10-27

### Added

- **`Editor` forwards `copyButtons`, `clipboardWriter` and `onCopy` to the
  `ContentRenderer` its view mode renders through.** 5.67.0 turned copy buttons
  on in view mode but gave a host no way to route those copies (a sandboxed
  Electron window), observe them, or turn them off from `Editor`. Same types and
  same defaults as on `ContentRenderer`; with the props absent nothing changes.
  They have no effect in edit mode. Editor's docs now also document `mode`.
- **`ContentRenderer streaming="progressive"`: an open block shows as it
  fills.** `streaming={true}` still hides an open block until it closes. In the
  new mode:
  - an open tag of a registered extension whose opening tag is complete renders
    its component with the body so far (a `markdown` extension gets it as
    `content` and rendered, sanitised, as `children`);
  - an open code fence renders as a code block of what has arrived, with **no
    copy button until it closes** (hidden rather than disabled: half a block is
    never what a copy means). Finished blocks before it keep theirs;
  - a partial opening tag (`<result title="Do`), a partial closing tag, a fence
    marker still arriving and a fence opener line with no newline yet are still
    held back, so none of it flashes raw. Inside an open fence `<` is code;
  - it closes the open fence and open tags itself and renders normally, so the
    body is the one the final render shows once the real closes arrive.
  - The root carries `data-streaming-mode="progressive"` as well as
    `data-streaming="true"`.

  It is a value of `streaming` rather than a new prop because it is a way of
  streaming: a separate flag would add a combination that means nothing.
  `streaming` is now typed `boolean | "progressive"`. Code that passes a
  boolean is unaffected; code that READS the prop's type and assumes `boolean`
  needs to allow the string.

### Changed

- **Docs: `markdown` tags are lifted only at line start and only when closed,
  and that is now stated as deliberate.** The behaviour is unchanged.
  Progressive streaming does not relax either rule.

## [5.67.0] - 2026-10-27

### Added

- **`ContentRenderer`: copy buttons, markdown-body tags, streaming, and a
  clipboard writer** (genie#1263). Genie and MOIC render chat markup with this.
  Until now Genie split replies into blocks itself, because custom tags were
  only found after the markdown had become HTML.
  - **Copy buttons** on every code block and table. They are react-fancy
    `Button`s with `copy`/`check` icons and the handle
    `data-react-fancy-content-copy="code" | "table"`, plus `data-copy-state`.
    Code copies exactly what is between the fences: no language label and no
    added trailing newline. A table copies as TSV. Every copy is announced as
    `Copied` or `Copy failed` in a polite live region
    (`[data-react-fancy-content-renderer-live]`). Opt out with
    `copyButtons={false}`, or per kind with `copyButtons={{ table: false }}`.
    `onCopy` reports `{ kind, index, text, html, ok }`.
  - **`markdown: true` on a `RenderExtension`.** A tag that starts a line is
    lifted out of the markdown source before conversion. The component gets
    the raw markdown body as `content`, and the body rendered as `children`.
    The rendered body is sanitised, and it gets nested extensions and copy
    buttons. Same-name nesting is balanced. Tags inside code are left alone.
    Nesting stops at depth 8.
  - **`streaming`** holds back an unfinished trailing tag of a registered
    extension (`<res`, `<result title="x`, an opened tag with no close yet,
    `</res`) and an open code fence, so none of it flashes as raw text. A `<`
    that cannot become a registered tag still renders (`a < b`). When
    `streaming` turns off, everything renders. While streaming, the root
    carries `data-streaming="true"`.
  - **`clipboardWriter`** lets a host supply its own clipboard write, for a
    sandboxed Electron window where `navigator.clipboard` can fail silently.
    The default writes text/html plus text/plain through `ClipboardItem`. If
    that is missing or refused, it falls back to `writeText`. A writer fails if
    it throws, rejects, returns `false`, or has not settled after 5 s. A failure
    is never silent.
  - New types: `ContentCopyKind`, `ContentCopyEvent`, `ContentClipboardPayload`,
    `ContentClipboardWriter`. `RenderExtensionProps` gains an optional
    `children`.

### Changed

- **`ContentRenderer` (and `Editor`'s view mode, which renders through it) now
  shows copy buttons by default.** Each `<pre>` and `<table>` is wrapped in a
  `div[data-react-fancy-content-copy-block]`. A live-region `<span>` sits at
  the end of the root. Pass `copyButtons={false}` to get the old markup back.
  If you style or select `pre`/`table` by direct-child position, check it. If
  you do not, do nothing.
- **Attributes of a lifted `markdown` tag are cleaned before the component sees
  them.** `on*`, `srcdoc` and unsafe URLs are removed. This matches what the
  HTML sanitiser already did to tags matched in HTML, so nothing an existing
  extension received changes.

## [5.66.0] - 2026-10-27

### Added

- **`PromptInput`: text paste pills take an optional `label`** (genie#1280).
  A text pill (`{ kind: "text", id, text, label? }` in `PromptDraft`) shows its
  `label` in place of `Pasted text · N characters`. This mirrors the label image
  pills already have. It lets a host that inserts a pill itself, such as Genie
  sending a plan step into the chat, show which step it is.
  - The label is display only. The submitted value still expands the pill to
    the full `text`.
  - The accessible name becomes `Insert this pasted text: <label>, N characters`,
    so it still says the pill is pasted text.
  - The label is drawn as plain text, never HTML. Whitespace, control characters
    and U+FFFC are flattened to single spaces, and the label is capped at 80
    characters with `…`. If it is blank or not a string, the generic text is
    shown. A non-string `label` is dropped when a draft is read.
  - It round-trips through `getDraft` / `setDraft`, `defaultDraft`, a controlled
    `draft` and `onDraftChange`. `HeldPaste` (the `Composer` / `usePastePills`
    shape) gains the same optional `label`.
  - Additive. With no `label` the markup is unchanged, so you need do nothing.

## [5.65.0] - 2026-10-27

### Added

- **`PromptInput`: controlled state and draft save/restore** (genie#1261).
  Before this, nothing outside the composer could read or set what had been
  typed, so a host could not keep a draft across a restart. That also broke the
  component contract, which requires controlled state.
  - `value` / `defaultValue` / `onChange(text)` cover the simple case. With
    paste pills on, `value` carries a `pasteMarker(id)` for each pill, the same
    as `Composer`'s `value`.
  - `draft` / `defaultDraft` / `onDraftChange(draft)` cover the whole draft.
    A `PromptDraft` is plain JSON:
    `{ v: 1, text, pills: [{ kind: "text", id, text } | { kind: "image", id, label, file }], attachments: [{ id, name, type, bytes, ref? }] }`.
  - A `ref` now resolves to a `PromptInputHandle`: `getDraft()`,
    `setDraft(draft, { focus?: false })` and `focus()`.
  - **Restoring a draft never moves focus or a caret** (genie#1235). This holds
    when nothing is focused and when another input is. Pass `{ focus: true }`
    to focus the composer.
  - `setDraft` does **not** call `onChange` / `onDraftChange`. The host set the
    draft and already has it, and firing the callbacks would make a restore
    look like typing (a dirty flag, a typing indicator, a save over what was
    just loaded). This is the same as assigning `input.value` in the DOM.
  - The file bytes are not in the draft. `persistAttachment(file, entry)`
    stores each attached or pasted file wherever the host chooses and returns
    a handle, which becomes the entry's `ref`. It can be sync or async.
    `restoreAttachment(entry)` gets the File back on restore. To keep the bytes
    inline, use the new `promptFileToDataUrl` / `promptDataUrlToFile` helpers.
    A restored entry with no File still shows its chip or pill, and reaches
    `onSubmit` with its `ref` and `file: undefined`.
  - `PromptAttachment` gains an optional `ref`. Each attachment chip gets a
    stable `data-react-fancy-prompt-input-attachment="<id>"` handle.
  - A draft whose `v` is unknown is refused with a console warning rather than
    guessed at. Pills restored into a composer with no pills turned on are
    expanded in place, and image pills become attachments, so no raw markers
    show.

  **What you must do: nothing, unless you opt in.** Existing usage renders the
  same markup as 5.64.1, checked against a snapshot written by 5.64.1 itself.
  Two edge cases. `ref`, `onChange` and `defaultValue` used to fall through
  `...rest` to the root `<div>`, but none of them was in the props type, so a
  TypeScript consumer could not have passed them. If you passed one anyway
  (an untyped `onChange` that listened for DOM change events bubbling to the
  root), it now means the new prop.

## [5.64.1] - 2026-10-27

### Fixed

- **`Dropdown`: the menu can be driven from the keyboard again.** Its
  arrow-key listener was attached in an effect keyed on `open` that returned
  early while the menu element was still null (the menu mounts a render later,
  behind `useAnimation`, and `Portal` takes one more), and nothing in its
  dependencies changed once the element appeared, so it never re-ran.
  ArrowDown did nothing and no item of any Dropdown was reachable by keyboard.
  Found building the showcase's Features menu. Keys are now handled on the menu
  element itself, and the element is tracked as state, so the timing cannot
  recur. The menu now follows the WAI-ARIA menu button pattern:
  - On the trigger, Enter, Space or ArrowDown opens the menu on its first
    enabled item and ArrowUp on its last. A non-button trigger (an avatar
    `span` with `tabIndex`) opens on Enter / Space too.
  - In the menu, ArrowDown / ArrowUp move and wrap, Home / End jump, a typed
    character jumps to the next item starting with it, and disabled items are
    skipped.
  - Escape closes the menu (still through the `useEscapeKey` layer stack, so
    only the innermost layer closes) and returns focus to the trigger. Tab
    closes it and continues from the trigger's place in the tab order.
    Activating an item returns focus to the trigger unless its `onClick`
    moved focus somewhere else.

  Nothing to do as a consumer: the props are unchanged, and opening by mouse
  still leaves focus on the trigger. If you worked around this with your own
  arrow-key handler, you can delete it. `DropdownContextValue` gains
  `focusTrigger`, plus two `@internal` refs.

## [5.64.0] - 2026-10-26

### Added

- **`ReorderableGrid`: cells reordered in place, row-major, by pointer or
  keyboard.** Requested by MOIC for a field-order designer. A deal's details
  are a 2-to-4-column grid of label/value cells, and the designer has to look
  like that grid. Until now it was faked with one `Kanban.Column`'s vertical
  list.
  - **Order is ids.** `value` / `defaultValue` are `string[]`, and `onReorder`
    gets the full new order once per committed move. It is never called for
    the live preview, a cancel or a drop back in place. The order is
    reconciled with `items`: unknown ids are ignored and new items are
    appended, so a stale saved order never hides a cell.
  - **Pointer:** a 4px threshold keeps clicks working. The other cells shift
    live and wrap across rows. Pointer capture is on the root. A release
    outside the grid cancels. Drag handles via `data-reorderable-handle` or
    `state.handleProps`. The nearest scroll container auto-scrolls near its
    edge.
  - **Keyboard:** one tab stop. Space or Enter picks up and drops, arrows move
    in 2-D, and Escape cancels through the `useEscapeKey` layer stack, so
    inside a Modal the pick-up cancels before the Modal closes. An
    `aria-live` region announces each step ("Moved to position 3 of 8, row 1
    column 3"). Every message can be overridden through `labels`.
  - **`locked: true`** pins a cell at its absolute index. Other cells flow
    around it, and nothing can be dropped on it.
  - **`moveItem(ids, from, to, { locked })`** is exported: the same rule with no
    DOM, for agent bridges.
  - Subpath `@particle-academy/react-fancy/reorderable-grid`. Docs:
    `docs/ReorderableGrid.md`. New component only; nothing existing changed.

## [5.63.0] - 2026-10-26

### Added

- **`Editor.Toolbar toolbarExtra` — a host slot inside the default toolbar.**
  Requested by MOIC. With `<Editor.Toolbar showFullScreenToggle />` a host had
  nowhere to put its own Save / Cancel: passing `children` replaces the whole
  default toolbar, so in full screen the host's Save was unreachable until
  Escape. `toolbarExtra` renders at the toolbar's trailing end, after the
  Source toggle and before the full-screen toggle, which keeps the trailing
  edge. Same name and placement as fancy-sheets' `SheetWorkbook toolbarExtra`.
  It lives inside the editor surface, so it stays visible and clickable in
  full screen. The slot is wrapped in `[data-react-fancy-editor-toolbar-extra]`.
  It is ignored when `children` are supplied, like the other default-toolbar
  props. Unused (or `null` / `false`), the toolbar renders byte-identically to
  before; nothing to do for existing consumers. Escape and focus behaviour are
  unchanged.

### Fixed

- **`Kanban.Column` no longer shrinks in a narrow board.** Columns had `w-72`
  but the flex default `flex-shrink: 1`, so inside the board's
  `overflow-x-auto` row they were squeezed (to about 130px in a 400px
  container) instead of the board scrolling. Columns now default to
  `shrink-0`. It is a default merged under `className`, so `w-60` or `shrink`
  passed by a consumer still wins. If you were passing `shrink-0` yourself to
  work around this, you can drop it. `unstyled` columns are unchanged.

## [5.62.0] - 2026-10-26

### Fixed

- **Escape closes the innermost open layer, and only that one.** Found in
  DeckEditor on 5.61.1. In full screen, open the toolbar's Shape menu and
  press Escape: full screen exited and the menu stayed open. The surface's key
  handler ran before the menu's `document` listener, so the menu had not
  claimed the key yet when the surface checked. The same race closed a Modal
  along with a Dropdown opened inside it. Now every
  `useEscapeKey(handler, open)` call registers a layer, and one document
  listener hands each Escape to the innermost layer. The innermost layer is
  the most recently opened one. Layers inside a full-screen surface count as
  inside it whatever order they opened in. The surface yields while any of
  them is open. Covered by tests for Dropdown, listbox Select, Popover,
  Tooltip, a Modal opened inside the surface, and a Dropdown inside a Modal.
  Measured in Chromium, DeckEditor in full screen inside `transform:
  translateX(0)` with the Shape menu open:
  - 5.61.1: Escape #1 exits full screen and leaves the menu open.
  - Now: Escape #1 closes the menu only, with full screen still on and focus
    on the Shape trigger. Escape #2 exits.
- **`Tooltip` dismisses on Escape** (WCAG 1.4.13), as the innermost layer.
- **`FullScreen.Toggle` sets its own text colour**: the kit's icon-button
  tokens (`--fancy-text-muted` / `--fancy-text-soft`, light and dark). It
  inherited before, so on a dark toolbar with a dark page text colour it was
  black on black. Plain utilities, so a consumer `text-*` class replaces it.

### Added

- `useEscapeLayer(handler, enabled, scope?)` and `EscapeLayerContext`, for
  surfaces in sibling packages that other layers open inside.
  `useFullScreen()` also returns `escapeScope`, which `FullScreenProvider`
  provides.

  **What to do.** For most apps, nothing. If you used `useEscapeKey` for
  something that should run on every Escape regardless of open layers (a
  page-level "clear selection", for example), it now runs only while no layer
  is open above it. That is usually what you want. If it is not, use your own
  `keydown` listener. A full-screen surface built on `useFullScreen()` should
  render `FullScreenProvider`; without it, a menu opened inside still closes
  first only if it opened after the surface went full screen.

## [5.61.1] - 2026-10-26

### Fixed

- **A full-screen surface now covers the viewport even when an ancestor has a
  `transform`, `filter`, `perspective` or `contain: paint`.** Found while
  dogfooding 5.61.0 in the showcase. A `FullScreen` inside a `Tabs` panel came
  out as a 1248x95 box instead of the screen, because the panel's
  `fancy-fade-in` animation, run with `animation-fill-mode: both`, kept
  `transform: matrix(1, 0, 0, 1, 0, 0)` on the panel. That makes the panel the
  box `position: fixed` is measured against. Transform-centred dialogs, the
  usual way MOIC embeds editors, did the same. The overlay is now lifted into
  the browser's top layer with `popover="manual"` + `showPopover()`, whose
  containing block is always the viewport. It falls back to `position: fixed`
  where the popover API does not exist. Measured in Chromium:
  - Tabs panel: [300,359,1320,32] before, [0,0,1920,945] after.
  - `translateX(0)`, `blur(0)` and `contain: paint` parents: confined to their
    parent before, the viewport after.
  - An Editor in a `Modal`, inside a transformed wrapper: 622x2 before, the
    viewport after. A `Dropdown` opened from inside it is now visible.

  Details:
  - `manual`, so no light dismiss.
  - Escape, focus restore and scroll restore are unchanged.
  - `styles.css` resets the UA popover padding, border, background, colour and
    overflow in a zero-specificity rule in the `base` layer, so your own
    classes still win.
  - In `native` mode the browser's full screen is requested first, because
    Chromium refuses `requestFullscreen()` on an open popover. The popover is
    used only if that request is refused.
  - New handle `data-fullscreen-layer="top" | "fixed"` and `layer` on
    `useFullScreen()`'s result.

  **Nothing to do.** If you style the full-screen surface without importing
  `styles.css`, the UA popover padding and border show while it is active. Add
  your own padding, border and background classes, or import the stylesheet.
  Overlays rendered from outside the surface while it is active, such as an
  app-level toast, now sit under it.

## [5.61.0] - 2026-10-26

### Added

- **`Editor` can go full screen.** Requested by a consumer (MOIC) that embeds
  editors in panels and dialogs. Add `showFullScreenToggle` to the default
  toolbar (`<Editor.Toolbar showFullScreenToggle />`), or put
  `<Editor.FullScreenToggle />` in a custom one. The state is controlled like
  everything else on the Editor: `fullScreen` + `onFullScreenChange`, or
  `defaultFullScreen` uncontrolled, and `useEditor()` now exposes
  `fullScreen` / `setFullScreen` so an agent or a custom toolbar can drive it.
  While full screen the editor covers the viewport, the toolbar stays at the
  top, the content fills the rest (`<Editor.Content maxHeight>` is ignored), and
  the root carries `data-fullscreen="true"`. Escape leaves full screen; focus
  goes back to where it was and the page and any scrolled panel around the
  editor return to their positions. Inside a dialog, the first Escape leaves
  full screen and does not also close the dialog.
- **`FullScreen` / `useFullScreen`: one full-screen primitive for every
  surface** (new `./full-screen` subpath). `<FullScreen>` is a box with a
  `<FullScreen.Toggle />`; `useFullScreen()` is the same behaviour for a
  surface that owns its root, which is how Editor uses it and how DeckEditor
  and SheetWorkbook will. `mode="overlay"` (the default) makes the element
  `position: fixed` over the viewport in place, so it works inside iframes and
  dialogs and never remounts what is inside. `mode="native"` uses the browser
  Fullscreen API and falls back to the overlay if the browser refuses; leaving
  through the browser's own UI is reported through `onFullScreenChange(false)`.
  Body scroll is locked while active, with a reference count so two surfaces
  release in any order. Handles: `data-react-fancy-fullscreen`,
  `data-fullscreen`, `data-fullscreen-mode`, `data-react-fancy-fullscreen-toggle`.
- **`PortalContainerContext`.** A `<Portal>` with no `container` now renders
  into the nearest provided element, else `<body>` as before. Full-screen
  surfaces provide themselves while active, so menus, tooltips and dialogs
  opened inside stay visible (in the browser's full screen only the full-screen
  element is painted).

  **Nothing to do.** Nothing changes until you opt in: the toggle is off by
  default and `fullScreen` defaults to `false`. Portals outside a full-screen
  surface still render into `<body>`. One limit to know about: the overlay is
  `position: fixed`, so an ancestor with `transform`, `filter`, `perspective`
  or `contain: paint` confines it to that ancestor instead of the viewport.
  react-fancy's own `Modal` has none of these.

## [5.60.2] - 2026-10-26

### Fixed

- **`Editor` markdown output is now source-preserving: an edit in one place
  leaves the rest of the document byte-identical.** Requested by a consumer
  (MOIC) whose agents write markdown notes that people then edit by hand.
  When the Editor loads markdown (`outputFormat="markdown"`), it remembers the
  original text of every top-level block. On save, any block the person did
  not change is written back exactly as it was. Only the changed blocks are
  rebuilt. Concretely:
  - **Tables keep their structure.** Before, saving turned any table into
    loose text. An untouched table now comes back verbatim. Editing a cell
    rewrites only that row as a GFM row (`|` escaped) and keeps the original
    alignment row while the column count is unchanged. A table with no source,
    such as one pasted in, is written as a GFM table.
  - **The trailing newline is kept**, along with the exact blank lines between
    blocks, leading blank lines, link reference definitions and HTML comments.
  - **Original spellings survive on untouched blocks**: `*`/`+` bullets,
    `_em_`, `__strong__`, backslash escapes, setext headings, `1)` lists,
    closing `#`s, `***` rules and HTML blocks.
  - **Lists are kept item by item.** Adding or editing one item leaves the
    other items, and the blank lines between them, as they were. A new item
    uses the list's own marker (`*`, `+`, `-`, or the next number with the same
    `.`/`)`) and the separator used before it. Pressing Enter at the end of the
    last item of a partly-loose list now adds only that item. In 5.60.1 it put
    a blank line between every item and dropped the final newline.

  **Nothing to do:** upgrade, and saving stops rewriting text nobody touched.
  Inside an edited block the old serialiser still runs, so an edited paragraph
  can come back with `_em_` spelled as `*em*`. Documents with `\r\n` line
  endings, and HTML values, use the old serialiser for the whole document.
  An item inserted in the middle of an ordered list takes the next number
  after the one above it and later items keep theirs (`2)` twice), which
  renders correctly because markdown numbers from the first item.

## [5.60.1] - 2026-10-26

### Fixed

- **`Editor` with `outputFormat="markdown"` no longer rewrites parts of the
  document nobody touched.** Reported by a consumer (MOIC): pressing Enter at
  the end of the last item of a tight list and typing emitted a blank line
  after the FIRST item, turning the whole list loose in most renderers. The
  cause was wider than lists: markdown output was produced by rewriting the
  HTML string, so the newlines between tags became content — every tight list
  came back loose, nested and ordered lists were flattened to `-` items, and
  fenced code blocks lost their fences. The markdown is now serialised from
  the DOM, and a document opened in the Editor and edited in one place comes
  back byte-identical everywhere else. Loose lists stay loose; tight lists
  stay tight; nested lists, ordered lists (including their start number),
  fenced code blocks with their language, blockquotes, headings, emphasis and
  links round-trip. **Nothing to do:** upgrade and the emitted markdown stops
  drifting. Spellings markdown allows several ways are written in one form
  (`-` bullets, `*em*`, `**strong**`, `---` rules).

## [5.60.0] - 2026-10-23

### Added

- **`ResizablePanels`: two panels with an accessible, draggable separator.**
  Follows the W3C window-splitter pattern. Requested by a consumer (Maipa).
  **Nothing to do:** it is a new component; import it from the barrel or from
  `@particle-academy/react-fancy/resizable-panels`.
  - `value` is the primary (first) panel's size as a **percentage** (0-100),
    with `onValueChange`, or `defaultValue` (50) uncontrolled. Clamped to
    `min` (10) / `max` (90), which are themselves clamped to 0-100.
  - `onValueCommit` fires once per gesture (pointer release or cancel, key
    release) and only if the value changed, so a host can persist a per-user
    size without writing on every frame. The host owns persistence.
  - `orientation` names the panel layout: `"horizontal"` (side by side, a
    vertical separator moved with ArrowLeft / ArrowRight) or `"vertical"`
    (stacked, ArrowUp / ArrowDown). `step` (5), Shift + Arrow `largeStep` (20),
    Home / End to `min` / `max`.
  - The separator is `role="separator"` with `aria-valuenow/min/max`,
    `aria-orientation`, `aria-controls` (the primary panel), `aria-label`
    (`label` prop) and a tab stop with a `--fancy-focus` ring. Pointer and touch
    drags use pointer capture. `disabled` freezes it.
  - Handles: `data-react-fancy-resizable-panels` (with `data-orientation`,
    `data-dragging`, `data-disabled`), `-panel="first" | "second"`,
    `-separator`. New exported types `ResizablePanelsProps`,
    `ResizablePanelsOrientation`.

### Fixed

- **`FileUpload.Dropzone` is reachable by keyboard.** The zone was a clickable
  div around a hidden file input with no tab stop, role or key handler, so a
  keyboard or switch user could not open the file picker at all. Found by a
  consumer (Maipa) on 5.59.0. **Nothing to do:** the default zone looks the
  same, and `value` / `onChange`, `accept`, `multiple`, `maxFiles`, `maxSize`
  and drag-and-drop are unchanged.
  - The zone now holds a native `<button type="button">`
    (`data-react-fancy-file-upload-browse`); Tab reaches it and Enter / Space
    open the picker. On the default zone it wraps the icon and copy, so the
    visible text is its name; with custom `children` it is visually hidden and
    named "Browse files". While it has keyboard focus the zone draws a solid
    2px `--fancy-focus` ring at full opacity with a 2px offset (gap painted
    with `--fancy-surface`), so it meets WCAG 2.2's 3:1 for focus indicators
    in light and dark. Hover is unchanged.
  - New `browseLabel` prop on `FileUpload.Dropzone` overrides the button's
    accessible name.
  - `disabled` disables the button (not focusable, not activatable) and sets
    `aria-disabled="true"` on the zone. The zone also carries `data-disabled`
    and `data-drag-over`.
  - The hidden input has an `id` the button names in `aria-controls`, an
    `aria-label`, and `tabIndex={-1}`.
  - The default copy is now a `<span>` inside the button rather than a `<p>`;
    a stylesheet that targeted `[data-react-fancy-file-upload-dropzone] p`
    should target the span instead.

## [5.59.0] - 2026-10-23

### Added

- **`PdfViewer` shows a page that failed to load (page-image mode).** Until
  now a page whose image the server refused (a 422 incomplete render, a 413,
  a 404 for a revoked file) left the browser's broken-image icon in a white
  box. Found by a consumer serving real macOS PDFs. **Nothing to do:** a page
  that loads renders exactly as before.
  - A failed page shows "Page N couldn't be shown." and a **Retry** button, at
    the page's own size, as `role="alert"`. The page carries
    `data-state="error"`, the panel `data-react-fancy-pdf-viewer-page-error`,
    the button `data-react-fancy-pdf-viewer-page-retry`. The watermark still
    covers it.
  - Retry requests the SAME url again; it never adds a query string, so a
    signed URL stays valid. A new url for the page (a sharper zoom bucket)
    tries again by itself.
  - `onPageError(page, { scale, url })` reports each failure. An `<img>`
    cannot see the HTTP status, so 422 / 413 / 404 all arrive alike.
  - `renderPageError({ page, scale, url, retry })` replaces the default
    message, inside the same handle. New exported type `PdfPageErrorContext`.
  - Verified in Chrome in light, `.dark` and `[data-theme="dark"]` against a
    real 404.

### Fixed

- `TimeGrid`'s `windowColumns` doc comment said the hidden width was held by
  spacers. It is held by fixed full-grid column tracks; the comment now says
  so. Documentation only.

## [5.58.0] - 2026-10-22

### Added

- **`MultiSwitch` per-option colour.** An option in `list` can carry
  `color` (any kit `Color`, including `brand`). While that option is
  selected, the thumb and the switch's border take its colour, e.g. a green
  "Assign" against a red "Unassign". **Nothing to do for an existing switch:**
  without `color` the thumb is the same blue, the border the same token, and
  the thumb's class string is byte-identical to 5.57.0.
  - Light hues (`amber`, `yellow`, `lime`) get dark label text so the selected
    label stays readable; the rest get white, as before.
  - The thumb now carries `data-react-fancy-multi-switch-thumb` and, when
    coloured, `data-color`.
  - A caller's own border classes in `className` still win over the colour.
  - New exported type `MultiSwitchOption` (an `InputOption` plus `color`).
  - Verified in Chrome in light, `.dark` and `[data-theme="dark"]`.

## [5.57.0] - 2026-10-22

### Added

- **`TimeGrid` column windowing (typed grid).** `windowColumns` renders only
  the columns in view plus overscan. It is on by default above 500 columns,
  and `windowColumns` forces it on or off. **Nothing to do for an existing
  grid:** at 500 columns or fewer nothing changes unless you ask, and a
  boolean grid (no `cells`) is never windowed.
  - Stable handles and selection still cover every cell. Ids and the cells
    passed to `onSelectionChange` come from `cells`, not the DOM, so a
    selection across unrendered columns reports all of them.
  - Keyboard focus moved past the window, or a `selection` set from outside
    (a host, an agent through a bridge) that is out of view, scrolls it into
    view. Windowed cells carry `aria-colindex`.
  - The column tracks stay the full grid while scrolling. A jump is rendered
    before the next paint, so the viewport never flashes blank. On the server
    a windowed grid renders its frame with no cells.
  - Measured in Chrome (Playwright, CDP 4x CPU throttle, 240 columns, median
    of 7 page loads, 2026-10-22). Mount, 5.56.0 against 5.57.0 windowed:

    | container | 7 days | 14 days | 31 days |
    |---|---|---|---|
    | 800px | 182 → 119 ms | 329 → 209 ms | 624 → 370 ms |
    | 1280px | 139 → 131 ms | 286 → 263 ms | 632 → 524 ms |

    The gain depends on how much of the grid is off screen: at 1280px the
    window still holds 208 of 240 columns. 14 days in 1280px still misses a
    200 ms budget.

### Changed

- Typed `TimeGrid` cells render in memoised 16-column chunks, so a selection
  change re-renders only the chunks it touches. Unwindowed 31 days mounts in
  545 ms against 632 ms in 5.56.0 (1280px, same setup as above).

## [5.56.0] - 2026-10-21

### Added

- **`Calendar` per-day hooks and a controlled visible month.** All additive:
  **nothing to do** for an existing Calendar, which renders and behaves as
  before, plus new data attributes.
  - Every day cell carries a stable id, `data-react-fancy-calendar-day`,
    `YYYY-MM-DD` in local time by default (`dateId` replaces it). Leading and
    trailing days carry `data-outside-month`; the heading carries
    `data-react-fancy-calendar-month`.
  - `renderDay(ctx)` draws a day's content, `dayClassName(ctx)` adds classes
    to one day, `dayAriaLabel(ctx)` sets its accessible name. `ctx` is
    `{ date, id, selected, disabled, inRange, outsideMonth, today }`, exported
    as `CalendarDayContext`. A day shaded with `dayClassName` should get a
    `dayAriaLabel` too: colour alone does not reach a screen reader.
  - `visibleMonth` / `onVisibleMonthChange`: the shown month is controlled when
    `visibleMonth` is given (the chevrons propose, the host decides);
    uncontrolled it starts at today as before, and still reports each move.
    The callback gets the 1st of the month.
  - Opening a day on click is the existing `onChange` (single mode).
  - Verified in Chrome in light, `.dark` and `[data-theme="dark"]`.

The requester's wording was `month` / `onMonthChange`. The names here follow
the spec (`visibleMonth` / `onVisibleMonthChange`), because `value` is already
a date and a bare `month` reads as the selected one.

## [5.55.0] - 2026-10-21

### Added

- **`TimeGrid` typed cells and range selection.** Pass `cells` (with `states`)
  and the grid renders the host's own vocabulary instead of on/off. **Nothing
  to do for an existing grid:** without `cells` it is the same boolean grid,
  with the same DOM (byte-identical in Chrome against 5.54.2) and the same
  timings. `value` / `onChange` are now optional in the type because a typed
  grid does not use them.
  - `cells: TimeGridCell[][]`: each cell is `{ state, disabled?, reasons?,
    marks?, meta? }`. `meta` is handed back untouched in every callback.
  - `states: Record<id, { tone?, label?, className? }>`: the exclusive
    dimension (open / closed / booked …). `marks: Record<id, { tone?, icon?,
    label? }>`: non-exclusive overlays. The kit declares the shape; the host
    declares the vocabulary.
  - `selectionShape: "rectangle" | "linear"`. A rectangle is the same window
    across rows (09:00-17:00 Mon-Fri); a linear run goes in reading order and
    crosses row ends (23:54 Mon to 00:06 Tue). `selection` is a discriminated
    union, controlled or uncontrolled; `onSelectionChange(next, cells)` hands
    the cells in selection order; `onSelectionCommit` fires when a drag ends
    or Enter is pressed.
  - Selection is derived from anchor + current cell, so a fast drag no longer
    leaves gaps, and pointer capture keeps a drag tracking (clamped to the
    edge) after it leaves the grid.
  - `disabledRange: "clamp" | "refuse" | "span"` (default `clamp`) decides what
    a range crossing a disabled cell does, identically in both shapes.
    `onBlockedSelect(blocked)` reports clipped or refused cells with their
    `reasons`.
  - A disabled cell's `reasons` reach the `title`, the cell's
    `aria-description`, and a tooltip shown while the cell has keyboard focus.
  - Keyboard: the grid takes focus (`aria-activedescendant`), not every cell.
    Arrows move, Shift+arrows extend from the anchor, Space selects the
    focused cell, Enter commits, Escape clears. Header clicks select a whole
    row or column.
  - `onCellHover(cell, { r, c })` for a host-owned detail panel; `null, null`
    on leave. `aria-label` names the grid.
  - `cells` without `states` throws in development: an unknown vocabulary
    would otherwise render as one colour. An unknown state id warns once and
    renders neutral.
  - Colours: state and mark tones from the existing `TimeGridTone` set; the
    neutral fill, selection wash, focus outline, headers and tooltip read the
    `--fancy-*` tokens. Dark mode follows `.dark` and `[data-theme="dark"]`.
  - A mark's `icon` is a `ReactNode` (e.g. `<Icon name="lock" />`), not an
    icon name: resolving names would import every Lucide glyph into any bundle
    that uses TimeGrid (measured: 16k to 56k lines).
- **Measured (Chrome, 4x CPU throttle, 240 columns, median of 7):** typed grid
  mount 157 ms at 7 days, 260 ms at 14 days, 552 ms at 31 days; update
  44-75 ms. The 14-day mount is still over the 200 ms budget. Column windowing
  is the next release.

## [5.54.2] - 2026-10-21

### Fixed

- **The default `Button`'s fill follows the theme tokens.** (PR #37; pinned by
  `tests/button-default-tokens.test.tsx`, which fails on 5.54.1.) **Nothing to
  do:** with no tokens set, its computed colours are identical to 5.54.1 in
  light and dark, verified in a browser. Its text and
  border already read `--fancy-text-soft` and `--fancy-border`; its background
  and light hover were still raw `bg-white` / `dark:bg-zinc-800` /
  `hover:bg-zinc-50` / `hover:border-zinc-300`, so a host palette recoloured
  everything around a default button but the button itself. They now read
  `--fancy-surface` (light), `--fancy-surface-muted-dark` (dark),
  `--fancy-surface-hover` and `--fancy-border-strong`, each falling back to
  the colour it was. A host that sets no tokens renders exactly as before.
  - **Not yet tokenised:** the dark hover (`dark:hover:bg-zinc-700`). No role
    defaults to zinc-700 for a fill; `--fancy-surface-hover-dark` defaults to
    a translucent zinc-800, which on a zinc-800 button would all but erase the
    hover. A `control-hover` role (or a different default) is the owner's call.

## [5.54.1] - 2026-10-21

### Fixed

- **A `Button` narrower than its label now wraps the label inside itself.**
  The showcase's own "Constrained width" example (104px columns, captioned
  "multi-word labels stack left-aligned, icon stays put") had its labels
  spilling past the buttons and over each other: the label carried
  `whitespace-nowrap`, so text 92-116px wide had nowhere to go in a 54px slot.
  It now wraps, left-aligned, with the icon staying put beside it; words are
  never split. An unconstrained button is unchanged -- measured in Chrome, every
  width and height in the probe row is identical to 5.54.0.
  - **Want one line with an ellipsis instead?** `labelClassName="truncate"`.
    The label has `min-w-0` and no white-space class of its own, so `truncate`
    wins uncontested inside a button whose width you set (`w-full` in a narrow
    column, `w-24`, `max-w-[120px]`, ...).
  - **What to DO:** nothing, unless you relied on a squeezed button keeping its
    label on one line (a flex row narrower than its buttons, a "send →" label
    whose arrow is part of the text). 4.4.1 made that the default; it is now
    opt-in: add `labelClassName="whitespace-nowrap"` to that button, or
    `shrink-0` so the row cannot squeeze it.
- **`Switch` honours `labelHidden`.** It was ignored, so the label was always
  drawn. It is now visually hidden (`sr-only`) and still names the control, as
  on Input, Field, DatePicker and CheckboxGroup.
- **`aria-*` on a `Switch` now names the switch, not its wrapper.** Rest props
  were spread on the wrapping `<div>`, so `aria-label` / `aria-labelledby`
  labelled a div and left the `role="switch"` button unnamed. The split: every
  `aria-*` prop goes on the button; everything else -- `className`, `style`,
  `data-*`, event handlers -- stays on the wrapper exactly as before. (In
  `mode="view"`, where there is no button, `aria-*` stays on the wrapper.)
- **`Switch`'s unchecked track reads the `border` token** (`--fancy-border` /
  `--fancy-border-dark`) instead of hard-coded zinc. Set nothing and nothing
  changes: the fallbacks are today's `zinc-200` / `zinc-600` (the dark one is
  one step lighter than the role's `zinc-700` default, so a track still reads
  against a dark surface; listed as a deliberate exception in the token test).
- **A `MultiSwitch` directly inside a `Tooltip` lost its selected thumb.**
  Two halves, both fixed. `Tooltip` cloned its child with its own `ref` and
  `onMouseEnter` / `onMouseLeave` / `onFocus` / `onBlur`, REPLACING the child's;
  they are now composed, so a child's own ref and handlers keep working. And in
  React 19 a ref reaches a function component as a plain prop, so the
  Tooltip's ref arrived in `MultiSwitch`'s rest props and replaced the ref its
  thumb is measured from; `MultiSwitch` now feeds both. A `ref` you put on a
  `MultiSwitch` yourself reaches its radiogroup too. If you wrapped the switch
  in a `<span>` to work around this, the wrapper can go.
  - The same report said the switch also lost its `className`. It does not:
    the class is in the DOM and paints in light mode, directly inside a Tooltip
    or not. In DARK mode a bare `border-green-500` loses to the component's own
    `dark:border-*`, with or without a Tooltip -- add `dark:border-green-500`.

### Changed

- Docs only: `icon-config.ts`'s comments now say `<Icon name="github-logo" />`
  resolves the brand mark. fancy-brand-icons 0.4.0 registers every mark as
  `<brand>-logo`, so a bare `github` is Lucide's icon.

## [5.54.0] - 2026-10-21

### Added

- **`PdfViewer` page-image mode (`pages`), with an access `policy` and a
  `watermark`** (react-fancy#36). For showing a PDF without handing over the
  file: your app renders the PDF to page images on its server, behind its own
  auth, and the viewer only displays them.
  - `pages={{ count, url: (page, scale) => string, aspectRatio? }}`. The page
    images are the **only** requests the viewer makes. It never fetches or
    references the PDF, and `src` is ignored in this mode even if passed.
    `scale` is zoom x devicePixelRatio, rounded up to 1, 1.5, 2, 3 or 4.
  - Its own toolbar: previous / next page, zoom out / reset / in, fit width,
    fit page. With `frame`, full screen comes from the `FauxClient` frame.
    Pages near the viewport get images; the rest are sized placeholders.
  - Controlled `page` / `onPageChange` and `zoom` / `onZoomChange`, with stable
    `data-react-fancy-pdf-viewer-*` handles on each page and button.
  - **No search**: page images have no text to search. That is the cost of
    not sending the PDF.
  - `policy={{ download?, print?, copy?, screenshot? }}`, all allowed by default.
    **Every flag is a deterrent, not a guarantee.** The real protection is that
    the PDF never reaches the browser:
    - `download: false`: no context menu on the pages and the images are not
      draggable. Page images can still be captured (devtools, cache, screen).
    - `print: false`: print CSS blanks the viewer, and Ctrl/Cmd+P is
      intercepted while focus is inside it.
    - `copy: false`: user selection off (there is no text layer anyway).
    - `screenshot: "deter"`: the pages blur while the tab is hidden or the
      window loses focus, and for 1.5 s after PrintScreen (which also tries to
      clear the clipboard, best effort). **A web page cannot prevent
      screenshots.**
  - `watermark={{ text, opacity?, angle?, density? }}`: a tiled overlay on every
    page, `pointer-events: none`. **It can be removed with devtools.** If it
    must hold, burn it into the images on your server; `url(page, scale)` is
    where to ask for that.
  - `policy` and `watermark` apply only in page-image mode. The native-plugin
    mode (`src`) is unchanged and cannot be restricted.
  - New types: `PdfPageSource`, `PdfViewerPolicy`, `PdfViewerWatermark`.
  - `MediaViewer` (`pdfProps`) and fancy-code's `FileViewer`
    (`mediaProps.pdfProps`) already forward these untouched, so neither needed a
    change.
- **What to do:** nothing unless you want it. `src` is now optional in the
  types, since page-image mode does not need one; every existing call compiles
  and renders as before. No new dependencies.

## [5.53.1] - 2026-10-21

### Fixed

- **Inactive nav labels and their hover fill ignored a host palette.**
  TribeShare's runtime audit against 5.53.0 found the following still on raw
  zinc, and beating its tokens in dark mode, so it was overriding them per
  instance:
  - MultiSwitch's unselected option label: `text-zinc-600 dark:text-zinc-400`.
  - Sidebar.Item's inactive label (the same pair) and its hover fill:
    `hover:bg-zinc-50 dark:hover:bg-zinc-800/50`.

  None of the ten 5.52.0 roles reproduced either pair exactly, so there are
  **two new roles**:
  - `text-subtle` (`--fancy-text-subtle` / `-dark`): zinc-600 / zinc-400.
  - `surface-hover` (`--fancy-surface-hover` / `-dark`): zinc-50 / zinc-800
    at 50%. The dark default is written out as
    `color-mix(in oklab, var(--color-zinc-800) 50%, transparent)`, so a value
    you set is used as-is, not at half strength.

  Both roles now cover every exact occurrence in the kit, not just the two
  that were reported. That is 24 pairs in 19 files: MultiSwitch, Sidebar.Item,
  Sidebar.Submenu, Menu.Item, Menu.Submenu, MobileMenu.Item, Navbar.Item, the
  Select and Autocomplete option hover, Table row hover, Kanban, Accordion
  content, the Chart axis and labels, Timeline, and the Editor's blockquote.
  Their active and hover text uses the existing `text` role.
- **What to do:** if you set nothing, nothing changes. Light and `.dark`
  screenshots, including Sidebar, Menu and MultiSwitch, are byte-identical to
  5.51.2, and the computed hover colours of Sidebar.Item and Menu.Item match in
  both modes. If you were overriding these per instance, you can delete those
  overrides and set the two new tokens instead.
- **Still on zinc, because no token matches them exactly:**
  - Navbar.Item's hover fill (`hover:bg-zinc-50 / dark:hover:bg-zinc-800`, which
    is opaque rather than 50%).
  - The active Tabs and Navbar label (`text-zinc-900 / dark:text-white`).
  - SidebarToggle's hover text (`zinc-600 / zinc-300`).

## [5.53.0] - 2026-10-21

### Added

- **`[data-theme="dark"]` now moves every surface `.dark` moves.** Switching the
  attribute alone -- on `<html>` or any wrapper -- turns the kit dark, provided
  your `dark:` variant follows it too (next item).
- **`@particle-academy/react-fancy/dark-variant.css`** -- the one-line
  `@custom-variant dark` that follows `.dark` OR `[data-theme="dark"]`, on the
  element or an ancestor. Import it after `tailwindcss` in your CSS. Opt-in,
  because it replaces the `dark` variant for your whole build.

### Fixed

- **`styles.css` ignored `[data-theme="dark"]`.** Its 37 dark selectors
  (the `--color-secondary-*` flip, the inherent dark inputs, checkbox/radio,
  switch track, input affixes, overlays, overlay hover + separators, field
  labels, focus ring, the media checkerboard) were all written `:where(.dark …)`.
  Each now reads `:where(.dark …, [data-theme="dark"] …)` -- still zero
  specificity, so any override you had still wins.
  - **Why binding `@custom-variant dark` to the attribute did not fix this:**
    a custom variant rewrites what Tailwind compiles through the `dark`
    VARIANT -- `dark:` utilities and `@variant dark` blocks. These were plain
    selectors with `.dark` written into them, which no variant touches. The
    most visible casualty was the secondary scale: `text-secondary-900` stayed
    near-black on a dark page.
  - **What to do:** if you switch themes with the class, nothing. If you
    switch with `data-theme`, import `dark-variant.css` (or add
    `[data-theme="dark"], [data-theme="dark"] *` to your own variant).

### Not changed

- Under `.dark` everything renders exactly as before: a browser screenshot of
  18 components in light and `.dark` is byte-identical to 5.51.2 and 5.52.0,
  with and without `dark-variant.css` imported.

## [5.52.0] - 2026-10-21

### Added

- **Semantic theme tokens.** A host can now repaint the kit's neutral chrome
  with its own palette, light and dark, WITHOUT remapping Tailwind's `zinc` or
  `violet`. Ten roles, two CSS variables each (`--fancy-<role>` for light,
  `--fancy-<role>-dark` for dark):
  `surface`, `surface-muted`, `border`, `border-strong`, `input`, `text`,
  `text-soft`, `text-muted`, `text-faint`, `focus`. The table, with each role's
  default and what reads it, is exported as `THEME_TOKENS` and documented in
  the README under "Semantic tokens".
  ```css
  :root {
    --fancy-surface: #fbf6ee;      --fancy-surface-dark: #1f2833;
    --fancy-border: #e4d3bd;       --fancy-border-dark: #3a4757;
    --fancy-text: #3b2a1e;         --fancy-text-dark: #e6edf5;
  }
  ```
  Set them anywhere the variable is in scope (`:root`, `body`, a wrapper) -- no
  selector, layer or specificity to win.
- 351 light/dark class pairs across 126 component files now read these tokens
  (Card, the overlays, every form control, Table, Tabs, Menu, Sidebar, Navbar,
  Toast, Timeline, Chart axes, FileBrowser, TreeNav, PromptInput chrome, …),
  plus the dark-mode rules in `styles.css` (inputs, checkbox/radio, switch
  track, input affixes, overlays, overlay hover + separators, field labels,
  focus ring).
- The literal colours TribeShare's 2026-10-21 audit found in chrome are gone:
  the form controls' `#1e1e24` dark field (Input and `inputs.utils`, Checkbox,
  CheckboxGroup, RadioGroup, Autocomplete, OtpInput, Pillbox, EmojiSelect) is
  `--fancy-input-dark`; ChartLine's dot hole and ChartPie's slice gap (`white`)
  are `surface`; MoodMeter's grid lines and Timeline's scrollbar thumb are
  `text-faint`.

### Changed

- **Nothing you can see, unless you set a token.** Every converted class
  carries its old colour as the `var()` fallback --
  `bg-[color:var(--fancy-surface,var(--color-white))]` where it said
  `bg-white` -- so with no token set the computed value is identical. Verified
  two ways: the suite compiles each token class with Tailwind and asserts its
  declaration is `var(--fancy-x, <the old utility's declaration>)`, and a
  browser screenshot of 18 components in light and dark is **byte-identical**
  before and after.
- `className` overrides still win exactly as before: tailwind-merge classifies
  the token classes as the same colour utilities they replaced.
- **What to do:** nothing. If you asserted on a literal class string in your
  own tests (`toContain("bg-white")` on a kit component), assert on the token
  class or the computed colour instead.

### Not covered -- deliberately

- **Colours that encode data stay literal:** chart series palettes and the
  Sparkline default, file-type marks and folder glyphs (FileBrowser, TreeNav),
  MoodMeter's series colours, PromptInput's mention-kind marks and confidence
  scale, ReasonTag's confidence scale, Avatar's glow per event kind,
  ColorPicker's default value. Repainting them with a neutral palette would
  erase what they mean. `tests/literal-colours.test.tsx` lists each with its
  reason and exact values, so a new literal anywhere fails the suite.
- **An explicit `color` prop is the host's choice, not chrome:** Badge, Button,
  Callout, Progress, Switch and Timeline colour maps keep their hues.
- **Coverage is not total.** A pair is converted only where one token
  reproduces it exactly in BOTH modes. Near-misses keep zinc today -- e.g.
  `text-zinc-600 / dark:text-zinc-400` (15 sites), `border-zinc-200 /
  dark:border-zinc-800` (13), `text-zinc-900 / dark:text-white` (13), the
  default Button and Badge. Widening a token over them would change their
  look, which this release promises not to do.
- **Dark mode still keys off your `dark:` variant and `.dark`.** Following
  `[data-theme="dark"]` is the next release.

## [5.51.2] - 2026-10-21

### Fixed

- **`Toast.Stack` puts the front card first in the DOM**, then the cards behind
  in walk order. It rendered the cards behind first, so with three cards the
  DOM read 2, 3, 1 -- and a `querySelector`, the stack's `textContent` or a
  copy-paste got a card behind before the one in front. (Reported via MOIC
  against fancy-app-update's `AppUpdateStack`.)
  - **Assistive tech was not affected**, checked in Chromium before the fix: the
    cards behind are `aria-hidden` and `inert`, so the accessibility tree held
    only the front card, Tab never entered a card behind, and find-in-page did
    not match their text. The order mattered to anything reading the DOM.
  - **Nothing visible changes.** z-index decides what paints on top and the
    cards behind are absolutely positioned; a screenshot of the stack before and
    after is byte-identical.
  - **Nothing to do**, unless you selected the front card by its position among
    the cards (e.g. `:last-child`). Select it with
    `[data-react-fancy-toast-stack-card="front"]`, which was always the way.

## [5.51.1] - 2026-10-20

### Fixed

- **`Toast.Stack`'s "+N" badge is readable in dark mode whatever is behind it**
  (fancy-app-update#1). It was the soft zinc `Badge`, whose dark background is
  `dark:bg-zinc-900/30` -- 30% opaque -- and it sits over the cards peeking out
  behind the front one, so over a light image header its zinc-300 text was on a
  light screenshot. It now paints an opaque `dark:bg-zinc-800` with
  `dark:text-zinc-100`, plus a `ring-1` (`ring-zinc-200` / `dark:ring-zinc-700`)
  and `shadow-sm` so it stands off a card edge. Light mode keeps `bg-zinc-100`
  / `text-zinc-700`. Every `Toast.Stack` gets this, `AppUpdateStack` included.
  **Nothing to do.** `Badge` itself is unchanged: every other soft badge keeps
  its look.

## [5.51.0] - 2026-10-20

### Added

- **`Chart.Sparkline` takes `min`**: the value the bottom edge stands for.
  `min={0}` scales from zero, the way `Chart.Line` and `Chart.Bar` always do, so
  a window where every point had activity no longer draws its quietest point on
  the floor (and a flat busy series draws along the top, not the bottom). A value
  below `min` extends the scale instead of being drawn outside the box.
  **Nothing to do:** without `min` the scale still starts at the data's minimum.
- **`MagicWand` takes `target`**, so it can act on a textarea, input or editor
  the HOST renders. Pass a ref to a textarea / input as is, or for anything else
  (a code editor, a contenteditable) an adapter:
  `{ element, getSelection: () => ({ start, end }) | null, getSelectionRect? }`.
  With `target`, MagicWand renders no textarea of its own, only the wand
  (portalled, viewport-positioned). The write still goes through
  `onValueChange`, and `value` must be the target's current value.
  **Nothing to do** without `target`: the built-in textarea is unchanged.
- `MagicWandTarget`, `MagicWandTargetAdapter`, `MagicWandRect` type exports.
- Stable handles on the wand: `data-react-fancy-magic-wand` on the toolbar and
  `data-react-fancy-magic-wand-action="<id>"` on each action.

### Changed

- **Paste pills preview in a `Popover`, not a `Tooltip`** (`Composer`,
  `PromptInput` and `Input` with inline paste). It opens on hover AND on focus,
  so a keyboard user gets the same preview; the image pill is now focusable
  (`tabIndex=0`) for that. An image pill shows its thumbnail; if the image cannot
  load (typically a CSP without `blob:` in `img-src`) it shows its label instead
  of an empty box, and the `<img>` now carries the label as `alt`.
  **If you relied on the tooltip:** the preview now sits in
  `[data-react-fancy-popover]`, not `[data-react-fancy-tooltip]`, and has no
  `role="tooltip"`; update any selector or test that looked for those. It looks
  like a Popover (light panel, border) rather than the dark tooltip bubble;
  `classNames.preview` still merges onto it, so restyle there. It stays open
  while the pointer is over it and closes ~300ms after leaving, and Escape closes
  it. `data-react-fancy-composer-paste-pill-preview` and `renderPastePreview` are
  unchanged: that is already the slot for supplying your own preview content.

### Fixed

- **A closed `Drawer` unmounts even when no exit animation runs.** `useAnimation`
  unmounted ONLY on `animationend`, so in an app that does not load Fancy's
  stylesheet (and in jsdom) a closed panel stayed in the DOM forever. It now
  measures the exit (`getAnimations()`, else the computed animation / transition
  duration): nothing running unmounts at once, something running unmounts on its
  own `animationend` or after its measured duration, whichever comes first. A
  child's `animationend` bubbling up no longer ends the exit early. The same hook
  drives **`Modal`, `Command`, `ContextMenu`, `Dropdown` and `MobileMenu`'s
  flyout**, which had the same defect and get the same fix. **Nothing to do**; if
  you worked around it (forcing a remount, a `key`, your own timeout), you can
  remove the workaround.

## [5.50.0] - 2026-10-19

### Added

- **`sanitizeHtml(html, options)` has an allowlist mode** (#35). Pass
  `{ allowedTags, allowedAttributes, allowedSchemes, allowRelative }` and only
  what is listed survives: unlisted tags are unwrapped (text kept), unlisted
  attributes and URL schemes are removed, and comments go. `allowedAttributes`
  is one list or a per-tag map with `"*"` for every tag, and `"data-*"`-style
  prefixes. `allowedSchemes` defaults to `http:`, `https:`, `mailto:`;
  `allowRelative` (default `false`) keeps same-site relative URLs and fragments
  but never `//host`.
  **An allowlist can only narrow.** Event handlers, `srcdoc`, `srcset`,
  `javascript:` / `vbscript:` URLs and script-capable or foreign-content tags
  (`script`, `style`, `iframe`, `object`, `embed`, `form`, `template`, `svg`,
  `math`, ...) are removed even when listed. Without a DOM (SSR) allowlist mode
  returns the input as escaped text rather than passing it through.
- **`renderMarkdown(markdown, sanitize?)`**: the markdown `ContentRenderer`
  renders, as a sanitised HTML string (blocklist by default, the allowlist when
  given options), so a host no longer imports the markdown parser behind our
  back. `ContentRenderer` now uses the same function, so the two cannot drift.
- `SanitizeHtmlOptions` type export.

**Nothing to do:** `sanitizeHtml(html)` with no options is unchanged, byte for
byte.

## [5.49.1] - 2026-10-19

### Fixed

- **A `FauxClient` with both `fill` and a logical `width` scrolls its content.**
  Scaled mode pinned the body to the content's full scaled height, so a long
  document in a frame that fills its parent was clipped at the frame's edge
  instead of scrolling inside it. Found putting a real multi-page .docx in the
  new fancy-docs viewer. **Nothing to do.**

## [5.49.0] - 2026-10-19

### Added

- **`ImageViewer` and `PdfViewer` take `frame`**: the `FauxClient` frame every
  file viewer carries, with full screen and (for images) zoom, revealed on
  hover. Each zooms the way its content can:
  - **Image:** the frame's zoom bar drives the viewer's own pan/zoom about the
    centre, and replaces its boxed bar; wheel zoom shows in the frame's
    percentage.
  - **PDF:** full screen from the frame; zoom stays on the browser's PDF
    toolbar. A plugin fits the page to its box, so scaling the box only re-fits
    it, and `#zoom=` is relative to the page's real size, which a frame cannot
    know. The PDF sits in the browser variant with its title in the address
    bar, because the plugin swallows the pointer: controls over it could never
    be revealed by hover, and its top-right corner is the PDF toolbar's.
  `frameProps` reaches the frame. **Nothing to do:** `frame` defaults to
  `false`.

## [5.48.1] - 2026-10-19

### Security

- **Untrusted HTML can no longer retitle the host page.** `sanitizeHtml` (used
  by `ContentRenderer` and everything that renders user or file HTML through
  it) kept `<title>`, and a `<title>` anywhere in the document renames the
  browser tab, so any HTML a person opened could rename the app it was opened
  in. Found rendering a real HTML file in fancy-code's `FileViewer`. `<title>`
  is now stripped with `<script>`, `<style>`, `<meta>`, `<link>`, `<base>`,
  `<iframe>` and the rest, and the sanitiser has tests for all of them; it had
  none. **Nothing to do** beyond upgrading.

## [5.48.0] - 2026-10-19

### Added

- **Tab completes in `PromptInput`'s `/` and `@` menus**, as Enter does: the
  highlighted command or mention goes in. Only while a menu is open; with no
  menu, Tab moves focus as before. **Nothing to do.**

## [5.47.0] - 2026-10-19

### Added

- **`FauxClient` `applyZoom={false}`**: the frame shows the zoom controls and
  keeps the zoom state, but leaves the zooming to the content. A viewer that
  fits itself to its box (a slide viewer) only re-fits under a scaled frame, so
  it ended up the same size with its own buttons enlarged; it now reads the zoom
  and magnifies itself. **Nothing to do:** it defaults to `true`.

## [5.46.0] - 2026-10-19

### Added

- **`FauxClient` `fill`**: the frame takes its parent's height and gives the
  content whatever the chrome leaves, for content that sizes itself to its box
  (a slide viewer, a spreadsheet) rather than to what is in it. Without it, a
  viewer at `height: 100%` inside the frame collapsed to nothing.
  **Nothing to do:** it defaults to `false`.

## [5.45.1] - 2026-10-19

### Changed

- **`FauxClient`'s controls stay out of sight until wanted.** They are hidden,
  and fade in when the pointer is over the frame or focus is inside it; on a
  touch screen, which has no hover, they are always shown. In a browser frame
  they sit inline in the address bar as ghost icons; on a device or bare frame
  they are a slim pill in the top-right corner, leaving the bottom corners to
  the content (a slide viewer's page count lives there). 5.45.0 drew them as a
  bordered box over the content's bottom-right corner, permanently.
  **Nothing to do:** same props, same `data-*` handles.

## [5.45.0] - 2026-10-19

### Added

- **`FauxClient` zoom and full screen**, for content that has to be read rather
  than glanced at, such as a slide or a sheet shrunk to fit a panel.
  `<FauxClient variant="device" controls>` adds a zoom bar (−, percentage, +;
  the same bar `ImageViewer` has) and a full-screen button in the frame's
  corner. Zooming keeps the frame its size and scrolls the content inside it.
  The zoom is controllable (`zoom` / `defaultZoom` / `onZoomChange`, bounded by
  `minZoom` / `maxZoom`) so an agent can read and set it. Full screen follows
  the browser's own state: Esc leaves the button telling the truth, and
  `onFullscreenChange` and `data-fullscreen` report it.
  **Nothing to do** unless you want them: `controls` defaults to `false`, and a
  frame without it renders as before.

## [5.44.0] - 2026-10-19

### Added

- **`Input` holds a long paste as a pill**, as `Composer` and `PromptInput` do:
  `<Input name="q" pasteThreshold={500} />`. The pill sits in the field (one
  line, so no line of its own); clicking it puts the full text back. A hidden
  `<input name={name}>` posts the value with every pill expanded, so a plain
  `<form>` submit sends the whole paste. Enter still submits the form.
  **Omit `pasteThreshold` and `pasteImages` and nothing changes**: it is the same
  `<input>` as before. With either set, `ref` points at the hidden input,
  `onValueChange` receives the value with a marker per pill, and `onChange` is
  not called.
- **Pasted files reach the form.** `pasteImages` on `Input` holds a pasted image
  as a pill AND puts the file in a hidden `<input type="file" multiple>` in the
  same form (`{name}_files[]` by default, or `pasteFilesName`), kept in step with
  the pills: delete one and its file leaves the input. `Composer` and
  `PromptInput` take `pasteFilesName` for the same hidden input.
- **`PastePills`** (`@particle-academy/react-fancy/paste-pills`): the paste-pill
  core in one place: `usePastePills`, `useInlinePaste`, `InlinePasteEditor`,
  `PastedFilesInput` and the marker helpers. `Composer`, `PromptInput` and
  `Input` all import it, so `npx fancy-cli add` copies it once, as a dependency,
  instead of a copy per component.

### Changed

- The paste-pill files moved from `components/Composer/` and
  `hooks/use-paste-pills.ts` into `components/PastePills/`. **What to do:**
  nothing. Every public export is unchanged, and `hooks/use-paste-pills` still
  re-exports the hook.

## [5.43.0] - 2026-10-17

### Fixed

- **A click in a big `TreeNav` no longer re-renders the whole tree.** Selection,
  expansion and drag state lived in one context that every row read, so one click
  re-rendered every row. Measured in a real browser on Genie 2's file browser
  shape (5,000 nodes, 6 levels, all expanded): **175–267 ms per click before,
  17–20 ms after**, with no change to your code. Rows now subscribe to their own
  slice (am I selected / expanded / the drop target?), handlers are stable, and
  expansion is a Set lookup instead of an array scan per row.

  `useTreeNav()` is unchanged and still live: a component that reads it gets
  current `selectedId` / `expandedIds` exactly as before.

### Added

- **`<TreeNav virtualize height={600}>` renders only the rows in view.** The
  visible rows (expanded folders only) are flattened and windowed by
  `VirtualList`; selection, expansion, context menus and drag-and-drop behave as
  in the nested tree. Same tree, all expanded: **33 rows in the DOM instead of
  5,000, and 30 ms to mount instead of 614 ms.** `rowHeight` seeds the row
  estimate (default 26). The nested DOM wrapper
  `data-react-fancy-tree-node-children` does not exist in this mode — rows are
  flat, indented by `paddingLeft`.

- **`TreeNav` has tests.** It had none, which is why a refactor this size starts
  with them: selection, toggling, lazy mounting, `useTreeNav`, virtual rows and
  drag-and-drop in both modes.

**What you must DO: nothing.** `virtualize` is off by default and the nested tree
renders the same DOM as before. Collapsed folders were already cheap — their
children are not mounted until expanded — and still are.

## [5.42.1] - 2026-10-17

### Fixed

- **A filled `Button`'s icon and badge now take the label's colour** (react-fancy#34,
  from the MOIC estate). They were hard-coded `text-white`, so on
  `color="brand"` with a host's per-mode pair (pale blue `#BFD7EA` with navy
  `#003057` contrast) the label turned navy and the icon stayed WHITE on pale
  blue — nearly invisible. The same bug hit **every host** on `amber`, `yellow`
  and `lime`, whose labels are dark: white icons on yellow. The icon is now
  `text-current` and the badge `bg-current/20 text-current`, following the
  colour's own text class. White-label colours (`blue`, `red`, …) look exactly
  as before.
- **A `badge` or `avatar` no longer renders twice.** With `badgeTrailing` /
  `avatarTrailing` unset, the check `badgeTrailing ?? trailing` was true in BOTH
  the leading and trailing passes, so every badge appeared before and after the
  label. They now render once, leading unless the `…Trailing` prop says
  otherwise, as the docs and `alertIconTrailing` already had it.

### Added

- `data-action-icon` (`leading` / `trailing`) on a Button's icon wrapper, beside
  the existing `data-action-badge` / `data-action-avatar` handles.

**What you must DO: nothing.** If you had added a `className` to force a dark
icon onto a light-filled button, you can remove it; if you had hidden one of
the two duplicate badges with CSS, remove that too.

## [5.42.0] - 2026-10-17

### Fixed

- **Enter in `Command.Input` now picks an item**: the active one, or the first
  visible one when none is active. Before, typing a query and pressing Enter did
  nothing — `Command` handled no Enter, and only a *focused* item took it, as a
  native click. Found by Genie 2's real-window test.

### Changed

- **`Command` is a proper combobox: focus stays in the input.** ArrowUp/Down move
  the *active* item (marked `aria-selected="true"` and `data-active`, scrolled into
  view, highlighted) and the input announces it through `aria-activedescendant`;
  the input is `role="combobox"` with `aria-controls` pointing at the list. Typing
  resets the active item, so Enter picks the new first match. Hovering an item
  makes it active.

  **Visible change:** the arrows used to move keyboard focus onto the item buttons,
  and items were in the Tab order; now focus stays in the input and items are
  `tabIndex={-1}`. **What you must DO: nothing**, unless you styled
  `:focus` on `Command.Item` to show the highlighted row — style `[data-active]`
  (or `aria-selected="true"`) instead.

## [5.41.1] - 2026-10-17

### Fixed

- **`Toast.Item` is now exported.** The docs describe it for rendering your own
  viewport, and its props type `ToastItemProps` was exported, but the part was
  not: following the docs gave `undefined` and a render crash. **Nothing to do**
  unless you had worked around it, in which case `Toast.Item` now just works.

## [5.41.0] - 2026-10-17

### Added

- **`Toast.Stack` — a controlled stack of actionable toasts** (react-fancy#33),
  for requests a person walks through rather than races: an agent asking to add a
  database, a site, a process.

  ```tsx
  <Toast.Stack
    items={approvals}
    renderItem={(r) => <Approval request={r} onAllow={…} onDeny={…} onLater={…} />}
    depth={2} offset={8} scaleStep={0.05}
    frontIndex={front} onFrontIndexChange={setFront}
  />
  ```

  - **A view of YOUR list, so it never drops anything.** No timer, no limit; an
    item leaves only when you remove it. (The imperative provider's `maxToasts`
    silently drops the oldest — the reason this is a separate component.)
  - `depth` cards peek out behind the front one, each `offset` px higher and
    `scaleStep` smaller; they are `inert` and `aria-hidden`, so only the front
    card is interactive. Anything beyond `depth` shows as `+N`.
  - **The wheel walks the stack**, one card per notch, adding up small trackpad
    deltas, wrapping at both ends — and keeps the page from scrolling underneath.
  - **Arrow keys** move the front when the stack has focus (it is focusable, with a
    visible ring); a text field inside a card keeps its own arrows.
  - `renderItem` renders anything, so a card can carry as many actions as it
    needs. When the front item is removed, the next comes forward; an index left
    out of range by a shrinking list is clamped.
  - `position`: a screen corner (default `bottom-right`) or `"inline"`.
    `cardClassName` restyles the card shell. A polite live region says
    "2 of 5" as the front changes.

  Handles: `data-react-fancy-toast-stack`, `-stack-card` (`front` / `behind`),
  `-stack-more`, `-stack-status`, `-stack-position`.

**What you must DO: nothing.** `Toast.Provider` and `useToast` are unchanged.

## [5.40.0] - 2026-10-17

### Added

- **`<Command shouldFilter={false}>` turns off the built-in filter.** Every
  `Command.Item` renders and the caller decides which to render; the input,
  active index and keyboard handling are unchanged. Same name as cmdk's.

  A palette with its own matching could not use `Command`: Genie 2's Command
  Window reads `w> tynn` as "workspaces matching tynn", and every item hid itself
  because no item's text contains `w> tynn`.

- **`query` / `onQueryChange` make the search text controllable.** Filtering for
  yourself needs the query, and it was internal-only state — which the component
  contract does not allow for anything an agent might read or write.

**What you must DO: nothing.** `shouldFilter` defaults to `true`, and an
uncontrolled `Command` keeps its own query exactly as before.

## [5.39.0] - 2026-10-15

### Added

- **`PromptInput` gets inline paste pills** — the same ones `Composer` gained in
  5.38.0, built on the same code (react-fancy#32, asked for by Genie 2, whose chat
  composer this is).

  ```tsx
  <PromptInput budgetTokens={200_000} pasteThreshold={500} pasteImages previewChars={30}
    onSubmit={(text, attachments) => send(text, attachments)} />
  ```

  - A paste of `pasteThreshold`+ characters becomes `Pasted text · N characters`
    **where it was pasted**, on a line of its own. Clicking it puts the full text
    back right there; hovering shows the first and last `previewChars`.
  - **`pasteImages`**: a pasted image becomes an inline `Pasted image N` pill AND
    arrives in `onSubmit`'s attachments with its File, in message order. The text
    marks where it sat as `[Pasted image N]`.
  - `onSubmit` receives every text pill expanded where it sits — never a marker —
    and **a message that is only a paste can be sent**.
  - **The send contract is unchanged**: Ctrl/⌘+Enter sends, plain Enter is a
    newline, and the `/` and `@` pickers, drop-to-attach and the file picker all
    work in the inline editor exactly as in the textarea.
  - `renderPastePreview` and `pasteClassNames` restyle the pills and popover.

  Asked for as chips beside the input carried as `text/plain` attachments; built
  inline instead, to the owner's own spec given against screenshots of this
  composer. The text still reaches the model — positioned where the person put it.

- **A quieter `PromptInput` footer**, each part opt-in:
  - `attachButton="icon"` — paperclip only, with an accessible name and a tooltip.
  - `sendButton="icon"` — a compact send button whose tooltip carries the shortcut
    (`Send · Ctrl+Enter`), replacing the inline kbd hint.
  - `meter="near-limit"` — hidden until usage passes `meterShowAt` (0.75), muted
    until `meterWarnAt` (0.9), warning colour past it. `meter="hidden"` never
    shows it.
  - **`usedTokens`** — the caller's REAL usage (an agent's context, say). The
    meter shows it plus the draft's estimate; before, it could only estimate the
    draft as length ÷ `charsPerToken`, which is why a host had to fake the budget.

  Handles: `data-react-fancy-prompt-input-attach`, `-send`, `-meter` (with
  `data-level`: `ok` / `caution` / `warn` / `muted`).

### Changed

- `Composer` and `PromptInput` now share one implementation of inline paste
  pills (`useInlinePaste`), so the two cannot disagree about what a pill means.
  No behaviour change to `Composer`; all its tests pass untouched.
- `Composer`'s internal inline pill moved to its own file. No behaviour or API
  change; its props were being read as `Composer`'s by the showcase's docs
  coverage check.

**What you must DO: nothing.** Every option defaults to the old behaviour: no
`pasteThreshold` or `pasteImages` means the textarea you had, and the footer is
unchanged unless you ask.

## [5.38.0] - 2026-10-14

### Added

- **`Composer` can put paste pills IN the message, where the paste happened.**

  ```tsx
  <Composer pasteThreshold={500} pastePlacement="inline" pasteImages previewChars={30}
    onSubmit={(text, { images }) => send(text, images)} />
  ```

  ```
  This is what [Pasted image 1] I mean and this
  [Pasted text · 669 characters]
  ```

  - **A text pill gets a line to itself** — a newline above (unless it is already
    at the start of a line) and below (unless one already follows).
  - **Clicking a text pill removes it and puts the full text exactly where it
    sat**, not appended to the end.
  - **An image pill sits in the sentence** — `Pasted image 1`, numbered by
    arrival, and the number survives deleting an earlier one. Hovering shows a
    thumbnail. Opt-in with `pasteImages`; see below for why.
  - **Backspace deletes a pill like a character**, and the held paste goes with
    it: the message is the one record of what is attached.
  - **A send carries every pill where it sits.** Text pills are expanded in place;
    each image's place is marked `[Pasted image N]` in the text and the images
    arrive as `onSubmit`'s new second argument, in message order.

  With `pastePlacement="inline"`, `value` carries a marker per pill
  (`pasteMarker(id)`, exported), so a host or agent can attach a paste by writing
  the marker and the held paste. `onSubmit` never sees a marker. A marker naming
  nothing held stays text, so pasted content cannot invent an attachment.

  This is the MOIC estate's own design — the pill as a marker inside the message —
  which is why they never adopted the beside-the-input layout. Asked for by the
  owner against screenshots of exactly that layout.

  **`pasteImages` is off by default** because turning it on is a promise to read
  `onSubmit`'s second argument: a pill reads as "attached", and an image a host
  never sends is one the person believes went and did not. A clipboard with text
  AND an image pastes the text — copying from a document often adds a picture of
  the selection, and holding it would turn a pasted sentence into a screenshot of
  it.

- **The pills and their hover popover are restyleable.** `classNames` —
  `pill`, `textPill`, `imagePill`, `preview`, `remove`, `input` — merged onto the
  defaults, so a restyle can be one class or a whole new look.
  `renderPastePreview` replaces what the popover shows. Both placements.

- **`previewChars`** — characters of a held paste shown at each end of the hover
  preview. Default stays 20.

- **`heldImages` / `onHeldImagesChange`** — controllable, per the component
  contract, like `heldPastes`.

- **`usePastePills().hold(text)`** — hold a paste unconditionally and get its id
  back, for a host that places the pill itself. `Composer`'s inline placement is
  its caller.

### Fixed

- **`usePastePills` could mint an id a controlled list already held.** Its counter
  started at 1 whatever the list contained, so a host that seeded `paste-1` got a
  second `paste-1` on the next paste — two pills on one id, and expanding either
  took both. It now skips taken ids.

- **`Tooltip`'s arrow kept its own dark colour when the bubble was restyled**, so
  `className="bg-white"` gave a dark arrow pointing out of a white bubble. The
  arrow now inherits the bubble's background.

**What you must DO: nothing.** `pastePlacement` defaults to `"above"`, which is
5.31.0's behaviour unchanged; `pasteImages` is off; `previewChars` defaults to the
old 20; and `onSubmit`'s second argument is ignorable, so a one-argument handler
still type-checks.

## [5.37.0] - 2026-10-11

### Changed

- **`<QrCode>` is documented as what it always was: a byte container, not a
  link component.** Owner's ruling — a consumer's request says what to build,
  never the final pattern, and every package here has to suit any project
  rather than the one that asked.

  **Nothing to do. No API changed and no behaviour changed** — `value` has
  always accepted any string and the encoder has always picked numeric,
  alphanumeric or byte mode for it. What changed is everything that *taught*
  the component: 5.36.x led with a device-pairing URL in the JSDoc, the docs,
  the showcase tile and the interactive demo, because that is what the
  requesting consumer needed. A general implementation framed narrowly is a
  narrow component in practice — nobody reaches for a "pairing code" component
  to print an asset label.

  The examples now lead with payloads that have no network in them at all,
  because those are the cases where the format earns its place: an asset or
  serial number, a bare numeric reference, a WiFi credential block
  (`WIFI:T:WPA;S:…;P:…;;`), a MeCard contact, a `tel:` or `geo:` URI. A URL is
  one payload among them.

  Two things the docs now say that are worth knowing even if you never read
  them:

  - **Uppercase matters.** Alphanumeric mode covers `0-9 A-Z` and `$%*+-./: `
    only, so lower-casing an identifier pushes it into byte mode and makes the
    symbol bigger for the same information. If you control the format of a code
    you are printing, uppercase it.
  - **Capacity at the largest symbol** (version 40, level `L`) is 7,089 digits,
    4,296 alphanumeric characters, or 2,953 bytes.

  `label` guidance changed with it: describe what the code is *for* ("Asset tag
  for pump 14"), not its destination — "destination" was itself the link
  framing.

## [5.36.2] - 2026-10-11

### Security

- **The `<QrCode>` example value was changed to an RFC 2606 reserved host.**
  5.36.0 and 5.36.1 shipped a JSDoc `@example` — and therefore a string inside
  `dist/qr-code.d.ts` — using a host of the form
  `<name>.<tailnet>.ts.net:<port>/pair#<pin>`. That reads as a machine on a
  private Tailscale network, and it arrived as an illustrative value in a
  feature request rather than from anything in this repository.

  It is now `https://device.example.com/pair#482913`. `example.com` is reserved
  by RFC 2606 and can never resolve, so an example that is scanned or pasted
  reaches nothing.

  **Nothing to do** — no API changed, and the value only ever appeared in
  documentation and examples, never in code that runs.

  Why this is filed under Security rather than Docs: an example host in a
  published package is copied, rendered on public pages, and in this case
  **encoded into a scannable QR code**, which turns a documentation string into
  a pointer anyone can follow with a phone. An example value is part of a
  package's attack surface, and a reserved domain is the only kind that cannot
  become one.

## [5.36.1] - 2026-10-11

### Security

- **`encodeQr` spent linear time on a value it was always going to refuse.**
  `<QrCode>` renders a `value` the component did not author, and version
  selection walked versions 1–40 re-encoding the payload at each one — so a
  value too long to fit was encoded **forty times** before being rejected.
  Measured on the built bundle: **342 ms for 100 kB, 2.0 s for 500 kB**,
  linear, which is tens of seconds of blocked main thread for a few megabytes
  through `<QrCode value={userInput} />`.

  The refusal was always correct; the *cost* of the refusal was the defect. An
  impossible value is now rejected from `value.length` alone — a character
  count can never exceed a byte count, so a string longer than the largest
  capacity any mode offers cannot fit in any of them. **500 kB now refuses in
  0.0 ms**, and the legitimate path got faster too (the payload's bit length
  depends on the version only through the character-count indicator, which has
  three tiers, so it is computed at most three times rather than forty).

  **Nothing to do** — the API, the thrown `RangeError` and every value that
  previously encoded are unchanged, boundary cases included (2,953 bytes still
  encodes; 2,954 still throws).

  Worth stating why this was treated as a security fix rather than a
  performance note: this encoder reaches consumers **as vendored source** via
  `npx fancy-cli add qr-code`, not only as a package. Vendored source carries
  no manifest, so no advisory, Dependabot alert or audit row would ever have
  named it — the only time to fix it is before anyone copies it in.

## [5.36.0] - 2026-10-11

### Added

- **`<QrCode>` — a QR code as an SVG, with no dependencies.** ISO/IEC 18004,
  versions 1–40, error correction L/M/Q/H, and numeric / alphanumeric / byte
  modes selected automatically. **Nothing to do** — it is a new component and
  nothing else changed.

  ```tsx
  <QrCode value="https://host/pair#482913" size={192} label="Pair this device" />
  ```

  `label` is required. A QR code is unusable to anyone who cannot point a second
  device at the screen, so it needs an accessible name describing the
  *destination* — and the value should also appear as text or a link nearby,
  which an `aria-label` cannot substitute for.

  Also exported on the `./qr-code` subpath, and **the encoder is exported
  separately** (`encodeQr`, `selectMode`) for a consumer that needs the modules
  rather than an SVG — a canvas, a PDF, a thermal printer, a terminal. Without
  that, getting at them would mean adding a dependency for something already in
  the package.

  Three notes that decide whether a code actually scans, none of which are
  visible in a screenshot:

  - **The quiet zone is not padding.** It is how a scanner finds the symbol's
    edge, so it defaults to the standard's minimum of 4 modules. `quietZone={0}`
    is allowed and is not a space saving.
  - **`background` defaults to `"transparent"`**, which inherits whatever is
    behind it — so on a dark surface the symbol renders dark-on-dark and most
    scanners refuse it. Set `foreground` and `background` together there.
  - **`"H"` is not a free upgrade over `"M"`.** It survives more damage and
    holds a third less, so at the same pixel width the modules are smaller; on a
    phone screen it can read *worse*. Raise it for print or a covered symbol.

  Rendered as a single `<path>` on a module-unit `viewBox` rather than a `<rect>`
  per module: a version 10 symbol has over three thousand modules, and the
  module-unit viewBox is what lets `size` scale with no resampling — a raster
  code at a non-integer multiple of its module size has blurred module edges,
  and a scanner reading a blurred edge guesses.

  `encodeQr` throws a `RangeError` rather than truncating a value that will not
  fit, because a truncated symbol scans cleanly and yields the wrong string.
  Kanji mode and structured append are not supported; an untested branch in an
  encoder fails as a code a phone quietly refuses to read.

  Built for `claude · tynn`'s device-pairing panel (Genie 2 §6.8), which
  previously had only a typed URL.

## [5.35.1] - 2026-10-10

### Fixed

- **`ActivityLight direction="both"` drew as a tofu box in a container carrying
  only the Liberation fonts.** The mark was U+21C4 (`⇄`), which those fonts do not
  cover; it is now U+2194 (`↔`), which they do. **Nothing to do** — the prop, the
  data attributes and the accessible name are unchanged, and the mark is
  decorative (`aria-hidden`).

  **One of three states failing is the expensive shape**, which is why this was
  worth a release rather than a note. `in` and `out` drew arrows and `both` drew
  a box, so a reader saw two working indicators and one they had no reason to
  distrust — a font gap and a state are indistinguishable at that point, and a
  direction mark going missing is the kind of absence nobody notices.

  The choice is measured, not reasoned. `claude · tynn` rasterised each candidate
  in a Liberation-only container and compared it pixel-for-pixel against a
  Private Use Area codepoint no font covers: U+2190–2195 draw, U+21C4 and U+21C6
  do not. **U+21C6 was included as a falsifier** — had it drawn, the finding
  would have been "Liberation covers arrows" rather than "Liberation covers
  WGL4", and this set would be the wrong fix.

  Two glyph families in the kit are still outside that repertoire and are
  deliberately NOT changed: the Dingbats (`✓` `✕` in `Checkbox`, `✦` in
  `MagicWand`) have no in-repertoire substitute, so they are a genuine
  glyph-versus-SVG trade rather than a one-character fix, and paying it for an
  environment nobody ships a desktop app into is the wrong call today. A test
  pins the `ActivityLight` set so a prettier arrow cannot drift back in.

## [5.35.0] - 2026-10-10

### Fixed

- **`PromptInput` told every Windows and Linux user to press a key they do not
  have.** The keyboard hint was a hardcoded `⌘ + Enter to send`, and so was the
  default placeholder. **Nothing to do** — the hint now names the modifier the
  platform actually has, and the keys it accepts are unchanged (`⌘/Ctrl+Enter`
  submits everywhere, as it always did).

  It is worth more than one wrong glyph. A reader who cannot act on a hint
  learns to ignore hints, which costs the credibility of every hint beside it.
  In the lean Linux container where it was found, the glyph had no font behind
  it either and rendered as a tofu box.

  - New `platform?: "apple" | "generic"` prop. Omit it and the component reads
    the platform after mount; pass it when the host knows better than
    `navigator` — an Electron renderer forwarding `process.platform`, a remote
    session where the keyboard is not the one running the browser, or a test
    that needs the branch it is not sitting on.
  - The platform is resolved AFTER mount, never during render, so this does not
    introduce a hydration mismatch under SSR.
  - `generic` is the fallback, and not arbitrarily: submit accepts
    `metaKey || ctrlKey`, so `Ctrl` is a TRUE label on an Apple keyboard while
    `⌘` is a false one everywhere else. The honest default is the pressable one.
  - `detectPlatform(hints)` and `modifierKeyLabel(platform)` are exported for
    any surface with a keyboard hint of its own. **Both take the platform as an
    ARGUMENT** rather than reading a global, which is the only way a test can
    cover the platform the developer is not sitting at.

- **`PromptInput`'s attach control rendered as a tofu box in a lean container.**
  Its icon was a literal paperclip emoji, and an emoji needs a dedicated COLOUR
  EMOJI FONT — not merely a font with broad coverage — which a container image
  has no reason to carry. **Nothing to do**: it now draws `icon="paperclip"`
  from the kit's own icon layer, as the rest of the suite does. The attachment
  chips had the same emoji and are fixed with it.

  The `send` button's trailing `->` arrow became `iconTrailing="arrow-right"` in
  the same pass — same class of risk, same primitive already in the kit.

- **`PromptInput` dropped any `data-*` or `aria-*` handle put on it.** It named
  every prop it used and had no rest spread, so a consumer's handle vanished
  silently — the component contract's "agents never guess DOM" broken in the
  one component an agent is most likely to be asked to drive. This is issue #22
  recurring in a component that was not in that sweep. **Nothing to do**;
  `className` now merges rather than replacing the surface's own classes, and
  the root carries `data-react-fancy-prompt-input` whether or not a consumer
  adds a handle.

### Added

- `data-react-fancy-prompt-input`, `-drag` (`over` / `idle`) and `-hint`
  (`apple` / `generic`) on `PromptInput`, so a bridge reads the composer's drop
  and platform state off the DOM instead of inferring it from Tailwind colours.

### Notes

- **A suite cannot see a font, which is why this needed a consumer to find it.**
  Both glyph bugs passed every test here and would have passed forever: jsdom
  has no fonts, so an emoji asserted in a DOM string is indistinguishable from
  one a user can see. It took a screenshot of a real Electron window on Linux.
  The new guard therefore does not test rendering — it tests the SOURCE for the
  property that predicts the failure, that no component contains a character
  above the Basic Multilingual Plane (the emoji dataset excepted). That line is
  where "needs a font with good coverage" becomes "needs a second font dedicated
  to emoji". BMP symbols are deliberately not covered: smaller risk, one
  judgement call each, and a rule with false positives gets deleted.
- Measured while here, because the same report asked: **no Fancy package
  declares a `font-family` at all**, so none of our defaults can be hijacked by
  a generic family resolving to whatever a machine's fontconfig puts first. The
  showcase and the starter kit both lead their stack with a named face.
- **This release shipped without a `lab:run`** — same dead Anthropic key as
  5.34.0 (401 since before the previous release wave, `fancy-labs` #5). It went
  out on a green package suite (498 tests) plus sabotage verification instead.
- Each fix was verified by breaking it on purpose: hardcoding the glyph back
  fails 2 tests, defaulting an unknown platform to Apple fails 5, letting free
  text overturn an enumerated platform fails 1, putting an emoji into a
  different component fails the source guard, restoring the emoji icon fails 5,
  dropping the rest spread fails 1, and letting `className` replace instead of
  merge fails 1.

## [5.34.0] - 2026-10-09

### Added

- **`VirtualList` — a windowed list for ledgers of tens of thousands of rows**,
  with measured variable row heights, deep links by row id, and sticky-bottom
  tail-following. **Nothing to do**: it is a new component, and no existing
  export changed.

  Built for an agent event stream, where all three matter at once — message
  rows wrap while event rows do not, a link carries `?at=<rowId>` to the exact
  row under discussion, and new rows keep arriving while the human reads older
  ones. `fancy-term`'s scrollback, `CommitHistory` and long `Table` bodies want
  the same thing.

  Three decisions worth knowing before you reach for it:

  - **Heights are measured, not predicted.** `estimateRowHeight` only seeds rows
    that have never been on screen; a row's real height replaces it the moment
    it renders. There is deliberately no `rowHeight(item)` callback — that is a
    prediction about text wrapping, font loading and container width, and when
    it is wrong the error accumulates down the list until rows draw in the wrong
    place and `scrollToId` lands on a neighbour.
  - **`followTail` is controlled** (`followTail` + `onFollowChange`), so the
    follow state is readable and writable by an agent over a bridge, as the
    Human+ contract requires. The `↓ n new` pill is yours to render, from
    `onUnseenChange`.
  - **Tail-follow breaks on INTENT, not on scroll position.** Any upward wheel,
    drag, `PageUp` or `Home` stops following at once — even while still pinned to
    the bottom with `scrollTop` unchanged. Position cannot distinguish "the human
    scrolled up" from "content grew downward", so a position-only implementation
    follows through a wheel-up and yanks the reader back on the next append.

  `scrollToId` resolves asynchronously when the target is far down an unmeasured
  list, and `onScrollToIdResolved(id, landed)` reports when it has settled.
  `landed` is `false` when the id is not in `items` — a deep link to a pruned row
  must be distinguishable from a successful scroll to the top.

- **`ActivityLight` — an activity indicator for an EDGE**, a relationship
  between two parties, with a recency ramp (`live` / `recent` / `quiet` /
  `unseen`), an optional direction and an optional count. **Nothing to do.**

  It is not a presence dot and does not replace `Avatar status`: that belongs to
  one party and says whether *they* are online, while this belongs to a pair and
  says when *the link between them* last moved.

  **It distinguishes "none" from "cannot see", and that is the point.**
  `level: null` means the edge is real but undatable and renders **nothing** — no
  dot, no dash, no placeholder, because a grey dot asserts "quiet", which is a
  claim that cannot be made. `count: null` or omitted renders no number. But a
  measured **`count: 0` does render**, because "we looked and it was none" is a
  fact, and suppressing it would be indistinguishable from never having looked.
  A zero that should have been "unknown" tells a reader an agent works alone, and
  they believe it.

### Changed

- Both new components are reachable by subpath — `@particle-academy/react-fancy/virtual-list`
  and `/activity-light` — alongside the barrel, like every other component.

### Security

- `source-map-js` is pinned forward to `^1.2.2` via `overrides`. Versions up to
  1.2.1 allow an event-loop denial of service through indexed source-map section
  offsets, and it arrives here transitively through the build toolchain.
  **Nothing for a consumer to do, and no runtime change**: an npm package does
  not ship a lockfile, so this governs builds OF this repo, not anything
  installed FROM it. Recorded rather than left silent because the override it
  sits beside — `shell-quote` `^1.9.0`, added for an earlier advisory — was
  carried with no note of why, and had drifted back inside the vulnerable range
  before anyone looked.

### Notes

- **This release shipped without a `lab:run`.** The estate's rule is to run the
  lab before any release; the Anthropic key behind it has been returning 401
  since before the previous release wave (tracked as `fancy-labs` #5), so it has
  judged nothing. This went out on a green package suite (469 tests) plus
  sabotage verification of the new suites instead. Stated here because a reader
  should not have to find it out.
- The new suites were checked by breaking the implementation on purpose, since a
  new test that passes either way proves nothing. Removing height measurement
  fails 4 of the `VirtualList` tests; making tail-follow watch position instead
  of intent fails 2; gating the count on `count` rather than "is it counted" —
  the classic falsy-zero bug — fails both `ActivityLight` zero cases.

## [5.33.0] - 2026-10-04

### Fixed

- **`FileUpload` with `multiple={false}` could never change its file.** Choosing
  a second file kept the first and discarded the new one in silence, so a
  single-file field was write-once; the only way out was removing the file or
  remounting the component. Reported by the YouGene estate, who were working
  around it with a `key` remount.

  **What changed, precisely:** `multiple={false}` now REPLACES. `maxFiles` is
  unchanged and still refuses the overflow. The two used to share one rule — a
  cap of one, first-wins — on the reasoning that they must not disagree about
  what a single-file upload means. They are different statements and are now
  allowed to differ: `maxFiles={n}` is a quota (drop five files into a
  three-file field and you keep three, not the last three), while
  `multiple={false}` is a field shape whose analogue is a radio group, where
  choosing again moves the selection.

  **Dropping several files at once onto a single-file field still keeps the
  FIRST**, exactly as before. Only the across-gestures case changed. If you
  depended on the old write-once behaviour — which we do not think anyone could
  have wanted — pass `maxFiles={1}` instead of `multiple={false}`.

- **`FileUpload` ignored the same file being chosen twice.** The hidden
  `<input type="file">` was never reset, and an input still holding a path fires
  no `change` event when the user picks that same path again. So "remove it,
  then choose it again" and "retry the import that just failed" were dead
  gestures — the component was never asked, so it never rejected anything. The
  input is now cleared after each change.

## [5.32.0] - 2026-10-02

### Added

- **`usePastePills` — the paste-holding logic without a surface.**

  ```ts
  const pills = usePastePills({ threshold: 500, heldPastes, onHeldPastesChange });

  function onPaste(e) {
    if (pills.handlePaste(e)) return;   // it took the paste and called preventDefault
    // ...your own handling
  }
  ```

  Returns `heldPastes`, `handlePaste(event) => boolean`, `expand(id) => string | undefined`
  (removes it and hands back the text for you to insert), `remove(id)` and `clear()`.

  **It owns no DOM** — you render the pills. And `handlePaste` is **composable**: it
  returns `true` only if it took the paste, having called `preventDefault()` itself,
  and otherwise declines *without touching the event*, so a host whose own handler
  already intercepts paste can ask "did you want this?" rather than hand over.

  `HeldPaste` carries `id` and `text` and deliberately **no `length`** — it would be
  `text.length` and nothing else, and a derived value stored beside its source is a
  value that can disagree with it.

  Exists because the estate that specified 5.31.0's `Composer` feature then
  established that they cannot use `Composer` at all: their chat input is a
  contenteditable rendering inline `[deal:42|Acme]` badges, which a textarea cannot
  do. **`Composer` is now this hook's first caller** — one implementation rather than
  two, because two copies of a rule drift and the copy nobody reads is the one that
  rots.

  **What you must DO: nothing.** `Composer`'s behaviour is unchanged and its tests
  are the proof — all 15 from 5.31.0 pass untouched across the refactor.

### Fixed

- **`useControllableState` silently lost an update when two functional updates
  batched.** It resolved `setValue(fn)` against the **render closure's** value and
  handed React a pre-computed result, so two calls before a re-render both computed
  from the same stale value and **the first was dropped**:

  ```
  setItems(c => [...c, "a"]);
  setItems(c => [...c, "b"]);   // -> ["b"], not ["a", "b"]
  ```

  Most stateful components in this library use this hook, so the blast radius was
  everything — but it only surfaces when a caller updates twice in one batch, which
  is why it survived. No error, no warning: just less state than you asked for.

  Found by a `usePastePills` test that held two pastes inside one `act()` and got
  one. Four of the five new regression tests fail against the previous
  implementation.

  **What you must DO: nothing**, and one thing you may notice: **the setter is now
  stable across renders.** It used to change identity on every update, which
  invalidated any consumer `useCallback`/`useEffect` depending on it. If you were
  relying on that churn to re-run an effect, you were relying on a bug.

## [5.31.0] - 2026-10-02

### Added

- **`Composer` can hold a large paste beside the input as a pill instead of
  inserting it.** Set `pasteThreshold={500}` (characters) to enable.

  Paste a transcript into a composer and it becomes a scrolling wall: the message
  you were half way through writing is above the fold, and the only way to see what
  you are about to send is to scroll your own input.

  - over the threshold, the paste is held and shown as `Pasted text · 2,036 characters`
  - **hover** previews the first and last 20 characters, middle elided — the middle
    is what made it unreadable, the ends are what tell you which paste this is when
    there are several
  - **click** inserts it, appended to what is already typed (people type the
    question *before* pasting the thing it is about), and removes the pill
  - **×** discards one without inserting it
  - **a send with pills still closed CARRIES the text**, in arrival order, after
    what was typed

  That last point is the one worth knowing about. A pill reads as *"your paste is
  attached"*, so a send that dropped it would mean asking a question about a
  document without the document — with nobody able to tell, because the sender
  believes it went and the receiver sees a question about nothing. `onSubmit`
  receives everything; the pills clear.

  Handles: `data-react-fancy-composer-paste-pill`, `-paste-pill-preview`,
  `-paste-pill-remove`, `-paste-pills`.

  The pill carries an `aria-label` with the count and an `aria-describedby`
  pointing at its preview, and the discard control is labelled — a bare `×` is
  otherwise announced as "times", which is not an action. The pill deliberately has
  no `title`: a native tooltip plus the hover preview renders two tooltips on one
  hover, at different delays.

  Held pastes are controllable — `heldPastes` + `onHeldPastesChange` — per the
  component contract, which forbids internal-only state for anything an agent might
  need to read or write. Omit them and the component keeps its own.

  **What you must DO: nothing.** `pasteThreshold` is **opt-in and has no default**,
  so paste behaves exactly as it always has unless you ask for this. That is
  deliberate rather than cautious: paste is a fundamental interaction and this
  package is past 1.0, so a minor release must not quietly change what it does for
  every consumer. Below the threshold nothing happens at all — no prevented event,
  no pill, no ceremony for an address.

  Specified by the MOIC estate, who had already built and proven it against their
  own hand-rolled composer and sent the spec rather than a patch because they are
  not on this component. The dangerous-state analysis above is theirs.

### Fixed

- **`CHANGELOG.md` is now in the published tarball.** `files` did not whitelist it, so npm never shipped it: a consumer who followed a link to the changelog — from the README, from npm, or from an upgrade guide — found nothing. Nothing for you to do; the file simply arrives from this release on.

## [5.30.0] - 2026-09-30

**Nothing here will stop your build.** Every prop below is new and optional,
and every default was chosen so a `Card` written before this release renders
byte-identically — `size` defaults to `md`, `sections` to `divided`,
`highlight` to `false`. No API changed, nothing was renamed, nothing was
removed. If you do not pass a new prop, there is nothing to do.

`Card` was measured against Flux UI's card and this closes the feature gap.

### Added

- **`Card.Header` and `Card.Footer` compose from props.** `heading`,
  `headingLevel`, `description` and `actions` lay a header out without a
  wrapper from the caller. This suite's own showcase had two pages writing
  `<div style={{ display: "flex", justifyContent: "space-between" }}>` INSIDE a
  `Card.Header` — inline styles, in the app whose job is to demonstrate the
  kit, across 136 headers, because nothing in the kit laid one out.

  `children` still works and **wins**: pass it and the three props are ignored
  rather than rendered alongside, so a caller who sets both gets one title
  instead of two.

- **`sections="divided" | "plain" | "banded"`** and **`dividerInset`** — how
  header and footer are set apart: a hairline rule (today's behaviour and the
  default), nothing at all, or a tinted band. `dividerInset` keeps the rules but
  stops them at the content's edge.

  `divided` is the default because it is what Card has always rendered.
  Seamless is arguably the nicer default — Flux chose it — but defaulting to it
  here would have silently restyled every card in every consumer.

- **`size="xs" | "sm" | "md" | "lg"`** — scales padding and corner radius
  together, and is inherited by `Card.Media` and `Card.Bleed`. `padding` stays
  authoritative when you pass it, including `padding="none"`.

- **`variant` gained `muted` and `soft`** — tint steps between `outlined` (no
  tint) and `flat`. `flat` is NOT renamed to Flux's `filled`: the name is public
  API and a rename buys nothing.

- **`highlight`** — a 1px hairline just inside the top edge, white at 70% in
  light mode and white at 10% in dark. Default `false`, deliberately unlike
  Flux's `true`; turning a decorative hairline on by default would have changed
  the look of every existing card.

- **`Card.Bleed`** — runs content out to the card's edges (an image, a table, a
  chart strip), with `edges="x" | "top" | "bottom" | "all"`.

- **`Card.Header` and `Card.Footer` work standalone**, outside a `Card`, as a
  section heading above one. They take their own `size` there, since there is
  no card to inherit one from.

- **`CardMediaProps`, `CardBleedProps`, `CardSectionProps`, `CardSize`,
  `CardPadding`, `CardSections` and `CardBleedEdges` are exported** from the
  package root. `CardMediaProps` had never been, so `Card.Media`'s props could
  not be typed by a consumer wrapping it.

- **`tests/card-tailwind.test.tsx`** renders every Card permutation, harvests
  the class names it produced, and compiles them through the real Tailwind. A
  class that is in the DOM and in no stylesheet now fails the build. See
  *Fixed*, below, for why that check had to exist.

### Changed

- **`Card.Media`'s top radius follows the card's `size`** instead of hardcoding
  `rounded-t-lg`. A `size="lg"` card previously put a `rounded-xl` frame around
  a `rounded-t-lg` image and showed a sliver of card through each top corner.
  Unchanged at `md`, which is the class it used to hardcode and the default.

- **A standalone `Card.Header` / `Card.Footer` no longer draws a rule.** It
  previously kept the `border-bottom` belonging to a card it was not inside.
  This is the one visible change to existing markup, and only for a section
  rendered outside a `Card` — which was a broken-looking state, not a style
  anyone chose.

### Fixed

These were all found reviewing the additions above before release, so no
released version carries them. They are recorded because each is a shape worth
recognising.

- **An inset divider and a `Card.Bleed` were measured from `size`, not from the
  padding actually applied.** The two agree until someone passes `padding`, and
  then they disagree by a whole step: `<Card size="md" padding="lg">` drew a
  rule inset 1rem over content inset 1.5rem, and `<Card padding="none">` gave a
  bleed a `-1rem` margin that carried it a centimetre PAST the card's edge and
  hung the content outside the border. Both now read the resolved padding step
  from context.

- **A `Card.Bleed` inside a *standalone* header did nothing.** The section
  published "am I inside a card" where the bleed needed "how much padding is
  above me" — and a standalone header pads itself, so the answer was `false`
  when the padding was real.

- **`highlight` was a no-op in dark mode.** It carried
  `dark:before:bg-transparent`, so the prop did nothing at all in the mode that
  needs it most — a dark surface has no border contrast of its own, which is
  why Flux turns its equivalent on by default.

### Not copied from Flux, on purpose

- **The `--flux-bleed-*` CSS-variable protocol.** Flux's padding sits on the
  CARD, so a descendant has no way to know how far it must reach, and it needs
  published custom properties to tell it — a public CSS API to version forever.
  Ours sits on the card's direct CHILDREN, so the distance is always exactly one
  padding step and `Card.Bleed` can look it up. Arithmetic instead of a contract.

- **`body="inset"` / `body="flush"`.** A nested `<Card variant="soft">` already
  composes an inset body, and `Card.Bleed` already composes a flush one. A prop
  for it would be a second way to say the same thing.

- **A `Card.Heading` / `Card.Subheading` pair.** `Heading` already ships an
  11-step size ramp. Forking a card-local copy would give two answers to "how
  big is a heading", and they would drift.

## [5.29.1] - 2026-09-29

### Fixed

- **Documented how to theme `color="brand"` per mode, in the file a consumer
  actually receives.** 5.29.0 explained the three brand variables in a comment
  in `src/styles.css` — and the build emits `@theme` without comments, so none
  of it reached anyone who installed the package. The guidance now lives in
  `README.md`, which ships.

  The part worth having: **`--color-brand` and `--color-brand-contrast` are a
  pair and must turn over together.** Repointing one for dark mode is the
  obvious move and it fails QUIETLY — the surface goes pale while the label
  stays white on top of it, and on `ghost` / `outline`, where brand is the
  label rather than the surface, a brand that stayed dark puts dark text on a
  near-black background. Nothing errors; it is simply unreadable.

  ```css
  .dark {
    --color-brand: #BFD7EA;
    --color-brand-contrast: #003057;
  }
  ```

  `--color-brand-hover` usually needs no per-mode value.

  Reported by the consumer who drove #30, from five ghost buttons that made it
  real rather than theoretical. No code changed.

## [5.29.0] - 2026-09-29

### Added

- **`color="brand"` on every component that takes a colour** — `Button`,
  `Badge`, `Callout`, `Progress`, `Switch` and `Timeline.Item`. Requested in
  #30 by a consumer with 164 call sites reading `color="violet"` to mean "our
  primary action"; their brand is navy, so every one of those was indigo-ish,
  and `ButtonColor` was a closed union of the 22 Tailwind hue names with no
  escape hatch.

  `brand` is not a hue. It resolves through **three** CSS variables a host sets
  once:

  ```css
  :root {
    --color-brand: #003057;
    --color-brand-contrast: #ffffff;  /* text/icons ON the brand colour */
    --color-brand-hover: #D4A017;     /* need NOT be a shade of brand */
  }
  ```

  **Three rather than one, and that is the whole design.** A generated hover
  assumes "same hue, darker". A brand palette need not work that way — the
  reporter's hover is gold on a navy brand, which no amount of arithmetic
  recovers from navy. So the host states the hover instead of the kit guessing
  it. The tinted variants (`outline`, `ghost`, `soft`) derive from the same
  three via opacity modifiers, which is what lets three variables cover four
  variants without asking anyone for a whole 50–950 scale.

  Defaults keep the kit's violet, so a host that sets nothing sees no change.

  `--color-brand` had existed in `styles.css` since before this release with
  nothing in the kit reading it. That was not quite a dead token — Tailwind v4's
  `@theme` generates `bg-brand` / `text-brand` utilities from it, so a host could
  already paint its own markup. The gap was one-directional: nothing in the kit
  could be pointed at it.

### Changed

- **`Color` (and therefore `ButtonColor`) gained the member `"brand"`.** Runtime
  behaviour is purely additive and every existing hue is untouched.

  **What you must do:** nothing, unless you wrote an exhaustive
  `Record<Color, …>` or a `switch` over `Color` in your own code. Those will now
  fail to compile with a missing `brand` case, which is the compiler correctly
  telling you there is a colour you do not handle. Add the one entry. If you
  would rather not, type your map against the hue names directly instead of
  against our union.

  `COLORS` also gained `"brand"`, since it is documented as every value of
  `Color` and is what an exhaustive map is meant to be built from.

## [5.28.1] - 2026-09-28

### Fixed

- **`contentEditableAdapter.replaceRange` flattened the element, so `InputTag`
  could only ever insert ONE tag into a contenteditable that renders anything.**
  Reported in #29 by a consumer whose entire surface is a contenteditable: the
  first pill vanished on the second insert, and the characters around the insert
  were eaten, because `start` / `end` index the visible text while the host's
  `insert()` returns a marker of a different length — so the slice drifted by
  the difference every time.

  The cause was `el.textContent = next`, which destroys every element child.
  `caretIndex()` and `setCaret()` already node-walked correctly; `replaceRange`
  was the one place reaching for `textContent` as BOTH reader and writer, and
  reading a flattened string is fine while writing one back is what threw the
  elements away.

  It now resolves both indices through the same walk `setCaret` uses (extracted
  as a shared `locate`) and edits through a `Range` — `deleteContents()` +
  `insertNode()` — so nodes outside the range survive by construction, and the
  caret anchors on the node just written rather than on an offset that has
  moved.

  **What you must do: nothing.** A plain-text contenteditable behaves exactly as
  before; this only adds behaviour where element children exist, which is the
  case that used to lose them. If you wrote your own adapter to work around
  this, you can delete it.

## [5.28.0] - 2026-09-28

### Fixed

- **`FileUpload`'s `accept` and `multiple` props were wired to nothing.** Both
  were declared on `FileUploadProps`, so they were real props to anyone reading
  the types or asking an agent to compose the component. Neither was
  destructured in the root, neither reached the hidden `<input>`, and neither was
  consulted when files were added. `accept="image/*"` filtered nothing in the
  browse dialog and accepted any dropped file; `multiple={false}` sat beside an
  input that hard-coded `multiple`.

  **`accept` is now enforced on BOTH paths, and the drop path is the one that
  matters.** A browser enforces `accept` in the file picker only — a
  drag-and-drop never opens a picker, so forwarding the attribute alone would
  still have let a `.exe` dropped onto an image-only zone through. A new
  `matchesAccept` implements the HTML `accept` grammar (extensions, exact MIME
  types, `type/*` wildcards, case-insensitive) and filters dropped files with it.
  Extension rules match the file NAME, because a dropped file frequently reports
  an empty `File.type` — that is the common case, not an edge one.

  **What a consumer must do: check whether you pass `accept` to `FileUpload`.**
  If you do, files that previously got through will now be refused — which is
  what you asked for, but it is a real behaviour change rather than a no-op, and
  it is why this is a minor rather than a patch. If you were relying on the prop
  being ignored, remove it. If you pass neither prop, nothing changes: an absent
  `accept` constrains nothing and `multiple` still defaults to `true`.

  `multiple={false}` now sets the input attribute and caps the selection at one
  file, applied exactly the way `maxFiles` is (first-wins, not replace-last) so
  the two props cannot disagree about what a single-file upload means.

  `FileUpload` had **no tests at all**; it now has eight, four of which fail
  against 5.27.1.

## [5.27.1] - 2026-09-20

### Fixed

- **A wide `leading` / `trailing` no longer renders on top of the value.**
  These adornments are absolutely positioned over the input, so they take no
  space in flow and the input is padded by hand to keep text clear of them. That
  padding was a fixed `pl-9` / `pr-9` — 36px, sized for a single icon — while the
  adornment sits at `left-3` (12px), leaving 24px of room.

  `leading="https://"` is roughly 50px, so the protocol and the value drew on top
  of one another. Reported on the live showcase.

  The width is now **measured** rather than assumed, because these props accept
  arbitrary content — a currency code, a unit, a protocol, a short label — and no
  fixed padding can be right for all of it. A `ResizeObserver` re-measures when a
  webfont swaps in or the adornment's content changes.

  **What to do:** nothing. The fixed padding remains the pre-measure fallback, so
  server-rendered and first-paint output is unchanged, and an icon-sized
  adornment lands on the same 36px it always did.

## [5.27.0] - 2026-09-14

### Added

- **`<PromptInput>` attaches a pasted image.** Pasting a screenshot into the
  composer now adds it as an attachment, with the `File` and its MIME type, just
  like a drop or the picker. There was no paste handler at all, so a pasted image
  did nothing: no chip and no error. A host that swapped its own paste-capable
  textarea for `PromptInput` (flabs did) lost the feature without noticing.

  Files attach only when the clipboard carries no plain text. Word, Excel and
  most editors put a picture of the selection beside the text, and attaching
  that would turn every pasted sentence into a screenshot of the sentence. A text
  paste is left entirely to the browser.

  **What you must do:** nothing. If your host already handled `paste` on an
  element wrapping `PromptInput`, an image paste now attaches here as well, so
  remove your handler or you will get the image twice.

## [5.26.0] - 2026-08-23

### Fixed

- **`<Callout>` forwards its rest props** (#28). It destructured its six named
  props and spread nothing, so everything else was accepted and discarded:

  ```tsx
  // Compiled. Rendered. The attribute was nowhere in the DOM.
  <Callout data-my-handle="x" color="red">…</Callout>
  ```

  **TypeScript could not catch this.** A hyphenated JSX attribute is always
  allowed and never checked against a component's props type, so `data-*` on a
  Callout typechecked and vanished — accepted silently and dropped silently,
  with no signal at compile time or run time. It also made Callout the odd one
  out: `Badge`, `Button`, `Table.Cell`, `Table.Row` and `Table.Column` all
  already spread rest.

  Found building `fancy-trading-ui`, where **four** agent handles were dead for
  this reason — each with a passing test, because the tests asserted on
  rendered text rather than on the handle.

  `CalloutProps` now extends `HTMLAttributes<HTMLDivElement>`, and the spread
  sits last, so `id`, `aria-*`, event handlers and `role` all reach the element.
  `role="alert"` remains the default and is now overridable — a static
  informational callout no longer has to announce itself assertively.

  **What you must do: nothing.** This only adds props that were previously
  discarded. If you worked around it by moving a handle onto a wrapping
  element, that still works; you can now move it back.

## [5.25.0] - 2026-08-23

### Fixed

- **`<Card>` padding now reaches every direct child, not only `<div>`
  children.** `padding` compiled to `[&>div]:px-4`, so the TAG a caller
  happened to choose silently decided whether that child was padded. A card
  mixing element types came out half-padded:

  ```tsx
  <Card>
    <div>Backend & headless</div>   {/* inset 16px */}
    <p>PHP / Node packages…</p>     {/* flush against the border */}
  </Card>
  ```

  Nothing in the caller's code hinted at the rule, so the result read as a bug
  in the card rather than in the markup — it was found on the showcase's
  `/packages` page, where a description paragraph and a footer link sat hard
  against the border while the header and thumbnail strip beside them were
  correctly inset.

  **What you must do: nothing, unless you were compensating for this.** Any
  non-`<div>` direct child of a `Card` now picks up the card's padding. If you
  had added your own `padding-inline` to such a child to work around the gap,
  remove it or you will get the inset twice. If you genuinely want a
  full-bleed child, use the same escape hatch `Card.Media` uses — `!px-0
  !py-0` — which keeps working and is now reachable from any tag.

## [5.24.0] - 2026-08-20

Both from putting `<Progress>` on the showcase's player level meter, filed as
#26 and #27. They are one shape — the component decided everything and the
caller could not reach past the outer wrapper — and they failed differently.

### Added

- **`trackClassName` and `fillClassName` on `<Progress>`** (#27). `className`
  reached only the outermost of three nested elements, so the track
  (`bg-zinc-200`) and the fill were unreachable, and `color` takes a single
  palette name — a gradient was not expressible at all. The showcase shipped a
  solid colour in place of its brand gradient rather than reach in with
  `className="[&>div>div]:…"`, which hard-codes this component's DOM shape into
  a consumer and breaks silently, still rendering but unstyled, the first time a
  wrapper is added.

  Named for the ROLE, not the element, so one vocabulary covers both variants:
  on `variant="circular"` they land on the ring's background and value circles.

  ```tsx
  <Progress value={xp} max={next} fillClassName="bg-[linear-gradient(90deg,#7dd3fc,#818cf8_55%,#c4b5fd)]" />
  ```

### Fixed

- **`<Progress>` can be named, and can say what its number means** (#26). It
  announced as *"progress bar, 42%"* — 42% of what was not recoverable from the
  control. `ProgressProps` was a closed interface and the component had **no
  rest spread**, so `aria-label`, `aria-labelledby` and `aria-valuetext` had no
  route in at either the type or the runtime level. Unlike #24 this needed both.

  `ProgressProps` now extends `HTMLAttributes<HTMLDivElement>` (minus `color`,
  which here is a palette name rather than the legacy HTML attribute) and the
  rest props are spread onto the `progressbar` element in both variants. That
  brings `aria-valuetext` with it, which is the right answer for a meter whose
  scale is not a percentage:

  ```tsx
  <Progress
    value={1240} max={2500}
    aria-labelledby="level-heading"
    aria-valuetext="1,240 of 2,500 XP to Level 6"
  />
  ```

  **Nothing to do on upgrade** — additive, and a bar with no ARIA props renders
  exactly as before.

  Not done, and deliberately left open on #27: the custom-property route
  (`--fancy-progress-fill` and friends) for consumers who theme centrally rather
  than per-call-site. That is a kit-wide decision about how components expose
  theming hooks, and #23 is the reason not to add one casually — a property that
  is set but never read is worse than none, because the doc comment then
  promises a hook that does nothing.

## [5.23.1] - 2026-08-20

### Fixed

- **`<Grid>` now applies its own gutter, because 5.23.0's column cap could be
  wrong by exactly one column.** That release drew the gutter with a Tailwind
  `gap-*` class and hard-coded the matching length beside it for the cap
  arithmetic. Those are two values for one thing, and in the showcase they
  disagreed by 2px — the class resolved to 14px in context while the arithmetic
  assumed 12px. That was enough: N tracks plus N-1 gaps overflowed the row, and
  `auto-fit` responded by fitting N-1. A grid asked for 3 rendered 2, with both
  numbers individually defensible and nothing to see in the markup.

  The gutter now comes from `--fancy-grid-gap`, the same property the cap
  divides by, so the spacing in effect and the spacing in the maths cannot
  disagree.

  **If you override a `<Grid>`'s gutter with a `gap-*` class, that stops
  working** — the grid sets `gap` itself now, and an inline style beats a class.
  Set `--fancy-grid-gap` instead, which moves the gutter AND keeps the column
  cap correct:

  ```tsx
  <Grid cols={3} style={{ "--fancy-grid-gap": "2rem" } as CSSProperties}>
  ```

  The `gap` prop (`"sm" | "md" | "lg"`) is unchanged and is still the normal way
  to ask for a gutter.

  Found by the browser, not the suite: jsdom cannot compute grid layout, so the
  tests could confirm the template referenced the property but never that the
  resulting column count was right.

## [5.23.0] - 2026-08-20

All three of these were found by one consumer — the showcase's `/packages`
rebuild — and filed as #23, #24 and #25.

### Fixed

- **`<Grid cols>` now does something while `responsive` is on.** It did not.
  The responsive track template was a fixed
  `repeat(auto-fit, minmax(min(100%, 16rem), 1fr))` with no reference to the
  column count, so a grid asked for 2 and a grid asked for 5 laid out
  identically, and the only way to get a real count was `responsive={false}` —
  which then had no breakpoints at all. `cols` is now a CEILING: at most that
  many, fewer as the grid narrows.

  **This will change how existing grids look, so check the ones you have.** Any
  `<Grid>` wider than `cols × 16rem` was rendering MORE columns than it asked
  for and will now cap correctly — that is the fix, but it is a visible change
  and it is the reason this entry leads. Grids at or below that width are
  unaffected. If you actually wanted "as many as fit", say so explicitly with a
  high `cols`.

  `--fancy-grid-cols` is now genuinely load-bearing. The doc comment has always
  advertised it as the single place to override column behaviour in CSS; it was
  set by the component and read by nothing, so overriding it did nothing. A
  companion `--fancy-grid-gap` is published for the same reason — the cap has to
  know the gutter, or N tracks plus N-1 gaps overflow the row and `auto-fit`
  quietly drops to N-1.

  The existing test named *"lays out the requested columns"* passed throughout,
  because it asserted only that the property was **set**. Two tests now pin that
  the template **reads** it.

- **`MultiSwitch` accepts the DOM attributes it already forwards.** It spreads
  its rest props onto the container, so `style`, `data-*` and `aria-*` all
  worked at runtime — while `MultiSwitchProps` extended `InputBaseProps` alone
  and the compiler rejected every one of them. Implemented and unreachable.
  `MultiSwitchProps` now also extends `HTMLAttributes<HTMLDivElement>` (minus
  `onChange`, which would offer a handler that never fires — this control
  reports through `onValueChange`).

  **Nothing to do on upgrade.** Purely a widening: props you could already pass
  still typecheck.

- **A labelled `MultiSwitch` or `RadioGroup` is now actually named.** `<Field>`
  renders `<label for=…>`, and a `<label>` only names *labelable* elements —
  input, select, textarea, button. Both of these controls are
  `div[role="radiogroup"]`, which is not one, so the label sat beside an unnamed
  group and looked like it had done its job. (`RadioGroup` passed no `htmlFor`
  at all, so its label named nothing whatsoever.) Both now point
  `aria-labelledby` at the rendered label.

  **Nothing to do on upgrade** — unless you added your own `aria-label` to work
  around this, in which case yours still wins and you can now drop it.

### Added

- **`labelHidden` on every `Field`-wrapped input** — `Input`, `Textarea`,
  `Select`, `DatePicker`, `Slider`, `CheckboxGroup`, `RadioGroup`,
  `MultiSwitch`. Keeps the label in the accessibility tree and out of the
  layout.

  For a control whose options already say what it does — a filter toolbar's
  segmented switches — where a visible label is noise but an unnamed control is
  a bug. Before this the choices were an unnamed control or a label the design
  does not have, and the silent one is the one that ships.

  It is `labelHidden` and not `hideLabel` because `Input` has used `hideLabel`
  since the reveal toggle shipped, for that toggle's accessible label ("Hide
  password"). Different concept, and renaming a 5.x prop to free the name would
  be breaking for the sake of a nicer word.

## [5.22.0] - 2026-08-19

### Changed

- **`clsx` is no longer a dependency.** It was a *runtime* dependency, so it
  shipped to every consumer of this package, and its last commit was **801 days**
  old. Under the suite's rule that third-party code must be both approved and
  actively maintained, it fails — and it is roughly twenty lines of logic that
  owning costs less than carrying.

  `cn()` behaves identically. Its contract was pinned by tests written against
  `clsx` *before* the swap, and those same tests pass unchanged after it:
  falsy values dropped (including `0` and `""`), truthy numbers kept, arrays
  flattened recursively, object keys taken when truthy.

  `tailwind-merge` deliberately stays. Deciding which of two conflicting
  Tailwind utilities wins requires modelling the whole utility space, which is
  emphatically not twenty lines, and it is actively maintained.

  **Nothing to do on upgrade.** `ClassValue` is now exported from this package
  rather than re-exported from `clsx`; if you imported the type from `clsx`
  yourself, that is still your own dependency and unaffected.

## [5.21.0] - 2026-08-18

### Added

- **Light / dark / system theming, in the kit rather than in every app.** This
  package already owned the dark contract -- `styles.css` redefines the whole
  `--color-secondary-*` scale under `:where(.dark)` -- but nothing here decided
  when `.dark` was on, so every consumer hand-rolled that half. Every hand-rolled
  copy we have looked at had the same two holes:

  - **No live listener.** The OS preference was read once at boot, so changing
    the system theme with the page open did nothing. That is a default, not a
    system mode.
  - **No way back.** Choosing light or dark wrote to storage forever, leaving
    "follow my system" unreachable after a single click.

  Both come from storing `"system"` as a third value. Here it is instead the
  *absence* of a stored choice, which makes following the OS the natural
  resting state.

  ```ts
  import { initTheme, useTheme } from "@particle-academy/react-fancy";

  initTheme();                                   // once, as early as possible

  const { preference, resolved, setPreference } = useTheme();
  ```

  `initTheme()` applies the theme and starts following the OS, returning a
  disposer. `useTheme()` re-renders on change -- including when the OS flips
  underneath a `system` preference. Also exported: `getThemePreference`,
  `setThemePreference`, `resolveTheme`, `subscribeTheme`, `THEME_STORAGE_KEY`.

  **Nothing to do on upgrade** -- this is additive, and nothing here applies a
  theme unless you call `initTheme()`. If you already hand-roll this, the
  storage key defaults to `fancy-ui.theme`, which is the one the showcase used,
  so adopting it keeps a returning visitor's saved choice rather than resetting
  it. Pass `initTheme({ storageKey })` if yours differs.

  Every export is SSR-safe, and `useTheme` renders `system` / `light` on the
  server and syncs in an effect -- reading the real theme during render is the
  hydration mismatch this project has already chased down more than once.

## [5.20.0] - 2026-08-11

### Added

- **`preload` on `AudioViewer` and `VideoViewer`**, defaulting to `"metadata"`.

  Both wrapped a media element and forwarded `controls`, `autoPlay` and `loop`
  but not `preload`, so the browser decided — and Chrome decides `"auto"` for
  `<audio>`. Rendering the component downloaded the entire file. Measured on the
  Fancy showcase: one audio tile on the package grid transferred **995 KB**
  before anyone pressed play.

  `"metadata"` is enough for duration and the scrubber, which is all a viewer
  needs before someone decides to listen. Pass `"none"` for a thumbnail that
  should cost nothing, or `"auto"` to restore the eager behaviour.

  **What to do:** nothing, unless you were relying on the file being fully
  buffered by the time a user pressed play — in that case pass `preload="auto"`
  explicitly. The expensive option is now the one you opt into.

## [5.19.0] - 2026-08-11

### Added

- **`Sidebar` takes an `embedded` prop** — no right border, no background, and
  full width instead of the fixed `w-60`, for a sidebar living inside a
  container that already owns its surface.

  The defaults are right for the standalone app rail and actively wrong inside
  a card: a 240px rail in a 300px panel draws its right border 240px in, which
  reads as a stray vertical line slicing the panel rather than an edge, and the
  opaque background sits as a lighter block over the card behind it. Both were
  visible on the Fancy UI Curriculum's lesson list.

  Chrome only — collapsing still works, and a collapsed rail keeps its fixed
  narrow width.

  Not a `className` fix: neutralising `border-r`, `bg-white`,
  `dark:bg-zinc-900` and `w-60` from outside takes four `!important` utilities
  that every embedding host has to rediscover, and that rot the moment the base
  classes change.

## [5.18.0] - 2026-08-11

### Added

- **`FileBrowser` can create folders, if the app opts in.** Supply
  `onCreateFolder` and the toolbar grows a "New folder" button; leave it off and
  nothing renders. The handler IS the opt-in — a separate `showNewFolder` flag
  would let the two disagree, and a visible button wired to nothing is the
  failure this shape rules out.

  ```tsx
  <FileBrowser
      provider={{ loadChildren }}
      onCreateFolder={async ({ parentPath, name }) => {
          await api.mkdir(`${parentPath}/${name}`);
      }}
  />
  ```

  An inline input, not `window.prompt`: a prompt blocks the event loop, cannot
  be themed, is unusable on mobile, and has no handle an agent could target.

  The browser validates before your handler is called — empty names, a name
  already taken in that directory (files count), path separators, `.` and `..`.
  It knows what is in the folder and you would have to round-trip to find out.
  It does NOT guess at case-sensitivity, reserved device names or length limits;
  those depend on a filesystem it cannot see, so **rejecting the promise is a
  supported outcome** and the message lands on the form.

  In provider mode a resolved promise reloads that directory so the folder
  appears. A rejected one does not — reloading after a failure hides it behind
  an unchanged listing.

  Handles for agents and tests: `data-react-fancy-file-browser-new-folder`,
  `-new-folder-input`, `-new-folder-submit`, `-new-folder-cancel`,
  `-new-folder-error`.

- **`FileBrowser.NewFolder`** is exported separately, for hosts composing their
  own toolbar out of the parts.

- **`validateFolderName(name, siblings)`** — the same rule the component uses,
  exported so a host can pre-flight a name it is about to submit programmatically.

## [5.17.1] — 2026-08-11

### Fixed

- **A `Modal` could grow taller than the screen, and its content became
  unreachable.** Only `size="full"` carried a max-height. `sm`, `md`, `lg` and
  `xl` — including the `md` default — were width-constrained and vertically
  unbounded, so a long modal simply extended past the bottom of the viewport.

  No scrollbar appeared, because there was nothing to scroll: the box got
  taller instead of overflowing. `ModalBody` has always had
  `flex-1 overflow-y-auto` and the panel has always had `overflow-hidden` — the
  entire scrolling mechanism was present and inert, waiting on the one
  constraint that makes it engage.

  Every size is now capped at `calc(100dvh - 2rem)`, with a `100vh` fallback
  listed first for engines that do not know `dvh`. `dvh` rather than `vh`
  deliberately: on mobile `100vh` is the tallest the viewport ever gets, so a
  `vh` cap still runs under the browser chrome on exactly the devices with the
  least room.

  `ModalBody` also gains **`min-h-0`**, which is load-bearing rather than
  tidying. A flex child defaults to `min-height: auto` and refuses to shrink
  below its content, so without it the body would push the panel through its
  own new max-height and the scrollbar still would not appear.

  **What you must do:** nothing. A modal that fit before is unchanged; one that
  did not now scrolls internally. If you had worked around this with your own
  `max-h-*` and `overflow` on `Modal` or `Modal.Body`, those still win — they
  are on the same elements and later in the class string — so nothing breaks,
  but you can now delete them.

## [5.17.0] — 2026-08-10

### Changed

- **BREAKING — `Field` no longer spaces itself. Its container does.** The
  stylesheet shipped an adjacent-sibling rule:

  ```css
  [data-react-fancy-field] + [data-react-fancy-field] { margin-top: 1rem; }
  ```

  A sibling selector has no idea which way its parent lays children out.
  Stacked vertically that read as spacing; inside a `grid-cols-2` row it pushed
  the right-hand cell 16px down — and `items-start` could not fix it, because a
  margin is not alignment:

  ```jsx
  <div className="grid grid-cols-2 gap-4 items-start">
    <Field label="Class">…</Field>
    <Field label="Type">…</Field>   {/* ← sat 16px lower */}
  </div>
  ```

  The only escape was wrapping every `Field` in a plain `<div>` so each became
  an only-child. Needing a wrapper per field to put a component in a grid is
  the tell that the spacing was in the wrong place.

  **What you must do:** add spacing to the containers that stack fields —
  `space-y-4` on the wrapper, or `gap-4` if it is already flex or grid. One
  class per form, not per field:

  ```diff
  - <div>
  + <div className="space-y-4">
      <Field label="Name">…</Field>
      <Field label="Email">…</Field>
    </div>
  ```

  **How to find them:** anywhere two or more `Field`s share a parent that sets
  no `gap` or `space-y-*`. If your form already sat inside a flex/grid parent
  with a `gap`, or holds a single `Field`, nothing changes. Grid and flex-row
  layouts are *fixed* by this — they need no edit and stop being misaligned.

  Why a breaking change rather than an opt-out attribute: an opt-out leaves the
  default wrong and makes every future grid layout pay for it, and the amount
  of consumer code silently relying on a component to space its own siblings
  only grows. `gap` exists for this.

  Reported by a consuming app, with the correct diagnosis and the correct root
  fix. Reproduced in a real browser against the shipped CSS before changing
  anything, and the showcase's own 54 stacked call sites were migrated in the
  same change.

## [5.16.0] — 2026-08-10

### Added

- **`JsonEditor`** — a key/value editor for arbitrary JSON, nested to any depth,
  where a `keyMap` imposes a data type on chosen paths and that type drives both
  how a value is displayed and which input edits it.

  ```tsx
  <JsonEditor
    value={config}
    onChange={setConfig}
    keyMap='{"user.age":"number","tags.*":"string","role":{"type":"enum","options":["admin","member"]}}'
  />
  ```

  **`keyMap` is a JSON string, not an object**, and an already-parsed object is
  deliberately not accepted. A string survives an MCP tool call, a config
  column, a `data-*` attribute or a form field intact; a live object does not.
  It is parsed once per distinct string, which a test asserts with a
  call-counting spy rather than by inspection.

  Paths are **dotted patterns with `*` as a single-segment wildcard** —
  `orders.*.total` — chosen over a nested mirror because a mirror is ambiguous
  the moment a key needs both a type and typed children, and needs a magic
  `$type` escape to disambiguate. Specificity is literal-segment count, ties
  broken by last-declared. A literal dot escapes as `\.`.

  Types: `string`, `text`, `number`, `integer`, `boolean`, `date`, `datetime`,
  `enum`, `secret`, `url`, `email`, `color`, `json`, `object`, `array`. With no
  rule the type is inferred from the value.

  **A value that contradicts its declared type is never coerced and never
  dropped.** It keeps its real value, renders through the raw text editor — the
  only control that can both hold and repair `"thirty-six"` in a `number` field
  — and the row reports `data-conflict="true"`. Typing reaches the same state:
  numeric fields commit on blur rather than per keystroke (a controlled number
  input eats the `.` in `1.5`), and unparseable text is stored verbatim as a
  string so the conflict is visible instead of silently becoming `0`.

  Two failure modes are kept distinct, because collapsing them is how a typing
  feature quietly stops typing things. An unusable `keyMap` **string** yields no
  rules, sets `data-keymap-error`, and says plainly that values are untyped — it
  never throws and never silently renders an untyped editor. A single malformed
  **rule** is dropped and reported while the rest of the map stays in force, so
  one typo cannot disable forty rules.

  Human+: controlled `value` + `onChange(next, edit)` with no private copy;
  stable `data-react-fancy-json-editor-*` handles carrying `data-path`, plus a
  `role="tree"` DOM so an agent addresses `[data-path="orders.2.total"]` in one
  selector; `pendingMode` for staged accept/reject; `onActivity` on every
  commit. `applyJsonEdit`, `parseKeyMap` and `findJsonConflicts` are exported
  pure and non-mutating — the surface a bridge needs.

  62 tests. Built from the kit's own `Input`, `Textarea`, `Select`, `Switch`,
  `DatePicker`, `ColorPicker`, `Button`, `Badge`, `Callout` and `useInlineEdit`
  — which is what gives `mode="view"` click-to-edit for free.

### Fixed

- **`data-*`, `aria-*` and `id` now reach the DOM on `ColorPicker`.** It had no
  `...rest`, so a handle put on it was dropped — the same defect swept out of
  `Switch`, `Checkbox` and friends in 5.8.0 (#22), which this component was not
  part of. Found by building `JsonEditor` on top of it: a `color`-typed field
  could not carry the handle its own row needed.

  Both roots are covered. The component renders a different element in `view`
  mode than in `edit` mode, so a spread on only one of them would make the
  handle appear and disappear with an unrelated prop.

- **`Table.Column` now announces its sort state with `aria-sort`.** The column
  already computed whether it was the sort key and in which direction, and spent
  both entirely on rendering a ▲/▼ glyph. Nothing reached assistive technology,
  so a sortable table sounded exactly like a static one and activating a header
  produced no feedback at all.

  ```html
  <!-- before -->  <th class="…">Name ▲</th>
  <!-- after  -->  <th class="…" aria-sort="ascending">Name ▲</th>
  ```

  A sortable column that is not the current key is now `aria-sort="none"`, which
  is deliberately not the same as omitting the attribute — it says "this sorts,
  but is not sorted right now". A **non**-sortable header still gets nothing,
  because claiming otherwise invites someone to activate an inert control. The
  arrow glyph is now `aria-hidden`, so it is no longer read out as stray text
  next to the real state.

  **What you must do:** nothing, unless you have CSS or tests keyed on the
  absence of the attribute — a selector like `th:not([aria-sort])` will stop
  matching sortable headers. Passing `aria-sort` yourself overrides the computed
  value, which is what a server-sorted table needs.

- **`data-*` and `aria-*` props now reach the DOM on `Table`, `Table.Head`,
  `Table.Body` and `Table.Column`.** They named every prop they used and had no
  `...rest`, so anything unrecognised was dropped — the same defect fixed for
  `Table.Row` in 5.8.0 and `Table.Cell` in #5. (#19)

  Those two were fixed because they were the two reported. Auditing the rest of
  the family in one pass — which is what the 5.8.0 entry said it had done for
  the *form* controls — found the four above still carrying it. `Table.Column`
  was the one that mattered: it is a `<th>`, so it is where `scope` and
  `aria-sort` belong.

  As elsewhere, the spread comes **before** the component's own attributes, so a
  passed prop cannot clobber the internal `data-react-fancy-*` marker,
  `className`, or the sort handler.

- **`Table.Column` no longer discards a caller's `onClick`** on a sortable
  column. It set its own handler unconditionally, so passing one was accepted
  and silently ignored. Both now run, the caller's first.

## [5.15.0] — 2026-08-09

### Added

- **`Container`, `Section` and `Grid`** — the layout primitives the kit did not
  have. Story #170, task 228, which the report calls "the highest-leverage gap
  found so far".

  ```tsx
  <Container as="main">
    <Section divider><Grid cols={3}>…</Grid></Section>
  </Container>
  ```

  All twenty Swiss-family gallery styles hand-rolled the same three things: a
  page container with a max width, section rhythm, and a modular grid.

  The obvious objection is that Tailwind already has `max-w-*`, `py-*` and
  `grid-cols-*`. What got repeated twenty times was not the utilities though —
  it was the **decisions**: how wide the page reads, how much air between
  sections, when the grid collapses. Twenty copies of a decision drift. These own
  the decision and leave the styling replaceable, the same split `Eyebrow` makes.

  Three details worth knowing:

  - `Container` and `Section` take `as`, because a container is often a `<main>`
    and forcing a `<div>` makes you wrap it.
  - `Grid` sets its column count through a **custom property and inline
    `grid-template-columns`**, not a `grid-cols-N` class. N is a prop, and
    Tailwind cannot generate a class it never sees in source — that is precisely
    what each hand-rolled copy worked around differently.
  - `Grid` collapses responsively by default, with `responsive={false}` for grids
    that are genuinely fixed and look broken when they collapse.

## [5.14.0] — 2026-08-09

### Added

- **`StatList`** — the mono figure stack (`70 packages / 261 components / MIT
  licensed`). Story #170, task 224.

  ```tsx
  <StatList items={[{ value: 70, label: "packages" }]} />
  ```

  The Inspiration index and `/packages` each hand-rolled this from tokens. That
  is the gallery working as intended — it stress-tests the kit and what it
  hand-rolls is the gap list — but the list only pays off when the gap comes
  back here, otherwise every surface keeps a copy and they drift.

  Takes `items` as **data rather than children**, because what those surfaces
  repeat is a shape, not a layout — and a data prop is what an agent can emit,
  which children are not. Each row carries a `data-stat` handle so a figure can
  be addressed rather than counted.

## [5.13.1] — 2026-08-09

### Fixed

- **5.13.0 never reached npm.** Its publish died with
  `ERR_WORKER_OUT_OF_MEMORY`: 5.13.0 raised the heap in `scripts.build`, but
  `prepublishOnly` invoked `tsup` directly and went straight past it, so the
  release path OOMed while CI was green.

  Every script now builds one way, through `npm run build`. Two routes to the
  same build is the actual defect — fixing only the one I happened to be looking
  at is what shipped a tag that could not publish.

## [5.13.0] — 2026-08-09

### Added

- **Per-component subpath exports.** (#21)

  ```tsx
  import { Badge } from "@particle-academy/react-fancy/badge";
  ```

  84 subpaths, one per component. **`.` stays the barrel**, so every existing
  import keeps working unchanged — this adds entry points, it does not move any.

### Fixed

- **A consumer importing one component no longer pays for all of them.**

  `dist/index.js` was ~660 kB exporting ~140 names, and tree-shaking could not
  rescue it from outside: the bundle carried hundreds of top-level initialiser
  calls, which a bundler must keep and which transitively retain most of the
  graph. The reporter's smallest route shipped ~931 kB of kit to render a form
  with four inputs.

  Measured by bundling a consumer that imports **only `Badge`**, minified,
  React external:

  | | bytes |
  |---|---|
  | published 5.12.0 | **1,133,438** |
  | 5.13.0 | **33,255** |

  The build now emits one entry per component with `splitting: true`, so shared
  code lands in chunks instead of being copied into each entry — without that,
  per-component entries would trade one large download for many duplicated ones,
  which is worse for anyone importing several.

  Note the **barrel itself got the same benefit**: the measurement above is
  identical whether you import from `.` or from `/badge`. Splitting is what made
  the graph reachable to a bundler; the subpaths make it explicit and guaranteed
  rather than dependent on your bundler's tree-shaking.

  **What you must do:** nothing. Switch to subpaths if you like the explicitness,
  but the barrel is no longer the reason your bundle is large.

### Changed

- `npm run build` runs tsup under `--max-old-space-size=8192`. Generating types
  for 84 entries exceeds Node's default heap and the build OOMs without it.

## [5.12.0] — 2026-08-09

### Added

- **`Toast` takes an `action`, so undo can be a button instead of a countdown.** (#18)

  ```tsx
  toast({
    title: "Moved to Claimed",
    action: { label: "Undo", onClick: () => move(id, previousStage) },
  })
  ```

  A timeout-based undo makes the safety of an action depend on how fast someone
  reads, which is worst for exactly the people who need undo most. Without a slot
  a consumer either dropped undo or rebuilt the toast — and a rebuilt one does not
  join the provider's stack, so it overlaps the real ones.

  Three behaviours are baked in rather than left to callers:

  - **A toast with an action does not auto-dismiss.** Expiring the offer is the
    same bug as making undo a timeout. Pass an explicit `duration` to opt back in.
  - Clicking the action runs it and then dismisses — leaving it up invites undoing
    an already-undone action.
  - **`Escape` dismisses**, scoped to the toast rather than the document, so it
    does not fight whatever modal or drawer is already listening.

  The action renders as a real `<button>`, so it is reachable by Tab from wherever
  focus already is. `ToastAction` is exported.

  **What you must do:** nothing. Toasts without an action keep the 5000ms default,
  and there is a test asserting it.

## [5.11.0] — 2026-08-09

### Added

- **`Progress` circular accepts a pixel `size` and an explicit `strokeWidth`.** (#17)

  ```tsx
  <Progress variant="circular" value={62} size={152} strokeWidth={11} />
  ```

  `size` topped out at `lg` (64px) and was written as an **inline style**, with
  the radius, circumference and dash maths computed in JS from that number. So a
  larger ring was impossible rather than awkward: inline styles beat any
  stylesheet rule short of `!important`, and winning that fight would still have
  left the geometry wrong. The reporter built a local ring instead, duplicating
  the circumference maths.

  When no `strokeWidth` is given, a pixel size derives one from the diameter — a
  5px stroke on a 152px ring reads as a hairline. The named scale keeps its exact
  previous values.

### Changed

- The circular SVG now uses a `viewBox` with `width="100%" height="100%"`, so the
  ring follows whatever sizes its box instead of having its dimensions baked in.

- **Named diameters moved from inline styles to shipped CSS**, keyed off
  `[data-react-fancy-progress][data-size="…"]`, so `className` can override them.

  Deliberately not Tailwind classes on the element: a consumer who has not
  `@source`d this package gets no generated utilities, and the ring would render
  with **no size at all**. Shipping them as real CSS works regardless — and
  because 5.9.0 put the stylesheet in `@layer base`, a utility still wins.

  **What you must do:** nothing, unless you were relying on the inline style to
  beat your own CSS. Named sizes render at the same diameters as before, and
  there is a test asserting that.

## [5.10.0] — 2026-08-09

### Fixed

- **`PromptInput` discarded the `File` on drop, so attachments could not be
  uploaded.** (#16) Only `{ id, name, bytes }` survived, so a host could render
  the chip and do nothing else with it — no POST, no `FormData`, no
  send-to-model.

  `PromptAttachment` now also carries:

  ```ts
  file?: File;   // what the user actually attached
  type?: string; // MIME, for hosts that branch on it
  ```

  Additive — existing code reading `name`/`bytes` is unaffected. They are
  optional because an attachment restored from a server has no `File`, but
  anything the user dropped or picked always has one.

  This is the expensive shape of bug: the UI looked finished — chips rendered,
  sizes correct — so it was only discovered when someone wired the upload up and
  found nothing to send. There was no escape hatch either, since attachments are
  internal state with no `value`/`onChange` and no ref.

- **The `📎 attach` button did nothing.** It shipped with a no-op `onClick` and a
  tooltip reading "Drop files here, or click" — an affordance that lied. It now
  opens a real file picker, which also means **keyboard and touch users can
  attach at all**, where before drop was the only route.

### Changed

- Attachment ids now use `crypto.randomUUID()` instead of
  `` `${name}-${Date.now()}-${Math.random()}` ``. Tidier, not a bug fix — the old
  scheme did produce distinct ids, and there is a test asserting it still does.

## [5.9.0] — 2026-08-09

### Fixed

- **Base styles are now in `@layer base`, so a Tailwind utility passed through
  `className` finally wins.** (#20)

  ```tsx
  <Badge className="bg-[#4338CA] text-white">Epic</Badge>  // was silently ignored
  ```

  In the CSS cascade an **unlayered** normal declaration outranks every layered
  one, whatever the specificity — and Tailwind v4 puts utilities in
  `@layer utilities`. The kit shipped its base looks unlayered, so `className`
  utilities could never win. It failed silently and backwards: the class is in
  the DOM, DevTools shows it, nothing warns, and the consumer doing the
  documented thing got a worse result than one reaching for `!important`.

  Note this was **not** solved by the existing `:where()` wrappers. Those drop
  specificity to zero, and a comment in `styles.css` claimed a generated utility
  would therefore win. It would not — specificity is only compared *within* a
  layer. Measured in a browser before and after: the overlay dark-mode rule beat
  a `@layer utilities` background before this change and loses to it now.

  **`base`, not a private layer name.** A `@layer fancy-base` orders by first
  declaration, so whether utilities won would depend on whether you imported this
  file before or after Tailwind. `base` always precedes `components` and
  `utilities`, so it is order-independent and needs nothing from you.

  `@theme` stays unlayered — wrapping it stops Tailwind registering the tokens at
  all, which would turn `bg-brand` and `text-primary-600` back into classes that
  resolve to nothing.

  **What you must do:** check any place you worked around this. Overrides that
  were previously ignored now apply, so a `className` you left in believing it
  did nothing will start taking effect. If you moved tones into your own
  unlayered stylesheet (the documented workaround), that still wins — unlayered
  beats layered — so nothing breaks until you choose to move it back.

## [5.8.0] — 2026-08-09

### Fixed

- **`data-*` and `aria-*` props now reach the DOM** on `Switch`, `Checkbox`,
  `CheckboxGroup`, `RadioGroup`, `MultiSwitch`, `Field` and `Table.Row`. They
  named every prop they used and had no `...rest`, so anything unrecognised was
  silently dropped. (#22, #19)

  ```tsx
  <Switch data-pw-set="digits" … />
  document.querySelectorAll('[data-pw-set]')  // was [] — nothing, anywhere
  ```

  Nothing reported it: React discards unknown props on a component silently,
  TypeScript does not check hyphenated prop names at all, and the component
  renders perfectly. It only shows up when something tries to **address** the
  control — the agent-driving case the component contract exists to protect:

  > Each interactive element has a stable identity (`id`, `data-*`, or a
  > selector prop). Agents never guess DOM.

  The two reported were `Switch` and `Table.Row`; auditing the family in one pass
  found three more, so all of them are fixed and asserted together.

  **Where the handle lands:** the component's own outermost element, which exists
  in every mode. `Switch` renders a `<span>` instead of its `<button>` in view
  mode, and the group components are only wrapped in `<Field>` when a label is
  present — so attaching to the control or the wrapper would have moved the
  handle around depending on unrelated props.

  The spread comes **before** the component's own attributes, so a passed prop
  cannot clobber the internal marker, `className` or the handlers.

  **What you must do:** nothing. This only adds props that previously vanished.
  If you worked around it with `id`, that still works — `id` was always honoured.

## [5.7.0] — 2026-08-09

### Added

- **`<PullQuote>`** — the oversized line lifted out of body copy, with optional
  attribution and a rule-bracketed treatment.

  Twelve gallery styles build one, but the reason this is a component rather
  than a class is the same reason `<Kbd>` renders a real `<kbd>`: of the eight
  quote elements in those styles, **one** was a `<blockquote>` — five were `<p>`
  and two were `<div>` — and **none** used `<cite>`. They all look right and
  none of them says what it is.

  `citeUrl` maps to `<blockquote cite>`, which is the attribute's actual job
  (the source URL) and is routinely confused with the visible `<cite>` element
  (the speaker or work). Separate props so the two cannot collapse into one
  another.

  **What you must do:** nothing. Additive.

## [5.6.1] — 2026-08-09

### Fixed

- **`<Stat>` and `<IndexList>` now carry a stable handle on each PART** —
  `data-react-fancy-stat-value` / `-stat-label`, and `-index-num` / `-index-title`
  / `-index-meta` / `-index-value`.

  Shipped in 5.6.0 with a handle on the root only, which made them unrestylable
  in practice: a consumer styling `.swiss-figure__num` had no selector for the
  figure inside the component, so adopting it meant losing the design. Being
  unrestylable is how twenty-seven separate copies of a figure band happened in
  the first place, so a primitive that cannot be restyled does not solve the
  problem it was built for.

  **What you must do:** nothing. Attributes only.

## [5.6.0] — 2026-08-09

### Added

- **`<Stat>` / `<Stat.Band>`** — a big display figure with a caption, and the
  row it sits in.

  Twenty-seven gallery styles build this, and **five of seventeen forgot
  `tabular-nums`**. That is not cosmetic: in a proportional face a `1` is
  narrower than a `0`, so a row meant to read as a band comes out visibly
  ragged — from one property nobody thinks to look for. It is the default here,
  at every size.

- **`<IndexList>`** — the flush-left numbered index: `num · title · meta ·
  trailing value`, each row optionally a single click target. Thirteen styles
  build it; the sandbox uses a stretched-link treatment in twenty-four places.

  **Exactly one anchor per row, by construction.** The row is `relative` and the
  title's `<a>` carries `after:inset-0`, so the anchor's own pseudo-element
  covers the row. Wrapping the row in an `<a>` instead produces nested anchors
  — issue #418 — which the browser silently restructures, so the server HTML and
  the client tree disagree and hydration fails. A test asserts the invariant.

  The link text stays the title rather than becoming an `aria-label` on an
  invisible overlay, so the accessible name is what you would say out loud.
  `linkAs` takes your router's link component (Inertia, `next/link`) to keep
  client-side navigation.

  **What you must do:** nothing. Both additive.

## [5.5.0] — 2026-08-09

### Added

- **`<Kbd>`** — a keyboard key cap. `<Kbd>K</Kbd>`, or a chord with
  `<Kbd keys={["Cmd", "K"]} />`.

  Twenty `<kbd>` elements across this suite's own showcase carried **six**
  different className recipes for the same thing: rounded, bordered, mono,
  small, with a dark-mode counterpart. None disagreed on intent — they
  disagreed on which greys.

  Two details it puts in one place. `min-w`, because without it a `K` cap is
  visibly narrower than an `Esc` beside it and a row of single letters reads as
  ragged rather than as keys. And `not-italic`, because several UA stylesheets
  italicise `<kbd>` — every hand-rolled copy that happened to set a mono font
  hid that by accident, and the one that did not, did not.

  A chord renders as one `<kbd>` containing per-key caps, with the separator
  `aria-hidden`, so a screen reader announces "Cmd + K" as the single shortcut
  it is rather than as two unrelated keys.

  **What you must do:** nothing. Additive.

## [5.4.0] — 2026-08-09

### Added

- **`<Brand.Mark>`** — the square logo tile: a glyph centred in a rounded
  coloured square, at `sm`/`md`/`lg` or an exact pixel size.

  `Brand` has always taken its mark as a caller-supplied `logo` node, which is
  exactly why four surfaces each rebuilt the same square inline — fixed size,
  rounded, grid-centred, bold, and `shrink-0` so a flex row never squashes it.
  That last one is the detail every hand-rolled copy had to remember.

  **It ships no brand colour, deliberately.** The default is a neutral zinc
  tile and the fill is `className`'s job. A component library inventing your
  brand gradient would be wrong and would be the first thing every consumer
  overrode — and each duplicated copy already pulled its gradient from a token
  class and hand-rolled only the box, so the box is all this owns.

  Decorative by default (`aria-hidden`), which lifts when you pass an
  `aria-label`: a mark beside the brand name is redundant to a screen reader, a
  mark standing alone is not.

- **`<Eyebrow>`** — the mono running head that opens a section:
  `<Eyebrow num="01" label="Selected work" aside="…" rule />`.

  Thirty-six gallery surfaces carry a version of this. What they share is the
  arrangement — a numbered marker, a label, an optional trailing aside, an
  optional hairline — while every one restyles the type, so this owns the
  structure and the uppercase-mono default and gets out of `className`'s way.

  The aside uses `ml-auto` rather than the row using `justify-between`: with
  `justify-between` a single-item eyebrow drifts, and half of them have only
  one item.

  **What you must do:** nothing. Both are additive; `Brand` and every existing
  component render unchanged.

## [5.3.0] — 2026-08-09

### Added

- **`<Card.Media>`** — the fixed-ratio thumbnail region at the top of a card,
  with slots pinned to its corners (`topLeft` / `topRight` / `bottomLeft` /
  `bottomRight`), an `src`, a `ratio` or fixed `height`, and a `background`.

  ```tsx
  <Card interactive>
    <Card.Media src={thumb} background={swatch} height={122}
                topLeft={<Chip>{num}</Chip>} topRight={<Chip>{mode}</Chip>} />
    <Card.Body>…</Card.Body>
  </Card>
  ```

  Four surfaces had each rebuilt exactly this from tokens, and one of them was
  already wrapping `Card` and hand-rolling only this region — which is why it is
  `Card.Media` and not a separate `<MediaCard>`. What was being asked for was
  never a different card; it was a card with a picture in it.

  `background` is not decoration. It shows through while the image loads and
  stays visible if the image never arrives, so a missing thumbnail degrades to
  the intended colour rather than to a hole.

- **`<Card interactive>`** — the hover lift, border/shadow response, and corner
  clipping a grid tile or link card wants. Clipping is part of `interactive`
  rather than always-on, because clipping unconditionally would cut off
  popovers and dropdowns that legitimately overflow a static card.

  **What you must do:** nothing. Both are additive, and a `Card` written before
  this release renders identically — pinned by a test.

## [5.2.0] — 2026-08-09

### Added

- **`<Heading>` reaches display scale.** The `size` scale gains `3xl`–`7xl`,
  mapping to `text-5xl` through `text-9xl`, with tighter tracking at those steps
  (`tracking-tight` at 3xl–4xl, `tracking-tighter` above).

  It stopped at `2xl` before, which is why a hero wanting "typography at maximum
  volume" had to hand-roll its own `<h1>` — a primitive that exists but cannot
  reach the size a design needs is a primitive that gets bypassed.

  **What you must do:** nothing. Purely additive; every existing size renders
  exactly as before, pinned by a test.

  **Note the ramp is semantic, not literal.** These names are steps on a scale,
  not Tailwind class names: `xl` has meant `text-2xl` and `2xl` has meant
  `text-4xl` since this component shipped, and the new steps continue that
  offset. Re-basing so `4xl` meant `text-4xl` would have silently shrunk every
  heading already using `2xl`, so the offset stays and is now documented on the
  prop.

  Tracking is applied to the display steps ONLY — spacing tuned for
  body-adjacent headings reads loose once type is big, and that difference was
  most of why a hand-rolled `<h1>` looked better than the component did.

## 5.1.0 — 2026-08-07

### Added

- **`reveal` on `Input`** — a show/hide toggle for `type="password"`, which the
  component did not have. Consumers were hand-rolling an eye-icon button beside
  the field to get it.

  ```tsx
  <Input type="password" reveal />
  ```

  Optional `revealed` / `onRevealedChange` make the state controllable, and
  `revealLabel` / `hideLabel` replace the default accessible labels.

  Details that are easy to get wrong when hand-rolling it, and are handled here:

  - The toggle is `type="button"`. The HTML default is `submit`, so a reveal
    inside a login form submits the form on every click.
  - It is `tabIndex={-1}`. The path through a login form is field → submit, and
    a reveal in between is a stop most people do not want. It stays reachable by
    click and to screen readers, which carry `aria-pressed` and `aria-controls`.
  - Only the RENDERED type changes. The declared `type` stays `"password"`, so
    `mode="view"` still masks the value rather than printing it.
  - `reveal` on a non-password input is ignored — a reveal on a visible field is
    a button that does nothing.
  - It replaces `trailing` rather than stacking on it; both occupy the same
    corner, and rendering both looks like a bug.

  The icons are inline SVG rather than `<Icon>`, so a password field does not
  depend on an icon set being registered.

## 5.0.0 — 2026-08-04

The kit 0.5 platform floors. **This release changes only what the package
requires — no component API changed, nothing was removed, and nothing was
renamed.** If you are already on React 19 and Node 22, upgrading is a version
bump and nothing else.

### Changed

- **BREAKING — React 18 is no longer supported.** `peerDependencies.react` and
  `react-dom` move from `^18.0.0 || ^19.0.0` to `^19.0.0`.

  **What you must do:** if you are on React 19, nothing. If you are on React 18,
  stay on `react-fancy@4` — it continues to receive fixes on the 0.4 kit line —
  or upgrade your app to React 19 first, then take this release.

  React 18 support was a claim nothing tested. Every build and every test in
  this package has always run against 19 (`devDependencies.react` was `^19.0.0`),
  so the 18 half of that range was never executed. An untested compatibility
  claim is worse than an absent one, because it reads as support.

- **BREAKING — Node 22 is now declared as the floor.** `engines.node` is
  `>=22`, where the package previously declared nothing at all.

  **What you must do:** on Node 22 or newer, nothing. Note that npm only
  *warns* on an `engines` mismatch, but **pnpm fails the install**, so this
  surfaces differently depending on your package manager. Node 18 is
  end-of-life and 20 is maintenance-only.

  Declaring nothing was not the same as supporting old Node — it meant a
  consumer on 18 installed cleanly and discovered the problem at runtime.

- `devDependencies` for `react`, `react-dom`, `@types/react` and
  `@types/react-dom` pinned to `^19.2.0`, so the tested version is stated
  rather than inherited.

### Why this is a major

This package is past 1.0, so a breaking change takes a major. Most of the suite
is pre-1.0 and lands the same floors in a minor — that difference is semver, not
a difference in how much changed.

**Peer ranges in consuming packages:** most first-party packages declare
`@particle-academy/react-fancy` as an open range (`>=3`, `>=4`) and resolve 5.x
without any change. A few pinned an upper bound and need widening before they
can take this; those are released alongside.

## 4.19.1 — 2026-08-02

### Fixed

- **`Sidebar.Item` labels were clipped mid-word instead of ellipsing.** Two
  causes stacked. A `<button>` sizes to FIT-CONTENT rather than to its parent,
  so a label longer than the sidebar made the item wider than the sidebar and an
  ancestor clipped the overflow. And the label span carried `truncate` without
  `min-w-0`, so even under width pressure a flex item defaults to
  `min-width: auto` — its min-content width — and refuses to shrink. Fixed with
  `w-full` on the item and `min-w-0` on the label; either alone is insufficient.

  Only visible with labels longer than the sidebar is wide, which is why short
  nav labels never surfaced it.

## 4.19.0 — 2026-08-02

### Added

- **A brand colour scheme — `brand`, `primary-*` and `secondary-*`.** Packages
  across the suite were already writing `bg-brand`, `text-primary-600` and
  `border-secondary-200` against tokens **nothing defined**. Tailwind generated
  no such utility, the class resolved to nothing, and the component rendered
  with correct markup and no colour — and no error anywhere. This turns those
  class names into a contract instead of a hope.

  - `brand` — one accent; the thing a consumer rebrands first.
  - `primary-50…950` — the accent as a full scale.
  - `secondary-50…950` — the **neutral** scale for surfaces, borders and text.

  **`secondary-*` inverts with the theme.** `text-secondary-900` means
  "strongest foreground", not "nearly black", so it stays readable on a dark
  surface. That distinction is the defect it was written to prevent: mixing a
  literal background (`bg-white`) with a semantic foreground
  (`text-secondary-900`) is what rendered white-on-white in a dark host and made
  `@particle-academy/classroom` unusable on the showcase.

  **What you must DO: nothing.** Purely additive — no existing utility changes
  meaning. Override any token in your own `@theme` and yours wins, because the
  utilities read the variable rather than baking a value in:

  ```css
  @theme { --color-brand: var(--color-emerald-600); }
  ```

  Requires `@import "@particle-academy/react-fancy/styles.css"` in your Tailwind
  entry, which is already the documented setup.

### Changed

- **README: component demos now point at the showcase package pages.** The
  "Demo Pages" section still sent readers (and agents) to
  `resources/js/react-demos/pages/`, a tree that was removed from the showcase.
  Every component's live demo is a page at
  `https://ui.particle.academy/packages/react-fancy/<component>`, sourced from
  one file per component in `Particle-Academy/pa-ux-sandbox` under
  `resources/js/Pages/Packages/ComponentDocs/`. Docs only — no code change.

## [4.18.0] - 2026-07-31

### Added

- **Navigation primitives accept `as`, so a router `<Link>` can render in their
  place.** `Navbar.Item`, `Sidebar.Item`, `Menu.Item`, `MobileMenu.Item` and
  `Breadcrumbs.Item` all hardcoded a plain `<a href>` — a **full page load** in
  every client-routed app, from the app's own nav chrome. The only workaround
  was nesting a router `<Link>` inside the item, which is an anchor inside an
  anchor: invalid HTML, and the same nested-anchor shape behind a past SSR
  hydration bug.

  `as` is the seam `Button` already had, and it is router-agnostic on purpose —
  one prop covers Inertia, TanStack Router, React Router and Next rather than a
  package per router. **No action needed:** the default is still `"a"`, so an
  item given only `href` renders exactly what it rendered before.

  ```tsx
  // href-based routers (Inertia, Next)
  <Navbar.Item as={Link} href="/dashboard">Dashboard</Navbar.Item>

  // to-based routers (TanStack Router, React Router) — router props pass through
  <Navbar.Item as={Link} to="/dashboard">Dashboard</Navbar.Item>
  ```

  Link mode engages on `href` **or** `as`, because a `to`-based router passes no
  `href` and would otherwise fall through to the non-interactive branch — an item
  that renders correctly and navigates nowhere. `href` is only forwarded when
  actually set, so it cannot overwrite the one a router derives for itself.

  Unrecognized props now reach the rendered element, which is what carries `to`,
  `params`, `preload` and `search` through to a router's Link.

### Fixed

- **`onClick` was silently dropped on any item with an `href`.** `Sidebar.Item`,
  `Menu.Item` and `MobileMenu.Item` swapped the whole prop set in link mode, so
  an item that navigates *and* closes a drawer — the common mobile case — never
  ran its handler, with no error to notice. It now fires alongside navigation.

## [4.17.1] — 2026-07-28

### Fixed

- **`TimePicker` crashed the first time you clicked "Click to edit".** Four
  `useCallback`s sat below the `mode="view"` early return, so view mode ran three
  hooks and edit mode ran seven. React compares hook counts between renders, so
  the transition threw `Rendered more hooks than during the previous render` from
  inside React — an error naming none of this component, with the field gone from
  the page.

  **If you use `<TimePicker mode="view">`, this was reproducible on every first
  click.** `mode="edit"` (the default) was never affected, which is why it
  survived: the whole existing suite rendered one mode and stopped, and the bug
  lives exclusively in the transition.

  A regression test now mounts in view mode and clicks. It fails against the
  previous release, which is the only reason to trust it.

### Changed

- Widened the `@particle-academy/fancy-file-commons` requirement from `^0.2.0` to
  `>=0.2 <2.0`, so a sibling minor release is an upgrade and not a resolver
  conflict. **No action needed** — widening a range only adds candidates; the
  version you have today still resolves.

  A caret on a `0.x` range locks the MINOR, so this pinned a sibling at
  whatever it happened to be on the day it was written, and each sibling
  release then read as a conflict to the resolver rather than an upgrade.
  Nothing here was using an API the newer minors removed — the range was the
  whole problem.

## [4.17.0] - 2026-07-27

### Added

- **`<Breadcrumbs.Item onClick>`** — a crumb that navigates by callback instead
  of by URL.

  The item only ever supported `href`, so a **controlled** component that owns
  its own navigation had no address to link to: a repository browser walking
  directories, a wizard stepping back, any surface whose "location" lives in
  React state rather than the URL bar. The only way to make such a crumb
  clickable was to nest a `<button>` inside the rendered `<span>`, which puts
  interactive content inside a non-interactive element.

  Renders the crumb as a `<button>`. `href` still wins if both are given — a
  link is right-clickable, middle-clickable and copyable and a button is none of
  those, so silently downgrading one to the other would be the wrong way to
  resolve the ambiguity. Ignored on the `active` crumb, which is where you
  already are.

  **Nothing to do.** Purely additive; every existing crumb renders exactly as
  before.

## [4.16.0] - 2026-07-20

### Added

- **`Drawer`** — a panel that slides in from any edge. `side` takes
  `left` / `right` / `top` / `bottom`, with compound `Drawer.Header` /
  `Drawer.Body` / `Drawer.Footer` slots matching `Modal`'s shape.

  `size` addresses the drawer's **own axis** — width on the horizontal edges,
  height on the vertical ones — so `size="lg"` does not need re-learning when a
  drawer moves from the side to the bottom.

  Two anchoring modes via `attach`:

  - `viewport` (default) — portalled, `fixed`, locks body scroll, traps focus
    and sets `aria-modal`. The classic app-level drawer.
  - `container` — `absolute` within the nearest positioned ancestor, with no
    portal, no scroll lock and no focus trap. Attach a drawer to a `Card`, a
    layout pane, or the shell around a prompt input and it stays in that box.
    A container-attached drawer is a panel, not a dialog, so trapping focus in
    it would strand keyboard users inside the card.

  `Drawer.Container` supplies the `relative overflow-hidden` anchor that
  `attach="container"` needs. Without a positioned ancestor an absolute drawer
  silently escapes to the viewport, which reads as `attach` being ignored.

  Dismissal is à la carte: `backdrop`, `dismissOnBackdrop`, `dismissOnEscape`.
  With `backdrop={false}` the frame turns off pointer events so the drawer
  cannot swallow clicks meant for the page behind it.

- Vertical slide keyframes `fancy-slide-in-top` / `-out-top` /
  `-in-bottom` / `-out-bottom`. The horizontal pair already existed but was
  built for `MobileMenu.Flyout`, which only ever opened left or right.

### Changed

- Slide animations now collapse to a ~0 duration under
  `prefers-reduced-motion: reduce` rather than being disabled. `useAnimation`
  unmounts on `animationend`, so `animation: none` would remove the event and
  leave a closed drawer in the DOM permanently.

[Unreleased]: https://github.com/particle-academy/react-fancy/compare/v4.16.0...HEAD
[4.16.0]: https://github.com/particle-academy/react-fancy/releases/tag/v4.16.0
