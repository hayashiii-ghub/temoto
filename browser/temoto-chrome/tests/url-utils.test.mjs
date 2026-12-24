import test from "node:test";
import assert from "node:assert/strict";
import { isPageToolAvailable, isValidHttpOrigin } from "../src/url-utils.ts";

test("isValidHttpOrigin accepts origins and rejects paths", () => {
  assert.equal(isValidHttpOrigin("http://localhost:3000"), true);
  assert.equal(isValidHttpOrigin("https://staging.example.com"), true);
  assert.equal(isValidHttpOrigin("https://example.com/path"), false);
  assert.equal(isValidHttpOrigin("javascript:alert(1)"), false);
});

test("page-dependent tools are unavailable until an HTTP(S) page is detected", () => {
  assert.equal(isPageToolAvailable("color", { origin: "" }), true);
  for (const tool of ["screenshot", "speed"]) {
    assert.equal(isPageToolAvailable(tool, { origin: "" }), false);
    assert.equal(isPageToolAvailable(tool, { origin: "https://example.com" }), true);
  }
});
