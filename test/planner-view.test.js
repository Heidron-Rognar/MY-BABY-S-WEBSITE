import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { scheduleOnLocalDay, moveToLocalDay } from "../public/planning-tools.js";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");

test("the original tabs are back: Upcoming, Calendar, Ideas & drafts, Posted", () => {
  for (const v of ["upcoming", "calendar", "ideas", "posted"]) {
    assert.match(html, new RegExp(`href="#${v}" data-view="${v}"`), `${v} tab present`);
  }
  assert.match(html, /href="#calendar" data-view="calendar">Calendar<\/a>/);
  assert.match(app, /const nextView = \["upcoming", "calendar", "ideas", "posted", "settings"\]\.includes\(hash\) \? hash : "upcoming";/);
  assert.match(app, /set\("upcoming", upcoming\);/);
  assert.match(app, /set\("ideas", ideas\);/);
  assert.match(app, /function renderUpcoming\(view\)/);
  assert.match(app, /function renderIdeas\(view\)/);
  // Upcoming is one flat list with the date on each card — no per-date category headings.
  const upcomingFn = app.slice(app.indexOf("function renderUpcoming"), app.indexOf("function renderIdeas"));
  assert.match(upcomingFn, /cardsGroupedByStatus\(scheduled, \{ showDate: true \}\)/);
  assert.doesNotMatch(upcomingFn, /day-head|dayGroupsHTML|groupByDay/);
});

test("calendar renders first, then the day panel and a full-card Unscheduled drafts tray; stamps go last", () => {
  const gridAt = app.indexOf('<div class="cal" aria-describedby="calendar-move-help">');
  const panelAt = app.indexOf("${panel}", gridAt);
  const trayAt = app.indexOf("${trayAside}", gridAt);
  const stampsAt = app.indexOf("${calendarStamps.controlsHTML()}", gridAt);
  assert.ok(gridAt > 0 && panelAt > gridAt && trayAt > panelAt && stampsAt > trayAt, "grid, then day panel, then drafts tray, then stamps");
  // Drafts are full cards (like the Coming-up list), draggable onto a day; no chips, no Coming-up section in Calendar.
  assert.match(app, /cardHTML\(p, \{ draggable: !calendarStamps\.isArranging\(\) \}\)/);
  assert.match(app, /draft-card/);
  assert.doesNotMatch(app, /draft-chip/);
  assert.doesNotMatch(app, /comingUp/);
  assert.match(app, /scheduleOnLocalDay\(day\)/);
  assert.match(css, /\.card\.draft-card \{ cursor: grab; \}/);
  assert.match(css, /\.cal-cell\.drop-target \{/);
});

test("dropping an unscheduled draft onto a day schedules it without a confirmation popup", () => {
  const fn = app.slice(app.indexOf("async function rescheduleFromCalendar"), app.indexOf("const calendarView"));
  assert.ok(fn.length);
  // Scheduling a draft (no date yet) goes straight through; the only confirm() left
  // guards moves of already-scheduled captions.
  const guardAt = fn.indexOf("if (!scheduling) {");
  const confirmAt = fn.indexOf("confirm(");
  assert.ok(guardAt > -1 && confirmAt > guardAt, "confirm is only reached when moving a scheduled caption");
  assert.doesNotMatch(fn, /scheduling \? "Schedule"/);
  assert.doesNotMatch(fn, /New captions post at \d+:\d+ [AP]M/);
  assert.match(fn, /scheduleOnLocalDay\(day\)/);
});

test("dragging near the top or bottom edge auto-scrolls the window", () => {
  const dragSection = app.slice(app.indexOf("let dragPostId"), app.indexOf('calendarView.addEventListener("drop"'));
  assert.match(dragSection, /window\.scrollBy\(0, -DRAG_SCROLL_STEP\)/);
  assert.match(dragSection, /window\.scrollBy\(0, DRAG_SCROLL_STEP\)/);
  assert.match(dragSection, /setInterval/);
  assert.match(dragSection, /function stopDragAutoScroll\(\)/);
  assert.match(dragSection, /stopDragAutoScroll\(\);\n  \$\$\(\"\.drop-target/);
  assert.match(app, /document\.addEventListener\("dragover"/);
});

test("calendar offers an optional side-by-side view, off by default and remembered per device", () => {
  assert.match(app, /calSideBySide: readCalendarSideBySide\(\)/);
  assert.match(app, /cs-calendar-side-by-side/);
  assert.match(app, /localStorage\.setItem\("cs-calendar-side-by-side", state\.calSideBySide \? "1" : "0"\)/);
  assert.match(app, /id="calendar-layout-toggle"/);
  assert.match(app, /aria-pressed="\$\{state\.calSideBySide\}"/);
  assert.match(app, /cal-layout\$\{state\.calSideBySide \? " side-by-side" : ""\}/);
  assert.match(app, /class="cal-aside"/);
  assert.match(css, /\.cal-layout\.side-by-side \{ display: grid;/);
  assert.match(css, /\.cal-layout\.side-by-side \.cal-aside \{ position: sticky;/);
  assert.match(css, /@media \(min-width: 901px\)/);
});

test("calendar chips can show the content type, optionally, and the tooltip always names it", () => {
  assert.match(app, /calItemLabel: readCalendarItemLabel\(\)/);
  assert.match(app, /cs-calendar-item-label/);
  assert.match(app, /id="calendar-item-label"/);
  assert.match(app, /<option value="type"/);
  assert.match(app, /<option value="both"/);
  assert.match(app, /state\.calItemLabel === "type" && typeName/);
  assert.match(app, /state\.calItemLabel === "both" && typeName && titleText/);
  assert.match(app, /typeName \|\| "Caption"/);
  assert.match(app, /localStorage\.setItem\("cs-calendar-item-label", pick\.value\)/);
});

test("calendar month arrow buttons keep a readable color in every theme", () => {
  assert.match(css, /\.cal-head button\.icon-btn \{ color: var\(--text\); \}/);
  assert.match(css, /\.cal-head button\.icon-btn:hover \{ color: var\(--accent\); background: var\(--surface-2\); \}/);
});

test("Title + type chips show the content type as its own row, and it is the default", () => {
  assert.match(app, /return \["title", "type", "both"\]\.includes\(v\) \? v : "both";/);
  assert.match(app, /typeRow = `<span class="cal-item-type">/);
  assert.match(app, /class="cal-item-main"/);
  assert.match(app, /\$\{typeRow\}\$\{p\.status === "ready"/);
  assert.match(css, /\.cal-item-type \{ display: block;/);
  assert.match(css, /\.cal-item-type::before \{/);
  assert.match(css, /\.cal-item-main \{ display: block;/);
});

test("next-month arrow is a proper chevron, mirrored on the previous-month arrow", () => {
  assert.match(app, /<path d="M8\.6 7\.4 10 6l6 6-6 6-1\.4-1\.4 4\.6-4\.6z"\/>/);
  assert.doesNotMatch(app, /M8\.6 16\.6 10 18l6-6 6 6 1\.4-1\.4 4\.6 4\.6z/);
});

test("calendar header controls share one uniform height in every theme", () => {
  assert.match(css, /\.cal-head \.btn-sm, \.cal-head button\.icon-btn, \.cal-head \.cal-label-pick select \{ height: 36px; \}/);
  assert.match(css, /\.cal-head button\.icon-btn \{ width: 36px; \}/);
});

test("ready captions are marked at a glance on the calendar", () => {
  assert.match(app, /p\.status === "ready" \? " ready" : ""/);
  assert.match(app, /"Ready to post · drag to another day to reschedule"/);
  assert.match(app, /cal-ready-sparkle/);
  assert.match(css, /\.cal-item\.ready \{ position: relative; padding-right: 20px; \}/);
  assert.match(css, /\.cal-ready-sparkle \{ position: absolute; top: 1px; right: 2px; width: 16px; height: 16px; color: color-mix\(in srgb, var\(--type-color\) 60%, var\(--text\)\);/);
  assert.doesNotMatch(css, /\.cal-ready-sparkle \{[^}]*#d99a26/);
  assert.doesNotMatch(css, /\.cal-item\.ready \{ background: color-mix/);
  assert.doesNotMatch(css, /padding-left: 11px/);
});

test("a post-login session failure is explained, and the status filter tolerates a missing row", () => {
  assert.match(app, /session did not stick/);
  assert.match(app, /if \(!row\) return;/);
  assert.match(app, /\$\("#status-filter"\)\?\.addEventListener/);
});

test("posts filter and group by status, not content type", () => {
  assert.match(app, /p\.status !== state\.statusFilter/);
  assert.match(app, /All statuses/);
  assert.doesNotMatch(app, /All types/);
  assert.doesNotMatch(app, /state\.typeFilter/);
  assert.match(app, /function cardsGroupedByStatus/);
  assert.match(html, /id="status-filter"[^>]*aria-label="Filter by status"/);
  assert.match(css, /\.status-group \{/);
});

test("the status badge on a card opens a small menu that saves without opening the editor", () => {
  assert.match(app, /class="status status-\$\{p\.status\} status-menu-btn"/);
  assert.match(app, /data-act="status-menu"/);
  assert.match(app, /function openStatusMenu/);
  assert.match(app, /data-status-value=/);
  assert.match(app, /body: \{ status: next \}/);
  assert.doesNotMatch(app, /data-status-select/);
  assert.doesNotMatch(app, /<span class="status status-\$\{p\.status\}">/);
  assert.match(css, /\.status-menu-list \{/);
  assert.match(css, /\.status-menu-btn \{/);
  assert.doesNotMatch(css, /\.card-status-select/);
});

test("scheduleOnLocalDay gives a draft the default 8:00 AM local posting time", () => {
  const iso = scheduleOnLocalDay("2027-01-27");
  const d = new Date(iso);
  assert.equal(d.getFullYear(), 2027);
  assert.equal(d.getMonth(), 0);
  assert.equal(d.getDate(), 27);
  assert.equal(d.getHours(), 8);
  assert.match(app, /New captions post at 8:00 AM unless you set a time in the editor/);
  assert.doesNotMatch(app, /"18:00"/);
  assert.doesNotMatch(app, /6:00 PM/);
  assert.equal(d.getMinutes(), 0);
  assert.equal(scheduleOnLocalDay("2027-01-27", 9, 30), new Date(2027, 0, 27, 9, 30).toISOString());
  assert.throws(() => scheduleOnLocalDay("2027-13-40"), /valid calendar day|does not exist/);
  assert.throws(() => scheduleOnLocalDay("2027-01-27", 24), /valid posting time/);
  // Moving an already-scheduled caption still preserves its wall-clock time.
  const moved = new Date(moveToLocalDay("2027-01-27T18:00:00.000Z", "2027-02-01"));
  assert.equal(moved.getDate(), 1);
  assert.equal(moved.getHours(), new Date("2027-01-27T18:00:00.000Z").getHours());
});

// Minimal D1 double (mirrors planning-api.test.js) for the reschedule endpoint.
function fixture(overrides = {}) {
  const db = {
    row: { id: 7, title: "Draft", caption: "Caption", content_type: "Motivational", platforms: '["TikTok"]', status: "draft", notes: "", reminder_offsets: '[60,0]', scheduled_at: null, updated_at: "2026-11-21T10:00:00.000Z", archived_at: null, ...overrides },
    settings: new Map([["content_types_version", "2"]]),
    updates: 0,
    async batch(statements) { return Promise.all(statements.map((s) => s.run())); },
    prepare(sql) {
      return {
        values: [],
        bind(...values) { this.values = values; return this; },
        async all() {
          if (sql.startsWith("PRAGMA")) return { results: ["reminder_offsets", "archived_at"].map((name) => ({ name })) };
          if (sql.includes("FROM settings")) return { results: [...db.settings].map(([key, value]) => ({ key, value })) };
          if (sql.includes("FROM images")) return { results: [] };
          throw new Error(`Unexpected all: ${sql}`);
        },
        async first() {
          const v = this.values;
          if (sql.includes("FROM settings")) return { value: "2" };
          if (sql.includes("FROM posts WHERE id = ?")) return db.row && v[0] === db.row.id ? { ...db.row } : null;
          if (sql.startsWith("UPDATE posts SET scheduled_at = ?")) {
            const [scheduled_at, updated_at, id, expected] = v;
            if (!db.row || db.row.id !== id || db.row.updated_at !== expected) return null;
            db.updates++;
            db.row = { ...db.row, scheduled_at, updated_at };
            return { ...db.row };
          }
          throw new Error(`Unexpected first: ${sql}`);
        },
        async run() {
          if (sql.startsWith("INSERT INTO settings")) db.settings.set(this.values[0], this.values[1]);
          return { success: true };
        },
      };
    },
  };
  return { DB: db, APP_PASSWORD: "test-only-password" };
}

async function login(env) {
  const response = await worker.fetch(new Request("https://studio.test/api/login", { method: "POST", body: JSON.stringify({ password: env.APP_PASSWORD }) }), env);
  assert.equal(response.status, 200);
  return response.headers.get("set-cookie").split(";")[0];
}

test("reschedule endpoint schedules an unscheduled draft (drag a card onto a day)", async () => {
  const env = fixture();
  const cookie = await login(env);
  const response = await worker.fetch(new Request("https://studio.test/api/posts/7/reschedule", {
    method: "POST",
    headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify({ scheduled_at: "2027-01-27T18:00:00.000Z", expected_updated_at: "2026-11-21T10:00:00.000Z" }),
  }), env);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.post.scheduled_at, "2027-01-27T18:00:00.000Z");
  assert.equal(env.DB.updates, 1);
});
