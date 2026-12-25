import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const themes = [
  { id: "spirited-away", name: "Spirited Away", file: "spirited-away.css", icon: "spirited-away.svg", bg: "#eaf2ee", bodyFont: "Zen Maru Gothic", storyFont: "Shippori Mincho" },
  { id: "howls-moving-castle", name: "Howl's Moving Castle", file: "howls-moving-castle.css", icon: "howls-moving-castle.svg", bg: "#f3eadb", bodyFont: "Alegreya Sans", storyFont: "IM Fell English" },
  { id: "whisper-of-the-heart", name: "Whisper of the Heart", file: "whisper-of-the-heart.css", icon: "whisper-of-the-heart.svg", bg: "#f7eee8", bodyFont: "Quicksand", storyFont: "Caveat" },
].map((theme) => ({ ...theme, css: readFileSync(new URL(`../public/${theme.file}`, import.meta.url), "utf8") }));

const palettes = runInNewContext(`(${app.match(/const THEME_PALETTES = (\{[\s\S]*?\n\});/)[1]})`, { CYBER_PALETTE: [] });
const confetti = runInNewContext(`(${app.match(/const THEME_CONFETTI = (\{[\s\S]*?\n\});/)[1]})`);
const runtimeFonts = runInNewContext(`(${app.match(/const THEME_FONTS = (\{[\s\S]*?\n\});/)[1]})`);
const startupFonts = runInNewContext(`(${html.match(/var fonts = (\{[\s\S]*?\n        \});/)[1]})`);

for (const theme of themes) {
  test(`${theme.name} is a separate picker theme with its own palette, swatch, stylesheet and local icon`, () => {
    assert.ok(app.includes(`{ id: "${theme.id}", name: "${theme.name}",`));
    assert.ok(app.includes(`"${theme.id}": "${theme.bg}"`));
    assert.ok(Array.isArray(palettes[theme.id]));
    assert.ok(Array.isArray(confetti[theme.id]));
    assert.ok(html.includes(`href="/${theme.file}"`));
    assert.ok(theme.css.includes(`:root[data-theme="${theme.id}"]`));
    assert.ok(theme.css.includes(`.tp-${theme.id}`));
    assert.ok(theme.css.includes(theme.icon));
    assert.ok(existsSync(new URL(`../public/${theme.icon}`, import.meta.url)));
    assert.doesNotMatch(theme.css, /https?:/);
  });
}

test("each storybook theme loads its own body and display fonts at startup and runtime", () => {
  for (const theme of themes) {
    assert.equal(startupFonts[theme.id], runtimeFonts[theme.id]);
    const families = new URL(runtimeFonts[theme.id]).searchParams.getAll("family");
    assert.ok(families.some((family) => family.startsWith(`${theme.bodyFont}:`)));
    assert.ok(families.some((family) => family.startsWith(`${theme.storyFont}:`)));
    assert.ok(theme.css.includes(`--font: "${theme.bodyFont}"`));
    assert.ok(theme.css.includes(`--story: "${theme.storyFont}"`));
  }
});

test("storybook palettes keep selected controls, secondary text and type badges readable", () => {
  for (const theme of themes) {
    const surface = variable(theme.css, "surface");
    const text = variable(theme.css, "text");
    const muted = variable(theme.css, "muted");
    const accent = variable(theme.css, "accent");
    for (const fill of [...palettes[theme.id], accent]) {
      assert.ok(contrast(surface, fill) >= 4.5, `${theme.name}: ${fill} selected fill needs AA contrast`);
    }
    assert.ok(contrast(muted, surface) >= 4.5, `${theme.name}: secondary text needs AA contrast`);
    assert.ok(contrast(text, variable(theme.css, "gold")) >= 4.5, `${theme.name}: calendar gold needs AA contrast`);
    for (const fill of palettes[theme.id]) {
      const background = mix(fill, surface, 0.16);
      const ink = mix(fill, text, 0.8);
      assert.ok(contrast(ink, background) >= 4.5, `${theme.name}: ${fill} badge needs AA contrast`);
    }
  }
});

test("storybook theme selectors stay isolated from one another", () => {
  for (const theme of themes) {
    for (const other of themes) {
      if (theme.id !== other.id) assert.doesNotMatch(theme.css, new RegExp(`data-theme="${other.id}"`));
    }
  }
});

function variable(css, name) {
  const match = css.match(new RegExp(`--${name}:\\s*(#[\\da-f]{6});`, "i"));
  assert.ok(match, `Missing --${name} color`);
  return match[1];
}

function mix(a, b, aWeight) {
  const first = rgb(a);
  const second = rgb(b);
  return `#${first.map((channel, i) => Math.round(channel * aWeight + second[i] * (1 - aWeight)).toString(16).padStart(2, "0")).join("")}`;
}

function rgb(hex) {
  return hex.slice(1).match(/../g).map((channel) => parseInt(channel, 16));
}

function luminance(hex) {
  const channels = rgb(hex).map((channel) => channel / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}
