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
  ["video", "screenshot-3-video-speed"],
];
const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 1.5, colorScheme: "light" });
  await page.goto(site, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // The moving square exists only on the website.
  await page.addStyleTag({ content: ".sample-video { display: none !important }" });
  const panel = page.locator(".launcher");
  const open = async (name) => { await page.getByRole("button", { name }).click(); await page.waitForTimeout(200); };
  const back = () => page.getByRole("button", { name: "Back to tools" }).click();

  await open(/^Color Picker$/);
  for (const hex of ["#E8EAED", "#9974F8", "#62625E", "#F4F4F2", "#4B4B4B", "#080808", "#D8CFFA", "#C7B5FA"]) {
    await page.getByRole("button", { name: "Pick a color" }).click();
    await page.getByRole("button", { name: `Pick ${hex}` }).click();
  }
  await panel.screenshot({ path: join(shots, "color.png") }); await back();

  await open(/^Screenshot$/);
  await page.getByRole("button", { name: /Visible area/ }).click();
  await page.waitForTimeout(400);
  // The extension's own preview shows its name here.
  await page.getByText("Sample page").evaluate((label) => { label.firstChild.textContent = "temoto"; });
  await panel.screenshot({ path: join(shots, "screenshot.png") }); await back();

  await open(/^Video Speed/);
  await page.getByRole("button", { name: /^2×$/ }).click();
  await panel.screenshot({ path: join(shots, "video.png") });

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
