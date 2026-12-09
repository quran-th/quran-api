// Tells search engines (IndexNow: Bing and partners) which reader pages changed in a release.
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { resolveDatabaseDir } from "./lib/database.mjs";
import { parseChanges } from "./lib/diff.mjs";
import { releaseVersesFromChanges } from "./lib/releaseVerses.mjs";

export const SITE = "https://read.quran.in.th";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const DEFAULT_MAPPING =
  "https://assets.quran.in.th/quran-pages/surah-page-mapping.json";
const BATCH = 10000;

// Source 3 is the reader's default text (plain URL); source 4 is served at ?translation=4.
// Keep in step with INDEXED_SOURCE_IDS in quran-web shared/utils/seo.ts.
const QUERY_BY_SOURCE = { 3: "", 4: "?translation=4" };

const USAGE = `usage: node scripts/quran-database/indexnow.mjs <version> [--db DIR] [--dry-run] [--mapping FILE|URL]
  reads <db>/changes/<version>.csv and submits the canonical URL of every changed Mushaf section.
  env INDEXNOW_KEY: the key served by the reader at ${SITE}/<key>.txt (required unless --dry-run)
  --site URL     reader origin (default ${SITE})
  --dry-run      print the URLs, send nothing`;

/**
 * Canonical section URLs for changed verses, spelled like the reader's own canonical:
 * /{surah} for a surah's first section, /{surah}/{first ayah} after that. A verse that
 * runs across a page break belongs to both sections.
 */
export function sectionUrls(verses, mapping, site = SITE) {
  const urls = new Set();
  for (const { sourceId, surah, ayah } of verses) {
    const query = QUERY_BY_SOURCE[sourceId];
    if (query === undefined) continue;
    for (const page of mapping[surah] ?? []) {
      if (ayah < page.verseFrom || ayah > page.verseTo) continue;
      const path =
        page.verseFrom === 1 ? `/${surah}` : `/${surah}/${page.verseFrom}`;
      urls.add(`${site}${path}${query}`);
    }
  }
  return [...urls].sort();
}

async function loadMapping(source) {
  if (!/^https?:/.test(source)) return JSON.parse(readFileSync(source, "utf8"));
  const response = await fetch(source, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${source} answered ${response.status}`);
  return response.json();
}

async function submit(urls, key, site) {
  for (let i = 0; i < urls.length; i += BATCH) {
    const batch = urls.slice(i, i + BATCH);
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(site).host,
        key,
        keyLocation: `${site}/${key}.txt`,
        urlList: batch,
      }),
      redirect: "manual",
      signal: AbortSignal.timeout(30000),
    });
    // 200 and 202 both mean the batch was accepted
    if (response.status !== 200 && response.status !== 202)
      throw new Error(
        `IndexNow answered ${response.status} for URLs ${i + 1}-${i + batch.length}`,
      );
    console.log(`submitted ${batch.length} URLs (${response.status})`);
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        db: { type: "string" },
        site: { type: "string", default: SITE },
        mapping: { type: "string", default: DEFAULT_MAPPING },
        "dry-run": { type: "boolean", default: false },
      },
    });
    const [version] = positionals;
    if (!version) throw new Error(USAGE);
    const key = process.env.INDEXNOW_KEY ?? "";
    if (!values["dry-run"] && !key)
      throw new Error("set INDEXNOW_KEY (or use --dry-run)");

    const file = join(
      resolveDatabaseDir(values.db),
      "changes",
      `${version}.csv`,
    );
    const verses = releaseVersesFromChanges(
      parseChanges(readFileSync(file, "utf8")),
    );
    const urls = sectionUrls(
      verses,
      await loadMapping(values.mapping),
      values.site.replace(/\/+$/, ""),
    );
    console.log(
      `${version}: ${verses.length} changed rows -> ${urls.length} section URLs`,
    );
    if (values["dry-run"]) {
      console.log(urls.join("\n"));
      console.log("dry run: nothing sent");
    } else if (urls.length) {
      await submit(urls, key, values.site.replace(/\/+$/, ""));
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
