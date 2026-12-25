import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/minimalist.css", import.meta.url), "utf8");

test("Minimalist is a separate picker theme with a pastel pink browser color and local stylesheet", () => {
  assert.match(app, /id: "minimalist", name: "Minimalist"/);
  assert.match(app, /minimalist: "#f7f8f3"/);
  assert.match(app, /minimalist: \[/);
  assert.match(html, /href="\/minimalist.css"/);
  assert.match(css, /:root\[data-theme="minimalist"\]/);
  assert.match(css, /\.tp-minimalist\b/);
  assert.match(css, /--accent: #e7a6bc/);
  assert.doesNotMatch(css, /#f06b9f|animation\s*:|https?:/i);
});

test("Minimalist selected controls use the theme's readable ink color", () => {
  const selected = css.match(/\[data-theme="minimalist"\] \.chip\[aria-pressed="true"\],\s*\[data-theme="minimalist"\] \.chip\[aria-checked="true"\] \{([^}]+)\}/);
  assert.ok(selected);
  assert.match(selected[1], /background: var\(--chip-color, var\(--accent\)\)/);
  assert.match(selected[1], /color: var\(--text\)/);

  const paletteMatch = app.match(/const THEME_PALETTES = \{[\s\S]*?minimalist: (\[[^\]]+\])/);
  assert.ok(paletteMatch);
  const palette = runInNewContext(`(${paletteMatch[1]})`);
  const text = css.match(/--text: (#[\da-f]{6});/)[1];
  const accent = css.match(/--accent: (#[\da-f]{6});/)[1];
  const surface = css.match(/--surface: (#[\da-f]{6});/)[1];
  const muted = css.match(/--muted: (#[\da-f]{6});/)[1];
  for (const fill of [...palette, accent]) {
    assert.ok(contrast(text, fill) >= 4.5, `${fill} has insufficient contrast with the minimalist ink`);
  }
  assert.ok(contrast(muted, surface) >= 4.5, "Minimalist secondary text needs AA contrast");
});

function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map((c) => parseInt(c, 16) / 255)
    .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
