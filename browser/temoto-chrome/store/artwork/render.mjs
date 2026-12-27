// Draws the Store images and the website's share image from the built extension.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const extension = join(repo, "browser/temoto-chrome/dist/client");
const assets = "browser/temoto-chrome/store/assets";
const store = { width: 1280, height: 800 };
const images = [
  { file: "site/public/og-temoto.png", width: 1200, height: 630 },
  { file: `${assets}/screenshot-1-tools-1280x800.png`, ...store },
  { file: `${assets}/screenshot-2-color-picker-1280x800.png`, ...store, tool: "Color Picker" },
  { file: `${assets}/screenshot-3-screenshot-1280x800.png`, ...store, tool: "Screenshot" },
  { file: `${assets}/screenshot-4-video-speed-1280x800.png`, ...store, tool: "Video Speed" },
];
// As on the website: the colors of Chrome's own icon, and four more from the same palette.
const colors = ["#4285F4", "#EA4335", "#FBBC04", "#34A853", "#FA7B17", "#24C1E0", "#A142F4", "#F439A0"];
const saved = { lastColor: colors[0], colorHistory: colors, colorFormat: "hex" };

const origin = "https://temoto.test";
const browser = await chromium.launch();

async function open(path, { width, height }) {
  const page = await browser.newPage({ viewport: { width, height }, colorScheme: "light" });
  await page.route(`${origin}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    return route.fulfill({ path: [extension, repo].map((directory) => join(directory, pathname)).find(existsSync) });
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

// The popup's own screens at four times their size. The board's sixteen cells stretch to fill the whole image.
async function popup({ tool, ...size }) {
  const page = await open("/index.html", size);
  await page.addStyleTag({ content: `
    body[data-surface] { width: auto; zoom: 4 }
    .board { grid-template: repeat(4, 1fr) / repeat(4, 1fr); width: ${size.width / 4}px; height: ${size.height / 4}px }
  ` });
  await page.getByText("1.5×").waitFor();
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
