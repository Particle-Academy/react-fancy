import { marked, Hooks, Lexer, Parser, Tokenizer, type MarkedOptions } from "marked";
import { sanitizeHtml, type SanitizeHtmlOptions } from "./sanitize";

export const DEFAULT_MARKDOWN_MAX_DEPTH = 64;

export interface MarkdownLimits {
  /** Maximum active block/inline parser calls. @default 64 */
  maxDepth?: number;
}

export class MarkdownLimitError extends Error {
  readonly limit = "maxDepth";
  constructor(readonly maximum: number) {
    super("Markdown exceeds the configured maxDepth");
    this.name = "MarkdownLimitError";
  }
}

function depthGuard(limits: MarkdownLimits) {
  const maximum = limits.maxDepth ?? DEFAULT_MARKDOWN_MAX_DEPTH;
  if (!Number.isSafeInteger(maximum) || maximum < 1) throw new RangeError("maxDepth must be a positive safe integer");
  let depth = 0;
  return <T>(run: () => T): T => {
    if (depth >= maximum) throw new MarkdownLimitError(maximum);
    depth++;
    try { return run(); } finally { depth--; }
  };
}

// The GFM text rule looks ahead for a possible email local-part repeatedly.
// Index those exact lookaheads once for this inline body, so an unsuccessful
// candidate does not rescan the rest of the body at every text token.
function emailPositions(text: string): { starts: Uint8Array; next: Int32Array } | null {
  if (!text.includes("@")) return null;
  const starts = new Uint8Array(text.length + 1);
  const next = new Int32Array(text.length + 1);
  next[text.length] = text.length + 1;
  const local = /[a-zA-Z0-9.!#$%&'*+\/=?_`{|}~-]/;
  for (let i = text.length - 1; i >= 0; i--) {
    const eligible = local.test(text[i]);
    starts[i] = Number(eligible && (text[i + 1] === "@" || starts[i + 1] === 1));
    next[i] = !eligible && starts[i + 1] ? i + 1 : next[i + 1];
  }
  return {starts, next};
}

/** Internal: instance-local guards also protect the Editor's source mapper. */
export function boundedMarkdownLexer(options: MarkedOptions, limits: MarkdownLimits = {}): Lexer {
  // A tokenizer carries lexer/options/rules state. Never change a host's shared
  // instance or a global marked rule while guarding this particular call.
  const tokenizer = options.tokenizer
    ? Object.defineProperties(Object.create(Object.getPrototypeOf(options.tokenizer)), Object.getOwnPropertyDescriptors(options.tokenizer)) as Tokenizer
    : new Tokenizer();
  const lexer = new Lexer({...marked.defaults, ...options, tokenizer});
  const guard = depthGuard(limits);
  const block = lexer.blockTokens.bind(lexer), inline = lexer.inlineTokens.bind(lexer);
  const inlineText = tokenizer.inlineText;
  const rules = tokenizer.rules;
  const emailAhead = "(?=[a-zA-Z0-9.!#$%&'*+\\/=?_`{\\|}~-]+@)";
  const source = rules.inline.text.source.split(emailAhead).join("(?!)");
  const fastText = new RegExp(source, rules.inline.text.flags);
  const exec = fastText.exec.bind(fastText);
  let context: {length: number; positions: ReturnType<typeof emailPositions>} | null = null;
  fastText.exec = (src: string) => {
    const match = exec(src);
    if (match && context?.positions) {
      const offset = context.length - src.length;
      const initial = match[1].length;
      const {starts, next} = context.positions;
      const end = starts[offset + initial] ? initial : Math.min(match[0].length, next[offset + initial] - offset);
      match[0] = src.slice(0, end);
    }
    return match;
  };
  const withoutEmail = {...rules, inline: {...rules.inline, text: fastText}};
  if (inlineText === Tokenizer.prototype.inlineText && source !== rules.inline.text.source) {
    tokenizer.inlineText = function (src) {
      if (!context) return inlineText.call(this, src);
      this.rules = withoutEmail;
      try { return inlineText.call(this, src); } finally { this.rules = rules; }
    };
  }
  lexer.blockTokens = ((...args: Parameters<Lexer["blockTokens"]>) => guard(() => block(...args))) as Lexer["blockTokens"];
  lexer.inlineTokens = (...args) => guard(() => {
    const previous = context;
    context = {length: args[0].length, positions: emailPositions(args[0])};
    try { return inline(...args); } finally { context = previous; }
  });
  return lexer;
}

export function boundedMarkdownParser(options: MarkedOptions, limits: MarkdownLimits = {}): Parser {
  const parser = new Parser(options);
  const guard = depthGuard(limits);
  const block = parser.parse.bind(parser), inline = parser.parseInline.bind(parser);
  parser.parse = (...args) => guard(() => block(...args));
  parser.parseInline = (...args) => guard(() => inline(...args));
  return parser;
}

/** Plain source as HTML, for the Editor which owns an innerHTML surface. */
export function escapedMarkdownSource(source: string): string {
  const text = source.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // An empty child keeps HTML's pre rule from eating a leading source newline,
  // both on the initial parse and when the editable HTML is parsed again.
  return `<pre data-markdown-source="" style="white-space: pre-wrap"><span></span>${text}</pre>`;
}

/**
 * Parse markdown to HTML WITHOUT sanitising. Internal: ContentRenderer's
 * `unsafe` path needs the raw output; everything public goes through
 * {@link renderMarkdown}.
 */
export function markdownToRawHtml(markdown: string | null | undefined, limits: MarkdownLimits = {}): string {
  // marked.parse throws on nullish input; treat missing content as empty.
  // Clone hooks: marked mutates their options/block fields during each call.
  const hooks = Object.assign(Object.create(Object.getPrototypeOf(marked.defaults.hooks ?? new Hooks())), marked.defaults.hooks ?? new Hooks()) as Hooks;
  const provideLexer = hooks.provideLexer, provideParser = hooks.provideParser;
  hooks.provideLexer = function () {
    const supplied = provideLexer.call(this);
    return (source, options) => {
      const lexer = boundedMarkdownLexer(options ?? {}, limits);
      const tokens = lexer.lex(source);
      // Preserve a host's custom provider; the package's own syntax is checked
      // first. Arbitrary host parser code remains the host's responsibility.
      return supplied === Lexer.lex ? tokens : supplied(source, options);
    };
  };
  hooks.provideParser = function () {
    const supplied = provideParser.call(this);
    return (tokens, options) => supplied === Parser.parse
      ? boundedMarkdownParser(options ?? {}, limits).parse(tokens)
      : supplied(tokens, options);
  };
  return marked.parse(markdown ?? "", { async: false, silent: false, hooks }) as string;
}

/**
 * Render markdown (GitHub-flavoured) to sanitised HTML — the same parser and
 * output `ContentRenderer` uses, so a host never has to import the parser
 * itself.
 *
 * With no `sanitize` options the default blocklist of {@link sanitizeHtml} is
 * applied; pass allowlist options to keep only what you list:
 *
 * ```ts
 * renderMarkdown(md, { allowedTags: ["p", "strong", "a"], allowedAttributes: ["href"] })
 * ```
 */
export function renderMarkdown(
  markdown: string,
  sanitize?: SanitizeHtmlOptions,
  limits: MarkdownLimits = {},
): string {
  return sanitizeHtml(markdownToRawHtml(markdown, limits), sanitize);
}
