import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";
import { contentVersion, edgeCache } from "../middleware/edgeCache";
import { surahs } from "../data/surahs";

type Bindings = { DB: D1Database };
type Variables = { dataVersion: number | null };
type Env = { Bindings: Bindings; Variables: Variables };

type ThemeRow = {
  surah: number;
  from: number;
  to: number;
  th: string;
  en: string;
  status: "ai-draft" | "reviewed";
};

// The URL is not versioned, so browsers keep a copy only briefly and then
// revalidate with the ETag; the data center copy is keyed by content_version.
const CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

const NOTE = {
  th: "ชื่อหัวข้อภาษาไทยที่มีสถานะ ai-draft เป็นฉบับร่างที่เขียนด้วย AI และยังไม่ผ่านการตรวจโดยมนุษย์ ไม่ใช่คำแปลอัลกุรอานหรือตัฟซีร",
  en: "Thai titles with status ai-draft were drafted by AI and have not been reviewed by a person. They are not a translation of the Quran or a tafsir. Ranges and English titles: QUL by Tarteel. Thai titles: Open Thai Quran Project.",
};

const THEME_COLUMNS = `surah_number AS surah, ayah_from AS "from", ayah_to AS "to",
  theme_th AS th, theme_en AS en, status`;

const etagFor = (version: number) => `"ayah-topics-${version}"`;

function matchesIfNoneMatch(header: string | undefined, etag: string) {
  if (!header) return false;
  return header
    .split(",")
    .map((t) => t.trim().replace(/^W\//, ""))
    .some((t) => t === "*" || t === etag);
}

// Answers a matching If-None-Match before the edge cache, so a revalidation
// costs neither a cache lookup nor a D1 query.
const conditional: MiddlewareHandler<Env> = async (c, next) => {
  const version = await contentVersion(c.env.DB);
  c.set("dataVersion", version);
  if (version === null) return next();
  const etag = etagFor(version);
  if (matchesIfNoneMatch(c.req.header("If-None-Match"), etag)) {
    return c.body(null, 304, { ETag: etag, "Cache-Control": CACHE_CONTROL });
  }
  await next();
  if (c.res.status === 200) {
    c.res = new Response(c.res.body, c.res);
    c.res.headers.set("ETag", etag);
  }
  return undefined;
};

async function loadSource(db: D1Database) {
  return db
    .prepare(
      "SELECT name, publisher, url, license FROM ayah_theme_source WHERE id = 1",
    )
    .first<{ name: string; publisher: string; url: string; license: string }>();
}

function badRequest(message: string) {
  return Response.json({ success: false, message }, { status: 400 });
}

const ayahTopics = new Hono<Env>();

ayahTopics.use("*", conditional, edgeCache);

ayahTopics.get("/", async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT ${THEME_COLUMNS} FROM ayah_themes ORDER BY surah_number, ayah_from`,
  ).all<ThemeRow>();
  c.header("Cache-Control", CACHE_CONTROL);
  return c.json({
    version: c.get("dataVersion"),
    source: await loadSource(c.env.DB),
    note: NOTE,
    themes: results,
  });
});

// ?ayah=N returns the one theme covering that ayah, or null for the few
// ayahs QUL leaves without one (2:134, 40:61, 54:45-55, 55:56-78).
ayahTopics.get("/:surah", async (c) => {
  const surah = Number(c.req.param("surah"));
  const info = surahs.find((s) => s.id === surah);
  if (!Number.isInteger(surah) || !info) {
    return badRequest("surah must be an integer from 1 to 114");
  }

  const rawAyah = c.req.query("ayah");
  if (rawAyah !== undefined) {
    const ayah = Number(rawAyah);
    if (!Number.isInteger(ayah) || ayah < 1 || ayah > info.verses_count) {
      return badRequest(
        `ayah must be an integer from 1 to ${info.verses_count}`,
      );
    }
    const theme = await c.env.DB.prepare(
      `SELECT ${THEME_COLUMNS} FROM ayah_themes
       WHERE surah_number = ? AND ayah_from <= ? AND ayah_to >= ?`,
    )
      .bind(surah, ayah, ayah)
      .first<ThemeRow>();
    c.header("Cache-Control", CACHE_CONTROL);
    return c.json({
      version: c.get("dataVersion"),
      source: await loadSource(c.env.DB),
      note: NOTE,
      surah,
      ayah,
      theme: theme ?? null,
    });
  }

  const { results } = await c.env.DB.prepare(
    `SELECT ${THEME_COLUMNS} FROM ayah_themes
     WHERE surah_number = ? ORDER BY ayah_from`,
  )
    .bind(surah)
    .all<ThemeRow>();
  c.header("Cache-Control", CACHE_CONTROL);
  return c.json({
    version: c.get("dataVersion"),
    source: await loadSource(c.env.DB),
    note: NOTE,
    surah,
    themes: results,
  });
});

export default ayahTopics;
