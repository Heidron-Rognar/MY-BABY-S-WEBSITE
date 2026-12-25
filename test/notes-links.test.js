import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findLinks, linkifyHtml } from "../public/linkify.js";
import { reminderText } from "../src/worker.js";

test("findLinks detects http, https and www addresses and expands www to https", () => {
  assert.deepEqual(findLinks("Music: https://open.spotify.com/track/abc, drive www.example.com/file.pdf end"), [
    { text: "https://open.spotify.com/track/abc", href: "https://open.spotify.com/track/abc" },
    { text: "www.example.com/file.pdf", href: "https://www.example.com/file.pdf" },
  ]);
  assert.deepEqual(findLinks("no links here, just #hashtags and @mentions"), []);
  assert.deepEqual(findLinks(""), []);
  assert.deepEqual(findLinks(null), []);
});

test("trailing sentence punctuation is not part of the link, balanced parentheses are", () => {
  assert.equal(findLinks("See https://example.com/a.")[0].href, "https://example.com/a");
  assert.equal(findLinks("See https://example.com/a!")[0].href, "https://example.com/a");
  assert.equal(findLinks("(see https://example.com/a(b))")[0].href, "https://example.com/a(b)");
  assert.equal(findLinks("go to https://example.com/a," + " then rest")[0].href, "https://example.com/a");
});

test("linkifyHtml escapes the surrounding text and wraps only the address", () => {
  const html = linkifyHtml(`Use <b>this</b> song: https://example.com/watch?v=1&x=2 today`);
  assert.match(html, /Use &lt;b&gt;this&lt;\/b&gt; song:/);
  assert.match(html, /<a href="https:\/\/example\.com\/watch\?v=1&amp;x=2" target="_blank" rel="noopener noreferrer">https:\/\/example\.com\/watch\?v=1&amp;x=2<\/a> today/);
  assert.doesNotMatch(html, /<b>this<\/b>/);
  assert.equal(linkifyHtml("plain text, no links"), "plain text, no links");
  assert.equal(linkifyHtml("<script>alert(1)</script>"), "&lt;script&gt;alert(1)&lt;/script&gt;");
});

test("Telegram reminders include the notes with clickable links", () => {
  const settings = { timezone: "Asia/Manila" };
  const now = Date.parse("2026-11-21T04:00:00Z");
  const post = {
    id: 1, title: "Launch", caption: "Caption", status: "ready", content_type: "Showcase", platforms: ["TikTok"],
    scheduled_at: "2026-11-22T10:00:00.000Z", images: [],
    notes: "Outfit: red dress. Drive: www.example.com/photos.pdf. Song <script>x</script> https://music.example.com/song.",
  };
  const { text } = reminderText(post, settings, now);
  assert.match(text, /📝 <b>Notes<\/b>/);
  assert.match(text, /<a href="https:\/\/www\.example\.com\/photos\.pdf" target="_blank" rel="noopener noreferrer">www\.example\.com\/photos\.pdf<\/a>\./);
  assert.match(text, /<a href="https:\/\/music\.example\.com\/song" target="_blank" rel="noopener noreferrer">https:\/\/music\.example\.com\/song<\/a>/);
  assert.doesNotMatch(text, /<script>/);
  assert.match(text, /&lt;script&gt;/);

  const atPostTime = reminderText({ ...post, scheduled_at: "2026-11-21T04:02:00.000Z" }, settings, now);
  assert.match(atPostTime.text, /📝 <b>Notes<\/b>/, "notes with links are still attached at posting time");

  const noNotes = reminderText({ ...post, notes: "  " }, settings, now);
  assert.doesNotMatch(noNotes.text, /📝 <b>Notes<\/b>/);
});

test("the editor lists notes links and cards render notes with clickable links", () => {
  const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  assert.match(html, /id="notes-links" class="notes-links" hidden/);
  assert.match(app, /function renderNotesLinks\(\)/);
  assert.match(app, /findLinks\(ed\.notes\.value\)/);
  assert.match(app, /ed\.notes\.addEventListener\("input", renderNotesLinks\)/);
  assert.match(app, /linkifyHtml\(notesPreview, esc\)/, "saved notes render as links on cards");
  assert.match(app, /if \(e\.target\.closest\("a"\)\) return;/, "clicking a notes link does not open the caption editor");
});
