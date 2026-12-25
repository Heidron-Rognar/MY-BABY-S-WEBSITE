import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { greetingForTheme } from "../public/daily-inspiration.js";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/dreamer.css", import.meta.url), "utf8");

test("Dreamer has its own picker entry, browser color, palette, confetti and fonts", () => {
  assert.match(app, /id: "dreamer", name: "Dreamer"/);
  assert.match(app, /dreamer: "#f7e8e6"/);
  assert.match(app, /const THEME_PALETTES = \{[\s\S]*?dreamer: \[/);
  assert.match(app, /const THEME_CONFETTI = \{[\s\S]*?dreamer: \[/);
  const fonts = runInNewContext(`(${app.match(/const THEME_FONTS = (\{\s*christmas:[\s\S]*?\n\});/)[1]})`);
  const families = new URL(fonts.dreamer).searchParams.getAll("family");
  assert.ok(families.some((f) => f.startsWith("Parisienne")));
  assert.ok(families.some((f) => f.startsWith("Quicksand:")));
  assert.ok(families.some((f) => f.startsWith("Silkscreen:")));
  assert.match(css, /--font: "Quicksand"/);
  assert.match(css, /--script: "Parisienne"/);
  assert.match(css, /--pixel: "Silkscreen"/);
  assert.match(html, /href="\/dreamer\.css"/);
  assert.match(html, /dreamer-letter-head/);
  assert.equal(greetingForTheme("dreamer").label, "A LITTLE DREAM");
});

test("Dreamer decorations are hidden elsewhere, local, and every override is scoped (no animation)", () => {
  assert.match(css, /\.dreamer-only \{ display: none !important; \}/);
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const block of clean.split(/[{}]/)) {
    if (!block.trim() || block.includes(";") || block.trim().startsWith("@")) continue;
    for (const selector of block.trim().split(/,\s*(?=(?:\[|:root|\.tp|\.dreamer-only))/)) {
      assert.match(selector, /^(?::root)?\[data-theme="dreamer"\]|^\.tp-dreamer\b|^\.dreamer-only\b/);
    }
  }
  assert.doesNotMatch(css, /animation\s*:|https?:/, "Dreamer scenery is static and local");
  assert.ok(existsSync(new URL("../public/dreamer-flower.svg", import.meta.url)));
  const flower = readFileSync(new URL("../public/dreamer-flower.svg", import.meta.url), "utf8");
  assert.match(flower, /<svg /);
  assert.doesNotMatch(flower, /<script|href="(?:https?:|\/\/)/);
  assert.match(css, /url\('\/dreamer-flower\.svg'\)/);
});

function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map((c) => parseInt(c, 16) / 255)
    .map((c) => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

test("Dreamer selected chips, accent and secondary text keep AA contrast on the cream paper", () => {
  const rule = css.match(/\[data-theme="dreamer"\] \.chip\[aria-pressed="true"\],\s*\[data-theme="dreamer"\] \.chip\[aria-checked="true"\] \{([^}]+)\}/);
  assert.ok(rule);
  assert.match(rule[1], /background: var\(--chip-color, var\(--accent\)\)/);
  assert.match(rule[1], /color: var\(--surface\)/);
  const palette = runInNewContext(app.match(/dreamer: (\[[^\]]+\])/)[1]);
  const surface = css.match(/--surface: (#[0-9a-f]{6});/i)[1];
  const accent = css.match(/--accent: (#[0-9a-f]{6});/i)[1];
  const muted = css.match(/--muted: (#[0-9a-f]{6});/i)[1];
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  for (const fill of [...palette, accent]) {
    assert.ok(contrast(surface, fill) >= 4.5, `${fill} on ${surface} needs AA contrast`);
  }
  assert.ok(contrast(muted, surface) >= 4.5, "Dreamer muted text needs AA contrast");
});
