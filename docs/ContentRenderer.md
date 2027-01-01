# ContentRenderer

Renders HTML or Markdown strings as styled prose, with support for custom tag extensions.

Markdown nesting defaults to 64 active block/inline parser calls. Configure
`markdownLimits={{ maxDepth: 32 }}` for a renderer, or pass `{maxDepth: 32}` as the
third argument to `renderMarkdown`. Excessive nesting throws `MarkdownLimitError`
from the helper; the component displays escaped source text instead, including
in streaming and nested Markdown extension bodies. HTML mode is unchanged.
The Editor accepts the same `markdownLimits` setting. There is no input-byte cap; host extension
and custom parser code remains the host's responsibility. Increasing the budget
does not increase the JavaScript stack available in the host.

## Import

```tsx
import { ContentRenderer } from "@particle-academy/react-fancy";
```

## Basic Usage

```tsx
<ContentRenderer value="<h1>Hello</h1><p>World</p>" />
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| value | `string` | - | HTML or Markdown string to render (required) |
| format | `"html" \| "markdown" \| "auto"` | `"auto"` | Content format. `"auto"` detects based on content |
| lineSpacing | `number` | `1.6` | Line height |
| extensions | `RenderExtension[]` | - | Per-instance render extensions (merged with global) |
| fences | `Record<string, ContentFenceRenderer>` | - | Per-language code-fence renderers, e.g. `{ mermaid: MermaidFence }`. Markdown only. See **Code fence renderers**. |
| className | `string` | - | Additional CSS classes |
| unsafe | `boolean` | `false` | Skip HTML sanitization. See **Sanitization** below. |
| copyButtons | `boolean \| { code?: boolean; table?: boolean }` | `true` | Copy buttons on code blocks and tables. See **Copy buttons**. |
| onCopy | `(event: ContentCopyEvent) => void` | - | Called after every copy attempt, successful or not |
| clipboardWriter | `ContentClipboardWriter` | - | Host-supplied clipboard writer. See **Clipboard writer**. |
| streaming | `boolean \| "progressive"` | `false` | The value is still arriving. `true` holds back an unfinished trailing tag or fence; `"progressive"` shows it as it fills. See **Streaming**. |

## Copy buttons

Every code block and table gets a react-fancy `Button` (icon `copy`, then
`check` for two seconds after a copy, `x` after a failure). What is copied:

- **Code**: exactly the code between the fences. No language label, no
  trailing newline added. (Marked itself drops trailing blank lines inside a
  fence, so they are not in the copy either; indentation, inner blank lines and
  characters like `<` and `&` are.)
- **Table**: TSV. A tab between cells, a newline between rows, no trailing
  newline. Tabs and line breaks inside a cell become spaces, so the shape
  survives a paste into a spreadsheet.

Each copy is announced as `Copied` or `Copy failed` through a polite
`aria-live` region (`[data-react-fancy-content-renderer-live]`). The region is
visually hidden with inline sr-only styles, so it needs nothing from your
Tailwind build. It is `position: absolute`, so the root is `position: relative`
unless your `className` already positions it.

```tsx
<ContentRenderer value={reply} copyButtons={false} />          // none
<ContentRenderer value={reply} copyButtons={{ table: false }} /> // code only
```

The button sits beside the block, never inside it, so its own text never ends
up in the copy. Buttons are added after mount, so server-rendered HTML has none
until hydration.

### Clipboard writer

The default writer puts **text/html and text/plain** on the clipboard with a
`ClipboardItem`, so a table pastes as a table into a rich editor and as cells
into a spreadsheet. If `ClipboardItem` is missing or that write is refused, it
falls back to `navigator.clipboard.writeText`.

`navigator.clipboard` can fail silently in some hosts (Genie found it does in a
sandboxed Electron window). Pass your own writer there:

```tsx
import { clipboard } from "electron";

<ContentRenderer
  value={reply}
  clipboardWriter={({ text, html }) => clipboard.write({ text, html })}
/>
```

A writer receives `{ kind, text, html }`. **Throwing, rejecting, or returning
`false` means the copy failed**, and so does a write that has not settled after
5 seconds. A failure is never silent: the button shows `x`, the live region says
`Copy failed`, and `onCopy` reports `ok: false`.

### Observing copies (Human+)

ContentRenderer is a read-only surface: it exposes stable DOM handles rather
than state. Copy follows that:

| Handle | On |
|--------|----|
| `data-react-fancy-content-copy="code" \| "table"` | the copy button |
| `data-copy-state="idle" \| "copied" \| "failed"` | the copy button |
| `data-react-fancy-content-copy-block="code" \| "table"` | the wrapper around the block |
| `data-react-fancy-content-renderer-live` | the live region |
| `data-streaming="true"` | the root, while `streaming` (either mode) |
| `data-streaming-mode="progressive"` | the root, while `streaming="progressive"` |

`onCopy` receives `{ kind, index, text, html, ok }`, where `index` is the
button's position among this renderer's copy buttons in document order. Wire it
to your activity feed if agents should see copies.

## Streaming

While a reply is still arriving, pass `streaming`:

```tsx
<ContentRenderer value={partial} streaming={!done} extensions={[resultTag]} />
```

Held back until it is complete:

- an opened tag of a **registered extension** with no closing tag yet, from its
  opening tag onwards (`<result>` + half a body, or `<result>body</res`);
- a partial tag at the very end that could still become one: `<`, `</`,
  `<res`, `<result title="Do`;
- an open code fence, from its fence line, and a fence marker still arriving
  (` `` `).

A `<` that cannot become a registered tag is prose and always renders
(`a < b`, `a<b`, `3 <= 4`), as do unknown tags and anything in inline code.
A lone `<` at the very end is held for one chunk, because it may be the start of
a tag. When `streaming` goes back to `false`, everything renders.

### Progressive streaming

`streaming={true}` hides an open block until it closes. Pass
`streaming="progressive"` to show it as it fills instead:

```tsx
<ContentRenderer
  value={partial}
  streaming={done ? false : "progressive"}
  extensions={[resultTag]}
/>
```

- An open tag of a registered extension whose **opening tag is complete**
  renders its component straight away, with the body that has arrived so far.
  A `markdown` extension gets that body as `content` and rendered as
  `children`, through the same pipeline as the final render: converted,
  sanitised, nested extensions, copy buttons on finished blocks.
- An open code fence renders as a code block of what has arrived, in its
  language. It gets **no copy button until it closes**; copying half a block
  is never what anyone means, and a disabled button would still invite the
  click. Finished code blocks and tables before it keep theirs.
- Still held back, exactly as in `streaming={true}`: a **partial opening tag**
  (`<`, `<res`, `<result title="Do`), so it never flashes raw; a partial
  closing tag (`</res`), with the body above it still showing; a fence marker
  still arriving (` `` `). Also held: a fence opener line with no newline yet
  (` ```ja `), because its language may be cut off.
- Inside an open fence, `<` is code and is never held.

It works by closing what is open: the open fence gets its own closing marker
and every open registered tag gets its closing tag, innermost first, and the
result renders normally. So the rendered body is the same one the final render
produces once the real closing tags arrive; only what is still to come is
missing.

The lifting rules below do not change in this mode. A `markdown` tag whose
opening tag is mid-line is not lifted while streaming, any more than it is once
it closes: it is matched in the HTML, as the final render will match it.

**Why a value of `streaming` rather than a second prop:** progressive is a way
of streaming, not something separate, and a separate boolean would add a
combination that means nothing (progressive while not streaming). A host that
already writes `streaming={!done}` changes one expression.

## Sanitization

Pass `sanitize={CHAT_CONTENT_POLICY}` (exported from the package root and the
content-renderer subpath) for untrusted chat prose. This allowlist keeps prose,
aligned tables, disabled task-list checkboxes, code's `language-*` classes,
`kbd`, `mark`, `small`, and disclosure `details`/`summary` (including `open`).
It omits media, inline styles, ids and other classes. Images become links with
their alt text and visible address; nothing is fetched until a link is followed.
An image inside a link shows its alt text as that link's text.
Only http, https and mailto links remain. To allow images, a host can add `img`
to `allowedTags` and its `src`/`alt` attributes to `allowedAttributes`.
Visible addresses have a configurable soft limit (`imageAddressMaxLength`,
default 200), keeping a usable scheme and real host whole; a link keeps its full
address. Data addresses show only their media type. A srcset without a src is
shown as bounded plain text because it does not identify a single link.

`sanitize` accepts `SanitizeHtmlOptions`, including a host's existing allowlist.
The policy follows nested extensions, both formats, streaming and the HTML sent
to clipboard writers. Registered tags still resolve to their host components;
their data attributes are kept except `on*`, `srcdoc`, `dangerouslySetInnerHTML`
and `style`; URL attributes obey the policy's schemes. Ordinary elements still
use the strict attribute list. An extension's Markdown `content` is the raw,
untrusted body, unchanged, while its rendered `children` are cleaned. Prefer
`children`. Extensions and fence
renderers are application code and remain responsible for what they render.
The shared token reader runs on servers and browsers; browsers also check its
output with their own parser. Clean output keeps the shared serialization.
Undefined uses the component's default: the existing blocklist for ContentRenderer,
the chat policy for ChatMessage and ChatThread. `sanitize={false}` explicitly
selects the legacy blocklist for fully trusted content. `unsafe` is an
explicit opt-out for trusted input.

Since v2.5.0, `ContentRenderer` sanitizes its rendered output by default:

- Strips, with their content: `<script>`, `<style>`, `<iframe>`, `<object>`, `<embed>`, `<link>`, `<meta>`, `<base>`, `<form>`, `<title>`, `<template>`, `<noscript>`, `<noembed>`, `<noframes>`, `<xmp>`, `<plaintext>`, `<frame>`, `<frameset>`, `<applet>`.
- Removes `<animate>` and `<set>` when they animate a URL or an event handler.
- Removes `on*` event-handler attributes (`onclick`, `onerror`, ...).
- Filters `href`, `src`, `action`, `formaction` to a safe-protocol allow-list (`http`, `https`, `mailto`, `tel`, `sms`, `ftp`, fragment, relative). `javascript:`, `data:`, `vbscript:` are dropped.

The same rules apply when the component is rendered on a server, from 6.33.2 on.
Before that, a server-rendered page received the content unsanitised.

Pass `unsafe` to opt out — only do this when the input is fully trusted (e.g. your own CMS):

```tsx
<ContentRenderer value={trustedHtmlFromOurCMS} unsafe />
```

The helpers are also exported for use elsewhere:

```tsx
import { sanitizeHtml, sanitizeHref } from "@particle-academy/react-fancy";
```

> **Render extensions still need to sanitize their own input.** The `content` prop passed to your extension component is the raw text inside the matched tag — treat it as untrusted and call `sanitizeHtml(content)` if you render it as HTML. A `markdown` extension gets an already-sanitised `children` instead; use that.

## Render Extensions

Extensions let you define custom tags that are rendered by React components. Register globally or pass per-instance:

```tsx
import { registerExtension } from "@particle-academy/react-fancy";

import { sanitizeHtml } from "@particle-academy/react-fancy";

registerExtension({
  tag: "thinking",
  component: ({ content }) => (
    <details className="bg-zinc-100 p-3 rounded">
      <summary>Thinking...</summary>
      <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }} />
    </details>
  ),
  block: true,
});

// Content with custom tags
<ContentRenderer value="<thinking>Some internal reasoning</thinking><p>Final answer.</p>" />
```

### RenderExtension

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| tag | `string` | - | Tag name to match (case-insensitive) |
| component | `ComponentType<RenderExtensionProps>` | - | React component to render the tag |
| block | `boolean` | `true` | Block-level (`<div>`) vs inline (`<span>`) wrapping |
| markdown | `boolean` | `false` | The body is markdown. See **Tags with a markdown body**. |

### RenderExtensionProps

| Prop | Type | Description |
|------|------|-------------|
| content | `string` | Inner content of the custom tag. Raw markdown for a `markdown` extension in markdown content. Untrusted. |
| attributes | `Record<string, string>` | Parsed attributes from the opening tag, with `on*`, `srcdoc` and unsafe URLs removed |
| children | `ReactNode` | `markdown` extensions only: the body, rendered and sanitised |

### Tags with a markdown body

Custom tags are normally found after the markdown has become HTML, and a
CommonMark HTML block keeps the markdown inside it as literal text, so
`<result>**done**</result>` would show its asterisks. Mark the extension
`markdown: true` and the tag is lifted out of the markdown **source** first:

```tsx
const resultTag: RenderExtension = {
  tag: "result",
  markdown: true,
  component: ({ attributes, children }) => (
    <Card>
      <Card.Header>{attributes.title}</Card.Header>
      <Card.Body>{children}</Card.Body>
    </Card>
  ),
};

<ContentRenderer
  value={'Here it is:\n\n<result title="Build">\n**Passed**, `12/12`\n\n- lint\n- test\n</result>'}
  extensions={[resultTag]}
/>
```

- `content` is the raw markdown body; `children` is that body rendered through
  the same pipeline as everything else: sanitised, with nested extensions and
  copy buttons. **Render `children`, not `content`.**
- A tag is lifted **only** when its opening tag starts a line (after at most
  three spaces) **and** it has a matching closing tag. Same-name nesting is
  balanced, other markdown tags nest inside it, and a tag inside a code fence
  or inline code is left alone.
- Anywhere else (mid-line, unclosed, or in HTML content) it is matched in the
  HTML as before, and `children` renders that HTML body.
- **Both conditions are deliberate and will stay.** A tag that starts a line
  and closes is an unambiguous block. A mid-line `<result>` is text that
  happens to contain a tag name, and an unclosed one has no end to its body, so
  lifting either would turn prose (or a model quoting the tag) into a
  component. To get a block, put the opening tag on its own line and close it.
  `streaming="progressive"` renders an open block early, but it does so by
  supplying the close the final render will see; it does not relax either
  rule.
- Nesting stops at depth 8: deeper bodies render as plain sanitised content.

Sanitisation is unchanged by lifting. Every piece of markdown, including each
body, is converted and then run through `sanitizeHtml` before it is injected,
and the tag's attributes lose `on*`, `srcdoc` and unsafe URLs before the
component sees them. Unknown tags stay in the markdown and are sanitised like
any HTML. `unsafe` turns all of this off, as it always has.

## Code fence renderers

`fences` renders a fenced code block of a given language with your component
instead of a code block. The hook is generic: react-fancy has no diagram code
and no dependency for it. fancy-flow's `MermaidFence` draws Mermaid flowcharts:

````tsx
import { MermaidFence } from "@particle-academy/fancy-flow";

<ContentRenderer value={reply} format="markdown" fences={{ mermaid: MermaidFence }} />
````

Each lifted fence renders as `<div data-render-fence="<language>"><YourComponent /></div>`,
and the component receives `ContentFenceProps`:

| Prop | Type | Description |
|------|------|-------------|
| code | `string` | The code between the fences, exactly as written: no trailing newline, the fence's indentation removed. Untrusted: render as text or parse it, never inject it as HTML. |
| language | `string` | First word of the info string, lower-cased (`mermaid`) |
| info | `string` | The whole info string (`mermaid title="Flow"`) |

- **Without `fences`**, and for every language not listed, a fence renders as a
  code block exactly as before, copy button included.
- Keys match case-insensitively. Backtick and tilde fences indented up to three
  spaces are lifted; a fence inside another fence, an unclosed fence, indented
  code and a fence inside a blockquote are not.
- Markdown only: `format="html"` content is untouched.
- Fences inside a markdown-body extension tag are lifted too.
- **Streaming:** with `streaming`, an open fence is held back as before. With
  `streaming="progressive"`, an open fence shows as a plain code block while it
  fills and reaches your component only once its closing fence arrives, so a
  renderer never sees half a diagram.

## Markdown Rendering

```tsx
<ContentRenderer value="# Title\n\nParagraph with **bold** text." format="markdown" />
```

## Markdown and sanitising without the component

`renderMarkdown(markdown, sanitize?, limits?)` returns the same HTML `ContentRenderer`
renders, already sanitised, so a host never imports the markdown parser itself.

`sanitizeHtml(html)` is a blocklist: it strips what can run (script, iframe,
event handlers, `javascript:` URLs, ...) and keeps the rest. Pass options and it
becomes an **allowlist** that keeps only what you list:

```ts
import { renderMarkdown, sanitizeHtml, type SanitizeHtmlOptions } from "@particle-academy/react-fancy";

const CHAT_PROSE: SanitizeHtmlOptions = {
  allowedTags: ["p", "br", "strong", "em", "a", "ul", "ol", "li", "code", "pre"],
  allowedAttributes: ["href", "title"],         // or { "*": ["title"], a: ["href"], span: ["data-*"] }
  allowedSchemes: ["https:", "http:", "mailto:"], // the default
  allowRelative: true,                           // /x, ../x, ?q, #frag; never //host. Default false
};

renderMarkdown(md, CHAT_PROSE);       // same as sanitizeHtml(renderMarkdown(md), CHAT_PROSE)
sanitizeHtml(html, CHAT_PROSE);
```

| Rule | Allowlist mode |
|------|----------------|
| Tag not listed | removed, its text and cleaned children kept |
| `script`, `style`, `iframe`, `frame(set)`, `object`, `embed`, `applet`, `link`, `meta`, `base`, `form`, `title`, `template`, `noscript`, `noembed`, `noframes`, `xmp`, `plaintext`, `svg`, `math` | removed WITH content, even when listed |
| Attribute not listed | removed |
| `on*`, `srcdoc`, `srcset` | removed, even when listed |
| URL attribute with an unlisted scheme | removed |
| `javascript:`, `vbscript:` | removed, even when listed |
| Comments | removed |
| No DOM (SSR) | input returned as escaped text (fails closed) |

The allowlist can only narrow: nothing you list widens past the blocklist.
