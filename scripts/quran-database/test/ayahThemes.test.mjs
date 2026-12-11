import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  loadVerseCounts,
  parseThemes,
  parseThemesSource,
  themesSql,
} from "../lib/ayahThemes.mjs";

const apiDir = fileURLToPath(new URL("../../..", import.meta.url));
const HEADER = "surah,ayah_from,ayah_to,theme_th,theme_en,status\n";
const counts = loadVerseCounts();
const parse = (body) => parseThemes(HEADER + body, counts);

test("verse counts come from src/data/surahs.ts", () => {
  assert.equal(counts.length, 114);
  assert.equal(counts[0], 7);
  assert.equal(counts[1], 286);
  assert.equal(
    counts.reduce((a, b) => a + b, 0),
    6236,
  );
});

test("a valid file parses, sorted by surah then ayah_from", () => {
  const { rows, errors } = parse(
    '2,1,5,ก,"A, quoted",reviewed\n1,1,7,ข,B,ai-draft\n',
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(
    rows.map((r) => [r.surah, r.from, r.to, r.en, r.status]),
    [
      [1, 1, 7, "B", "ai-draft"],
      [2, 1, 5, "A, quoted", "reviewed"],
    ],
  );
});

test("the wrong header is rejected", () => {
  const { errors } = parseThemes(
    "surah,from,to,th,en,status\n1,1,7,a,b,ai-draft\n",
    counts,
  );
  assert.match(errors[0], /header must be/);
});

test("ranges outside the surah, overlaps, bad status and empty titles are all reported", () => {
  const { errors } = parse(
    [
      "0,1,1,a,b,ai-draft",
      "1,1,8,a,b,ai-draft",
      "1,3,2,a,b,ai-draft",
      "2,1,5,a,b,ai-draft",
      "2,5,9,a,b,ai-draft",
      "3,1,2,a,b,draft",
      "4,1,2, ,b,ai-draft",
      "5,1,2,a,,ai-draft",
      "6,x,2,a,b,ai-draft",
    ].join("\n") + "\n",
  );
  const expect = [
    /line 2 .*surah must be 1-114/,
    /line 3 .*ayah_to <= 7/,
    /line 4 .*ayah_from <= ayah_to/,
    /2:5-9 overlaps 2:1-5/,
    /line 7 .*status must be/,
    /line 8 .*theme_th is empty/,
    /line 9 .*theme_en is empty/,
    /line 10 .*range must satisfy/,
  ];
  for (const re of expect)
    assert.ok(
      errors.some((e) => re.test(e)),
      `${re} in ${errors.join("\n")}`,
    );
});

test("malformed CSV is reported, not thrown", () => {
  assert.match(
    parseThemes(HEADER + '1,1,7,"a,b,ai-draft\n', counts).errors[0],
    /unterminated/,
  );
});

test("the source needs name, publisher, url and license", () => {
  assert.throws(
    () => parseThemesSource({ source: { name: "x" } }),
    /publisher, url, license/,
  );
  assert.deepEqual(
    parseThemesSource({
      source: { name: "n", publisher: "p", url: "u", license: "l", extra: 1 },
    }),
    { name: "n", publisher: "p", url: "u", license: "l" },
  );
});

test("themesSql replaces the table, escapes quotes and keeps the source row single", () => {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(
    "CREATE TABLE content_version (id INTEGER PRIMARY KEY, version INTEGER NOT NULL); INSERT INTO content_version VALUES (1, 1);",
  );
  sqlite.exec(
    readFileSync(
      join(apiDir, "database/migrations/0014_ayah_themes.sql"),
      "utf8",
    ),
  );
  const source = {
    name: "n",
    publisher: "QUL",
    url: "u",
    license: "Not yet confirmed",
  };
  sqlite.exec(
    themesSql(
      [{ surah: 1, from: 1, to: 7, th: "ก", en: "God's", status: "ai-draft" }],
      source,
    ),
  );
  sqlite.exec(
    themesSql(
      [
        { surah: 1, from: 1, to: 3, th: "ก", en: "A", status: "ai-draft" },
        { surah: 1, from: 4, to: 7, th: "ข", en: "It's", status: "reviewed" },
      ],
      { ...source, license: "CC BY" },
    ),
  );
  assert.deepEqual(
    sqlite
      .prepare("SELECT ayah_from, theme_en FROM ayah_themes ORDER BY ayah_from")
      .all()
      .map((r) => ({ ...r })),
    [
      { ayah_from: 1, theme_en: "A" },
      { ayah_from: 4, theme_en: "It's" },
    ],
  );
  assert.deepEqual(
    sqlite
      .prepare("SELECT license FROM ayah_theme_source")
      .all()
      .map((r) => r.license),
    ["CC BY"],
  );
  assert.ok(
    sqlite.prepare("SELECT version FROM content_version").get().version > 1,
  );
});

test("the migration rejects a bad status or reversed range", () => {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(
    "CREATE TABLE content_version (id INTEGER PRIMARY KEY, version INTEGER NOT NULL);",
  );
  sqlite.exec(
    readFileSync(
      join(apiDir, "database/migrations/0014_ayah_themes.sql"),
      "utf8",
    ),
  );
  const insert = (from, to, status) =>
    sqlite
      .prepare(
        "INSERT INTO ayah_themes (surah_number, ayah_from, ayah_to, theme_th, theme_en, status) VALUES (1, ?, ?, 'a', 'b', ?)",
      )
      .run(from, to, status);
  assert.throws(() => insert(1, 2, "draft"), /CHECK/);
  assert.throws(() => insert(3, 2, "ai-draft"), /CHECK/);
  insert(1, 2, "ai-draft");
  assert.throws(() => insert(1, 3, "ai-draft"), /UNIQUE/);
});

test("the quran-database CSV next to quran-api passes, when it is checked out", (t) => {
  const file = join(apiDir, "../quran-database/ayah-themes/ayah-themes.csv");
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    t.skip("no ../quran-database checkout");
    return;
  }
  const { rows, errors } = parseThemes(text, counts);
  assert.deepEqual(errors, []);
  assert.ok(rows.length > 1000);
});
