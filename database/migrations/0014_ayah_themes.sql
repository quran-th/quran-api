-- Section titles for ranges of consecutive ayahs, replaced as a whole by
-- scripts/quran-database/sync-themes.mjs from quran-database/ayah-themes.
CREATE TABLE IF NOT EXISTS ayah_themes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  surah_number INTEGER NOT NULL CHECK (surah_number BETWEEN 1 AND 114),
  ayah_from INTEGER NOT NULL CHECK (ayah_from >= 1),
  ayah_to INTEGER NOT NULL,
  theme_th TEXT NOT NULL,
  theme_en TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ai-draft', 'reviewed')),
  updated_at INTEGER DEFAULT (strftime('%s', 'now')),
  CHECK (ayah_to >= ayah_from)
);
CREATE INDEX IF NOT EXISTS idx_ayah_themes_surah ON ayah_themes (surah_number);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ayah_themes_unique ON ayah_themes (surah_number, ayah_from);

-- Credit and licence from ayah-themes/meta.json, so a licence change needs no deploy.
CREATE TABLE IF NOT EXISTS ayah_theme_source (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  publisher TEXT NOT NULL,
  url TEXT NOT NULL,
  license TEXT NOT NULL,
  updated_at INTEGER DEFAULT (strftime('%s', 'now'))
);

-- /ayah-themes is edge-cached under content_version like the other public
-- reads (migration 0013), so any write to these tables bumps it. A full sync
-- bumps it once per row, which costs nothing that matters.
CREATE TRIGGER IF NOT EXISTS content_version_at_insert AFTER INSERT ON ayah_themes
BEGIN
  UPDATE content_version SET version = version + 1 WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS content_version_at_update AFTER UPDATE ON ayah_themes
BEGIN
  UPDATE content_version SET version = version + 1 WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS content_version_at_delete AFTER DELETE ON ayah_themes
BEGIN
  UPDATE content_version SET version = version + 1 WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS content_version_ats_insert AFTER INSERT ON ayah_theme_source
BEGIN
  UPDATE content_version SET version = version + 1 WHERE id = 1;
END;

CREATE TRIGGER IF NOT EXISTS content_version_ats_update AFTER UPDATE ON ayah_theme_source
BEGIN
  UPDATE content_version SET version = version + 1 WHERE id = 1;
END;
