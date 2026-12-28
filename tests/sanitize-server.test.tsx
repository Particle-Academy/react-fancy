// @vitest-environment node
import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { renderToString } from "react-dom/server";
import { ContentRenderer } from "../src/components/ContentRenderer";
import { Editor } from "../src/components/Editor/Editor";
import { sanitizeHtml } from "../src/utils/sanitize";
import { renderMarkdown } from "../src/utils/markdown";

/**
 * There is no DOMParser on a server. Until 6.33.2 the default sanitiser
 * returned its input unchanged there, so hostile content reached the page in
 * the first response and ran before React loaded.
 */

const REMOVED = [
  "script", "style", "iframe", "object", "embed", "link", "meta", "base", "form", "title",
  "noscript", "noembed", "noframes", "xmp", "plaintext", "template", "frame", "frameset", "applet",
];

/** Everything wrong with `html` once a browser with scripting on has parsed it. */
function problems(html: string): string[] {
  const { window } = new JSDOM(`<!doctype html><body><div id="w">${html}</div><p id="after"></p>`, {
    // Scripts are parsed as they would be, but only inside this throwaway window.
    runScripts: "outside-only",
  });
  const { document } = window;
  const found: string[] = [];
  for (const el of Array.from(document.body.querySelectorAll("*"))) {
    const tag = el.tagName.toLowerCase();
    if (REMOVED.includes(tag)) found.push(`<${tag}>`);
    for (const { name, value } of Array.from(el.attributes)) {
      if (name.toLowerCase().startsWith("on") || name === "srcdoc") found.push(name);
      const seen = Array.from(value).filter((c) => c.charCodeAt(0) > 32).join("");
      // `to` and `values` only mean something on an animation.
      const url = tag === "animate" || tag === "set" ? /^(href|xlink:href|to|from|by|values)$/i : /^(href|src|action|formaction|xlink:href)$/i;
      if (url.test(name) && /(java|vb)script:|^data:/i.test(seen)) {
        found.push(`${name}=${value}`);
      }
    }
  }
  if (document.getElementById("w")!.contains(document.getElementById("after"))) found.push("wrapper left open");
  window.close();
  return found;
}

const HOSTILE = [
  '<img src=x onerror="alert(1)">',
  "<img src=x onerror=alert(1)>",
  "<img src=x OnErRoR = 'alert(1)'>",
  "<img/src=x/onerror=alert(1)>",
  '<img src="x"onerror="alert(1)">',
  "<img src=x\nonerror\n=\nalert(1)>",
  "<script>alert(1)</script>",
  "<SCRIPT SRC=//evil.example></SCRIPT >",
  "<scr<script>ipt>alert(1)</script>",
  "<script>alert(1)",
  "<svg onload=alert(1)>",
  "<svg/onload=alert(1)//",
  "<svg><script>alert(1)</script></svg>",
  "<svg><a xlink:href='javascript:alert(1)'><text>x</text></a></svg>",
  '<svg><a><animate attributeName="href" values="javascript:alert(1)"/><text>x</text></a></svg>',
  '<svg><a><set attributeName="xlink:href" to="javascript:alert(1)"/><text>x</text></a></svg>',
  '<a href="javascript:alert(1)">x</a>',
  '<a href=" java\tscript:alert(1)">x</a>',
  '<a href="&#106;avascript:alert(1)">x</a>',
  '<a href="&#x6A;avascript&#58;alert(1)">x</a>',
  '<a href="javascript&#58alert(1)">x</a>',
  '<a href="javascript&colon;alert(1)">x</a>',
  '<a href="java&Tab;script&colon;alert(1)">x</a>',
  '<a href="java&NewLine;script&#x3a;alert(1)">x</a>',
  '<a href="javascript:alert(1)" href="/ok">x</a>',
  '<a href="data:text/html,<script>alert(1)</script>">x</a>',
  '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
  '<noscript><p title="</noscript><img src=x onerror=alert(1)>"></noscript>',
  '<noembed><p title="</noembed><img src=x onerror=alert(1)>"></noembed>',
  '<xmp><p title="</xmp><img src=x onerror=alert(1)>"></xmp>',
  '<textarea><p title="</textarea><img src=x onerror=alert(1)>"></textarea>',
  '<title><p title="</title><img src=x onerror=alert(1)>"></title>',
  "<style><img src=x onerror=alert(1)></style>",
  '<style><p title="</style><img src=x onerror=alert(1)>">',
  "<math><mtext><table><mglyph><style><!--</style><img title=\"--&gt;&lt;img src=1 onerror=alert(1)&gt;\">",
  "<svg><![CDATA[<img src=x onerror=alert(1)>]]></svg>",
  "<!--><img src=x onerror=alert(1)>-->",
  "<!--a--!><img src=x onerror=alert(1)>",
  "<!-- <img src=x onerror=alert(1)>",
  "<!doctype html><img src=x onerror=alert(1)>",
  "<?php <img src=x onerror=alert(1)> ?>",
  "</ <img src=x onerror=alert(1)>>",
  '<template shadowrootmode="open"><img src=x onerror=alert(1)></template>',
  "<form><button formaction=javascript:alert(1)>x</button></form>",
  "<button formaction=javascript:alert(1)>x</button>",
  '<object data="javascript:alert(1)"><img src=x onerror=alert(1)></object>',
  "<plaintext><img src=x onerror=alert(1)>",
  "<p title='\"><img src=x onerror=alert(1)>'>x</p>",
  "<p title=a\"><img src=x onerror=alert(1)>",
  "</div></div><h1>outside</h1>",
  "<section><div></section></div></div>out",
  "<div><table><td></div></div>out",
  "<b><i></b></i></div>out",
  "\u0000<im\u0000g src=x onerror=alert(1)>",
];

describe("sanitizeHtml on a server", () => {
  it("runs without a DOM here, or this file proves nothing", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof DOMParser).toBe("undefined");
    expect(problems(HOSTILE[0]!)).toEqual(["onerror"]);
  });

  it.each(HOSTILE)("leaves nothing that runs in %j", (html) => {
    expect(problems(sanitizeHtml(html))).toEqual([]);
  });

  it("holds for thousands of random mixtures of hostile pieces", () => {
    const pieces = [
      ...HOSTILE, "<", ">", '"', "'", "/", "=", "&", "<!--", "-->", "<p>", "</p>", "<div>", "</div>", "<b>", "</b>",
      "<table>", "<tr>", "<td>", "</table>", "<li>", "<svg>", "</svg>", "<math>", "<textarea>", "</textarea>",
      "<select>", "<option>", " onerror=alert(1) ", " href=javascript:alert(1) ", "<a ", "<img ", "text", "\n",
    ];
    let seed = 20261224;
    const next = (n: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % n;
    };
    const bad: string[] = [];
    for (let i = 0; i < 1500; i++) {
      let html = "";
      for (let k = 2 + next(7); k > 0; k--) {
        const piece = pieces[next(pieces.length)]!;
        html += next(3) === 0 ? piece.slice(0, next(piece.length + 1)) : piece;
      }
      const left = problems(sanitizeHtml(html)).filter((p) => p !== "wrapper left open");
      if (left.length) bad.push(`${JSON.stringify(html)} -> ${left.join(", ")}`);
    }
    expect(bad).toEqual([]);
  }, 60_000);

  it.each([
    ["prose", "<p>One &amp; two <strong>bold</strong>, <em>it</em>.</p>\n<ul>\n<li>a</li>\n<li>b</li>\n</ul>\n"],
    ["an unclosed paragraph and list", "<p>one<p>two<ul><li>a<li>b</ul>"],
    ["links and images", '<a href="https://x.example/?a=1&amp;b=2" title="A &quot;q&quot;">x</a> <img src="/a.png" alt="a"> <a href="#f">f</a>'],
    ["a table", '<table class="t"><thead><tr><th align="left">A</th></tr></thead><tbody><tr><td>1 &lt; 2</td></tr></tbody></table>'],
    ["code", '<pre><code class="language-ts">if (a &lt; b &amp;&amp; c) {}\n</code></pre>'],
    ["a custom tag", '<result title="Done">body</result>'],
    ["inline svg", '<svg viewBox="0 0 10 10" width="10"><linearGradient id="g"></linearGradient><path d="M0 0L10 10"></path></svg>'],
    ["a loose less-than", "a < b and 3<4"],
    ["misnested formatting", "<b>a<i>b</b>c</i>"],
    ["a comment", "<p>a</p><!-- note --><p>b</p>"],
    ["checkboxes", '<input type="checkbox" checked disabled> done'],
    ["entities", "caf&eacute; &copy; &#8212; &nbsp; R&D"],
    ["right-to-left text", '<p dir="rtl">مرحبا</p>'],
  ])("gives the browser the same document as the browser sanitiser: %s", (_name, html) => {
    const { window } = new JSDOM("");
    const parsed = (s: string) => {
      const div = window.document.createElement("div");
      div.innerHTML = s;
      return div.innerHTML;
    };
    expect(parsed(sanitizeHtml(html))).toBe(parsed(html));
  });

  /** What the wrapper holds once the page is parsed, and whether it closed where it should. */
  function inPage(html: string): { inside: string; after: string | undefined } {
    const { document } = new JSDOM(`<!doctype html><body><div id="w">${html}</div><p id="after">host</p>`).window;
    const wrapper = document.getElementById("w")!;
    return { inside: wrapper.innerHTML, after: wrapper.nextElementSibling?.id };
  }

  function fragment(html: string): string {
    const div = new JSDOM("").window.document.createElement("div");
    div.innerHTML = html;
    return div.innerHTML;
  }

  it.each([
    "<p>x".repeat(600),
    `<table>${"<tr><td>x".repeat(600)}</table>`,
    `<ul>${"<li>x".repeat(600)}</ul>`,
    `<dl>${"<dt>a<dd>b".repeat(400)}</dl>`,
    `<select>${"<option>x".repeat(600)}</select>`,
    '<svg><defs><radialGradient id="a"/><linearGradient id="b"/></defs></svg>',
    "<svg><symbol/><mask/><g/></svg>x",
    "<math><mspace/><mi>x</mi></math>",
    "<svg><![CDATA[a > b < c]]></svg>x",
    "a</br>b",
    "a</p>b",
    "<h1>a</h2>b",
    "<svg><div>x</svg>y",
    "<math><div>x</math>y",
    "<span><div>a</span>x</div>y",
    "<div><table><tr><td>a</div>b</td></tr></table>c</div>d",
    "<a href=/1>x<a href=/2>y</a>z",
    "<ul><li><div>a<li>b</div></ul>x",
    "<p>a<div>b</div>c</p>d",
    "<li><div><li></div>x",
    "<button>a<button>b</button>c",
    "<div>a</section>b</div>c",
    "<section><div>a</section>b</div>c",
    "<custom-a>x<custom-b>y</custom-a>z",
    "<i><p>x",
    "<b><ul><li>x",
  ])("puts the same thing in the page as a browser would: %s", (html) => {
    const page = inPage(sanitizeHtml(html));
    expect(page.after).toBe("after");
    expect(page.inside).toBe(fragment(html));
  });

  it("drops a removed SVG element that closes itself, not what follows it", () => {
    expect(sanitizeHtml('<svg><style/><rect width="1"/></svg>')).toBe('<svg><rect width="1"></rect></svg>');
  });

  it("does not merge attributes into the page's own html and body", () => {
    const out = sanitizeHtml('<body class="x" style="display:none"><html class="dark" lang="zz">hi');
    expect(out).toBe("hi");
  });

  it("stays linear on long hostile input", () => {
    const start = performance.now();
    for (const piece of ["<", "<a ", "<b>", "</b>", "<form>", "<!--", "<a href='", "&#", "<div><table>", "</div>", "<script>", "a=\"", "<!--x>", "<!--a--!>", "<svg>", "<li>", "<p>", "<svg><g/>"]) {
      sanitizeHtml(piece.repeat(40_000));
      sanitizeHtml("<p " + piece.repeat(40_000));
    }
    sanitizeHtml("<!--a--!>".repeat(40_000) + "-->");
    sanitizeHtml("<div><table>" + "<i>".repeat(40_000) + "</div>".repeat(40_000));
    expect(performance.now() - start).toBeLessThan(5_000);
  }, 120_000);
});

describe("components rendered on a server", () => {
  const bad = 'hello <img src=x onerror="alert(1)"> [l](javascript:alert(1)) <script>alert(2)</script>';

  it.each(["html", "markdown"] as const)("ContentRenderer sanitises %s", (format) => {
    const html = renderToString(<ContentRenderer value={bad} format={format} />);
    expect(html).toContain("hello");
    expect(problems(html)).toEqual([]);
  });

  it("ContentRenderer sanitises text inside a render extension", () => {
    const html = renderToString(
      <ContentRenderer
        value={`<result title="t" onclick="alert(1)">\n${bad}\n</result>`}
        format="markdown"
        extensions={[{ tag: "result", markdown: true, component: ({ children, attributes }) => <section {...attributes}>{children}</section> }]}
      />,
    );
    expect(html).toContain("hello");
    expect(problems(html)).toEqual([]);
  });

  it.each(["html", "markdown"] as const)("cleans the attributes of a %s extension tag", (format) => {
    const attributes = 'title="t" :src="data:text/html,x" onclick="alert(1)" srcdoc="x" href="java&#115;cript:alert(1)" dangerouslySetInnerHTML="x"';
    let seen: Record<string, string> = {};
    renderToString(
      <ContentRenderer
        value={`<card ${attributes}>a</card>`}
        format={format}
        extensions={[{ tag: "card", component: (props) => ((seen = props.attributes), null) }]}
      />,
    );
    expect(Object.keys(seen)).toEqual(["title"]);
  });

  it("reads long runs of extension tags in linear time", () => {
    const extensions = [{ tag: "result", markdown: true, component: () => null }];
    // Growth, not seconds: a fixed limit failed on a busy machine. Four times the
    // input may take about four times as long; quadratic work would take sixteen.
    const time = (piece: string, format: "html" | "markdown", count: number) => {
      const start = performance.now();
      renderToString(<ContentRenderer value={piece.repeat(count)} format={format} extensions={extensions} streaming="progressive" />);
      return performance.now() - start;
    };
    for (const piece of ["<result>\n", "<result ", "<result>x", "</result>\n", "<result>\n</result>\n<result>\n"]) {
      for (const format of ["html", "markdown"] as const) {
        const small = Math.min(time(piece, format, 10_000), time(piece, format, 10_000));
        const limit = small * 10 + 250;
        let large = time(piece, format, 40_000);
        // One slow moment on the machine is not growth: measure again before failing.
        for (let i = 0; i < 2 && large > limit; i++) large = Math.min(large, time(piece, format, 40_000));
        expect(large, `${JSON.stringify(piece)} as ${format}: ${small} ms at 10k, ${large} ms at 40k`).toBeLessThan(limit);
      }
    }
  }, 120_000);

  it("Editor and renderMarkdown sanitise too", () => {
    expect(problems(renderToString(<Editor defaultValue={bad}><Editor.Content /></Editor>))).toEqual([]);
    expect(problems(renderMarkdown(bad))).toEqual([]);
  });

  it("unsafe still opts out", () => {
    expect(renderToString(<ContentRenderer value="<i onclick='x()'>a</i>" format="html" unsafe />)).toContain("onclick");
  });
});
