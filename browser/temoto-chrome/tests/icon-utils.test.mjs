import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import test from "node:test";
import { renderIcon } from "../scripts/render-icon.mjs";

// zlib compression can differ across supported Node versions; compare pixels.
function decoded(buffer) {
  const data = [];
  let header;
  for (let offset = 8; offset < buffer.length;) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const chunk = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") header = chunk;
    if (type === "IDAT") data.push(chunk);
    offset += length + 12;
  }
  return { header, pixels: inflateSync(Buffer.concat(data)) };
}

test("checked-in icons and the website's favicon match the mark", () => {
  const files = [
    ...[16, 24, 32, 48, 128].map((size) => [`../public/icons/icon-${size}.png`, size, "light"]),
    ...["dark", "neutral"].flatMap((scheme) => [16, 24, 32, 48].map((size) => [`../public/icons/icon-${scheme}-${size}.png`, size, scheme])),
    ["../../../site/public/favicon-32.png", 32, "light"],
  ];
  for (const [file, size, scheme] of files) {
    const icon = renderIcon(size, scheme);
    assert.deepEqual(decoded(readFileSync(new URL(file, import.meta.url))), decoded(icon.asPng()), file);
    assert.deepEqual([icon.width, icon.height], [size, size]);
    assert.equal(icon.pixels[3], 0, "corner must remain transparent");
  }
});

test("the 128px icon keeps the Store's 96px artwork size", () => {
  const { pixels } = renderIcon(128);
  const drawn = Array.from({ length: 128 }, (_, x) => pixels[(64 * 128 + x) * 4 + 3] > 0);
  assert.deepEqual([drawn.indexOf(true), drawn.lastIndexOf(true)], [16, 111]);
});

test("toolbar icons line up with Chrome's icons and keep equal, crisp panes on 2x screens", () => {
  for (const [scheme, stroke] of [["light", 0x47], ["dark", 0xc7]]) {
    const { pixels } = renderIcon(32, scheme);
    const at = (x, y) => {
      const [value, , , alpha] = pixels.subarray((y * 32 + x) * 4, (y * 32 + x) * 4 + 4);
      return alpha === 0 ? " " : alpha < 255 ? "." : value === stroke ? "#" : "?";
    };
    const line = (pixel) => Array.from({ length: 32 }, (_, i) => pixel(i)).join("");
    assert.equal(line((y) => at(15, y)), "  ###.....####################  ");
    assert.equal(line((x) => at(x, 20)), " ###..........###..........###  ");
  }
});

test("toolbar outlines stay visible on a toolbar of the opposite tone", () => {
  const luminance = (value) => value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;
  for (const [scheme, toolbar] of [["light", 0], ["dark", 255]]) {
    const { pixels } = renderIcon(32, scheme);
    // resvg premultiplies alpha, so only the toolbar's share has to be added.
    const drawn = (x, y) => pixels[(y * 32 + x) * 4] + toolbar * (1 - pixels[(y * 32 + x) * 4 + 3] / 255);
    const [darker, lighter] = [drawn(15, 20), drawn(8, 20)].map(luminance).sort((a, b) => a - b);
    assert.ok((lighter + 0.05) / (darker + 0.05) >= 3, scheme);
  }
  // Before temoto knows the toolbar's tone, the outline alone has to work on both.
  const { pixels } = renderIcon(32, "neutral");
  const at = (x, y) => [...pixels.subarray((y * 32 + x) * 4, (y * 32 + x) * 4 + 4)];
  const outline = luminance(at(15, 20)[0]);
  assert.deepEqual([at(15, 20)[3], at(8, 20)[3]], [255, 0]);
  assert.ok((outline + 0.05) / (luminance(0x3c) + 0.05) >= 3 && 1.05 / (outline + 0.05) >= 3);
});
