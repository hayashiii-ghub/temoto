// Draws the Store images and the website's share image: the built popup, open in the built website's browser frame.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const extension = join(repo, "browser/temoto-chrome/dist/client");
const website = join(repo, "site/.cloudflare/output/v1/workers/default/assets");
const assets = "browser/temoto-chrome/store/assets";
const store = { width: 1280, height: 800 };
const images = [
  { file: "site/public/og-temoto.png", width: 1200, height: 630 },
  { file: `${assets}/screenshot-1-tools-1280x800.png`, ...store },
  { file: `${assets}/screenshot-2-color-picker-1280x800.png`, ...store, tool: "Color Picker" },
  { file: `${assets}/screenshot-3-screenshot-1280x800.png`, ...store, tool: "Screenshot" },
  { file: `${assets}/screenshot-4-video-speed-1280x800.png`, ...store, tool: "Video Speed" },
];
const html = readFileSync(join(website, "index.html"), "utf8");
// As on the website: the colors of Chrome's own icon, and four more from the same palette.
const colors = ["#4285F4", "#EA4335", "#FBBC04", "#34A853", "#FA7B17", "#24C1E0", "#A142F4", "#F439A0"];
const saved = { lastColor: colors[0], colorHistory: colors, colorFormat: "hex" };

const origin = "https://temoto.test";
const browser = await chromium.launch();

async function open(path, { width, height }) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: "dark" });
  await page.route(`${origin}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    return route.fulfill({ path: [extension, website, repo].map((directory) => join(directory, pathname)).find(existsSync) });
  });
  await page.addInitScript((stored) => {
    const state = { hostname: "example.com", origin: "https://example.com", url: "https://example.com/", title: "Example", videoCount: 1, playbackRate: 1.5 };
    window.chrome = {
      runtime: { id: "artwork", getURL: (file) => `/${file}`, onMessage: { addListener() {}, removeListener() {} }, sendMessage: async () => ({ ok: true, page: state }) },
      storage: { local: { get: async (defaults) => ({ ...defaults, ...stored }), set: async () => {} } },
    };
  }, saved);
  await page.goto(origin + path, { waitUntil: "networkidle" });
  return page;
}

async function popup({ tool, ...size }) {
  const page = await open("/index.html", size);
  await page.getByText("1.5×").waitFor();
  await page.evaluate(async (source) => {
    const site = new DOMParser().parseFromString(source, "text/html");
    const frame = site.querySelector(".browser");
    const styles = site.querySelector("link[rel=stylesheet]");
    const popup = document.getElementById("root");
    popup.className = "popup";
    frame.querySelector(".popup").replaceWith(popup);
    document.body.append(frame);
    await new Promise((resolve) => {
      styles.onload = resolve;
      document.head.prepend(styles);
    });
  }, html);
  // Just high enough for the popup, which opens 40px down, is 293px high and keeps 8px on its right, here also below it.
  const zoom = size.height / (40 + 293 + 8);
  // Whole pixels keep the cells square and all lines equally thick.
  const cell = Math.round(72 * zoom) / zoom;
  const line = Math.round(zoom) / zoom;
  // Dark Chrome over an ordinary white page: the popup is the only dark thing there, so the eye goes to it.
  await page.addStyleTag({ content: `
    body[data-surface] { width: auto; background: #fff; zoom: ${zoom} }
    /* Without it, the gaps between letters come out uneven. */
    .browser * { text-rendering: geometricPrecision }
    .browser { border: 0 }
    /* Ends with the popup, so that the edge of the image cuts no line of the page. */
    .page { height: 285px; background: #fff }
    .page i { background: #e0e0e0 }
    .video { background: #e6e6e6 }
    .video > i { background: #c7c7c7 }
    /* The images must not depend on this machine's system font. */
    .badge { font-family: "Geist Variable" }
    .popup { padding: ${line}px; border: 0; background: var(--line) }
    .popup main { margin: 0; padding: 0 }
    .board { grid-template: repeat(4, ${cell}px) / repeat(4, ${cell}px); gap: ${line}px }
  ` });
  if (tool) await page.getByRole("button", { name: tool }).click();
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
