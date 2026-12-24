import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

// A fixed white panel preserves contrast when Chrome and the OS use different
// appearances; offscreen media queries cannot reliably identify the toolbar.
// At 70% it takes the tone of Chrome's own icons on a dark toolbar.
const source = readFileSync(new URL("../icons/toolbar.svg", import.meta.url), "utf8");

export function renderToolbarIcon(size) {
  return new Resvg(source, { fitTo: { mode: "width", value: size } }).render();
}

export function createToolbarIcon(size) {
  return renderToolbarIcon(size).asPng();
}
