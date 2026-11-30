// Redraws the Store screenshots and promo tile in ../assets from the website's tool demos.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const site = process.env.TEMOTO_SITE_URL || "https://temoto.shigoto.dev/";
const artwork = fileURLToPath(new URL("./artwork.html", import.meta.url));
const assets = fileURLToPath(new URL("../assets/", import.meta.url));
const shots = mkdtempSync(join(tmpdir(), "temoto-artwork-"));
const outputs = [
  ["color", "screenshot-1-color-picker"],
  ["screenshot", "screenshot-2-screenshot"],
  ["css", "screenshot-3-css"],
  ["video", "screenshot-4-video-speed"],
  ["proxy", "screenshot-5-proxy"],
];
// Show whole tool panels, hide notes that only make sense on the website demo, and pin the
// code font: the container's generic monospace is proportional; Liberation Mono matches Courier's widths.
const storeOnly = `.launcher-preview__surface{height:auto!important}.tool-demo{overflow:visible!important}.demo-code{max-height:none!important}.demo-code,.demo-code code{font-family:"Liberation Mono",monospace!important}
.launcher-preview__header span{visibility:hidden}
section[aria-label="CSS demo"] .demo-note,section[aria-label="Proxy demo"] .demo-note{display:none}`;

const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 2, colorScheme: "light" });
  await page.goto(site, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: storeOnly });
  const panel = page.locator(".launcher-preview");
  const open = async (name) => { await page.getByRole("button", { name }).click(); await page.waitForTimeout(200); };
  const back = () => page.getByRole("button", { name: "Back to tools" }).click();

  await open(/^Color Picker$/);
  for (const hex of ["#4B4B4B", "#080808", "#D8CFFA", "#C7B5FA"]) {
    await page.getByRole("button", { name: "Pick a color" }).click();
    await page.getByRole("button", { name: `Pick ${hex}` }).click();
  }
  await panel.screenshot({ path: join(shots, "color.png") }); await back();

  await open(/^Screenshot$/);
  await page.getByRole("button", { name: /Visible area/ }).click();
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    for (const note of document.querySelectorAll('section[aria-label="Screenshot demo"] .demo-note')) note.textContent = note.textContent.replace(" · Sample page", "");
  });
  await panel.screenshot({ path: join(shots, "screenshot.png") }); await back();

  await open(/^CSS$/);
  await page.getByRole("button", { name: /inspect heading/ }).click();
  await panel.screenshot({ path: join(shots, "css.png") }); await back();

  await open(/^Video Speed/);
  await page.getByRole("button", { name: /^2×$/ }).click();
  await panel.screenshot({ path: join(shots, "video.png") }); await back();

  await open(/^Proxy$/);
  await page.locator('section[aria-label="Proxy demo"] button[aria-pressed]').nth(1).click();
  await panel.screenshot({ path: join(shots, "proxy.png") });

  const render = async (query, width, height, name) => {
    const art = await browser.newPage({ viewport: { width, height } });
    await art.goto(`file://${artwork}?${query}`);
    await art.evaluate(() => document.fonts.ready);
    await art.waitForTimeout(150);
    await art.screenshot({ path: join(assets, `${name}.jpg`), type: "jpeg", quality: 92 });
    await art.close();
  };
  for (const [tool, name] of outputs) await render(`t=${tool}&shots=${encodeURIComponent(shots)}`, 1280, 800, `${name}-1280x800`);
  await render("promo", 440, 280, "promo-small-440x280");
  console.log(`Wrote ${outputs.length} screenshots and the promo tile to ${assets}`);
} finally {
  await browser.close();
  rmSync(shots, { recursive: true, force: true });
}
