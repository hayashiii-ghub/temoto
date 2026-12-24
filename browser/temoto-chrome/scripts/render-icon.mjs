import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const light = readFileSync(new URL("../../../site/public/temoto-mark.svg", import.meta.url), "utf8");
// resvg skips media queries, so unwrapping the dark rule makes it win.
const dark = light.replace(/@media[^{]*{(.*?})}/, "$1");

export function renderIcon(size, scheme = "light") {
  return new Resvg(scheme === "dark" ? dark : light, { fitTo: { mode: "width", value: size } }).render();
}
