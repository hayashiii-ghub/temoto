// Draws the Store images and the website's share image from the built extension.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const assets = "browser/temoto-chrome/store/assets";
const store = { width: 1280, height: 800 };
// All but the promo are the popup's own screens, edge to edge. The zoom fits the whole screen and keeps its
// lines on whole pixels, which a fractional device scale would not; the "grow" part takes the pixels left over.
const images = [
  { file: "site/public/og-temoto.png", width: 1200, height: 630, zoom: 3.5, grow: "header", css: "main .row > * { min-height: calc(155px / 3.5) }" },
  { file: `${assets}/screenshot-1-tools-1280x800.png`, ...store, zoom: 4.45, grow: "header" },
  { file: `${assets}/screenshot-2-color-picker-1280x800.png`, ...store, tool: "Color Picker", zoom: 2.55, grow: ".swatch" },
  { file: `${assets}/screenshot-3-screenshot-1280x800.png`, ...store, tool: "Screenshot", zoom: 5.95, grow: "header" },
  { file: `${assets}/screenshot-4-video-speed-1280x800.png`, ...store, tool: "Video Speed", zoom: 2.98, grow: ".display" },
  { file: `${assets}/promo-small-440x280.png`, width: 440, height: 280 },
];
const picked = ["#FFE100", "#0046FF", "#FF1E1E", "#00B83A", "#FF2492", "#00C2FF", "#FF7A00", "#7A2BFF"];
const saved = { lastColor: picked[0], colorHistory: picked, colorFormat: "hex" };

const origin = "https://temoto.test";
const browser = await chromium.launch();

async function open(path, { width, height }) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: "light" });
  await page.route(`${origin}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    return route.fulfill({ path: pathname.startsWith("/repo/") ? join(repo, pathname.slice(6)) : join(repo, "browser/temoto-chrome/dist/client", pathname) });
  });
  await page.addInitScript((stored) => {
    const state = { hostname: "example.com", origin: "https://example.com", url: "https://example.com/", title: "Example", videoCount: 1, playbackRate: 1.5 };
    window.chrome = {
      runtime: { id: "artwork", getURL: (file) => `/${file}`, onMessage: { addListener() {}, removeListener() {} }, sendMessage: async () => ({ ok: true, page: state }) },
      storage: { local: { get: async (defaults) => ({ ...defaults, ...stored }), set: async () => {} } },
    };
  }, saved);
  await page.goto(origin + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function popup({ tool, zoom, grow, css = "", ...size }) {
  const page = await open("/index.html", size);
  await page.addStyleTag({ content: `body[data-surface] { width: auto; zoom: ${zoom} } main { height: calc(${size.height}px / ${zoom}) } main > ${grow} { flex: 1 0 auto } ${css}` });
  await page.getByText("1.5×").waitFor();
  if (tool) await page.getByRole("button", { name: tool }).click();
  // The pointer and the focus ring stay out of the image.
  await page.mouse.move(-1, -1);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(200);
  return page;
}

try {
  for (const { file, ...image } of images) {
    const page = image.zoom ? await popup(image) : await open("/repo/browser/temoto-chrome/store/artwork/promo.html", image);
    await page.screenshot({ path: join(repo, file) });
    await page.close();
    console.log(file);
  }
} finally {
  await browser.close();
}
