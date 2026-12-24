import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

// Each icon carries a faint panel in the tone of its own toolbar, so the outline
// stays visible when the toolbar differs, as with some Chrome Web Store themes.
const light = readFileSync(new URL("../icons/toolbar.svg", import.meta.url), "utf8");
const dark = light.replace('fill="#fff" fill-opacity=".7"', 'fill="#3c3c3c" fill-opacity=".8"').replace('stroke="#474747"', 'stroke="#c7c7c7"');

export function renderToolbarIcon(size, scheme = "light") {
  return new Resvg(scheme === "dark" ? dark : light, { fitTo: { mode: "width", value: size } }).render();
}

export function createToolbarIcon(size, scheme) {
  return renderToolbarIcon(size, scheme).asPng();
}
