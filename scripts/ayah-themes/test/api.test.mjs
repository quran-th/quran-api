import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { URL, fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { themesSql } from "../../quran-database/lib/ayahThemes.mjs";

const apiDir = fileURLToPath(new URL("../../..", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "ayah-themes-api-"));
let imports = 0;

const SOURCE = {
  name: "Ayah theme",
  publisher: "QUL (Quranic Universal Library) by Tarteel",
  url: "https://qul.tarteel.ai/resources/ayah-theme/ayah-theme",
  license: "Not yet confirmed",
};
const ROWS = [
  {
    surah: 1,
    from: 1,
    to: 7,
    th: "สรรเสริญ",
    en: "Praise",
    status: "ai-draft",
  },
  {
    surah: 2,
    from: 1,
    to: 5,
    th: "ผู้ยำเกรง",
    en: "The God-fearing",
    status: "reviewed",
  },
  {
    surah: 2,
    from: 135,
    to: 141,
    th: "ศาสนาของอิบรอฮีม",
    en: "Abraham's way",
    status: "ai-draft",
  },
];

// D1 shim over node:sqlite that counts statements, so tests can show D1 was not touched.
function d1(sqlite, counter) {
  const stmt = (sql, params = []) => ({
    bind: (...p) => stmt(sql, p),
    all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
    run: async () => sqlite.prepare(sql).run(...params),
    first: async () => sqlite.prepare(sql).get(...params) ?? null,
  });
  return {
    prepare: (sql) => {
      counter.queries++;
      return stmt(sql);
    },
  };
}

function seeded() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    CREATE TABLE content_version (id INTEGER PRIMARY KEY CHECK (id = 1), version INTEGER NOT NULL);
    INSERT INTO content_version (id, version) VALUES (1, 1);
  `);
  sqlite.exec(
    readFileSync(
      join(apiDir, "database/migrations/0014_ayah_themes.sql"),
      "utf8",
    ),
  );
  sqlite.exec(themesSql(ROWS, SOURCE));
  const counter = { queries: 0 };
  return { sqlite, counter, env: { DB: d1(sqlite, counter) } };
}

// caches.default stand-in: stores bodies so a hit can be served after the original was read.
const store = new Map();
globalThis.caches = {
  default: {
    match: async (req) => {
      const hit = store.get(req.url);
      return hit ? new Response(hit.body, hit.init) : undefined;
    },
    put: async (req, res) => {
      store.set(req.url, {
        body: await res.text(),
        init: { status: res.status, headers: [...res.headers] },
      });
    },
  },
};

let pending = [];
const ctx = {
  waitUntil: (p) => pending.push(p),
  passThroughOnException: () => {},
};
async function request(app, path, env, headers = {}) {
  const res = await app.request(path, { headers }, env, ctx);
  await Promise.all(pending);
  pending = [];
  return res;
}

// edgeCache memoises the version per module, so each test gets its own copy.
async function freshApp() {
  imports++;
  return (
    await import(
      `${pathToFileURL(join(dir, "ayahTopics.mjs")).href}?i=${imports}`
    )
  ).default;
}

before(async () => {
  await build({
    entryPoints: [join(apiDir, "src/routes/ayahTopics.ts")],
    outfile: join(dir, "ayahTopics.mjs"),
    bundle: true,
    format: "esm",
    platform: "node",
    logLevel: "silent",
  });
});

beforeEach(() => store.clear());

after(() => rmSync(dir, { recursive: true, force: true }));

test("GET / returns every theme with version, source and note", async () => {
  const app = await freshApp();
  const { env, sqlite } = seeded();
  const version = sqlite
    .prepare("SELECT version FROM content_version")
    .get().version;
  const res = await request(app, "/", env);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.version, version);
  assert.deepEqual(body.source, SOURCE);
  assert.match(body.note.th, /เรียบเรียงโดยทีมโครงการ/);
  assert.match(body.note.en, /written by the Open Thai Quran Project team/);
  assert.doesNotMatch(`${body.note.th} ${body.note.en}`, /AI|ai-draft/);
  assert.deepEqual(body.themes, ROWS);
  assert.equal(res.headers.get("ETag"), `"ayah-topics-${version}"`);
  assert.match(
    res.headers.get("Cache-Control"),
    /^public, max-age=3600, s-maxage=86400, stale-while-revalidate=/,
  );
  assert.equal(res.headers.get("X-Cache"), "MISS");
});

test("the second request is a cache hit that runs no D1 query", async () => {
  const app = await freshApp();
  const { env, counter } = seeded();
  const miss = await request(app, "/2", env);
  const missBody = await miss.text();
  const queriesAfterMiss = counter.queries;
  const hit = await request(app, "/2", env);
  assert.equal(hit.headers.get("X-Cache"), "HIT");
  assert.equal(await hit.text(), missBody);
  assert.equal(hit.headers.get("ETag"), miss.headers.get("ETag"));
  assert.equal(
    hit.headers.get("Cache-Control"),
    miss.headers.get("Cache-Control"),
  );
  assert.equal(counter.queries, queriesAfterMiss);
});

test("If-None-Match answers 304 without D1 or the cache, accepting weak, listed and * tags", async () => {
  const app = await freshApp();
  const { env, counter } = seeded();
  const first = await request(app, "/", env);
  const etag = first.headers.get("ETag");
  const queries = counter.queries;
  const entries = store.size;
  for (const header of [etag, `W/${etag}`, `"other", ${etag}`, "*"]) {
    const res = await request(app, "/", env, { "If-None-Match": header });
    assert.equal(res.status, 304, header);
    assert.equal(res.headers.get("ETag"), etag);
    assert.match(res.headers.get("Cache-Control"), /max-age=3600/);
    assert.equal(await res.text(), "");
  }
  assert.equal(counter.queries, queries);
  assert.equal(store.size, entries);
  const stale = await request(app, "/", env, {
    "If-None-Match": '"ayah-topics-0"',
  });
  assert.equal(stale.status, 200);
});

test("GET /:surah returns that surah, and ?ayah= the covering theme or null", async () => {
  const app = await freshApp();
  const { env } = seeded();
  const surah = await (await request(app, "/2", env)).json();
  assert.equal(surah.surah, 2);
  assert.deepEqual(surah.themes, ROWS.slice(1));
  assert.deepEqual(surah.source, SOURCE);

  const covered = await (await request(app, "/2?ayah=137", env)).json();
  assert.equal(covered.ayah, 137);
  assert.deepEqual(covered.theme, ROWS[2]);

  const gap = await request(app, "/2?ayah=134", env);
  assert.equal(gap.status, 200);
  assert.equal((await gap.json()).theme, null);

  const empty = await (await request(app, "/114", env)).json();
  assert.deepEqual(empty.themes, []);
});

test("invalid surah or ayah is a 400 that is not cached", async () => {
  const app = await freshApp();
  const { env } = seeded();
  for (const path of [
    "/0",
    "/115",
    "/abc",
    "/1.5",
    "/1?ayah=8",
    "/1?ayah=0",
    "/1?ayah=x",
  ]) {
    const res = await request(app, path, env);
    assert.equal(res.status, 400, path);
    assert.equal((await res.json()).success, false);
  }
  assert.equal(store.size, 0);
});

test("a sync bumps content_version, so new data is served under a new key and ETag", async () => {
  const app = await freshApp();
  const { env, sqlite } = seeded();
  const before = await request(app, "/1", env);
  const oldEtag = before.headers.get("ETag");
  const oldVersion = (await before.json()).version;

  sqlite.exec(
    themesSql([{ ...ROWS[0], th: "ชื่อใหม่" }, ...ROWS.slice(1)], SOURCE),
  );
  assert.ok(
    sqlite.prepare("SELECT version FROM content_version").get().version >
      oldVersion,
  );

  // The version is memoised for 60 s per isolate; step past it.
  const realNow = Date.now;
  Date.now = () => realNow() + 61_000;
  try {
    const res = await request(app, "/1", env, { "If-None-Match": oldEtag });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("X-Cache"), "MISS");
    assert.notEqual(res.headers.get("ETag"), oldEtag);
    const body = await res.json();
    assert.ok(body.version > oldVersion);
    assert.equal(body.themes[0].th, "ชื่อใหม่");
  } finally {
    Date.now = realNow;
  }
});
