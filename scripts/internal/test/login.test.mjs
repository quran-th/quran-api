import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { URL, fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const apiDir = fileURLToPath(new URL("../../..", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "auth-login-"));
let auth;

// What drizzle's d1 driver calls: prepare/bind/all/raw/first/run.
function d1(sqlite) {
  const stmt = (sql, params = []) => ({
    bind: (...p) => stmt(sql, p),
    all: async () => ({ results: sqlite.prepare(sql).all(...params), success: true, meta: {} }),
    raw: async () => sqlite.prepare(sql).all(...params).map((row) => Object.values(row)),
    first: async () => sqlite.prepare(sql).get(...params) ?? null,
    run: async () => ({ success: true, results: [], meta: sqlite.prepare(sql).run(...params) }),
  });
  return { prepare: (sql) => stmt(sql) };
}

before(async () => {
  const outfile = join(dir, "auth.mjs");
  await build({
    entryPoints: [join(apiDir, "src/routes/auth.ts")],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    logLevel: "silent",
  });
  auth = (await import(pathToFileURL(outfile).href)).default;
});

after(() => rmSync(dir, { recursive: true, force: true }));

test("POST /login answers a passwordless account exactly like a wrong password", async () => {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`CREATE TABLE contributors (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL,
    role TEXT DEFAULT 'contributor', password_hash TEXT, oauth_provider TEXT, oauth_id TEXT,
    is_active INTEGER DEFAULT 1, created_at INTEGER, last_login_at INTEGER
  )`);
  sqlite.exec(
    "INSERT INTO contributors (email, display_name, password_hash) VALUES ('social@test.local', 'S', NULL)",
  );
  const env = { DB: d1(sqlite), JWT_SECRET: "s" };
  const login = (email) =>
    auth.request(
      "/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password: "whatever-123" }),
      },
      env,
    );
  const passwordless = await login("social@test.local");
  const unknown = await login("nobody@test.local");
  assert.equal(passwordless.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(await passwordless.json(), await unknown.json());
});
