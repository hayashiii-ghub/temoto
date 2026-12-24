import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import test from "node:test";
import { Resvg } from "@resvg/resvg-js";
import { createPanelIcon, renderPanelIcon } from "../scripts/panel-icon.mjs";
import { createToolbarIcon, renderToolbarIcon } from "../scripts/toolbar-icon.mjs";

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

test("checked-in Chrome icons match the panel source", () => {
  for (const size of [16, 32, 48, 128]) {
    assert.deepEqual(decoded(readFileSync(new URL(`../public/icons/icon-${size}.png`, import.meta.url))), decoded(createPanelIcon(size)));
  }
});

test("large panel icons keep the white fill inside the opaque surface-colored border", () => {
  for (const size of [48, 128]) {
    const { pixels } = renderPanelIcon(size);
    for (let offset = 0; offset < pixels.length; offset += 4) {
      const [r, g, b, alpha] = pixels.subarray(offset, offset + 4);
      if (alpha > 0 && alpha < 255) {
        assert.ok([r, g, b].every((value, channel) => value <= [32, 33, 36][channel]), `${size}px outer edge must not contain a pale fringe`);
      }
    }
  }
});

test("the 16px panel retains a dark divider, white panels and transparent corners", () => {
  const { pixels } = renderPanelIcon(16);
  const pixel = (x, y) => [...pixels.subarray((y * 16 + x) * 4, (y * 16 + x) * 4 + 4)];
  assert.equal(pixel(0, 0)[3], 0);
  assert.deepEqual(pixel(4, 8), [255, 255, 255, 255]);
  assert.deepEqual(pixel(10, 8), [255, 255, 255, 255]);
  assert.ok(pixel(7, 8)[0] < 64, "the vertical divider must remain dark at 16px");
  assert.ok(pixel(4, 5)[0] < 64, "the horizontal divider must remain dark at 16px");
});

test("toolbar icons match the outline source at every supported size", () => {
  for (const size of [16, 24, 32, 48]) {
    for (const [name, scheme] of [["toolbar", "light"], ["toolbar-dark", "dark"]]) {
      const path = new URL(`../public/icons/${name}-${size}.png`, import.meta.url);
      assert.deepEqual(decoded(readFileSync(path)), decoded(createToolbarIcon(size, scheme)));
      const icon = renderToolbarIcon(size, scheme);
      assert.equal(icon.width, size);
      assert.equal(icon.height, size);
      assert.equal(icon.pixels[3], 0, "corner must remain transparent");
    }
  }
});

test("toolbar icons line up with Chrome's icons and keep equal, crisp panes on 2x screens", () => {
  for (const [scheme, stroke] of [["light", 0x47], ["dark", 0xc7]]) {
    const { pixels } = renderToolbarIcon(32, scheme);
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
    const { pixels } = renderToolbarIcon(32, scheme);
    // resvg premultiplies alpha, so only the toolbar's share has to be added.
    const drawn = (x, y) => pixels[(y * 32 + x) * 4] + toolbar * (1 - pixels[(y * 32 + x) * 4 + 3] / 255);
    const [darker, lighter] = [drawn(15, 20), drawn(8, 20)].map(luminance).sort((a, b) => a - b);
    assert.ok((lighter + 0.05) / (darker + 0.05) >= 3, scheme);
  }
});

test("the website mark keeps the panel geometry with surface-colored strokes", () => {
  const panel = readFileSync(new URL("../icons/panel.svg", import.meta.url), "utf8");
  const mark = readFileSync(new URL("../../../site/public/temoto-mark.svg", import.meta.url), "utf8");
  assert.equal(mark, panel);
  const favicon = new Resvg(mark, { fitTo: { mode: "width", value: 32 } }).render().asPng();
  assert.deepEqual(decoded(readFileSync(new URL("../../../site/public/favicon-32.png", import.meta.url))), decoded(favicon));
});
