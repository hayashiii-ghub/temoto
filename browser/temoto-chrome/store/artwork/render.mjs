// Draws the Store images and the website's share image from the built extension.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const assets = "browser/temoto-chrome/store/assets";
// PNG, because JPEG would blur the lines and shift the color that Color Picker prints.
const images = {
  og: { width: 1200, height: 630, file: "site/public/og-temoto.png" },
  promo: { color: "#FFA9C2", width: 440, height: 280, file: `${assets}/promo-small-440x280.png` },
  color: { color: "#FFC629", width: 1280, height: 800, file: `${assets}/screenshot-1-color-picker-1280x800.png` },
  screenshot: { color: "#7CC4FF", width: 1280, height: 800, file: `${assets}/screenshot-2-screenshot-1280x800.png` },
  speed: { color: "#5FD38D", width: 1280, height: 800, file: `${assets}/screenshot-3-video-speed-1280x800.png` },
};
const saved = { lastColor: images.color.color, colorHistory: ["#FFC629", "#FFA9C2", "#7CC4FF", "#5FD38D", "#202124", "#F0432A", "#B9A6FF", "#A6EAD0"], colorFormat: "hex" };

const origin = "https://temoto.test";
const shots = {};
const browser = await chromium.launch();

async function open(path, width, height, scale = 1) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: "light" });
  await page.route(`${origin}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname.startsWith("/shots/")) return route.fulfill({ contentType: "image/png", body: shots[pathname.slice(7, -4)] ?? "" });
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

// The share image is the popup's tool list as it is, edge to edge. Zoom keeps its lines on whole pixels,
// which a 3.5x device scale would not, and the header takes the odd pixel.
async function toolList({ width, height }) {
  const page = await open("/index.html", width, height);
  await page.addStyleTag({ content: "body[data-surface] { width: auto; zoom: 3.5 } main { height: 180px } header { flex: 1 } main .row > * { min-height: calc(155px / 3.5) }" });
  await page.getByText("1.5×").waitFor();
  const png = await page.screenshot();
  await page.close();
  return png;
}

// Scaled so the 360px popup covers its pane without being resampled.
async function popup(tool, width) {
  const page = await open("/index.html", 360, 640, width / 360);
  await page.getByRole("button", { name: tool }).click();
  await page.mouse.move(0, 639);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(200);
  const png = await page.locator("main").screenshot();
  await page.close();
  return png;
}

async function preview(png) {
  const page = await open("/capture.html", 800, 346, 1.6);
  const id = await page.evaluate(async (dataUrl) => {
    const store = await import("/capture-store.js");
    return store.savePendingCapture({ type: "single", dataUrl, viewport: { width: 1280, height: 800 } });
  }, `data:image/png;base64,${png.toString("base64")}`);
  await page.goto(`${origin}/capture.html?id=${id}`, { waitUntil: "networkidle" });
  await page.getByText("1280 × 800 px").waitFor();
  await page.waitForTimeout(200);
  const shot = await page.screenshot();
  await page.close();
  return shot;
}

async function draw(name) {
  const { color, width, height } = images[name];
  if (name === "og") return toolList(images.og);
  const page = await open(`/repo/browser/temoto-chrome/store/artwork/artwork.html?image=${name}&color=${encodeURIComponent(color)}`, width, height);
  const png = await page.screenshot();
  await page.close();
  return png;
}

try {
  [shots.color, shots.speed] = await Promise.all([popup(/^Color Picker$/, 639), popup(/^Video Speed/, 746)]);
  for (const name in images) {
    let png = await draw(name);
    // The preview shows the image it is part of; three rounds fill every level that fits.
    for (let round = 0; name === "screenshot" && round < 3; round++) {
      shots.preview = await preview(png);
      png = await draw(name);
    }
    writeFileSync(join(repo, images[name].file), png);
    console.log(images[name].file);
  }
} finally {
  await browser.close();
}
