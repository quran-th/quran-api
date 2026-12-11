import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsv } from "./csv.mjs";
import { API_ROOT } from "./database.mjs";

export const THEMES_HEADER = [
  "surah",
  "ayah_from",
  "ayah_to",
  "theme_th",
  "theme_en",
  "status",
];
export const THEME_STATUSES = ["ai-draft", "reviewed"];
const SOURCE_FIELDS = ["name", "publisher", "url", "license"];

/** Verse count per surah (index 0 = surah 1), read from the API's own surah list. */
export function loadVerseCounts(file = join(API_ROOT, "src/data/surahs.ts")) {
  const counts = [
    ...readFileSync(file, "utf8").matchAll(/verses_count:\s*(\d+)/g),
  ].map((m) => Number(m[1]));
  if (counts.length !== 114)
    throw new Error(
      `expected 114 verses_count entries in ${file}, found ${counts.length}`,
    );
  return counts;
}

const toInt = (text) => (/^\d+$/.test(text) ? Number(text) : NaN);

/**
 * Parses and checks ayah-themes.csv. Every problem is collected, so one run lists them all.
 * @returns {{ rows: {surah:number, from:number, to:number, th:string, en:string, status:string}[], errors: string[] }}
 */
export function parseThemes(text, verseCounts) {
  let records;
  try {
    records = parseCsv(text);
  } catch (error) {
    return { rows: [], errors: [error.message] };
  }
  const errors = [];
  const [header, ...body] = records;
  if (!header || header.join(",") !== THEMES_HEADER.join(",")) {
    return {
      rows: [],
      errors: [
        `header must be ${THEMES_HEADER.join(",")}, got ${header?.join(",") ?? "nothing"}`,
      ],
    };
  }

  const rows = [];
  body.forEach((record, i) => {
    const line = i + 2;
    const [surahText, fromText, toText, th, en, status] = record;
    const surah = toInt(surahText);
    const from = toInt(fromText);
    const to = toInt(toText);
    const where = `line ${line} (${surahText}:${fromText}-${toText})`;
    if (!(surah >= 1 && surah <= 114)) {
      errors.push(`${where}: surah must be 1-114`);
      return;
    }
    const count = verseCounts[surah - 1];
    if (!(from >= 1 && to >= from && to <= count))
      errors.push(
        `${where}: range must satisfy 1 <= ayah_from <= ayah_to <= ${count}`,
      );
    if (!th?.trim()) errors.push(`${where}: theme_th is empty`);
    if (!en?.trim()) errors.push(`${where}: theme_en is empty`);
    if (!THEME_STATUSES.includes(status))
      errors.push(
        `${where}: status must be ${THEME_STATUSES.join(" or ")}, got "${status}"`,
      );
    rows.push({ surah, from, to, th, en, status });
  });

  const sorted = [...rows].sort((a, b) => a.surah - b.surah || a.from - b.from);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const cur = sorted[i];
    if (cur.surah === prev.surah && cur.from <= prev.to)
      errors.push(
        `${cur.surah}:${cur.from}-${cur.to} overlaps ${prev.surah}:${prev.from}-${prev.to}`,
      );
  }
  return { rows: sorted, errors };
}

/** The credit fields from ayah-themes/meta.json; throws if any is missing. */
export function parseThemesSource(meta) {
  const source = meta?.source ?? {};
  const missing = SOURCE_FIELDS.filter(
    (f) => typeof source[f] !== "string" || !source[f].trim(),
  );
  if (missing.length)
    throw new Error(`meta.json source is missing ${missing.join(", ")}`);
  return Object.fromEntries(SOURCE_FIELDS.map((f) => [f, source[f]]));
}

const quote = (text) => `'${String(text).replaceAll("'", "''")}'`;

/**
 * One SQL file that replaces the table. wrangler runs a file as one unit, so a failing
 * statement leaves the old rows in place. The content_version triggers (migration 0014)
 * bump the cache version.
 */
export function themesSql(rows, source) {
  const lines = ["DELETE FROM ayah_themes;"];
  for (const r of rows)
    lines.push(
      `INSERT INTO ayah_themes (surah_number, ayah_from, ayah_to, theme_th, theme_en, status) VALUES (${r.surah}, ${r.from}, ${r.to}, ${quote(r.th)}, ${quote(r.en)}, ${quote(r.status)});`,
    );
  lines.push(
    `INSERT INTO ayah_theme_source (id, name, publisher, url, license) VALUES (1, ${quote(source.name)}, ${quote(source.publisher)}, ${quote(source.url)}, ${quote(source.license)}) ` +
      "ON CONFLICT (id) DO UPDATE SET name = excluded.name, publisher = excluded.publisher, url = excluded.url, license = excluded.license, updated_at = strftime('%s', 'now');",
  );
  return `${lines.join("\n")}\n`;
}
