/** Finite layout checks using installed Tailwind and a provided Chromium.
 * Requires the v6.35.0 commit locally for the short-title layout comparison. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { compile } from "tailwindcss";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
if (!process.env.PLAYWRIGHT_PACKAGE) throw new Error("Set PLAYWRIGHT_PACKAGE to an installed package; no browser is downloaded.");
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE);
const temp = await mkdtemp(join(tmpdir(), "overlay-layout-"));
let browser, server, page;
const result = { browser: "", tailwind: require("tailwindcss/package.json").version, checks: [], failures: [], errors: [], portClosed: false };
try {
  const candidates = new Set();
  async function scan(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await scan(path);
      else if (/\.tsx?$/.test(entry.name)) {
        const source = ts.createSourceFile(path, await readFile(path, "utf8"), ts.ScriptTarget.Latest, true);
        function visit(node) {
          if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || [ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail].includes(node.kind)) {
            for (const token of node.text.split(/\s+/)) if (token) candidates.add(token);
          }
          ts.forEachChild(node, visit);
        }
        visit(source);
      }
    }
  }
  await scan(join(root, "src"));
  await scan(join(root, "tests/browser"));
  const compiler = await compile('@import "tailwindcss";\n@import "./src/dark-variant.css";\n@import "./src/styles.css";', {
    base: root,
    loadStylesheet: async (id, base) => {
      const path = id.startsWith(".") ? resolve(base, id) : require.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id, { paths: [base] });
      return { path, base: dirname(path), content: await readFile(path, "utf8") };
    },
  });
  const css = compiler.build([...candidates]);
  await build({ entryPoints: [join(root, "tests/browser/overlay-layout.fixture.tsx")], outfile: join(temp, "fixture.js"), bundle: true, platform: "browser", format: "esm", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
  const releaseCommit = "69434d574ba627edaccb86a684efc9fb97b80a46";
  const releaseHeaders = new Map([
    "src/components/Modal/ModalHeader.tsx", "src/components/Drawer/DrawerHeader.tsx", "src/components/MobileMenu/MobileMenuFlyout.tsx",
  ].map((name) => [resolve(root, name), { contents: execFileSync("git", ["show", `${releaseCommit}:${name}`], { cwd: root, encoding: "utf8" }), loader: "tsx", resolveDir: dirname(resolve(root, name)) }]));
  await build({ entryPoints: [join(root, "tests/browser/overlay-layout.fixture.tsx")], outfile: join(temp, "release.js"), bundle: true, platform: "browser", format: "esm", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent", plugins: [{ name: "release-headers", setup(bundler) { bundler.onLoad({ filter: /(ModalHeader|DrawerHeader|MobileMenuFlyout)\.tsx$/ }, ({ path }) => releaseHeaders.get(resolve(path))); } }] });
  const bundle = await readFile(join(temp, "fixture.js"));
  const releaseBundle = await readFile(join(temp, "release.js"));
  server = createServer((req, res) => {
    if (req.url === "/fixture.js") { res.setHeader("Content-Type", "text/javascript"); res.end(bundle); }
    else if (req.url === "/release.js") { res.setHeader("Content-Type", "text/javascript"); res.end(releaseBundle); }
    else if (req.url === "/fixture.css") { res.setHeader("Content-Type", "text/css"); res.end(css); }
    else if (req.url === "/favicon.ico") { res.writeHead(204); res.end(); }
    else { res.setHeader("Content-Type", "text/html"); res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Overlay layout</title><link rel="stylesheet" href="/fixture.css"><div id="app"></div><script type="module" src="/${new URL(req.url, "http://localhost").searchParams.has("release") ? "release" : "fixture"}.js"></script></html>`); }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const address = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true }); result.browser = browser.version();
  page = await browser.newPage();
  page.on("pageerror", (error) => result.errors.push(error.message));
  page.on("console", (message) => { if (["warning", "error"].includes(message.type())) result.errors.push(message.text()); });
  async function settled(selector) {
    await page.locator(selector).waitFor({ state: "visible" });
    await page.waitForFunction(() => document.getAnimations().every((animation) => animation.playState !== "running"), null, { timeout: 2000 });
  }
  async function check(label, action) {
    const entry = { ...label, ok: false }; result.checks.push(entry);
    try { const measurement = await action((proof) => Object.assign(entry, proof)); Object.assign(entry, measurement, { ok: true }); }
    catch (error) { result.failures.push({ ...label, message: error.message }); }
  }
  const sides = ["top", "bottom", "left", "right"];
  const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" };
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    const cases = sides.flatMap((side) => [
      { placement: side, dir: "ltr", location: "center" },
      { placement: side, dir: "ltr", location: "cross-start" },
      { placement: side, dir: "rtl", location: "cross-end" },
      { placement: side, dir: "rtl", location: "flip" },
      ...["start", "end"].flatMap((align) => ["ltr", "rtl"].map((dir) => ({ placement: `${side}-${align}`, dir, location: "center" }))),
    ]);
    for (const example of cases) await check({ kind: "tooltip", width, ...example }, async (save) => {
      const side = example.placement.split("-")[0];
      const vertical = side === "top" || side === "bottom";
      let x = (width - 24) / 2, y = 388;
      if (example.location === "cross-start") { if (vertical) x = 0; else y = 0; }
      if (example.location === "cross-end") { if (vertical) x = width - 24; else y = 776; }
      if (example.location === "flip") { if (side === "top") y = 0; if (side === "bottom") y = 776; if (side === "left") x = 0; if (side === "right") x = width - 24; }
      await page.goto(`${address}/?${new URLSearchParams({ ...example, x: String(x), y: String(y) })}`);
      await page.locator("#anchor").focus(); await settled('[role="tooltip"]');
      await page.waitForFunction(() => Number.parseFloat(document.querySelector('[role="tooltip"]').style.left) >= 0, null, { timeout: 2000 });
      const proof = await page.evaluate(() => {
        const bubble = document.querySelector('[role="tooltip"]'); const arrow = bubble.lastElementChild;
        const rect = (element) => { const r = element.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; };
        return { anchor: rect(document.querySelector("#anchor")), bubble: rect(bubble), arrow: rect(arrow), position: getComputedStyle(bubble).position, dir: bubble.dir };
      });
      save(proof);
      assert.equal(proof.position, "fixed", "real Tailwind fixed utility is applied"); assert.equal(proof.dir, example.dir);
      const b = proof.bubble, a = proof.anchor, arrow = proof.arrow;
      const available = { top: a.y, bottom: 800 - a.bottom, left: a.x, right: width - a.right };
      const finalSide = available[side] < (vertical ? b.height : b.width) + 8 ? opposite[side] : side;
      const expected = vertical ? b.x + Math.max(12, Math.min(a.x + a.width / 2 - b.x, b.width - 12)) : b.y + Math.max(12, Math.min(a.y + a.height / 2 - b.y, b.height - 12));
      const actual = vertical ? arrow.x + arrow.width / 2 : arrow.y + arrow.height / 2;
      save({ finalSide, expected, actual });
      assert.ok(Math.abs(actual - expected) < 1, `arrow center ${actual} should be ${expected}`);
      const tipAxis = vertical ? arrow.y + arrow.height / 2 : arrow.x + arrow.width / 2;
      const edge = finalSide === "top" ? b.bottom : finalSide === "bottom" ? b.y : finalSide === "left" ? b.right : b.x;
      assert.ok(Math.abs(tipAxis - edge) < 1, "arrow is on the final flipped side");
      assert.ok(b.x >= 3.5 && b.right <= width - 3.5 && b.y >= 3.5 && b.bottom <= 796.5);
      return { ...proof, finalSide, expected, actual };
    });
    for (const kind of ["Modal", "Drawer", "MobileMenu"]) for (const titleCase of ["plain", "word", "nowrap", "truncate", "badge", "short"]) await check({ kind, width, titleCase }, async (save) => {
      const selector = kind === "Modal" ? "[data-react-fancy-modal-title]" : kind === "Drawer" ? "[data-react-fancy-drawer-title]" : "[data-react-fancy-mobile-menu-flyout] > div > div > span";
      const measure = () => page.locator(selector).evaluate((title) => {
        const header = title.parentElement, panel = header.parentElement, button = header.querySelector("button");
        const rect = (element) => { const r = element.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; };
        const child = title.querySelector("[data-title-child]");
        const badge = title.querySelector("[data-title-badge]");
        const reference = document.querySelector("[data-natural-badge]");
        const range = document.createRange(); range.selectNodeContents(child ?? title);
        return { title: rect(title), panel: rect(panel), button: rect(button), textX: range.getBoundingClientRect().x, headerDisplay: getComputedStyle(header).display, gap: Number.parseFloat(getComputedStyle(header).columnGap), shrink: getComputedStyle(button).flexShrink, scrollWidth: title.scrollWidth, clientWidth: title.clientWidth, child: child && { ...rect(child), whiteSpace: getComputedStyle(child).whiteSpace, overflow: getComputedStyle(child).overflow, ellipsis: getComputedStyle(child).textOverflow, lineHeight: Number.parseFloat(getComputedStyle(child).lineHeight), clientWidth: child.clientWidth, scrollWidth: child.scrollWidth }, badge: badge && rect(badge), naturalBadge: rect(reference) };
      });
      let release;
      if (titleCase === "short") {
        await page.goto(`${address}/?${new URLSearchParams({ mode: kind, title: titleCase, release: "true" })}`);
        await settled(selector); release = await measure();
      }
      await page.goto(`${address}/?${new URLSearchParams({ mode: kind, title: titleCase })}`);
      await settled(selector);
      const proof = await measure();
      if (release) proof.release = { commit: releaseCommit, titleX: release.title.x, textX: release.textX, buttonX: release.button.x, titleWidth: release.title.width, panelWidth: release.panel.width };
      save(proof);
      assert.equal(proof.headerDisplay, "flex", "real Tailwind flex utility is applied");
      const panelWidth = kind === "Modal" ? Math.min(384, width - 32) : kind === "Drawer" ? Math.min(256, width * 0.9) : Math.min(288, width * 0.8);
      assert.ok(Math.abs(proof.panel.width - panelWidth) < 0.5, "real preset and viewport width utilities are applied");
      if (titleCase === "plain" || titleCase === "word") {
        assert.ok(proof.scrollWidth <= proof.clientWidth + 1, "plain title wraps instead of overflowing");
        assert.ok(proof.title.height > 30, "the long title uses multiple lines");
      } else if (titleCase === "nowrap" || titleCase === "truncate") {
        assert.equal(proof.child.whiteSpace, "nowrap", "consumer nowrap is preserved");
        assert.ok(proof.child.height <= proof.child.lineHeight + 0.5, "consumer title stays on one line");
        if (titleCase === "truncate") {
          assert.equal(proof.child.ellipsis, "ellipsis"); assert.equal(proof.child.overflow, "hidden");
          assert.ok(proof.child.scrollWidth > proof.child.clientWidth, "the ellipsis clips overflowing text");
        }
      } else if (titleCase === "badge") {
        assert.ok(Math.abs(proof.badge.width - proof.naturalBadge.width) < 0.5, "Badge keeps its natural width");
        assert.ok(Math.abs(proof.badge.height - proof.naturalBadge.height) < 0.5, "Badge stays on one line");
      } else if (release) {
        assert.equal(proof.title.x, release.title.x, "short title x matches v6.35.0");
        assert.equal(proof.textX, release.textX, "consumer-aligned short text x matches v6.35.0");
        assert.equal(proof.button.x, release.button.x, "short-title close button x matches v6.35.0");
        assert.equal(proof.title.width, release.title.width, "short title retains its intrinsic width");
      }
      assert.equal(proof.shrink, "0"); assert.equal(proof.gap, 12);
      assert.ok(proof.button.right <= proof.panel.right + 0.5 && proof.button.x >= proof.panel.x - 0.5, "close button stays inside panel");
      assert.ok(Math.abs(proof.button.width - ({ Modal: 28, Drawer: 26, MobileMenu: 32 }[kind])) < 0.5, "close button keeps its intended size");
      await page.locator(selector).locator("..").locator("button").click();
      assert.equal(await page.locator("html").getAttribute("data-closed"), "true");
      return proof;
    });
  }
  assert.deepEqual(result.errors, []);
  assert.equal(result.failures.length, 0, `${result.failures.length} layout checks failed; see report`);
} finally {
  await browser?.close();
  if (server) { server.closeAllConnections(); await new Promise((done) => server.close(done)); result.portClosed = !server.listening; }
  if (process.env.OVERLAY_LAYOUT_REPORT) await writeFile(process.env.OVERLAY_LAYOUT_REPORT, JSON.stringify(result, null, 2) + "\n");
  assert.equal(dirname(resolve(temp)), resolve(tmpdir())); assert.ok(basename(temp).startsWith("overlay-layout-"));
  await rm(temp, { recursive: true, force: true });
}
assert.ok(result.portClosed);
console.log(JSON.stringify({ checks: result.checks.length, failures: result.failures.length, errors: result.errors, browser: result.browser, tailwind: result.tailwind, portClosed: result.portClosed }));
