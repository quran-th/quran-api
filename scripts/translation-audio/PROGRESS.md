# Thai translation audio: progress

State on 2026-11-17. Runbook: `docs/TRANSLATION_AUDIO_REBUILD.md`. Set `v1`, source Al-Mukhtasar (source 4).

## Live in production (generated, built, uploaded, `verify.mjs` passed)

| Surahs | Juz  |
| ------ | ---- |
| 1      | 1    |
| 2–114  | 1–30 |

All 114 surahs are live. Nothing is left to generate.

## Latest run

On 2026-11-17, after credits were topped up, 759 clips (213,717 characters) were generated for surahs 37–49 in two runs (543 clips / 146,565 characters, then 216 clips / 67,152 characters), with no failures. All 13 surahs built with 0 ms drift, were uploaded to production R2 with `--make-current`, and `verify.mjs` passed (13 surahs checked, 0 failed). `/translation-audio/37` to `/49` return 200. The upload reported no old R2 files for these surahs (first upload of each).

## Release 2026.11.16.2 regen

On 2026-11-17, 14 stale clips (4,960 characters) were regenerated for release 2026.11.16.2 with no failures: 50:2, 50:6, 50:10, 50:42, 53:28, 55:12, 57:20, 59:1, 59:2, 59:17, 64:15, 66:5, 74:44 and 77:44. Surahs 50, 53, 55, 57, 59, 64, 66, 74 and 77 were rebuilt (0 ms drift), uploaded to production R2 with `--make-current`, and `verify.mjs` passed (9 checked, 0 failed). Old R2 files left behind (not deleted): 1 for surah 50, 2 for 53, 1 for 55 and 1 for 64; none for the others.

## Release 2026.11.21 regen

On 2026-11-22, the local text snapshot was patched for the 7 source 4 verses in release 2026.11.21 (checked against the live API first, recorded in `meta.localPatches`), and 7 clips (3,183 characters) were regenerated with no failures: 3:18, 3:33, 4:1, 4:2, 38:24, 38:73 and 38:74. 3:33 and 38:24, 38:73 and 38:74 change สูญูด to สุญูด, so the `สุหยูด` pronunciation rule now applies to them. Surahs 3, 4 and 38 were rebuilt (max drift 1 ms), uploaded to production R2 with `--make-current`, and `verify.mjs` passed (3 checked, 0 failed). Every part in surahs 3 and 4 was re-encoded rather than reused from the previous build, so each got a new name. Old R2 files left behind (not deleted): 179 for surah 4 and 1 for 38; the surah 3 count was not captured (about 200, all its previous parts and whole file). `audioRegen` is reported done on the release index.

## Release 2026.12.08 regen

On 2026-12-09, the local text snapshot was patched for 4:138, the only verse in release 2026.12.08 (จงแจ้งข่าวร้าย back to จงแจ้งข่าวดี with a bracketed note that the phrase is ironic, recorded in `meta.localPatches`), and 1 clip (211 characters) was regenerated with no failures. Surah 4 was rebuilt (max drift 1 ms), uploaded to production R2 with `--make-current` (whole file `4.21af4e8b.mp3`), and `verify.mjs` passed (1 checked, 0 failed). All 177 surah 4 files were re-encoded and renamed; 359 old surah 4 R2 files are left behind (not deleted). `audioRegen` is reported done on the release index. The first attempt failed with HTTP 401 because the old ElevenLabs key was no longer valid. The replacement key only has text-to-speech access, so listing voices or models returns 401 with it.

## Release 2026.12.28 regen

On 2026-12-28, the local text snapshot was patched for the 2 source 4 verses in release 2026.12.28 (checked against the live API first, recorded in `meta.localPatches`), and 2 clips (1,360 characters) were regenerated with no failures: 4:176 (มีมากกว่าสองคน to ตั้งแต่สองคนขึ้นไป) and 21:29. In 21:29 the brackets hold an aside, and the parentheses rule would have read it as part of the sentence, so a `PRONUNCIATIONS` entry keeps a pause on each side; a dry run over all surahs showed no other clip affected. Surahs 4 and 21 were rebuilt (max drift 1 ms), uploaded to production R2 with `--make-current` (whole files `4.7e9d51d3.mp3` and `21.9e5c7b84.mp3`), and `verify.mjs` passed (2 checked, 0 failed). Old R2 files left behind (not deleted): 536 for surah 4 and 2 for surah 21. `audioRegen` is reported done on the release index.

## Resuming

If any clip needs regenerating, from `quran-api/`:

```bash
node scripts/translation-audio/generate.mjs --provider elevenlabs --set v1 --surahs <surahs> --dry-run
node --env-file=.dev.vars scripts/translation-audio/generate.mjs --provider elevenlabs --set v1 --surahs <surahs> --max-chars 150000
```

A surah can only be built when all its clips exist, so build, upload and verify only the surahs that are complete:

```bash
node scripts/translation-audio/build.mjs --set v1 --surahs <complete surahs>
CLOUDFLARE_ACCOUNT_ID=385ad1b28e23a1ece214b76c9e13bb4f node scripts/translation-audio/upload.mjs --set v1 --surahs <complete surahs> --remote --i-have-approval --make-current
node scripts/translation-audio/verify.mjs --surahs <complete surahs>
```

Never run two of build, upload and verify on the same set at once. Generation for other surahs can run beside them.

Stop on HTTP 401, or a 429 whose message says quota exceeded. A 429 `concurrent_limit_exceeded` is normal and the script retries it.

## Things to know

- **Version tag.** `build.mjs` writes `quran_database_version` (the latest `v*` tag of the `quran-database` checkout, or `--db-version`) into every mp3 and its comment. It is left out of the encode hash, so a new release does not rename files. Files built before 2026-11-17 (surahs 1 and 78–114) do not carry it.
- **Pronunciation rule.** `ฮะรอม` and `หะรอม` are spoken as `หะหร่อม` (`PRONUNCIATIONS` in `normalize.mjs`). The clips for surahs 2, 4, 5, 8, 9, 11 and 14 were regenerated with it. Surahs 17, 22, 48 and 64 contain the word and already use it.
- **Voice details.** The API no longer returns the `voice` object (provider, model, voiceId). Manifests still hold them for future fixes.
- **Not reviewed by ear.** Surahs 2–77 were not listened to for new mispronunciations. Spot-check a few clips from each batch.
- **Old R2 files.** Rebuilt surahs leave their previous files in R2 (for example 291 for surah 2 and 113 for surah 18). Upload prints and records them. Cleanup is a separate approved step that does not exist yet.
