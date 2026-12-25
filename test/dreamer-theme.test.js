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
  assert.match(app, /dreamer: "#dfbeb6"/);
  assert.match(app, /const THEME_PALETTES = \{[\s\S]*?dreamer: \[/);
  assert.match(app, /const THEME_CONFETTI = \{[\s\S]*?dreamer: \[/);
  const fonts = runInNewContext(`(${app.match(/const THEME_FONTS = (\{\s*christmas:[\s\S]*?\n\});/)[1]})`);
  const families = new URL(fonts.dreamer).searchParams.getAll("family");
  // Only the board's two wordmarks load display faces; everything readable is the global sans.
  assert.deepEqual(families.map((f) => f.split(":")[0]).sort(), ["Pinyon Script", "Silkscreen"]);
  assert.doesNotMatch(fonts.dreamer, /Parisienne|Quicksand/);
  assert.match(css, /--font: "Plus Jakarta Sans"/);
  assert.match(css, /--script: "Pinyon Script"/);
  assert.match(css, /--pixel: "Silkscreen"/);
  assert.match(css, /:is\(h1, h2, h3, \.brand, \.card-title, \.title-input\) \{\s*font-family: var\(--font\)/);
  assert.match(html, /href="\/dreamer\.css"/);
  assert.match(html, /dreamer-letter-head/);
  assert.equal(greetingForTheme("dreamer").label, "LONG STORY SHORT");
  assert.equal(greetingForTheme("dreamer").title, "do a little, do it daily");
});

test("Dreamer copies the board's panels: envelope, pixel bar, folder tabs, tin stripes and crossword tiles", () => {
  // Login: the pink Portfolio envelope on torn polka-dot paper.
  assert.match(html, /dreamer-envelope-word" aria-hidden="true">Portfolio<\/span>/);
  assert.match(html, /dreamer-login-kicker" aria-hidden="true">Graphic design<\/span>/);
  assert.match(css, /#dfbeb6 url\('\/dreamer-envelope\.svg'\)/);
  assert.ok(existsSync(new URL("../public/dreamer-envelope.svg", import.meta.url)));
  const envelope = readFileSync(new URL("../public/dreamer-envelope.svg", import.meta.url), "utf8");
  assert.doesNotMatch(envelope, /<script|href="(?:https?:|\/\/)/);
  assert.match(css, /radial-gradient\(#fffdf8 1\.6px, transparent 1\.8px\) 0 0 \/ 15px 15px, #8f766d/);
  // Top bar: the pixel dream-er panel, sampled chocolate brown #402018 with cream pixel letters.
  assert.match(css, /content: "dream-er"; font-family: var\(--pixel\)/);
  assert.match(css, /background: #402018; border: 1px solid #402018/);
  // Tabs: file folders in the board's beige, blush, blue and pink.
  for (const color of ["#e3d9cf", "#e9dad7", "#aebdc4", "#e4cdd0"]) assert.ok(css.includes(color), `${color} folder color present`);
  assert.match(css, /\.tabs a::before \{[^}]*border-radius: 9px 14px 0 0/);
  // Body: the tin's pink-and-white stripes.
  assert.match(css, /repeating-linear-gradient\(90deg, #f6dfe3 0 16px, #fffafb 16px 32px\)/);
  // Editor letter head: the board's exact words.
  assert.match(html, /<span>do a little, do it daily<\/span>/);
  assert.match(html, /<small>LONG STORY SHORT<\/small>/);
  // Daily card: crossword tiles spelling the board's closing lines, tile for tile.
  assert.match(html, /dreamer-crossword/);
  assert.match(html, /<span>I<\/span><span>T<\/span><span>S<\/span><span class="blank"><\/span><span>A<\/span><span>L<\/span><span>L<\/span>/);
  assert.match(html, /<span>T<\/span><span>I<\/span><span>M<\/span><span>E<\/span>/);
  assert.match(css, /background: var\(--tile\); color: #402018/);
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
