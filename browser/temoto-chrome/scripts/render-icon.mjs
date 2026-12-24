import { readFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const light = readFileSync(new URL("../../../site/public/temoto-mark.svg", import.meta.url), "utf8");
const schemes = {
  light,
  // resvg skips media queries, so unwrapping the dark rule makes it win.
  dark: light.replace(/@media[^{]*{(.*?})}/, "$1"),
  // For the time before temoto knows the toolbar's tone: 3.3:1 on both of Chrome's.
  neutral: light.replace(/<style>.*<\/style>/, "<style>g{fill:none;stroke:#8d8d8d}</style>"),
};

export function renderIcon(size, scheme = "light") {
  let svg = schemes[scheme];
  // The Store asks for 96px artwork inside its 128px icon. Smaller icons fill their size.
  if (size === 128) svg = svg.replace('viewBox="0 0 32 32"', 'viewBox="-3.8333 -3.2083 38.6667 38.6667"');
  return new Resvg(svg, { fitTo: { mode: "width", value: size } }).render();
}
