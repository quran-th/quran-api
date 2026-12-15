# @open-quran/api

REST API for the Open Thai Quran Project — community-driven Quran translation correction for Thai readers.

## Tech Stack

- **Runtime**: Cloudflare Workers
- **Framework**: Hono
- **Database**: Cloudflare D1 (SQLite)
- **Cache**: Cloudflare KV
- **ORM**: Drizzle ORM
- **Auth**: JWT (hono/jwt)

## Database Schema

9 tables including:

- `quran_translations` - Arabic verse text
- `translation_sources` - Named translation sources
- `verse_translations` - Per-source Thai translations
- `translation_footnotes` - Footnotes for verses
- `contributors` - Contributor accounts with PBKDF2 password hashing
- `contributions` - Proposed translation edits
- `issue_reports` - Anonymous error flags
- `word_translations` - Per-word Thai meanings
- `changelog` - History of approved changes

## Quick Start for Contributors

```bash
# 1. Install dependencies
npm install

# 2. Apply migrations to local D1 database
npm run db:migrate:local

# 3. Seed with sample data (optional but recommended)
npm run db:seed

# 4. Start development server
npm run dev
# API: http://localhost:8787
# Swagger UI: http://localhost:8787/ui
```

**Test credentials** (after seeding):

- Email: `admin@local.dev`
- Password: `password123`

## Development

```bash
# Run local development server (with local D1)
npm run dev

# Generate database migrations from schema changes
npm run db:generate

# Apply migrations to local D1
npx wrangler d1 migrations apply DB --local

# Reset local database (clear, migrate, seed)
npm run db:reset

# Run quality checks
npm run lint
npm run typecheck
```

📖 **Full contributor guide**: See [CONTRIBUTING.md](./CONTRIBUTING.md) for detailed documentation on local development, testing, and contribution workflow.

## Ayah themes

The endpoint is called ayah topics in the API (`/ayah-topics`); the dataset, D1 tables (`ayah_themes`, `ayah_theme_source`), sync script and CSV keep the name ayah themes.

Section titles for ranges of consecutive ayahs (1049 themes covering 6200 of the 6236 ayahs). Public, no auth, CORS open.

| Method | Endpoint                     | Returns                                                                                                   |
| ------ | ---------------------------- | --------------------------------------------------------------------------------------------------------- |
| GET    | `/ayah-topics`               | Every theme                                                                                               |
| GET    | `/ayah-topics/:surah`        | The themes of one surah (1-114)                                                                           |
| GET    | `/ayah-topics/:surah?ayah=N` | The theme covering that ayah, or `theme: null` for the uncovered ayahs (2:134, 40:61, 54:45-55, 55:56-78) |

```sh
curl https://api.quran.in.th/ayah-topics/2?ayah=137
```

```json
{
  "version": 5249,
  "source": {
    "name": "Ayah theme",
    "publisher": "QUL (Quranic Universal Library) by Tarteel",
    "url": "https://qul.tarteel.ai/resources/ayah-theme/ayah-theme",
    "license": "Not yet confirmed (as stated on the QUL resource page)"
  },
  "note": {
    "th": "หัวข้อเนื้อหากลุ่มอายะห์ภาษาไทย เรียบเรียงโดยทีมโครงการ ...",
    "en": "Thai ayah-group topic titles, written by the Open Thai Quran Project team ..."
  },
  "surah": 2,
  "ayah": 137,
  "theme": {
    "surah": 2,
    "from": 136,
    "to": 137,
    "th": "ศรัทธาต่อบรรดานบีโดยไม่แบ่งแยก",
    "en": "Order of Allah to believe in all Prophets without discrimination",
    "status": "ai-draft"
  }
}
```

`/ayah-topics` and `/ayah-topics/:surah` return `themes: [...]` of the same objects instead of `ayah`/`theme`. Invalid numbers get a 400.

**Credit.** The ranges and English titles come from the [Ayah theme](https://qul.tarteel.ai/resources/ayah-theme/ayah-theme) dataset of QUL (Quranic Universal Library) by Tarteel, whose licence QUL lists as "Not yet confirmed". The Thai titles are written by the Open Thai Quran Project team, and they are not a translation of the Quran or a tafsir. `status` is `ai-draft` until a title is marked `reviewed` in the proofing tool.

**Caching.** Responses are cached in each Cloudflare data center (Cache API) under `content_version`, so D1 is read only on a miss. `ETag` is `"ayah-topics-<content_version>"` and a matching `If-None-Match` (weak or strong, a list or `*`) gets a 304 without touching the cache or D1. `Cache-Control: public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800`. Any write to `ayah_themes` bumps `content_version` (triggers in migration `0014_ayah_themes.sql`), so new data shows within a minute without a purge.

**Data flow.** Thai titles are edited at contribute.quran.in.th and exported to [quran-database](https://github.com/quran-th/quran-database) `ayah-themes/`; this API loads that folder with `npm run db:themes:sync` (see `scripts/quran-database/README.md`, "Ayah themes sync").

## Deployment

Automatically deployed to Cloudflare Workers via GitHub Actions on push to `main`.

**Required Secrets:**

- `CLOUDFLARE_API_TOKEN` - Cloudflare API token
- `CLOUDFLARE_ACCOUNT_ID` - Your Cloudflare account ID

**Manual deployment:**

```bash
npm run deploy
```

## API Documentation

- OpenAPI spec: `http://localhost:8787/doc`
- Swagger UI: `http://localhost:8787/ui`

## Authentication

- 7-day JWT expiry
- PBKDF2 password hashing (via Web Crypto API)
- Routes protected by `requireAuth` / `requireAdmin` middleware

### Internal endpoints for contribute

`/internal/*` is service-to-service only (header `X-Internal-Key: INTERNAL_KEY`, no CORS, hidden from `/doc`). Besides
creating a password account and setting a password, contribute uses three endpoints for its Google/LINE sign-in:

| Method | Path                                                           |                                                                                                                                                                                                                                                                                                                                                            |
| ------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/internal/contributors/passwordless` `{ email, displayName }` | Creates an active contributor with no password hash. Returns `{ contributor: { id, email } }`, no token. 409 `Email already exists` (same as the password join) only for a duplicate email; other failures are 500. `/auth/login` answers the account 401 `Invalid credentials`, like a wrong password, until contribute's password reset sets a password. |
| GET    | `/internal/contributors/:id`                                   | `{ contributor: { id, role, isActive } }`, 404 when unknown. contribute signs its own Google/LINE tokens (never with `JWT_SECRET`), so it reads the role here.                                                                                                                                                                                             |
| DELETE | `/internal/contributors/:id/passwordless`                      | Takes back a contributor that contribute made but could not finish joining: only one with no password, never signed in, made in the last hour. 404 otherwise.                                                                                                                                                                                              |

Tests: `npm run test:internal`.

## CORS

Configured to allow requests from:

- quran-web (Quran frontend)
- quran-contributor (Translation Contributor tool)
