import { access, readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const required = [
  "dist/client/manifest.json",
  "dist/client/index.html",
  "dist/client/capture.html",
  "dist/client/service-worker.js",
  "dist/client/capture-store.js",
  "dist/client/capture-lock.js",
  "dist/client/capture-utils.js",
  "dist/client/toolbar-icon.js",
  "dist/client/content/video-speed.js",
  "dist/client/content/webmcp.js",
  "dist/client/content/webmcp-provider.js",
  "dist/client/content/appearance.js",
  "dist/client/icons/icon-128.png",
  ...[16, 24, 32, 48].flatMap((size) => ["", "dark-", "neutral-"].map((scheme) => `dist/client/icons/icon-${scheme}${size}.png`)),
  "dist/client/fonts/geist-latin-wght-normal.woff2",
  "dist/client/fonts/LICENSE-Geist.txt",
  "dist/client/_locales/en/messages.json",
];

await Promise.all(required.map((file) => access(resolve(root, file))));
const manifest = JSON.parse(await readFile(resolve(root, "dist/client/manifest.json"), "utf8"));
const packageJson = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
const videoSpeedScript = manifest.content_scripts?.find((entry) => entry.js?.includes("content/video-speed.js"));
const webMcpScript = manifest.content_scripts?.find((entry) => entry.js?.includes("content/webmcp.js"));
const webMcpProviderScript = manifest.content_scripts?.find((entry) => entry.js?.includes("content/webmcp-provider.js"));
const videoBadgeFont = manifest.web_accessible_resources?.find((entry) => entry.resources?.includes("fonts/geist-latin-wght-normal.woff2"));
if (
  manifest.manifest_version !== 3
  || Number(manifest.minimum_chrome_version) < 116
  || manifest.action?.default_popup !== "index.html"
  || [16, 24, 32, 48].some((size) => manifest.action?.default_icon?.[size] !== `icons/icon-neutral-${size}.png`)
  || manifest.default_locale !== "en"
  || !videoBadgeFont?.matches?.includes("http://*/*")
  || !videoBadgeFont?.matches?.includes("https://*/*")
  || manifest.version !== packageJson.version
  || manifest.permissions?.join() !== "activeTab,scripting,storage,clipboardWrite"
  || manifest.optional_permissions
  || manifest.host_permissions
  || !videoSpeedScript?.all_frames
  || !videoSpeedScript.matches?.includes("http://*/*")
  || !videoSpeedScript.matches?.includes("https://*/*")
  || !webMcpScript?.js.includes("content/appearance.js")
  || webMcpScript.all_frames
  || !webMcpScript.matches?.includes("http://*/*")
  || !webMcpScript.matches?.includes("https://*/*")
  || webMcpScript.world === "MAIN"
  || !webMcpProviderScript
  || webMcpProviderScript.world !== "MAIN"
  || webMcpProviderScript.all_frames
  || !webMcpProviderScript.matches?.includes("http://*/*")
  || !webMcpProviderScript.matches?.includes("https://*/*")
) {
  throw new Error("Extension manifest verification failed");
}
const locales = await readdir(resolve(root, "dist/client/_locales"));
if (locales.length !== 1 || locales[0] !== "en") {
  throw new Error("The core extension must package only the English locale");
}
console.log(`Verified temoto extension build (${required.length} required files).`);
