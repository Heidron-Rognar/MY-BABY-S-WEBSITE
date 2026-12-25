import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/ghibli.css", import.meta.url), "utf8");

test("Ghibli has its own picker entry, browser color, palette, and local watercolor stylesheet", () => {
  assert.match(app, /id: "ghibli", name: "Ghibli"/);
  assert.match(app, /ghibli: "#f4f0e4"/);
  assert.match(app, /ghibli: \[/);
  assert.match(html, /href="\/ghibli.css"/);
  assert.match(css, /:root\[data-theme="ghibli"\]/);
  assert.match(css, /\.tp-ghibli\b/);
  assert.match(css, /--story: Georgia/);
  assert.doesNotMatch(css, /animation\s*:|https?:/);
});

test("Ghibli selected controls keep readable contrast on every palette fill", () => {
  const selected = css.match(/\[data-theme="ghibli"\] \.chip\[aria-pressed="true"\],\s*\[data-theme="ghibli"\] \.chip\[aria-checked="true"\] \{([^}]+)\}/);
  assert.ok(selected);
  assert.match(selected[1], /background: var\(--chip-color, var\(--accent\)\)/);
  assert.match(selected[1], /color: var\(--surface\)/);

  const paletteMatch = app.match(/const THEME_PALETTES = \{[\s\S]*?ghibli: (\[[^\]]+\])/);
  assert.ok(paletteMatch);
  const palette = runInNewContext(`(${paletteMatch[1]})`);
  const surface = css.match(/--surface: (#[\da-f]{6});/)[1];
  const accent = css.match(/--accent: (#[\da-f]{6});/)[1];
  const muted = css.match(/--muted: (#[\da-f]{6});/)[1];
  for (const fill of [...palette, accent]) {
    assert.ok(contrast(surface, fill) >= 4.5, `${fill} has insufficient contrast with Ghibli paper`);
  }
  assert.ok(contrast(muted, surface) >= 4.5, "Ghibli secondary text needs AA contrast");
});

test("Ghibli type badges keep every palette color at AA contrast", () => {
  const badge = css.match(/\[data-theme="ghibli"\] \.badge\.type \{([^}]+)\}/);
  assert.ok(badge);
  assert.match(badge[1], /background: color-mix\(in srgb, var\(--type-color\) 16%, var\(--surface\)\)/);
  assert.match(badge[1], /color: color-mix\(in srgb, var\(--type-color\) 80%, var\(--text\)\)/);

  const paletteMatch = app.match(/const THEME_PALETTES = \{[\s\S]*?ghibli: (\[[^\]]+\])/);
  assert.ok(paletteMatch);
  const palette = runInNewContext(`(${paletteMatch[1]})`);
  const surface = css.match(/--surface: (#[\da-f]{6});/)[1];
  const text = css.match(/--text: (#[\da-f]{6});/)[1];
  for (const fill of palette) {
    const background = mix(fill, surface, 0.16);
    const ink = mix(fill, text, 0.8);
    assert.ok(contrast(ink, background) >= 4.5, `${fill} badge has insufficient contrast with Ghibli paper`);
  }
});

function mix(a, b, aWeight) {
  const first = rgb(a);
  const second = rgb(b);
  return `#${first.map((channel, i) => Math.round(channel * aWeight + second[i] * (1 - aWeight)).toString(16).padStart(2, "0")).join("")}`;
}

function rgb(hex) {
  return hex.slice(1).match(/../g).map((channel) => parseInt(channel, 16));
}

function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map((c) => parseInt(c, 16) / 255)
    .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
