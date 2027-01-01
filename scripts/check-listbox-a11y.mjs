/** Built-package browser control. Uses an already installed Playwright/browser. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
if (!process.env.PLAYWRIGHT_PACKAGE) throw new Error("Set PLAYWRIGHT_PACKAGE to an installed Playwright package; no browser is downloaded.");
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE);
const temp = await mkdtemp(join(tmpdir(), "listbox-browser-"));
const bundle = join(temp, "fixture.js");
await build({ entryPoints: [join(root, "tests/browser/listbox.fixture.tsx")], outfile: bundle, bundle: true, format: "esm", platform: "browser", jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "silent" });
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Listbox checks</title><style>.fixed{position:fixed}body{font:16px sans-serif;margin:20px}section{margin:20px;padding:10px;min-height:80px}input,textarea,[contenteditable]{border:1px solid;padding:6px}button{padding:6px} [role=listbox]{max-height:120px;overflow:auto;min-width:120px;background:white} [role=option]{display:block;padding:6px;min-height:24px} [aria-selected=true]{background:#ddd}</style><div id="app"></div><script type="module" src="/fixture.js"></script></html>`;
const server = createServer(async (req, res) => {
  if (req.url === "/fixture.js") { res.setHeader("Content-Type", "text/javascript"); res.end(await readFile(bundle)); }
  else if (req.url === "/favicon.ico") { res.writeHead(204); res.end(); }
  else { res.setHeader("Content-Type", "text/html"); res.end(html); }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const port = server.address().port;
let browser;
let page;
const result = { checks: [], errors: [], browser: "", portClosed: false };
try {
  browser = await chromium.launch({ headless: true });
  result.browser = browser.version();
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on("pageerror", (error) => result.errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error" || message.type() === "warning") result.errors.push(message.text()); });
  await page.goto(`http://127.0.0.1:${port}`);

  async function move(control) {
    const id = await control.getAttribute("aria-controls");
    const count = await page.evaluate((id) => document.getElementById(id)?.querySelectorAll('[role="option"]').length ?? 0, id);
    for (let index = 0; index < Math.min(count - 1, 20); index++) await control.press("ArrowDown");
  }

  async function verify(control, name, example) {
    const listId = await control.getAttribute("aria-controls");
    assert.ok(listId, `${example}: no controlled list`);
    // Playwright computes the accessible name, rather than copying attributes.
    const list = page.getByRole("listbox", { name, exact: true }).and(page.locator(`[id="${listId}"]`));
    assert.equal(await list.count(), 1, `${example}: computed list name`);
    assert.equal(await list.getAttribute("id"), listId);
    const activeId = await control.getAttribute("aria-activedescendant");
    assert.ok(activeId, `${example}: no active option`);
    const proof = await page.evaluate(({ listId, activeId }) => {
      const list = document.getElementById(listId);
      const active = document.getElementById(activeId);
      const a = active?.getBoundingClientRect();
      const b = list?.getBoundingClientRect();
      return { activeRole: active?.getAttribute("role"), owned: !!list?.contains(active), text: active?.textContent, scrolledIntoView: !!a && !!b && a.top >= b.top - 1 && a.bottom <= b.bottom + 1, invalidChild: !!list?.querySelector('input,textarea,button:not([role="option"])'), duplicates: [...document.querySelectorAll('[role="listbox"],[role="option"]')].map((el) => el.id).filter((id, i, all) => !id || all.indexOf(id) !== i) };
    }, { listId, activeId });
    assert.equal(proof.activeRole, "option"); assert.ok(proof.owned); assert.ok(proof.scrolledIntoView, `${example}: active row is scrolled into view`); assert.equal(proof.invalidChild, false); assert.deepEqual(proof.duplicates, []);
    result.checks.push({ example, computedName: name, listId, activeId, activeText: proof.text, scrolledIntoView: proof.scrolledIntoView });
  }

  for (const [example, name] of [["auto-city", "City"], ["auto-town", "Town"]]) {
    const control = page.locator(`[data-example="${example}"] input`);
    await control.focus(); await move(control);
    await verify(control, name, example);
    await control.press("Escape"); assert.equal(await control.getAttribute("aria-controls"), null);
  }
  for (const [example, name, search] of [["select-city", "Selected city", false], ["select-country", "Country", true]]) {
    const trigger = page.locator(`[data-example="${example}"] [data-react-fancy-select]`);
    await trigger.click();
    const id = await trigger.getAttribute("aria-controls");
    const control = search ? page.locator(`input[aria-controls="${id}"]`) : trigger;
    if (search) {
      assert.equal(await page.getByRole("combobox", { name, exact: true }).count(), 2);
      await control.focus();
    }
    await move(control); await verify(control, name, example);
    await control.press("Escape");
    // Escape is handled by a native document listener; observe React's committed
    // closed state through the stable trigger, not the now-unmounted search box.
    await page.waitForFunction((element) => !element.hasAttribute("aria-controls"), await trigger.elementHandle(), { timeout: 2000 });
    assert.equal(await trigger.getAttribute("aria-controls"), null);
  }
  for (const example of ["Message", "Reply", "Subject", "Editor"]) {
    const control = page.locator(`[data-example="${example}"] ${example === "Editor" ? "[contenteditable]" : example === "Subject" ? "input" : "textarea"}`);
    await control.fill("/"); await move(control);
    await verify(control, "Pick a command", example);
    await control.press("Escape");
    assert.equal(await control.getAttribute("aria-controls"), null, `${example}: Escape stays closed after keyup`);
    for (const key of ["Shift", "ArrowRight"]) {
      await control.press(key);
      assert.equal(await control.getAttribute("aria-controls"), null, `${example}: ${key} leaves unchanged text/caret dismissed`);
    }
    await control.press("o");
    assert.ok(await control.getAttribute("aria-controls"), `${example}: typing resumes trigger detection`);
    await control.press("Escape");
    assert.equal(await control.getAttribute("aria-controls"), null);
    await control.press("ArrowLeft");
    assert.ok(await control.getAttribute("aria-controls"), `${example}: a caret change resumes trigger detection`);
    result.checks.push({ example: `${example}-escape`, keyupClosed: true, unchangedKeysClosed: true, editReopened: true, caretReopened: true });
    await control.fill(""); assert.equal(await control.getAttribute("aria-controls"), null);
    if (example === "Editor") assert.equal(await control.getAttribute("role"), null);
  }
  for (const [example, name, selector] of [["prompt", "Commands", "textarea"], ["prompt-inline", "Commands", "[contenteditable]"]]) {
    const control = page.locator(`[data-example="${example}"] ${selector}`);
    await control.fill("/"); await move(control);
    await verify(control, name, example);
    await control.press("Escape"); assert.equal(await control.getAttribute("aria-controls"), null);
  }
  // Keep two independently controlled lists open simultaneously, so collisions
  // cannot be hidden by testing only one instance at a time.
  const first = page.locator('[data-example="Message"] textarea');
  const second = page.locator('[data-example="Reply"] textarea');
  await first.fill(""); await first.fill("/");
  await second.fill(""); await second.fill("/");
  await verify(first, "Pick a command", "two-message");
  await verify(second, "Pick a command", "two-reply");
  assert.notEqual(await first.getAttribute("aria-controls"), await second.getAttribute("aria-controls"));
  await first.fill(""); await second.fill("");
  // Use a fresh page for the parent-render stress control; the name/focus
  // checks above exercise the ordinary fixture without a background timer.
  await page.goto(`http://127.0.0.1:${port}/?rerenders=1`);
  for (const example of ["auto-city", "select-city", "Message", "prompt"]) {
    const control = page.locator(`[data-example="${example}"] ${example === "select-city" ? "[data-react-fancy-select]" : example === "auto-city" ? "input" : "textarea"}`);
    if (example === "select-city") await control.click();
    else if (example === "auto-city") await control.focus();
    else await control.fill("/");
    await control.press("ArrowDown"); await control.press("ArrowDown");
    const listId = await control.getAttribute("aria-controls");
    const list = page.locator(`[id="${listId}"]`);
    await list.hover();
    const tick = await page.locator("main").getAttribute("data-tick");
    await page.mouse.wheel(0, 600);
    // Wait for three actual parent renders, not a fixed sleep. Fresh option
    // arrays must not pull a wheel-scrolled list back to its active option.
    await page.waitForFunction((tick) => Number(document.querySelector("main").dataset.tick) >= Number(tick) + 3, tick, { timeout: 2000 });
    const scrollTop = await list.evaluate((element) => element.scrollTop);
    assert.ok(scrollTop >= 500, `${example}: wheel position survives parent rerenders (got ${scrollTop})`);
    result.checks.push({ example: `${example}-wheel`, scrollTop, parentRenders: 3 });
    await control.press("Escape");
    await page.waitForFunction((element) => !element.hasAttribute("aria-controls"), await control.elementHandle(), { timeout: 2000 });
  }
  await page.goto(`http://127.0.0.1:${port}/?fields=1`);
  const field = page.locator('[data-example="field-city"] input[type="text"]');
  await page.waitForFunction(() => document.querySelector("#searches")?.textContent === '["item-0"]');
  assert.equal(await field.inputValue(), "Option 0");
  const formValue = (name) => page.locator("#fields").evaluate((form, name) => new FormData(form).get(name), name);
  assert.equal(await formValue("city"), "item-0");
  for (const [example, name] of [["field-city", "Field city"], ["labelled-city", "External city"]]) {
    const control = page.locator(`[data-example="${example}"] input[type="text"]`);
    // The controlled field starts with a label query, so clear it to expose
    // the long list before checking the real computed name and active option.
    if (example === "field-city") await control.fill("");
    await control.focus(); await move(control); await verify(control, name, example);
    await control.press("Escape");
  }
  await page.locator("#app-select").click();
  await page.waitForFunction(() => document.querySelector('[data-example="field-city"] input[type="text"]').value === "Option 1");
  assert.equal(await formValue("city"), "item-1");
  const beforeLate = await page.locator("#searches").textContent();
  await page.locator("#app-late").click();
  await page.waitForFunction(() => document.querySelector('[data-example="field-city"] input[type="text"]').value === "item-2");
  await page.locator("#app-options").click();
  await page.waitForFunction(() => document.querySelector('[data-example="field-city"] input[type="text"]').value === "Option 2");
  assert.equal(await page.locator("#searches").textContent(), beforeLate, "app value and late option do not search");
  await field.fill("Option"); assert.equal(await formValue("city"), "");
  await field.fill("Option 2"); assert.equal(await formValue("city"), "item-2");
  await page.locator("#app-clear").click();
  await page.waitForFunction(() => document.querySelector('[data-example="field-city"] input[type="text"]').value === "");
  assert.equal(await formValue("city"), "");
  result.checks.push({ example: "field-submission-sync", appValueUpdated: true, lateOptionResolved: true, noSyntheticSearch: true, cachedLabelRestored: true });
  // This page carries no Tailwind, so define the one utility that would decide
  // the row's layout. In a flex row every loose part of the label is a column.
  await page.addStyleTag({ content: '[role=option].flex{display:flex;align-items:center}' });
  const split = page.locator('[data-example="split-city"] input[type="text"]');
  await split.fill("harb");
  const labels = await page.locator('[role="option"]').evaluateAll((rows) => rows.map((row) => ({ shown: row.innerText, text: row.textContent })));
  assert.deepEqual(labels, [{ shown: "North Harbour Road", text: "North Harbour Road" }, { shown: "South Harbour Road", text: "South Harbour Road" }]);
  await split.press("Tab");
  await page.waitForFunction(() => !document.querySelector('[role="listbox"]'), undefined, { timeout: 2000 });
  assert.equal(await split.getAttribute("aria-expanded"), "false");
  await split.fill("south");
  await page.locator('[role="option"]').click();
  assert.equal(await split.inputValue(), "South Harbour Road", "a pressed option is still chosen");
  result.checks.push({ example: "split-city", labels, tabCloses: true, pressChooses: true });
  const required = page.locator("#required-city");
  assert.equal(await required.evaluate((input) => input.checkValidity()), false);
  await required.fill("Unlisted text");
  assert.equal(await required.evaluate((input) => input.checkValidity()), true);
  assert.equal(await formValue("required_city"), "");
  assert.equal(await formValue("disabled_city"), null);
  assert.equal(await formValue("view_city"), null);
  result.checks.push({ example: "native-form-rules", requiredTextValid: true, selectedValueEmpty: true, disabledOmitted: true, viewOmitted: true });
  assert.deepEqual(result.errors, []);
} catch (error) {
  result.failure = { message: error.message, state: await page?.evaluate(() => ({
    focused: document.activeElement?.outerHTML.slice(0, 500),
    popups: [...document.querySelectorAll('[data-react-fancy-portal]')].slice(0, 10).map((element) => ({ role: element.getAttribute("role"), name: element.getAttribute("aria-label"), text: element.textContent.slice(0, 160) })),
    controls: [...document.querySelectorAll('[aria-controls]')].slice(0, 10).map((element) => ({ tag: element.tagName, id: element.id, controls: element.getAttribute("aria-controls") })),
  })) };
  throw error;
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise((done, reject) => server.close((error) => error ? reject(error) : done()));
  result.portClosed = !server.listening;
  if (process.env.LISTBOX_BROWSER_REPORT) await writeFile(process.env.LISTBOX_BROWSER_REPORT, JSON.stringify(result, null, 2) + "\n");
  assert.equal(dirname(resolve(temp)), resolve(tmpdir()));
  assert.ok(basename(temp).startsWith("listbox-browser-"));
  await rm(temp, { recursive: true, force: true });
}
assert.ok(result.portClosed);
console.log(JSON.stringify(result));
