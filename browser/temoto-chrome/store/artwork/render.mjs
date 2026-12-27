// Draws the Store images and the website's share image: the built popup, open in the built website's browser frame.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const extension = join(repo, "browser/temoto-chrome/dist/client");
const website = join(repo, "site/.cloudflare/output/v1/workers/default/assets");
const assets = "browser/temoto-chrome/store/assets";
// Just large enough for the tallest tool, and the same for all three, so that only the popup changes from one to the next.
const store = { width: 592, height: 370, scale: 1280 / 592 };
const images = [
  { file: "site/public/og-temoto.png", width: 240, height: 126, scale: 5, css: ".page > * { visibility: hidden }" },
  { file: `${assets}/screenshot-1-tools-1280x800.png`, width: 376, height: 235, scale: 1280 / 376 },
  { file: `${assets}/screenshot-2-color-picker-1280x800.png`, ...store, tool: "Color Picker" },
  { file: `${assets}/screenshot-3-screenshot-1280x800.png`, ...store, tool: "Screenshot" },
  { file: `${assets}/screenshot-4-video-speed-1280x800.png`, ...store, tool: "Video Speed" },
];
const html = readFileSync(join(website, "index.html"), "utf8");
// The colors of Chrome's own icon, as on the website.
const colors = ["#4285F4", "#EA4335", "#FBBC04", "#34A853"];
const saved = { lastColor: colors[0], colorHistory: colors, colorFormat: "hex" };

const origin = "https://temoto.test";
const browser = await chromium.launch();

async function open(path, { width, height, scale = 1 }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: "dark" });
  await page.route(`${origin}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    return route.fulfill({ path: [extension, website, repo].map((directory) => join(directory, pathname)).find(existsSync) });
  });
  await page.addInitScript((stored) => {
    const state = { hostname: "example.com", origin: "https://example.com", url: "https://example.com/", title: "Example", videoCount: 1, playbackRate: 1.5 };
    // Like Esc in Chrome's eyedropper: the saved colors stay on screen.
    window.EyeDropper = class { open() { return Promise.reject(new DOMException("", "AbortError")); } };
    window.chrome = {
      runtime: { id: "artwork", getURL: (file) => `/${file}`, onMessage: { addListener() {}, removeListener() {} }, sendMessage: async () => ({ ok: true, page: state }) },
      storage: { local: { get: async (defaults) => ({ ...defaults, ...stored }), set: async () => {} } },
    };
  }, saved);
  await page.goto(origin + path, { waitUntil: "networkidle" });
  return page;
}

async function popup({ tool, css = "", ...size }) {
  const page = await open("/index.html", size);
  await page.evaluate(async (source) => {
    const site = new DOMParser().parseFromString(source, "text/html");
    const frame = site.querySelector(".browser");
    const styles = site.querySelector("link[rel=stylesheet]");
    frame.querySelector(".popup").replaceChildren(document.getElementById("root"));
    document.body.append(frame);
    await new Promise((resolve) => {
      styles.onload = resolve;
      document.head.append(styles);
    });
  }, html);
  // Dark Chrome over an ordinary white page: the popup is the only dark thing there, so the eye goes to it.
  // The popup uses the system font. Geist stands in for it, so the images do not depend on this machine's fonts.
  await page.addStyleTag({ content: `
    body[data-surface] { width: auto }
    .panel, .popup kbd, .badge { font-family: Geist }
    /* Without it, letters snap to whole pixels before scaling and the gaps between words come out uneven. */
    .popup * { text-rendering: geometricPrecision }
    .browser { border: 0 }
    .page { height: calc(100vh - 47px); background: #fff }
    .page i { background: #e0e0e0 }
    .video { background: #e6e6e6 }
    .video > i { background: #c7c7c7 }
    .popup main { margin: 0; padding: 0 }
    ${css}
  ` });
  if (tool) await page.locator(".popup").getByRole("button", { name: tool }).click();
  // The pointer and the focus ring stay out of the image.
  await page.mouse.move(-1, -1);
  await page.evaluate(() => document.activeElement?.blur());
  return page;
}

async function save(page, file) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(repo, file) });
  await page.close();
  console.log(file);
}

try {
  for (const { file, ...image } of images) await save(await popup(image), file);
  await save(await open("/browser/temoto-chrome/store/artwork/promo.html", { width: 440, height: 280 }), `${assets}/promo-small-440x280.png`);
} finally {
  await browser.close();
}
