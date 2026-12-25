import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

const removedThemes = [
  { id: "ghibli", name: "Ghibli" },
  { id: "spirited-away", name: "Spirited Away" },
  { id: "howls-moving-castle", name: "Howl's Moving Castle" },
  { id: "whisper-of-the-heart", name: "Whisper of the Heart" },
];

test("removed themes are gone from the picker, palettes, fonts and page", () => {
  for (const theme of removedThemes) {
    assert.doesNotMatch(app, new RegExp(`id: "${theme.id}"`), `${theme.name} picker entry removed`);
    assert.doesNotMatch(app, new RegExp(theme.id.replace(/-/g, "\\-")), `${theme.id} data removed`);
    assert.doesNotMatch(html, new RegExp(theme.id.replace(/-/g, "\\-")), `${theme.id} not linked or font-loaded`);
    assert.equal(existsSync(new URL(`../public/${theme.id}.css`, import.meta.url)), false, `${theme.id}.css deleted`);
  }
  for (const icon of ["spirited-away.svg", "howls-moving-castle.svg", "whisper-of-the-heart.svg"]) {
    assert.equal(existsSync(new URL(`../public/${icon}`, import.meta.url)), false, `${icon} deleted`);
  }
});

test("a device that saved a removed theme falls back to Auto", () => {
  assert.match(app, /!THEMES\.some\(\(t\) => t\.id === document\.documentElement\.dataset\.theme\)/);
});

test("the Platforms category is gone from Settings and the editor", () => {
  assert.doesNotMatch(app, /📱 Platforms/);
  assert.doesNotMatch(app, /Where you post\. Caption length warnings/);
  assert.doesNotMatch(app, /data-list="platforms"/);
  assert.doesNotMatch(html, /id="f-platforms"/);
  assert.doesNotMatch(app, /edPlatforms/, "no editor platform state or picker wiring remains");
  assert.doesNotMatch(app, /const LIMITS/, "multi-platform limit table removed");
});

test("TikTok is the only platform: saved captions carry it and warnings use its limit", () => {
  assert.match(app, /platforms: \["TikTok"\]/);
  assert.match(app, /const TIKTOK_CHAR_LIMIT = 4000;/);
  assert.match(app, /TikTok: \$\{s\.chars - TIKTOK_CHAR_LIMIT\} characters over/);
});
