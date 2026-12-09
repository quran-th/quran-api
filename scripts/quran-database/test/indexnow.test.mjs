import assert from "node:assert/strict";
import { test } from "node:test";
import { sectionUrls } from "../indexnow.mjs";

const mapping = {
  2: [
    { page: 2, verseFrom: 1, verseTo: 5 },
    { page: 3, verseFrom: 6, verseTo: 16 },
    { page: 4, verseFrom: 16, verseTo: 24 },
  ],
};
const site = "https://read.quran.in.th";

test("maps changed verses to canonical section URLs per source", () => {
  const urls = sectionUrls(
    [
      { sourceId: 3, surah: 2, ayah: 3, footnote: 0 },
      { sourceId: 3, surah: 2, ayah: 4, footnote: 1 },
      { sourceId: 4, surah: 2, ayah: 7, footnote: 0 },
      { sourceId: 2, surah: 2, ayah: 7, footnote: 0 },
    ],
    mapping,
    site,
  );
  assert.deepEqual(urls, [`${site}/2`, `${site}/2/6?translation=4`]);
});

test("a verse across a page break belongs to both sections", () => {
  const urls = sectionUrls(
    [{ sourceId: 3, surah: 2, ayah: 16, footnote: 0 }],
    mapping,
    site,
  );
  assert.deepEqual(urls, [`${site}/2/16`, `${site}/2/6`]);
});
