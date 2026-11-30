import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";
import { DEFAULT_SETTINGS, normalizeSettings } from "../src/lib.js";

// Minimal D1 double that records statements so we can check what got deleted.
function fixture() {
  const db = {
    settings: new Map([["content_types_version", "2"]]),
    executed: [],
    async batch(statements) { return Promise.all(statements.map((s) => s.run())); },
    prepare(sql) {
      return {
        values: [],
        bind(...values) { this.values = values; return this; },
        async all() {
          if (sql.startsWith("PRAGMA")) return { results: ["reminder_offsets", "archived_at"].map((name) => ({ name })) };
          if (sql === "SELECT key, value FROM settings") return { results: [...db.settings].map(([key, value]) => ({ key, value })) };
          throw new Error(`Unexpected all: ${sql}`);
        },
        async first() {
          if (sql.startsWith("SELECT value FROM settings")) return { value: "2" };
          throw new Error(`Unexpected first: ${sql}`);
        },
        async run() {
          if (sql.startsWith("INSERT INTO settings")) db.settings.set(this.values[0], this.values[1]);
          else if (sql.startsWith("DELETE FROM")) db.executed.push({ sql, values: this.values });
          else if (!/^(CREATE|ALTER)/.test(sql)) throw new Error(`Unexpected run: ${sql}`);
          return { success: true, meta: { changes: sql.startsWith("DELETE FROM posts") ? this.values.length : 0 } };
        },
      };
    },
  };
  return { DB: db, APP_PASSWORD: "test-only-password" };
}

async function login(env) {
  const response = await worker.fetch(new Request("https://studio.test/api/login", { method: "POST", body: JSON.stringify({ password: env.APP_PASSWORD }) }), env);
  return response.headers.get("set-cookie").split(";")[0];
}
const call = (env, cookie, path, body, method = "POST") =>
  worker.fetch(new Request(`https://studio.test${path}`, { method, headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(body) }), env);

test("bulk delete requires login", async () => {
  const env = fixture();
  const response = await call(env, "", "/api/posts/delete", { ids: [1, 2] });
  assert.equal(response.status, 401);
  assert.equal(env.DB.executed.length, 0);
});

test("bulk delete removes posts with their photos and reminder history", async () => {
  const env = fixture();
  const cookie = await login(env);
  const response = await call(env, cookie, "/api/posts/delete", { ids: [3, "4", 3, -1, "x"] });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, deleted: 2 });
  assert.deepEqual(env.DB.executed.map((s) => s.sql.split(" WHERE")[0]), ["DELETE FROM posts", "DELETE FROM reminders_sent", "DELETE FROM images"]);
  for (const s of env.DB.executed) assert.deepEqual(s.values, [3, 4]);
});

test("bulk delete chunks large selections under D1's bound-value limit", async () => {
  const env = fixture();
  const cookie = await login(env);
  const ids = Array.from({ length: 200 }, (_, i) => i + 1);
  const response = await call(env, cookie, "/api/posts/delete", { ids });
  assert.deepEqual(await response.json(), { ok: true, deleted: 200 });
  assert.ok(env.DB.executed.every((s) => s.values.length <= 90));
  assert.equal(env.DB.executed.length, 9); // 3 chunks × 3 tables
});

test("bulk delete rejects empty selections", async () => {
  const env = fixture();
  const cookie = await login(env);
  const response = await call(env, cookie, "/api/posts/delete", { ids: [] });
  assert.equal(response.status, 400);
  assert.equal(env.DB.executed.length, 0);
});

test("posted control setting defaults to the Posted button and only accepts known values", () => {
  assert.equal(DEFAULT_SETTINGS.posted_control, "button");
  assert.equal(normalizeSettings({}).posted_control, "button");
  assert.equal(normalizeSettings({ posted_control: "checkbox" }).posted_control, "checkbox");
  assert.equal(normalizeSettings({ posted_control: "toggle" }).posted_control, "button");
});

test("posted control can be saved through the settings API", async () => {
  const env = fixture();
  const cookie = await login(env);
  const response = await call(env, cookie, "/api/settings", { posted_control: "checkbox" }, "PUT");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).settings.posted_control, "checkbox");
  assert.equal(env.DB.settings.get("posted_control"), JSON.stringify("checkbox"));
});
