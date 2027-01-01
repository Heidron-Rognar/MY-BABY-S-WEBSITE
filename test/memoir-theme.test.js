import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { greetingForTheme } from "../public/daily-inspiration.js";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/memoir.css", import.meta.url), "utf8");

test("Memoir has its own picker entry, browser color, palette, confetti and fonts", () => {
  assert.match(app, /id: "memoir", name: "Memoir"/);
  assert.match(app, /memoir: "#f4f2ec"/);
  assert.match(app, /const THEME_PALETTES = \{[\s\S]*?memoir: \[/);
  assert.match(app, /const THEME_CONFETTI = \{[\s\S]*?memoir: \[/);
  const fonts = runInNewContext(`(${app.match(/const THEME_FONTS = (\{\s*christmas:[\s\S]*?\n\});/)[1]})`);
  const families = new URL(fonts.memoir).searchParams.getAll("family");
  // Minimalist only: one clean sans everywhere readable; the script survives solely as the board's wordmark.
  assert.deepEqual(families.map((f) => f.split(":")[0]), ["Pinyon Script"]);
  assert.match(css, /--font: "Plus Jakarta Sans"/);
  assert.match(css, /--script: "Pinyon Script"/);
  assert.match(css, /:is\(h1, h2, h3, \.brand, \.card-title, \.title-input, \.panel h2, \.cal-head h2\) \{\s*font-family: var\(--font\)/);
  assert.match(css, /\.daily-reading p \{ font-size: 16\.5px; line-height: 1\.75; \}/);
  assert.match(html, /href="\/memoir\.css"/);
  assert.equal(greetingForTheme("memoir").label, "TO HER, WITH LOVE");
  assert.equal(greetingForTheme("memoir").title, "A memoir, written by her.");
});

test("Memoir copies the boards exactly: sage envelope + window, script wordmark, pink penguin arch, embossed paper", () => {
  // Sampled board colors are present.
  for (const color of ["#e3e5da", "#b3bac4", "#dfc7cf", "#f4f2ec", "#2e2c28"]) assert.ok(css.includes(color), `${color} sampled color present`);
  // Login/top bar: the exhibition envelope with its lavender window and the script across the flap.
  assert.match(html, /memoir-login-script" aria-hidden="true">To Her, A Memoir<\/span>/);
  assert.match(html, /memoir-login-kicker" aria-hidden="true">EXHIBITION · CURATED BY HER<\/span>/);
  assert.match(css, /url\('\/memoir-envelope\.svg'\)/);
  assert.ok(existsSync(new URL("../public/memoir-envelope.svg", import.meta.url)));
  const envelope = readFileSync(new URL("../public/memoir-envelope.svg", import.meta.url), "utf8");
  assert.match(envelope, /fill="#b3bac4"/);
  assert.match(css, /content: "To Her,"; font-family: var\(--script\)/);
  assert.match(css, /\.search input \{[^}]*background: #c3c9d2/);
  // Daily verse: the pink arched penguin card with its "THE ONE." caption.
  assert.match(html, /memoir-only memoir-penguins" aria-hidden="true"><\/span>/);
  assert.match(css, /border-radius: 999px 999px 6px 6px/);
  assert.match(css, /content: "THE ONE\."/);
  assert.match(css, /url\('\/memoir-penguins\.png'\)/);
  assert.ok(existsSync(new URL("../public/memoir-penguins.png", import.meta.url)), "penguins are the minimal penguin artwork");
  // Daily arch: the photo fills the arch edge to edge (cover), with the caption on a soft bottom fade.
  assert.match(css, /\.memoir-penguins \{[^}]*background: var\(--pink\) url\('\/memoir-penguins\.png'\) center \/ cover no-repeat;/);
  assert.match(css, /\.memoir-penguins::after \{[^}]*linear-gradient\(180deg, transparent, rgba\(244, 242, 236, 0\.9\) 60%\)/);
  // Top bar: clean sage with the envelope tucked proportionally behind the search at the right — never stretched across the wordmark.
  assert.match(css, /\.topbar \{[^}]*overflow: hidden;[^}]*background: linear-gradient\(180deg, #e9ebe0, #dde0d2\)/);
  assert.match(css, /\.topbar::after \{[^}]*top: -34px; right: -10px;[^}]*width: 330px; height: 189px;[^}]*url\('\/memoir-envelope\.svg'\)/);
  assert.match(css, /\.topbar > \* \{ position: relative; z-index: 1; \}/);
  // Plain paper: no swirl/scribble textures anywhere.
  assert.doesNotMatch(css, /memoir-swirls/);
  // Ready sparkle wears a deeper shade of the Memoir pink — never gold.
  assert.match(css, /\[data-theme="memoir"\] \.cal-ready-sparkle \{ color: #b76a84; \}/);
  // Idea filter pill follows Memoir's pink family instead of the violet status color.
  assert.match(css, /\[data-theme="memoir"\] \.chip\[data-status="idea"\] \{ --chip-color: #a15c76 !important; \}/);
  assert.match(css, /\[data-theme="memoir"\] \.status-menu-item\[data-status-value="idea"\] \.dot \{ background: #a15c76; \}/);
  // Editor letter head carries the board's salutation.
  assert.match(html, /<span>To Her,<\/span>/);
  assert.match(html, /<small>DEAR HER — EVERY CAPTION, A CHAPTER<\/small>/);
});

test("Memoir decorations are hidden elsewhere, local, static, and every override is scoped", () => {
  assert.match(css, /\.memoir-only \{ display: none !important; \}/);
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const block of clean.split(/[{}]/)) {
    if (!block.trim() || block.includes(";") || block.trim().startsWith("@")) continue;
    for (const selector of block.trim().split(/,\s*(?=(?:\[|:root|\.tp|\.memoir-only))/)) {
      assert.match(selector, /^(?::root)?\[data-theme="memoir"\]|^\.tp-memoir\b|^\.memoir-only\b/);
    }
  }
  assert.doesNotMatch(css, /animation\s*:|https?:/, "Memoir scenery is static and local");
  for (const asset of ["memoir-envelope.svg"]) {
    assert.ok(existsSync(new URL(`../public/${asset}`, import.meta.url)), `${asset} exists`);
    const svg = readFileSync(new URL(`../public/${asset}`, import.meta.url), "utf8");
    assert.match(svg, /<svg /);
    assert.doesNotMatch(svg, /<script|href="(?:https?:|\/\/)/);
    assert.match(css, new RegExp(`url\\('/${asset}'\\)`));
  }
});

function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map((c) => parseInt(c, 16) / 255)
    .map((c) => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
}

test("Memoir selected chips, accent and secondary text keep AA contrast on the paper", () => {
  const rule = css.match(/\[data-theme="memoir"\] \.chip\[aria-pressed="true"\],\s*\[data-theme="memoir"\] \.chip\[aria-checked="true"\] \{([^}]+)\}/);
  assert.ok(rule);
  assert.match(rule[1], /background: var\(--chip-color, var\(--accent\)\)/);
  assert.match(rule[1], /color: var\(--surface\)/);
  const palette = runInNewContext(app.match(/memoir: (\[[^\]]+\])/)[1]);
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
  assert.ok(contrast(muted, surface) >= 4.5, "Memoir muted text needs AA contrast");
});
