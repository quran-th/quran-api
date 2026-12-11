// Replaces the ayah_themes table in D1 with quran-database/ayah-themes. See README.md, "Ayah themes".
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { API_ROOT, resolveDatabaseDir } from "./lib/database.mjs";
import {
  loadVerseCounts,
  parseThemes,
  parseThemesSource,
  themesSql,
} from "./lib/ayahThemes.mjs";

const USAGE =
  "usage: npm run db:themes:sync -- [--db ../quran-database] (--local | --remote) [--dry-run] [--force]";

function wrangler(target, args) {
  const result = spawnSync(
    "npx",
    ["wrangler", "d1", "execute", "DB", target, "--yes", ...args],
    { cwd: API_ROOT, encoding: "utf8", maxBuffer: 1 << 28 },
  );
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(
      `wrangler d1 execute failed:\n${(result.stderr || result.stdout).trim()}`,
    );
  return result.stdout;
}

function tableState(target) {
  const out = wrangler(target, [
    "--json",
    "--command",
    "SELECT (SELECT COUNT(*) FROM ayah_themes) AS rows, (SELECT version FROM content_version WHERE id = 1) AS version",
  ]);
  const [{ results }] = JSON.parse(out.slice(out.indexOf("[")));
  return results[0];
}

function main() {
  const { values } = parseArgs({
    options: {
      db: { type: "string" },
      local: { type: "boolean", default: false },
      remote: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      force: { type: "boolean", default: false },
    },
  });
  if (values.local === values.remote) {
    console.error(`pass exactly one of --local or --remote\n${USAGE}`);
    process.exit(2);
  }
  const target = values.local ? "--local" : "--remote";

  const dbDir = resolveDatabaseDir(values.db);
  const themesDir = join(dbDir, "ayah-themes");
  const meta = JSON.parse(readFileSync(join(themesDir, "meta.json"), "utf8"));
  const source = parseThemesSource(meta);
  const { rows, errors } = parseThemes(
    readFileSync(join(themesDir, "ayah-themes.csv"), "utf8"),
    loadVerseCounts(),
  );
  if (meta.themeCount !== undefined && meta.themeCount !== rows.length)
    errors.push(
      `meta.json themeCount is ${meta.themeCount}, the CSV has ${rows.length} rows`,
    );
  if (errors.length) {
    console.error(`ayah-themes.csv failed validation (${errors.length}):`);
    for (const e of errors) console.error(`  ${e}`);
    process.exit(1);
  }
  const ayahs = rows.reduce((n, r) => n + r.to - r.from + 1, 0);
  const reviewed = rows.filter((r) => r.status === "reviewed").length;
  console.log(
    `CSV ok: ${rows.length} themes covering ${ayahs} ayahs, ${reviewed} reviewed, ${rows.length - reviewed} ai-draft`,
  );

  const before = tableState(target);
  console.log(
    `D1 ${target.slice(2)} before: ${before.rows} rows, content_version ${before.version}`,
  );
  if (rows.length < before.rows && !values.force) {
    console.error(
      `refusing: the CSV has fewer rows (${rows.length}) than the table (${before.rows}); pass --force if that is intended`,
    );
    process.exit(1);
  }
  if (values["dry-run"]) {
    console.log("dry run: nothing written");
    return;
  }

  const dir = mkdtempSync(join(tmpdir(), "ayah-themes-"));
  try {
    const file = join(dir, "ayah-themes.sql");
    writeFileSync(file, themesSql(rows, source));
    wrangler(target, ["--file", file]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  const after = tableState(target);
  console.log(
    `D1 ${target.slice(2)} after: ${after.rows} rows, content_version ${after.version}`,
  );
  if (after.rows !== rows.length) {
    console.error(
      `expected ${rows.length} rows after the sync, found ${after.rows}`,
    );
    process.exit(1);
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
