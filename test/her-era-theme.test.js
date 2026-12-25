import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { greetingForTheme } from "../public/daily-inspiration.js";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/her-era.css", import.meta.url), "utf8");

test("Her Era has its own picker entry, browser color, palette, confetti and fonts", () => {
  assert.match(app, /id: "her-era", name: "Her Era"/);
  assert.match(app, /"her-era": "#ece7da"/);
  assert.match(app, /const THEME_PALETTES = \{[\s\S]*?"her-era": \[/);
  assert.match(app, /const THEME_CONFETTI = \{[\s\S]*?"her-era": \[/);
  const fonts = runInNewContext(`(${app.match(/const THEME_FONTS = (\{\s*christmas:[\s\S]*?\n\});/)[1]})`);
  const families = new URL(fonts["her-era"]).searchParams.getAll("family");
  // Minimalist only: one clean sans everywhere readable; the script survives solely as the login wordmark.
  assert.deepEqual(families.map((f) => f.split(":")[0]), ["Pinyon Script"]);
  assert.doesNotMatch(fonts["her-era"], /Caveat|Cormorant|IBM Plex Mono/);
  assert.match(css, /--font: "Plus Jakarta Sans"/);
  assert.match(css, /--script: "Pinyon Script"/);
  assert.doesNotMatch(css, /Cormorant|Caveat|IBM Plex Mono|--serif:|--hand:|--mono:/);
  assert.match(css, /:is\(h1, h2, h3, \.brand, \.card-title, \.title-input, \.panel h2, \.cal-head h2\) \{\s*font-family: var\(--font\)/);
  assert.match(html, /href="\/her-era\.css"/);
  assert.equal(greetingForTheme("her-era").label, "THE HER ERA RULES");
  assert.equal(greetingForTheme("her-era").title, "Walk in like you own it.");
});

test("Her Era copies the boards' pieces on light polka paper — with new words", () => {
  // Background: the boards' polka-dot paper spread light across the desk (no more dark brown).
  assert.match(css, /radial-gradient\(var\(--polka\) 1\.7px, transparent 2\.2px\) 0 0 \/ 22px 22px,\s*#ece7da/);
  assert.match(css, /--bg: #ece7da;/);
  assert.doesNotMatch(css, /background:\s*radial-gradient\(ellipse 90% 60% at 50% 0%, #6b5844[^)]*\),\s*#504030/);
  assert.ok(css.includes("#bbb7ab"), "khaki binder sampled from cover");
  // Login: membership form / ID card — polka strip, script name, barcode, clip.
  assert.match(html, /era-login-script" aria-hidden="true">Her Era<\/span>/);
  assert.match(html, /era-login-kicker" aria-hidden="true">MEMBER Nº 01 · HER ERA CLUB<\/span>/);
  assert.match(html, /era-login-rule" aria-hidden="true">MAIN CHARACTER ENERGY · EST\. FOREVER<\/span>/);
  assert.match(css, /radial-gradient\(var\(--polka\) 2px, transparent 2\.5px\) 0 0 \/ 14px 14px, #e6edf2/);
  assert.match(css, /\.era-barcode \{[^}]*repeating-linear-gradient\(90deg, #3f372b/);
  // Top bar: the application form's own wordmark and member fine print, now in the one sans.
  assert.match(css, /content: "Her Era Club"; font-family: var\(--font\)/);
  assert.match(css, /content: "MEMBER Nº 01 · MAIN CHARACTER"/);
  // The logo is only the dotted lace heart — transparent, no photo box behind it (top bar and picker alike).
  assert.match(css, /\.brand-mark \{[^}]*background: transparent url\('\/her-era-heart\.svg'\) center \/ contain no-repeat/);
  assert.match(css, /\.tp-her-era em \{[^}]*background: transparent url\('\/her-era-heart\.svg'\) center \/ contain no-repeat/);
  assert.doesNotMatch(css, /#b8bbbf url\('\/her-era-heart\.svg'\)/);
  // Tabs: binder divider tabs in the board's sampled tab colors, slanted edge and all.
  for (const color of ["#b5bfc1", "#615346", "#b5a68f", "#decccc"]) assert.ok(css.includes(color), `${color} tab color present`);
  // Realistic folders: shaded gradient fronts, a raised tab bump, and the pop/lift animation.
  assert.match(css, /background: linear-gradient\(180deg, #ccd6d9, #b5bfc1 48%, #9fb0b4\)/);
  assert.match(css, /background: linear-gradient\(180deg, #eedcdc, #decccc 48%, #c9b0b0\)/);
  assert.match(css, /\.tabs a::before \{[^}]*border-radius: 8px 12px 0 0/);
  assert.match(css, /\.tabs a:hover \{[^}]*transform: translateY\(-5px\) rotate\(-1\.5deg\)/);
  assert.match(css, /@keyframes era-folder-pop/);
  assert.match(css, /animation: era-folder-pop 0\.55s[^}]*backwards/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\[data-theme="her-era"\] \.tabs a \{ animation: none; transition: none; \}/);
  // Cards: ruled form rows with the paperclip.
  assert.match(css, /linear-gradient\(transparent 0 43px, #d9d9d6 43px 44px, transparent 44px\)/);
  assert.match(css, /url\('\/her-era-clip\.svg'\)/);
  // Daily card: the taped note, rewritten empowering; editor: scalloped postcard head.
  assert.match(html, /era-daily-note" aria-hidden="true">she plans\. she posts\. she wins\.<\/span>/);
  assert.match(css, /\.era-daily-note \{[^}]*font-size: 15px/);
  assert.match(html, /<span>soft power, loud results<\/span>/);
  assert.match(html, /<small>THIS PLANNER BELONGS TO HER<\/small>/);
  // The boards' own wording stays out.
  assert.doesNotMatch(html, /Bunnies Club|NewJeans|Digital Planner|spicy ginger|Membership Application/i);
  assert.doesNotMatch(css, /Bunnies Club|NewJeans|Digital Planner|spicy ginger/i);
});

test("Her Era decorations are hidden elsewhere, local, and every override is scoped (animation only on the folder tabs)", () => {
  assert.match(css, /\.era-only \{ display: none !important; \}/);
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const block of clean.split(/[{}]/)) {
    if (!block.trim() || block.includes(";") || block.trim().startsWith("@")) continue;
    for (const selector of block.trim().split(/,\s*(?=(?:\[|:root|\.tp|\.era-only))/)) {
      if (/^(from|to|\d+%)/.test(selector)) continue; // @keyframes steps, not style rules
      assert.match(selector, /^(?::root)?\[data-theme="her-era"\]|^\.tp-her-era\b|^\.era-only\b/);
    }
  }
  assert.doesNotMatch(css, /https?:/, "Her Era scenery is local");
  // The one animation in the theme is the folder-tab pop/lift, scoped to the tabs and off under reduced motion.
  for (const m of css.matchAll(/animation\s*:[^;]+;/g)) {
    assert.match(m[0], /era-folder-pop|none/, "only the folder pop (or its reduced-motion off switch) animates");
  }
  assert.match(css, /\[data-theme="her-era"\] \.tabs a \{[^}]*animation: era-folder-pop/);
  for (const asset of ["her-era-clip.svg", "her-era-heart.svg"]) {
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

test("Her Era selected chips, accent and secondary text keep AA contrast on the paper", () => {
  const rule = css.match(/\[data-theme="her-era"\] \.chip\[aria-pressed="true"\],\s*\[data-theme="her-era"\] \.chip\[aria-checked="true"\] \{([^}]+)\}/);
  assert.ok(rule);
  assert.match(rule[1], /background: var\(--chip-color, var\(--accent\)\)/);
  assert.match(rule[1], /color: var\(--surface\)/);
  const palette = runInNewContext(app.match(/"her-era": (\[[^\]]+\])/)[1]);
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
  assert.ok(contrast(muted, surface) >= 4.5, "Her Era muted text needs AA contrast");
});
