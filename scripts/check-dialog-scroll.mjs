/** Real-browser check: a dialog or popup taller than the window can always be
 * scrolled to its last element, whatever sits between the panel and its Body.
 *
 *   PLAYWRIGHT_PACKAGE=<installed playwright-core> node scripts/check-dialog-scroll.mjs
 *
 * No browser is downloaded and nothing in dist is used. DIALOG_SCROLL_SRC points
 * it at another checkout's `src`, to see which cases an older version fails. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { compile } from "tailwindcss";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = resolve(process.env.DIALOG_SCROLL_SRC ?? join(root, "src"));
if (!process.env.PLAYWRIGHT_PACKAGE) throw new Error("Set PLAYWRIGHT_PACKAGE to an installed package; no browser is downloaded.");
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE);
const temp = await mkdtemp(join(tmpdir(), "dialog-scroll-"));
const failures = [];
const errors = [];
let checks = 0;
let browser, server;
try {
  const candidates = new Set();
  async function scan(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await scan(path);
      else if (/\.tsx?$/.test(entry.name)) for (const token of (await readFile(path, "utf8")).split(/[\s"'`]+/)) if (token) candidates.add(token);
    }
  }
  await scan(src);
  await scan(join(root, "tests/browser"));
  const compiler = await compile('@import "tailwindcss";\n@import "./dark-variant.css";\n@import "./styles.css";', {
    base: src,
    loadStylesheet: async (id, base) => {
      const path = id.startsWith(".") ? resolve(base, id) : require.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id, { paths: [root] });
      return { path, base: dirname(path), content: await readFile(path, "utf8") };
    },
  });
  const css = compiler.build([...candidates]);
  await build({
    entryPoints: [join(root, "tests/browser/dialog-scroll.fixture.tsx")], outfile: join(temp, "fixture.js"), bundle: true,
    platform: "browser", format: "esm", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent",
    alias: { "@rf": src }, nodePaths: [join(root, "node_modules")],
  });
  const bundle = await readFile(join(temp, "fixture.js"));
  server = createServer((req, res) => {
    const send = (type, body) => { res.setHeader("Content-Type", type); res.end(body); };
    if (req.url === "/fixture.js") send("text/javascript", bundle);
    else if (req.url === "/fixture.css") send("text/css", css);
    else if (req.url === "/favicon.ico") { res.writeHead(204); res.end(); }
    else send("text/html", '<!doctype html><html lang="en"><meta charset="utf-8"><title>Dialog scroll</title><link rel="stylesheet" href="/fixture.css"><div id="app"></div><script type="module" src="/fixture.js"></script></html>');
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  const address = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });

  async function check(name, params, action) {
    checks++;
    try {
      await page.goto(`${address}/?${new URLSearchParams(params)}`);
      await action();
    } catch (error) { failures.push(`${name}: ${error.message.split("\n")[0]}`); }
  }
  const settle = async (selector) => {
    await page.locator(selector).waitFor({ state: "visible", timeout: 3000 });
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"), null, { timeout: 3000 });
    await page.waitForTimeout(60);
  };
  /** Scroll with the wheel over the content, the way a person does, and see what is reachable. */
  async function wheelToEnd(panel, last) {
    const box = await page.locator(panel).boundingBox();
    const view = page.viewportSize();
    const target = await page.locator(last).boundingBox();
    await page.mouse.move(target.x + target.width / 2, Math.min(view.height - 20, Math.max(20, box.y + Math.min(box.height, view.height) / 2)));
    for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400);
    await page.waitForTimeout(150);
    return page.evaluate(([panelSel, lastSel]) => {
      const rect = (el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height }; };
      const target = document.querySelector(lastSel);
      const r = target.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { panel: rect(document.querySelector(panelSel)), last: rect(target), reachable: hit !== null && target.contains(hit) };
    }, [panel, last]);
  }

  for (const [width, height] of [[1280, 800], [375, 600]]) {
    await page.setViewportSize({ width, height });
    const at = `${width}x${height}`;
    for (const mode of ["Modal", "Drawer"]) {
      const kind = mode.toLowerCase();
      const panel = `[data-react-fancy-${kind}]`;
      for (const shape of ["direct", "form", "nested", "row", "grid", "nobody", "clipped", "own"]) {
        await check(`${mode} ${shape} ${at}`, { mode, shape }, async () => {
          await settle(panel);
          const proof = await wheelToEnd(panel, "[data-last]");
          assert.ok(proof.panel.top >= -0.5 && proof.panel.bottom <= height + 0.5, `panel runs off the window (${proof.panel.top} to ${proof.panel.bottom})`);
          assert.ok(proof.reachable, "the last element cannot be reached by scrolling");
          if (["direct", "form", "nested", "row", "own"].includes(shape)) {
            const fixed = await page.evaluate(([k]) => {
              const inView = (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; };
              const p = document.querySelector(`[data-react-fancy-${k}]`);
              return { header: inView(`[data-react-fancy-${k}-header]`), save: inView("[data-save]"), panelScrolls: p.scrollHeight > p.clientHeight + 1 };
            }, [kind]);
            assert.ok(fixed.header && fixed.save, "the header and footer must stay in view");
            assert.ok(!fixed.panelScrolls, "only the body scrolls, with one scrollbar");
          }
          if (shape === "row") {
            const beside = await page.evaluate(() => document.querySelector("[data-sidebar]").getBoundingClientRect().right <= document.querySelector("[data-last]").getBoundingClientRect().left + 1);
            assert.ok(beside, "a sidebar stays beside the body");
          }
        });
      }
      await check(`${mode} short ${at}`, { mode, shape: "form", rows: "2" }, async () => {
        await settle(panel);
        const scrolls = await page.locator(panel).evaluate((p) => [p, ...p.querySelectorAll("*")].some((el) => el.scrollHeight > el.clientHeight + 1 && ["auto", "scroll"].includes(getComputedStyle(el).overflowY)));
        assert.equal(scrolls, false, "a dialog that fits has no scrollbar");
        if (mode === "Modal") assert.ok((await page.locator(panel).boundingBox()).height < 320, "a short modal keeps its natural height");
      });
    }
    for (const top of ["10", String(height / 2), String(height - 60)]) {
      await check(`Popover tall, trigger at ${top} ${at}`, { mode: "Popover", top }, async () => {
        const panel = "[data-react-fancy-popover]";
        await settle(panel);
        const proof = await wheelToEnd(panel, "[data-last]");
        assert.ok(proof.panel.top >= 0 && proof.panel.bottom <= height, `popover runs off the window (${proof.panel.top} to ${proof.panel.bottom})`);
        assert.ok(proof.reachable, "the last element cannot be reached by scrolling");
      });
    }
    await check(`Popover short ${at}`, { mode: "Popover", rows: "2", overhang: "1" }, async () => {
      await settle("[data-react-fancy-popover]");
      const proof = await page.evaluate(() => {
        const r = document.querySelector("[data-overhang]").getBoundingClientRect();
        return { overflow: getComputedStyle(document.querySelector("[data-react-fancy-popover]")).overflowY, visible: document.elementFromPoint(r.right - 3, r.top + 3)?.hasAttribute("data-overhang") ?? false };
      });
      assert.equal(proof.overflow, "visible");
      assert.ok(proof.visible, "what overhangs a popover that fits is not clipped");
    });
    for (const mode of ["Dropdown", "ContextMenu"]) await check(`${mode} tall ${at}`, { mode }, async () => {
      const panel = mode === "Dropdown" ? "[data-react-fancy-dropdown]" : "[data-react-fancy-context-menu]";
      await page.locator("#anchor").click({ button: mode === "Dropdown" ? "left" : "right" });
      await settle(panel);
      const proof = await wheelToEnd(panel, `${panel} [role="menuitem"]:last-of-type`);
      assert.ok(proof.panel.top >= 0 && proof.panel.bottom <= height, `menu runs off the window (${proof.panel.top} to ${proof.panel.bottom})`);
      assert.ok(proof.reachable, "the last item cannot be reached by scrolling");
    });
    // Menus with submenus: every item of every level can be reached and clicked.
    for (const dir of ["ltr", "rtl"]) for (const [rows, sub] of [[3, 3], [3, 40], [40, 3], [40, 40]]) {
      await check(`Submenus ${rows}+${sub} ${dir} ${at}`, { mode: "Submenus", rows: String(rows), sub: String(sub), dir }, async () => {
        const menu = "[data-react-fancy-context-menu]";
        await page.locator("#anchor").click({ button: "right" });
        await settle(menu);
        const inside = async (selector) => {
          const r = await page.locator(selector).boundingBox();
          assert.ok(r.y >= 0 && r.y + r.height <= height && r.x >= 0 && r.x + r.width <= width, `${selector} runs off the window (${JSON.stringify(r)})`);
          return r;
        };
        /** The wheel over a panel, then where its last trigger or item is. */
        const reach = async (panel, target) => {
          const box = await inside(panel);
          await page.mouse.move(box.x + box.width / 2, box.y + 20);
          for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 400);
          await page.waitForTimeout(120);
          const r = await page.locator(target).boundingBox();
          const hit = await page.evaluate(([x, y, sel]) => document.elementFromPoint(x, y)?.closest(sel) !== null, [r.x + r.width / 2, r.y + r.height / 2, target]);
          assert.ok(hit, `${target} cannot be reached by scrolling`);
          return r;
        };
        let first;
        // Twice: a submenu must open in the same place the second time.
        for (let round = 0; round < 2; round++) {
          const t1 = await reach(menu, ".t1");
          await page.mouse.move(t1.x + t1.width / 2, t1.y + t1.height / 2);
          await settle(".s1");
          const s1 = await inside(".s1");
          if (round === 0) {
            first = s1;
            await page.mouse.move(width - 2, height - 2);
            await page.locator(".s1").waitFor({ state: "detached", timeout: 2000 });
          } else assert.deepEqual([s1.x, s1.y], [first.x, first.y], "the submenu moved the second time it opened");
        }
        // To the submenu in one move, past the gap, as a pointer goes.
        const t2 = await reach(".s1", ".t2");
        await page.mouse.move(t2.x + t2.width / 2, t2.y + t2.height / 2);
        await settle(".s2");
        await inside(".s2");
        await page.locator(".s2 [role=menuitem]").last().click();
        assert.equal(await page.locator("#clicked").textContent(), "Deep 2", "a click in the innermost submenu is lost");
        await page.locator(menu).waitFor({ state: "detached", timeout: 2000 });
      });
    }
  }
} finally {
  await browser?.close();
  if (server) { server.closeAllConnections(); await new Promise((done) => server.close(done)); }
  assert.equal(dirname(resolve(temp)), resolve(tmpdir()));
  assert.ok(basename(temp).startsWith("dialog-scroll-"));
  await rm(temp, { recursive: true, force: true });
}
console.log(JSON.stringify({ checks, failures, errors }, null, 2));
assert.ok(checks > 0);
assert.deepEqual(errors, []);
assert.deepEqual(failures, []);
