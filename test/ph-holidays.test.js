import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/worker.js";
import { builtInPhHolidays, easterSunday } from "../public/ph-holidays.js";

const app = readFileSync(new URL("../public/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../public/styles.css", import.meta.url), "utf8");

const byName = (list, name) => list.find((h) => h.name === name);

test("built-in list covers the fixed Philippine regular and special holidays", () => {
  const list = builtInPhHolidays(2026);
  const expected = {
    "New Year's Day": "2026-01-01",
    "EDSA People Power Anniversary": "2026-02-25",
    "Araw ng Kagitingan": "2026-04-09",
    "Labor Day": "2026-05-01",
    "Independence Day": "2026-06-12",
    "Ninoy Aquino Day": "2026-08-21",
    "Bonifacio Day": "2026-11-30",
    "Christmas Day": "2026-12-25",
    "Rizal Day": "2026-12-30",
    "Last Day of the Year": "2026-12-31",
  };
  for (const [name, date] of Object.entries(expected)) {
    assert.equal(byName(list, name)?.date, date, `${name} on ${date}`);
  }
  // National Heroes Day is the last Monday of August (2026-08-31, a Monday).
  const heroes = byName(list, "National Heroes Day");
  assert.equal(heroes.date, "2026-08-31");
  assert.equal(new Date(Date.UTC(2026, 7, 31)).getUTCDay(), 1);
  assert.equal(byName(builtInPhHolidays(2025), "National Heroes Day").date, "2025-08-25");
  // Sorted by date, all well-formed.
  const dates = list.map((h) => h.date);
  assert.deepEqual(dates, [...dates].sort());
  assert.ok(dates.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));
});

test("built-in list computes Holy Week and Chinese New Year", () => {
  assert.equal(easterSunday(2025), "2025-04-20");
  assert.equal(easterSunday(2026), "2026-04-05");
  const list2026 = builtInPhHolidays(2026);
  assert.equal(byName(list2026, "Maundy Thursday").date, "2026-04-02");
  assert.equal(byName(list2026, "Good Friday").date, "2026-04-03");
  assert.equal(byName(list2026, "Black Saturday").date, "2026-04-04");
  assert.equal(byName(list2026, "Chinese New Year").date, "2026-02-17");
  assert.equal(byName(builtInPhHolidays(2027), "Chinese New Year").date, "2027-02-06");
});

test("built-in Eid dates match the tabular Islamic calendar (official ones come from the API)", () => {
  // Official Philippine holidays in 2025 were Eid'l Fitr Mar 31 and Eid'l Adha Jun 7.
  assert.equal(byName(builtInPhHolidays(2025), "Eid'l Fitr").date, "2025-03-31");
  assert.equal(byName(builtInPhHolidays(2025), "Eid'l Adha").date, "2025-06-07");
  assert.equal(byName(builtInPhHolidays(2024), "Eid'l Fitr").date, "2024-04-10");
  assert.equal(byName(builtInPhHolidays(2024), "Eid'l Adha").date, "2024-06-17");
  assert.ok(byName(builtInPhHolidays(2026), "Eid'l Fitr"));
  assert.ok(byName(builtInPhHolidays(2026), "Eid'l Adha"));
});

test("calendar marks holidays with a pressable star (no text on the grid, no flag emoji) and can hide them", () => {
  assert.match(app, /import \{ builtInPhHolidays \} from "\.\/ph-holidays\.js";/);
  assert.match(app, /holiday && "holiday"/);
  assert.match(app, /class="cal-holiday-star"/);
  assert.match(app, /data-holiday-day=/);
  assert.match(app, /closest\("\.cal-holiday-star"\)/);
  assert.doesNotMatch(app, /🇵🇭/);
  assert.match(app, /cal-holiday-note/);
  assert.match(app, /Philippine holiday: \$\{esc\(selHoliday\)\}/);
  assert.match(app, /ensurePhHolidays\(gridStart\.getFullYear\(\)\)/);
  assert.match(app, /api\(`\/api\/holidays\/\$\{year\}`\)/);
  assert.match(app, /if \(state\.calShowHolidays\) \{/);
  assert.match(app, /id="calendar-holidays-toggle"/);
  assert.match(app, /cs-calendar-holidays/);
  assert.match(app, /localStorage\.getItem\("cs-calendar-holidays"\) !== "0"/);
  assert.match(css, /\.cal-cell\.holiday \.cal-num \{ color: var\(--danger\); \}/);
  assert.match(css, /\.cal-holiday-star \{ position: absolute;/);
  assert.doesNotMatch(css, /\.cal-holiday \{ display: block;/);
});

// Minimal D1 double (mirrors planner-view.test.js); enough for login + schema ensure.
function fixture() {
  const db = {
    settings: new Map([["content_types_version", "2"]]),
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
          if (sql.includes("FROM settings")) return { value: "2" };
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

test("GET /api/holidays/:year proxies and normalizes the official list, behind login", async () => {
  const env = fixture();
  const realFetch = globalThis.fetch;
  const seenUrls = [];
  globalThis.fetch = async (url) => {
    seenUrls.push(String(url));
    return {
      ok: true,
      json: async () => [
        { date: "2026-12-25", name: "Christmas Day", localName: "Christmas Day" },
        { date: "2026-01-01", name: "New Year's Day", localName: "New Year's Day" },
        { date: "not-a-date", name: "Bogus", localName: "Bogus" },
        { date: "2026-06-12", name: "Independence Day" },
      ],
    };
  };
  try {
    // Logged out: refused before any upstream call.
    const anon = await worker.fetch(new Request("https://studio.test/api/holidays/2026"), env);
    assert.equal(anon.status, 401);
    assert.equal(seenUrls.length, 0);

    const cookie = await login(env);
    const response = await worker.fetch(new Request("https://studio.test/api/holidays/2026", { headers: { cookie } }), env);
    assert.equal(response.status, 200);
    assert.deepEqual(seenUrls, ["https://date.nager.at/api/v3/PublicHolidays/2026/PH"]);
    const body = await response.json();
    assert.equal(body.year, 2026);
    assert.deepEqual(body.holidays, [
      { date: "2026-01-01", name: "New Year's Day" },
      { date: "2026-06-12", name: "Independence Day" },
      { date: "2026-12-25", name: "Christmas Day" },
    ]);

    const badYear = await worker.fetch(new Request("https://studio.test/api/holidays/1999", { headers: { cookie } }), env);
    assert.equal(badYear.status, 400);

    globalThis.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
    const upstreamDown = await worker.fetch(new Request("https://studio.test/api/holidays/2026", { headers: { cookie } }), env);
    assert.equal(upstreamDown.status, 502);
  } finally {
    globalThis.fetch = realFetch;
  }
});
