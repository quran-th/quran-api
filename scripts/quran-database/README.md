# quran-database release tooling

Generates the releases of [quran-th/quran-database](https://github.com/quran-th/quran-database)
(the public data repository) from the production API. The tooling lives here; the data, its
README and the format converter live in the data repository. Node >= 22, no dependencies.

```
export.mjs        fetches the API, validates, writes data/, changes/, releases/<version>.md, CHANGELOG.md
verify.mjs        checks a data checkout, including the output of its own converter
release.mjs       prints the release commands; runs nothing
report-step.mjs   reports one release step (tag, githubRelease) to the release index
backfill-release-verses.mjs   fills the index verse list of a released version from changes/<version>.csv
overrides.csv     manual notes/classes for the release being cut (header only between releases)
lib/              exporter, canonical CSV reader/writer, diff, release notes, validation
test/             node:test suite and an offline API fixture
```

Every command works on a **data checkout**: `--db <path>`, by default `../quran-database` next to
the quran-api repository. It must be the top of a git checkout whose origin is
`github.com/quran-th/quran-database`, otherwise the command stops. Only fixture runs
(`--from-fixture`, `--test-expected-counts`) accept any folder.

```sh
git clone https://github.com/quran-th/quran-database.git ../quran-database   # once
```

## Cutting a release

Export only **after** the corpus and database fixes are in the production database. The API at
`https://api.quran.in.th` is edge-cached for up to an hour; the exporter adds a unique `_cb=<token>`
query parameter to every request, so there is no need to wait.

Versions are `YYYY.MM.DD`; a second release on the same day is `YYYY.MM.DD.2`, then `.3`, and so on.

```sh
npm run db:release -- [version] [--db DIR] [export flags]   # prints the commands below
npm run db:export -- --version 2026.11.14 --allow-footnote-mismatch
npm run db:verify
git -C ../quran-database status --short    # review data/, changes/, releases/<version>.md, CHANGELOG.md
git -C ../quran-database add data changes releases CHANGELOG.md
git -C ../quran-database commit -m "Release 2026.11.14"
git -C ../quran-database tag v2026.11.14
node ../quran-database/scripts/bundle.mjs --version 2026.11.14 --out ../quran-database/out \
  && (cd ../quran-database/out && rm -f quran-database-2026.11.14.zip && zip -qrX quran-database-2026.11.14.zip quran-database-2026.11.14)
gh release upload v2026.11.14 ../quran-database/out/quran-database-2026.11.14.zip --repo quran-th/quran-database
```

1. Read `releases/<version>.md` before committing: every change beyond spelling is listed there.
   Use `overrides.csv` to annotate or reclassify a change, then export again.
2. Pushing the commit and tag, and creating the GitHub release, are separate, manual steps. Nothing
   here pushes. Upload the zip after the GitHub release exists. It is the release asset:
   `quran-database-<version>/data/<slug>.csv` (all surahs joined by the data repository's
   `scripts/bundle.mjs`, which checks it against `meta.json`'s `sha256`) and `<slug>.meta.json`,
   built in the git-ignored `out/` of the data checkout.
3. If `overrides.csv` had rows, empty it (keep the header) and commit that in quran-api.
4. Tell search engines (IndexNow) which reader pages changed, once the new text is live in production:

   ```sh
   npm run db:indexnow -- <version> --dry-run   # lists the URLs
   INDEXNOW_KEY=... npm run db:indexnow -- <version>
   ```

   It reads `changes/<version>.csv` and maps each changed verse to its Mushaf section's canonical URL on
   `https://read.quran.in.th`: source 3 to the plain URL, source 4 to `?translation=4`. The section
   boundaries come from the same `surah-page-mapping.json` as the reader's sitemap. The key is the one
   the reader serves at `/<key>.txt` (its `NUXT_INDEXNOW_KEY`); it is never printed or committed.

### What the export does

1. Fetches `GET /translation-sources` and, per source and surah,
   `GET /surahs/:id?sourceId=N&offset=..&limit=50`. Pages are 50 verses because the API answers
   500 for `limit=100` on long surahs. It waits about 150 ms before each request, tries up to 3
   times with backoff, and runs 4 requests in parallel (`--concurrency N`).
2. Validates each source. Any failure prints every problem, writes **nothing** and exits 1:
   - 114 surahs and 6236 verses, ayat contiguous and matching `verses_count`;
   - Arabic text present in the response;
   - no empty translation (`--allow-empty` publishes them and lists them in `meta.json`);
   - every `(*n*)` marker has footnote `n` and every footnote has a marker
     (`--allow-footnote-mismatch` publishes them and lists them in `meta.json`);
   - footnote numbers unique and in 1..99, no empty footnote.
3. Builds every file in memory, then writes them: one canonical CSV per surah,
   `data/<slug>/001.csv` … `114.csv` (each with the header), and `data/<slug>.meta.json`, whose
   `sha256` covers the whole translation joined into one CSV; the diff
   against the previous release as `changes/<version>.csv` and `releases/<version>.md` (after
   `overrides.csv` is applied), and the `CHANGELOG.md` section.

Options: `--sources 3,4` (an unknown id gets the slug `source-<id>`), `--api URL`,
`--from-fixture DIR` (API-shaped JSON from disk), `--overrides FILE`, and
`--test-expected-counts S,V` (only with `--from-fixture`) to relax 114/6236:

```sh
node scripts/quran-database/export.mjs --version 2026.11.14 --db /tmp/qd \
  --from-fixture scripts/quran-database/test/fixtures/api --test-expected-counts 3,14
cp -R ../quran-database/scripts /tmp/qd/   # verify runs the checkout's own converter
node scripts/quran-database/verify.mjs --db /tmp/qd --test-expected-counts 3,14
```

### Re-running a release

Exporting again with the same version and input gives byte-identical files, so `git status` stays
clean.

- If the input changed, the diff is still against the **previous** release: the exporter rebuilds
  that baseline by reverting the existing `changes/<version>.csv`.
- The `## <version>` section of `CHANGELOG.md` and `releases/<version>.md` are replaced, never
  duplicated.
- A re-run must use the same `--sources`. A version older than the one in `data/` is refused.

## Release index

The release index in contribute (`docs/TRANSLATION_RELEASE.md`) records each release, its steps and its
changed verses. The tooling reads and reports to it with `--release <version>`; without the flag
nothing calls the network beyond the API.

| Env                | Use                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| `CONTRIBUTE_URL`   | base URL, default `https://contribute.quran.in.th`                                             |
| `CONTRIBUTE_TOKEN` | admin JWT; **needed to read** a release (the GET routes reject the release key)                |
| `RELEASE_KEY`      | CLI release key, sent as `X-Release-Key`; used to report steps and verses (the two PUT routes) |

`RELEASE_KEY` is separate from `INTERNAL_KEY`, the service key between the contribute worker and quran-api.
Operators must never hold `INTERNAL_KEY`, and the tooling never sends it. Redirects from contribute are
treated as errors and never followed.

With `--release`, the release notes also get a "Tagged decisions" section: the proofing items that
reviewers tagged in the contribute proofing tool (for example "not following the book"), grouped by tag
with the old text, the new text (when one applies) and the reviewer's note. It is read from
`GET /api/releases/<version>/tags` with the same `CONTRIBUTE_TOKEN`; if that fetch fails the export prints a
warning and writes the notes without the section.

Rollout: set the new secret on the contribute worker with `wrangler secret put RELEASE_KEY` (a fresh random
value of 32+ bytes, never a reuse of `INTERNAL_KEY`) and export the same value as `RELEASE_KEY` in the shell
that runs the CLI.

- `export.mjs --release V` fetches the record and stops, writing nothing, when `--version` differs
  from it, the record is already `released`, or `--sources` differs from its `sourceIds` (without
  `--version` / `--sources` the record's values are used). It reports step `export` running, then
  done (verse and footnote counts) or failed (the reason). After a successful export it sends the
  changed rows of `changes/<version>.csv` to the index: `footnote` 0 for a verse row, the footnote
  number otherwise, and the release-notes class (overrides applied).
- `verify.mjs --release V` reports step `verify` done or failed.
- `release.mjs --release V` prints the commands with `--release` and adds
  `report-step.mjs <version> <step> <status> [detail]` after the tag and the GitHub release, which
  are manual steps.
- `backfill-release-verses.mjs <version> [--db DIR] [--dry-run]` classifies `changes/<version>.csv`
  the same way (without overrides) and replaces the index list; `--dry-run` only prints counts.
  Used for `2026.11.14`, `2026.11.16` and `2026.11.16.2`.
- Reporting is best effort: when it fails the tools print a warning and carry on. Only the initial
  read of the record with `--release` is required, because the checks above depend on it.
- The audio scripts take the same flag; see `scripts/translation-audio/README.md`.
- `sync-release.mjs <version> [--db DIR] [--dry-run] [--steps a,b] [--audio] [--audio-set v1]`
  (`npm run release:sync -- <version>`) derives every step's status from the real state and writes the
  ones that changed with `putStep`. It reads the release with `CONTRIBUTE_TOKEN` and writes with
  `RELEASE_KEY`; `API_URL` only points the audio verify at another API. It prints `old -> new` per step,
  writes nothing for an unchanged step or with `--dry-run`, prints `DOWNGRADE` when it moves a `done`
  step back, and exits 1 only when a step is `failed` (2 when a write failed). A check that cannot run
  (tool missing, network down) prints `cannot verify` and writes nothing for that step.

  | Step            | Done when                                                                                                                                                                                                                                                                                      |
  | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `dbApply`       | the record has `changelogMaxId` and the data checkout's export exists (production D1 is not queried: that needs `INTERNAL_KEY`); otherwise `cannot verify`                                                                                                                                     |
  | `export`        | `changes/<v>.csv`, `releases/<v>.md` exist and every `data/<slug>.meta.json` is at `>= <v>`; else `pending`                                                                                                                                                                                    |
  | `verify`        | the data checkout passes `verifyRepository` (the logic of `verify.mjs`); `failed` with the first problem otherwise; not checked while `export` is not done                                                                                                                                     |
  | `tag`           | `git rev-parse` finds `refs/tags/v<v>` locally and `git ls-remote --tags origin v<v>` returns it                                                                                                                                                                                               |
  | `githubRelease` | `gh release view v<v> --repo quran-th/quran-database --json assets` lists `quran-database-<v>.zip`; no `gh` is `cannot verify`                                                                                                                                                                 |
  | `audioRegen`    | only with `--audio` (needs the local text snapshot): the `generate.mjs --dry-run` over the release's changed source 4 ayahs reports 0 clips to generate and `translation-audio/verify.mjs` passes for their surahs; `N clips stale in surahs ...` is `pending`; no changed verses is `skipped` |

## Release notes

`releases/<version>.md` is written from the same row diff as `changes/<version>.csv`. Every change
that is not a plain spelling fix is declared there verse by verse.

### Classification

1. Each changed row (verse or footnote) is split into word tokens with
   `new Intl.Segmenter('th', { granularity: 'word' })` (Node's ICU). Whitespace and punctuation
   are their own tokens, a `(*n*)` marker is one token, and a segment holding any letter, mark or
   digit counts as a word (so `ๆ` and `ฯ` are words).
2. Old and new tokens are diffed with an LCS; each run of changed tokens is a **hunk**.
   Wording hunks (words changed, added or removed) with at most two unchanged words and no marker
   between them are joined, so one edit is listed once. Punctuation hunks around one phrase
   (at most eight words) are joined too.
3. Each hunk gets one class:

| Class          | Label               | When                                                                                                 |
| -------------- | ------------------- | ---------------------------------------------------------------------------------------------------- |
| `spelling`     | แก้คำสะกด           | one word into one word, edit distance (code points) at most 2 **and** at most 1/3 of the longer word |
| `punctuation`  | วรรคตอน             | only whitespace or punctuation changed                                                               |
| `marker`       | เชิงอรรถเครื่องหมาย | only `(*n*)` markers changed, possibly with whitespace                                               |
| `wordChanged`  | เปลี่ยนคำ           | any other replacement of words                                                                       |
| `wordsAdded`   | เพิ่มคำ             | words only on the new side                                                                           |
| `wordsRemoved` | ลบคำ                | words only on the old side                                                                           |
| `rowAdded`     | แถวใหม่             | a new verse or footnote row                                                                          |
| `rowRemoved`   | แถวที่ลบ            | a removed verse or footnote row                                                                      |

- A row whose hunks are all `spelling` or `punctuation` is a plain spelling fix; any other class
  is **declared**. When a hunk does not clearly fit `spelling`, it is declared.
- ICU often splits a misspelt word differently from its fix (`ถูก|ล่า|มด้วยโช่|ตรวน` vs
  `ถูก|ล่าม|ด้วย|โซ่|ตรวน`). For a word-only hunk the classifier therefore compares characters:
  the change must fall inside one word of the corrected text, and that word and the same span of
  the old text must pass the spelling rule. A hunk that only splits differently is ignored.
- The tests pin real fixes as `spelling`: โช่ → โซ่, สรวงสรรค์ → สรวงสวรรค์, เซาวาล → เชาวาล.
  A one-letter change in a short word also passes, e.g. `เขา` → `เรา`; record such a change with
  an override.

The notes give, per source, a table of hunks and affected verses per class; the section
**การแก้ไขที่ไม่ใช่คำสะกด (Changes beyond spelling)** with every declared hunk (reference such as
`2:197` or `2:197 เชิงอรรถ 1`, class, and `เดิม (old)` / `ใหม่ (new)` excerpts with the changed
words in bold and about 3 words of context); and **แก้คำสะกด (Spelling fixes)** with one
`ref: old -> new` line per spelling hunk; and **วรรคตอน (Punctuation)** with every punctuation
hunk. The notes open with links to each section; tagged decisions come first, then the sources from
fewest to most changes. The last line records `process.versions.node` and
`process.versions.icu`: word boundaries depend on ICU, so notes are generated once per release and
committed. Re-running on the same machine reproduces them byte for byte.

### Overrides: `overrides.csv`

```
source,surah,ayah,footnote,class,note
king-fahd,2,197,,,แก้ให้ตรงกับต้นฉบับภาษาอาหรับ
king-fahd,14,49,1,spelling,
```

- One line per changed row; `source` is the slug and an empty `footnote` means the verse row.
- `class` (optional) reclassifies the row's hunks; punctuation hunks are left alone unless the
  row has nothing else. `note` is shown next to the reference, with "จัดประเภทเอง (manual class)"
  when the class was overridden.
- It applies to the release being exported. The export **fails, writing nothing**, when an
  override names a row that did not change in that release, a class is unknown, a row is listed
  twice, or a row addition/removal would be reclassified as anything else (or the reverse).
- The file has no version column, so empty it after the release is committed; otherwise the
  next release fails on rows it does not change.

## `npm run db:verify`

Exits non-zero on any problem:

- `data/` holds only `<slug>/` folders and `<slug>.meta.json` files; a leftover `<slug>.csv` from
  the old single-file layout is reported. An export over that layout reads it as the baseline and
  removes it.
- Surah files: only `NNN.csv`, each in canonical form on its own, every row in the file named by
  its surah. The files are joined (header once) and the joined text is checked as below.
- Canonical CSV: strict RFC 4180 parse (no bare quotes, unterminated fields, unequal field counts,
  BOM or missing final newline); mushaf order with each verse row before its ascending footnotes;
  contiguous ayat and 114/6236; byte-identical to the canonical writer's output; counts, `sha256`,
  `footnoteMismatches`, `emptyTranslations` and `embeddedLineBreaks` match `meta.json`.
- Converter: runs the checkout's own `node scripts/convert.mjs --to all --out <tmp>`, requires
  exactly the expected output files, re-parses each format against the CSV, and checks that
  canonical → JSON → canonical gives the same bytes. The converter's source of truth is the data
  repository; no copy of it lives here.
- Release files: every `changes/*.csv` parses, each version in `data/` has a `CHANGELOG.md`
  section and a `releases/<version>.md`, there is no `releases/overrides.csv` in the checkout,
  and `overrides.csv` here is well-formed.

## Known data issues

These belong to the production database and should be fixed there; the next export picks them up.

- **Footnote marker mismatches:** in 313 King Fahd verses the `(*n*)` markers and footnote numbers
  disagree. The export refuses this unless `--allow-footnote-mismatch` is given (2026.11.14 was
  cut with it). `data/king-fahd.meta.json` → `footnoteMismatches` lists them. A verse repeating a
  marker for the same footnote is not a mismatch.
- **Embedded line breaks:** 9 King Fahd verses (5:76, 6:6, 33:47, 33:62, 36:2–5, 49:9) and 2
  footnotes (5:76:1, 57:25:2) contain CRLF; they are kept, quoted, and listed in
  `embeddedLineBreaks`.
- **Edge whitespace:** 48 King Fahd translations, 50 King Fahd footnotes and 24 Al-Mukhtasar
  translations begin or end with whitespace, often a tab.
- **Basmala in the Arabic:** the API puts the basmala inside the first verse of each surah. Arabic
  is not exported, but API consumers should know.

## Ayah themes sync

`sync-themes.mjs` replaces the D1 `ayah_themes` table (served at `GET /ayah-topics`) with the data
checkout's `ayah-themes/ayah-themes.csv`, and copies the credit from `ayah-themes/meta.json` into
`ayah_theme_source`.

```sh
npm run db:themes:sync -- --db ../quran-database --local --dry-run   # validate, show counts
npm run db:themes:sync -- --db ../quran-database --local
npm run db:themes:sync -- --db ../quran-database --remote            # production
```

- **Checks first:** the exact header, surah 1-114, `1 <= ayah_from <= ayah_to <=` the surah's verse
  count (from `src/data/surahs.ts`), non-empty titles, `status` `ai-draft` or `reviewed`, no
  overlapping ranges, and `meta.json` `themeCount` equal to the row count. Every problem is listed
  and nothing is written.
- **Never shrinks silently:** prints the table's row count and `content_version` before and after,
  and refuses when the CSV has fewer rows than the table unless `--force` is given.
- **All or nothing:** the DELETE and every INSERT go to `wrangler d1 execute --file` as one file. A
  failing statement leaves the old rows (checked locally with a deliberately broken file).
- **Cache:** triggers bump `content_version`, so the edge-cached responses change within a minute.
- `--db` is checked like the other commands (top of a quran-th/quran-database checkout).

## Tests

```sh
npm run test:quran-database
npm run test:ayah-themes      # GET /ayah-topics: shapes, ETag/304, edge cache hit, version bump
```

Offline, using `test/fixtures/api`: real API output for surahs 1, 108 and 112 of sources 3 and 4,
with a few verses edited to add edge cases (a comma and quotes, CRLF, a trailing tab, a leading
space, a multi-line footnote). The format tests import the converter from the data checkout at
`../quran-database`, so it must be cloned there.
