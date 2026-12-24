import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import vm from "node:vm";
import { startToolbarIconSync } from "../dist/client/toolbar-icon.js";

const pageScript = readFileSync(new URL("../dist/client/content/appearance.js", import.meta.url), "utf8");

test("pages save Chrome's appearance on load and on change, except in Incognito or after an update", () => {
  const saved = [];
  let change;
  const dark = { matches: true, addEventListener(type, listener) { assert.equal(type, "change"); change = listener; } };
  const chrome = {
    extension: { inIncognitoContext: false },
    runtime: { id: "temoto" },
    storage: { local: { async set(value) { saved.push(structuredClone(value)); } } },
  };
  const run = () => vm.runInNewContext(pageScript, {
    chrome,
    matchMedia(query) { assert.equal(query, "(prefers-color-scheme: dark)"); return dark; },
  });

  run();
  dark.matches = false;
  change();
  assert.deepEqual(saved, [{ darkToolbar: true }, { darkToolbar: false }]);

  chrome.runtime.id = undefined;
  change();
  chrome.runtime.id = "temoto";
  chrome.extension.inIncognitoContext = true;
  run();
  assert.equal(saved.length, 2);
});

test("the toolbar icon ends on the latest appearance and returns to it when Chrome starts", async (t) => {
  const previousChrome = globalThis.chrome;
  t.after(() => { globalThis.chrome = previousChrome; });
  const listeners = {};
  const event = (name) => ({ addListener(listener) { listeners[name] = listener; } });
  const icons = [];
  const delays = [20, 0];
  let darkToolbar;
  globalThis.chrome = {
    action: { async setIcon({ path }) {
      await wait(delays.shift() ?? 0);
      for (const file of Object.values(path)) assert.ok(existsSync(new URL(`../public/${file}`, import.meta.url)), file);
      icons.push(path[32]);
    } },
    runtime: { onStartup: event("startup") },
    storage: { local: { async get() { return { darkToolbar }; } }, onChanged: event("changed") },
  };

  startToolbarIconSync();
  await wait(5);
  assert.deepEqual(icons, [], "the manifest's icon stays until a page reports the appearance");
  darkToolbar = true;
  listeners.changed({ darkToolbar: {} });
  await wait(5);
  darkToolbar = false;
  listeners.changed({ darkToolbar: {} });
  listeners.changed({ lastColor: {} });
  await wait(60);
  assert.deepEqual(icons, ["icons/icon-dark-32.png", "icons/icon-32.png"]);

  darkToolbar = true;
  listeners.startup();
  await wait(30);
  assert.deepEqual(icons.slice(2), ["icons/icon-dark-32.png"]);
});
