import { writeFile } from "node:fs/promises";
import { renderIcon } from "./render-icon.mjs";

const directory = new URL("../public/icons/", import.meta.url);
for (const size of [16, 24, 32, 48, 128]) {
  await writeFile(new URL(`icon-${size}.png`, directory), renderIcon(size).asPng());
}
for (const scheme of ["dark", "neutral"]) {
  for (const size of [16, 24, 32, 48]) {
    await writeFile(new URL(`icon-${scheme}-${size}.png`, directory), renderIcon(size, scheme).asPng());
  }
}
await writeFile(new URL("../../../site/public/favicon-32.png", import.meta.url), renderIcon(32).asPng());
console.log("Generated temoto's icons and the website's favicon.");
