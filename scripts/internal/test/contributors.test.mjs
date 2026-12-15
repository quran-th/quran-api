import assert from "node:assert/strict";
import { timingSafeEqual, webcrypto } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { URL, fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const apiDir = fileURLToPath(new URL("../../..", import.meta.url));
const KEY = "test-internal-key";
const dir = mkdtempSync(join(tmpdir(), "internal-contributors-"));
let internal;

function d1(sqlite) {
  const stmt = (sql, params = []) => ({
    bind: (...p) => stmt(sql, p),
    all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
    run: async () => sqlite.prepare(sql).run(...params),
    first: async () => sqlite.prepare(sql).get(...params) ?? null,
  });
  return { prepare: (sql) => stmt(sql) };
}

webcrypto.subtle.timingSafeEqual ??= (a, b) =>
  timingSafeEqual(new Uint8Array(a), new Uint8Array(b));

before(async () => {
  const outfile = join(dir, "internal.mjs");
  await build({
    entryPoints: [join(apiDir, "src/routes/internal.ts")],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    logLevel: "silent",
  });
  internal = (await import(pathToFileURL(outfile).href)).default;
});

after(() => rmSync(dir, { recursive: true, force: true }));

function seeded() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`CREATE TABLE contributors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    role TEXT DEFAULT 'contributor',
    password_hash TEXT,
    is_active INTEGER DEFAULT 1,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    last_login_at INTEGER
  )`);
  sqlite.exec(`INSERT INTO contributors (id, email, display_name, role, password_hash, is_active) VALUES
    (1, 'admin@test.local', 'Admin', 'admin', 'hash', 1),
    (2, 'gone@test.local', 'Gone', 'contributor', 'hash', 0)`);
  return {
    sqlite,
    env: { DB: d1(sqlite), INTERNAL_KEY: KEY, JWT_SECRET: "s" },
  };
}

const post = (env, body, key = KEY) =>
  internal.request(
    "/contributors/passwordless",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Internal-Key": key },
      body: JSON.stringify(body),
    },
    env,
  );

test("POST /contributors/passwordless needs the internal key", async () => {
  const { env } = seeded();
  const res = await post(
    env,
    { email: "a@test.local", displayName: "A" },
    "nope",
  );
  assert.equal(res.status, 401);
});

test("POST /contributors/passwordless creates an active contributor with no password and returns no token", async () => {
  const { env, sqlite } = seeded();
  const res = await post(env, {
    email: "New@Test.local",
    displayName: "Somchai",
  });
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.token, undefined);
  assert.equal(body.contributor.email, "new@test.local");
  const row = sqlite
    .prepare(
      "SELECT role, password_hash, is_active, display_name FROM contributors WHERE id = ?",
    )
    .get(body.contributor.id);
  assert.deepEqual(
    { ...row },
    {
      role: "contributor",
      password_hash: null,
      is_active: 1,
      display_name: "Somchai",
    },
  );
});

test("POST /contributors/passwordless answers 409 with the password join's message when the email exists", async () => {
  const { env } = seeded();
  const res = await post(env, { email: "ADMIN@test.local", displayName: "X" });
  assert.equal(res.status, 409);
  assert.deepEqual(await res.json(), {
    success: false,
    message: "Email already exists",
  });
});

test("GET /contributors/:id returns role and active flag", async () => {
  const { env } = seeded();
  const get = (id) =>
    internal.request(
      `/contributors/${id}`,
      { headers: { "X-Internal-Key": KEY } },
      env,
    );
  assert.deepEqual(await (await get(1)).json(), {
    success: true,
    contributor: { id: 1, role: "admin", isActive: true },
  });
  assert.deepEqual(await (await get(2)).json(), {
    success: true,
    contributor: { id: 2, role: "contributor", isActive: false },
  });
  assert.equal((await get(99)).status, 404);
  assert.equal(
    (await internal.request("/contributors/1", {}, env)).status,
    401,
  );
});

test("POST /contributors/passwordless rethrows a failure that is not a duplicate email", async () => {
  const { env } = seeded();
  const db = env.DB;
  env.DB = {
    prepare: (sql) =>
      sql.includes("INSERT")
        ? {
            bind: () => ({
              first: async () => {
                throw new Error("D1_ERROR: database is locked");
              },
            }),
          }
        : db.prepare(sql),
  };
  const res = await post(env, { email: "x@test.local", displayName: "X" });
  assert.equal(res.status, 500);
});

test("DELETE /contributors/:id/passwordless removes only a fresh, never-used passwordless contributor", async () => {
  const { env, sqlite } = seeded();
  const del = (id) =>
    internal.request(
      `/contributors/${id}/passwordless`,
      { method: "DELETE", headers: { "X-Internal-Key": KEY } },
      env,
    );
  const { contributor } = await (
    await post(env, { email: "orphan@test.local", displayName: "O" })
  ).json();
  sqlite.exec(`INSERT INTO contributors (id, email, display_name, password_hash, last_login_at, created_at) VALUES
    (10, 'used@test.local', 'U', NULL, strftime('%s', 'now'), strftime('%s', 'now')),
    (11, 'old@test.local', 'Old', NULL, NULL, strftime('%s', 'now') - 7200)`);
  assert.equal((await del(1)).status, 404);
  assert.equal((await del(10)).status, 404);
  assert.equal((await del(11)).status, 404);
  assert.equal(
    (
      await internal.request(
        `/contributors/${contributor.id}/passwordless`,
        { method: "DELETE" },
        env,
      )
    ).status,
    401,
  );
  assert.equal((await del(contributor.id)).status, 200);
  assert.equal(
    sqlite.prepare("SELECT COUNT(*) AS n FROM contributors WHERE id IN (1, 10, 11)").get().n,
    3,
  );
  assert.equal(
    sqlite.prepare("SELECT COUNT(*) AS n FROM contributors WHERE id = ?").get(contributor.id).n,
    0,
  );
});
