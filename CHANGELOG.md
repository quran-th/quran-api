## [1.35.2](https://github.com/quran-th/quran-api/compare/v1.35.1...v1.35.2) (2027-01-01)

### Bug Fixes

* **surahs:** As-Saff means แถวเรียงที่มั่นคง ([772092f](https://github.com/quran-th/quran-api/commit/772092f80f0df17d9a8d6242afdf702266c5cf1d))

## [1.35.1](https://github.com/quran-th/quran-api/compare/v1.35.0...v1.35.1) (2026-12-28)

### Bug Fixes

* **translation-audio:** keep the aside in 21:29 apart with a pause ([#24](https://github.com/quran-th/quran-api/issues/24)) ([044dd49](https://github.com/quran-th/quran-api/commit/044dd490a227c4fe65af7bc33750131e8144787a))

# [1.35.0](https://github.com/quran-th/quran-api/compare/v1.34.1...v1.35.0) (2026-12-28)

### Features

* add contents links, list punctuation and put short sections first in release notes ([#23](https://github.com/quran-th/quran-api/issues/23)) ([92611b6](https://github.com/quran-th/quran-api/commit/92611b622dfb0a0b011e5277469a7e938fea2df6)), references [#22](https://github.com/quran-th/quran-api/issues/22)

## [1.34.1](https://github.com/quran-th/quran-api/compare/v1.34.0...v1.34.1) (2026-12-28)

### Bug Fixes

* list wording changes a word or two apart as one edit in release notes ([#22](https://github.com/quran-th/quran-api/issues/22)) ([23c50ef](https://github.com/quran-th/quran-api/commit/23c50efcdc90f515d7694cadc60e64921d7a9a97))

# [1.34.0](https://github.com/quran-th/quran-api/compare/v1.33.3...v1.34.0) (2026-12-15)

### Bug Fixes

* **internal:** 409 only for a duplicate email, passwordless login looks like a wrong password, take back an unused passwordless contributor ([fc55666](https://github.com/quran-th/quran-api/commit/fc55666c9c102f1dc3e80cf78a0d3206b8c10302))

### Features

* **internal:** passwordless contributor and role lookup for contribute's Google/LINE sign-in ([58be6a2](https://github.com/quran-th/quran-api/commit/58be6a2906552941f2ac6371962f794c9b51f00a))

## [1.33.3](https://github.com/quran-th/quran-api/compare/v1.33.2...v1.33.3) (2026-12-13)

### Bug Fixes

* **ayah-topics:** note says the project team wrote the Thai titles and the ranges come from QUL ([7c33662](https://github.com/quran-th/quran-api/commit/7c336625e886bdbf7d17809597778cf21a66cbb3))

## [1.33.2](https://github.com/quran-th/quran-api/compare/v1.33.1...v1.33.2) (2026-12-11)

### Bug Fixes

* **ayah-topics:** reword the reader-facing note ([d9249d0](https://github.com/quran-th/quran-api/commit/d9249d0c16c50837ab19c2c43de131b548e2e429))

## [1.33.1](https://github.com/quran-th/quran-api/compare/v1.33.0...v1.33.1) (2026-12-11)

### Bug Fixes

* **ayah-topics:** reader-facing note without the internal status name ([e6c8bd1](https://github.com/quran-th/quran-api/commit/e6c8bd164a1adc15ecab6284d639ca469ccba4c4))

# [1.33.0](https://github.com/quran-th/quran-api/compare/v1.32.0...v1.33.0) (2026-12-11)

### Features

* **ayah-topics:** serve ayah themes at /ayah-topics instead of /ayah-themes ([801d50f](https://github.com/quran-th/quran-api/commit/801d50f93b695696659afb2f07e5dca849a76de8))

# [1.32.0](https://github.com/quran-th/quran-api/compare/v1.31.2...v1.32.0) (2026-12-11)

### Features

* **ayah-themes:** serve ayah themes from D1, edge-cached under content_version ([011aa1c](https://github.com/quran-th/quran-api/commit/011aa1c4d5d7ded4f65eea6e0feeb011dd997f92))

## [1.31.2](https://github.com/quran-th/quran-api/compare/v1.31.1...v1.31.2) (2026-12-09)

### Bug Fixes

* **translation-audio:** speak วะฮียฺ as วะฮี ([8b18348](https://github.com/quran-th/quran-api/commit/8b18348b426e86a33eaa196456adf1d82b39bd0f))

## [1.31.1](https://github.com/quran-th/quran-api/compare/v1.31.0...v1.31.1) (2026-12-09)

### Bug Fixes

* **auth:** /auth/me reads role and active flag from the database, not the token ([ead9067](https://github.com/quran-th/quran-api/commit/ead9067281929cd4550a1141131e6a3bbaf6ca99))

# [1.31.0](https://github.com/quran-th/quran-api/compare/v1.30.0...v1.31.0) (2026-12-09)

### Features

* release:sync derives each release step's status from the real state ([a879649](https://github.com/quran-th/quran-api/commit/a8796491121752795419021cbc387ed4af2115d5))

# [1.30.0](https://github.com/quran-th/quran-api/compare/v1.29.0...v1.30.0) (2026-12-09)

### Features

* db:indexnow release step submits changed reading sections to IndexNow ([4d7de8d](https://github.com/quran-th/quran-api/commit/4d7de8d780ae43200603343d7b8e2160ca334acb))

# [1.29.0](https://github.com/quran-th/quran-api/compare/v1.28.1...v1.29.0) (2026-12-09)

### Features

* GET /surahs/last-modified, per-ayah last update date for sitemap lastmod ([d75a4f2](https://github.com/quran-th/quran-api/commit/d75a4f2f70b6ae0a2dbb1876d8733001ce42d836))

## [1.28.1](https://github.com/quran-th/quran-api/compare/v1.28.0...v1.28.1) (2026-12-06)

### Bug Fixes

* **pauses:** start ayah 1 in the real quiet, not a dip inside the first word ([#21](https://github.com/quran-th/quran-api/issues/21)) ([047b978](https://github.com/quran-th/quran-api/commit/047b9786bc340b04afd2bc1101e2b04a089d0471))

# [1.28.0](https://github.com/quran-th/quran-api/compare/v1.27.0...v1.28.0) (2026-11-21)

### Features

* quran-database release tooling reports to the contribute release index ([#20](https://github.com/quran-th/quran-api/issues/20)) ([16f3ee2](https://github.com/quran-th/quran-api/commit/16f3ee23e3ced16b8eb9e7ed7a7986d5dd102be6))

# [1.27.0](https://github.com/quran-th/quran-api/compare/v1.26.1...v1.27.0) (2026-11-19)

### Features

* cache public reader responses at the edge under a content version ([4fb9880](https://github.com/quran-th/quran-api/commit/4fb98803e602bdd2b6135fc562629514db76e994))

## [1.26.1](https://github.com/quran-th/quran-api/compare/v1.26.0...v1.26.1) (2026-11-19)

### Bug Fixes

* query by-keys translations per surah so D1 uses the full verse index ([1a8dc61](https://github.com/quran-th/quran-api/commit/1a8dc6188181c4bc33cabd43d99210ecfb3af34d))

# [1.26.0](https://github.com/quran-th/quran-api/compare/v1.25.0...v1.26.0) (2026-11-18)

### Features

* internal routes to list and resolve public translation reports for contribute ([55e2f03](https://github.com/quran-th/quran-api/commit/55e2f033122fae06a3712aa2d7cceff5268c7530))

# [1.25.0](https://github.com/quran-th/quran-api/compare/v1.24.0...v1.25.0) (2026-11-17)

### Features

* internal changelog summary endpoint for the release index, internal route hardening, dependency upgrade ([0a0b62b](https://github.com/quran-th/quran-api/commit/0a0b62bc54a2b6331d42ef002f948774fa7ae6ca))

# [1.24.0](https://github.com/quran-th/quran-api/compare/v1.23.0...v1.24.0) (2026-11-17)

### Bug Fixes

* pronounce ฮะรอม and หะรอม as หะหร่อม in Thai translation audio ([775fe59](https://github.com/quran-th/quran-api/commit/775fe59ee4bbcaa7e2b4d086694d4b6a27abbc60))
* stop returning the voice provider, model and voiceId in translation audio ([1fb0ddc](https://github.com/quran-th/quran-api/commit/1fb0ddcc2d107c9545b6472b1f7d835e3412ab5b))

### Features

* tag Thai translation audio with the quran-database release it was generated from ([3ec7e42](https://github.com/quran-th/quran-api/commit/3ec7e428d7021061db0aa33104531000525026d4))

# [1.23.0](https://github.com/quran-th/quran-api/compare/v1.22.1...v1.23.0) (2026-11-16)

### Bug Fixes

* pronounce Salih, Thamud, Ad, Shawwal and a few more words correctly in Thai translation audio ([91bd9e7](https://github.com/quran-th/quran-api/commit/91bd9e7119ead2a91acc827774a5119a8dd20798))
* pronounce ญิน as Jin and กัมปนาท as กำปะนาด in Thai translation audio ([31029f9](https://github.com/quran-th/quran-api/commit/31029f9c568ee82e4cf7207363ed1fc2f85e70d1))
* restore missing เขา in 67:12, 68:25, 7:38 and 76:17 translations ([8b81b77](https://github.com/quran-th/quran-api/commit/8b81b77d173de3dd134d4ecc428c51994b3eece2))
* stop overriding ญิน as Jin in Thai translation audio ([835c495](https://github.com/quran-th/quran-api/commit/835c49550fe7aa2a12f7db4dbb7110d09928c896))

### Features

* return each reciter's rewayah from /reciters ([76531d8](https://github.com/quran-th/quran-api/commit/76531d8cd9014bca10b16ffcdf865569c56f0bf3))
* tag Thai translation audio with title, album, credit and CC BY-NC 4.0 ([b597e5a](https://github.com/quran-th/quran-api/commit/b597e5a5cbe2134fbee8ec2fd89c98681755c375))

## [1.22.1](https://github.com/quran-th/quran-api/compare/v1.22.0...v1.22.1) (2026-11-16)

### Bug Fixes

* pronounce Salih and Thamud in Arabic and ʿĀd as อ๊าด in Thai translation audio ([f0c2d1a](https://github.com/quran-th/quran-api/commit/f0c2d1af7e7519ee6e44e02c400799a9218dd2ea))

# [1.22.0](https://github.com/quran-th/quran-api/compare/v1.21.0...v1.22.0) (2026-11-14)


### Features

* add internal endpoint to set a contributor's password ([1932971](https://github.com/quran-th/quran-api/commit/19329715a642a7d8589be2f66ffe6175328c203b))

# [1.21.0](https://github.com/quran-th/quran-api/compare/v1.20.1...v1.21.0) (2026-11-13)


### Bug Fixes

* pronounce แก่นบี as แก่นะบี in Thai translation audio ([418e533](https://github.com/quran-th/quran-api/commit/418e53357fc1c73647fb3cbab0d4ac72dfa904ce))
* pronounce แก่นบี as แก่นะบี in Thai translation audio ([#17](https://github.com/quran-th/quran-api/issues/17)) ([9c4cae3](https://github.com/quran-th/quran-api/commit/9c4cae3650195329c9c98d35d0b4d8de5b7fa710))
* proofread Thai Mukhtasar text in Al-Kahf and Juz 30 ([#18](https://github.com/quran-th/quran-api/issues/18)) ([2e41b58](https://github.com/quran-th/quran-api/commit/2e41b582207d74d03356fd956aebbf41f45f71fc))


### Features

* recheck translation audio timing against the local build in verify.mjs ([4ab0d9d](https://github.com/quran-th/quran-api/commit/4ab0d9d28393b4eed38d11ad493b23acbf4b8b19))
* split long Thai translation audio into per-ayah files ([#19](https://github.com/quran-th/quran-api/issues/19)) ([93273d1](https://github.com/quran-th/quran-api/commit/93273d13654ef0196f535e8b96c45a65189cfc61))

## [1.20.1](https://github.com/quran-th/quran-api/compare/v1.20.0...v1.20.1) (2026-11-08)


### Bug Fixes

* pronounce เลวทราม as เลวซาม in Thai translation audio ([96f4c8e](https://github.com/quran-th/quran-api/commit/96f4c8e116f26e762fe0231a304fb73658652297))
* pronounce เลวทราม as เลวซาม in Thai translation audio ([#16](https://github.com/quran-th/quran-api/issues/16)) ([472d36c](https://github.com/quran-th/quran-api/commit/472d36ccfb564e225561625686ac76f0cfb5dc9e))

# [1.20.0](https://github.com/quran-th/quran-api/compare/v1.19.0...v1.20.0) (2026-11-08)


### Features

* add 77 mp3quran reciters and Arabic reciter names ([af86d5f](https://github.com/quran-th/quran-api/commit/af86d5fdbe0b8d66a8131bc912c127cec14e2242))

# [1.19.0](https://github.com/quran-th/quran-api/compare/v1.18.0...v1.19.0) (2026-11-08)


### Features

* accept an audio_issue report category ([f42d6a2](https://github.com/quran-th/quran-api/commit/f42d6a2906eec4621c31c4fbe0e0afd1939a2855))

# [1.18.0](https://github.com/quran-th/quran-api/compare/v1.17.0...v1.18.0) (2026-11-08)


### Features

* read มลาอิกะฮฺ as มลาอิก๊ะฮฺ in translation audio ([9090308](https://github.com/quran-th/quran-api/commit/9090308cbde0144c6ea67c056181c1445b19b008)), closes [hi#tone](https://github.com/hi/issues/tone)
* read มลาอิกะฮฺ as มลาอิก๊ะฮฺ in translation audio ([#15](https://github.com/quran-th/quran-api/issues/15)) ([09a4524](https://github.com/quran-th/quran-api/commit/09a45243aa9452ae6eb60bdfde0281582df5bb37))

# [1.17.0](https://github.com/quran-th/quran-api/compare/v1.16.1...v1.17.0) (2026-11-08)


### Bug Fixes

* serve Mishary 37, 78 and 82 from mp3quran, whose audio matches its timings ([55ffa05](https://github.com/quran-th/quran-api/commit/55ffa051168e00a3205dd27003ed66c2e68fc698))
* serve Mishary 37, 78 and 82 from mp3quran, whose audio matches its timings ([#14](https://github.com/quran-th/quran-api/issues/14)) ([2f124fa](https://github.com/quran-th/quran-api/commit/2f124fa202967743e833867bbe5086ebb86d7b4c))


### Features

* read สุญูด with a low tone (สุหญูด) in translation audio ([269def5](https://github.com/quran-th/quran-api/commit/269def5d5a122dc699c06838ab9351130c61df54))
* read สุญูด with a low tone (สุหญูด) in translation audio ([#13](https://github.com/quran-th/quran-api/issues/13)) ([cf19e33](https://github.com/quran-th/quran-api/commit/cf19e33d1f6ebf0b68f6fc2eccebfff6fbe1c78b))

## [1.16.1](https://github.com/quran-th/quran-api/compare/v1.16.0...v1.16.1) (2026-11-08)


### Bug Fixes

* version the translation audio URL by content; add verify.mjs ([e27df7e](https://github.com/quran-th/quran-api/commit/e27df7e4728fa44cb24e1bb01cb5c8cb06a3f977))
* version the translation audio URL by content; add verify.mjs ([#12](https://github.com/quran-th/quran-api/issues/12)) ([5be18da](https://github.com/quran-th/quran-api/commit/5be18dabb3d25e6f3f8388120a6c8112f4bac929))

# [1.16.0](https://github.com/quran-th/quran-api/compare/v1.15.0...v1.16.0) (2026-11-08)


### Features

* measured quiet before ayah 1 in recitation timings ([e819c71](https://github.com/quran-th/quran-api/commit/e819c713f904fb70a2c2444bad3467b0a67897b5))
* measured quiet before ayah 1 in recitation timings ([#10](https://github.com/quran-th/quran-api/issues/10)) ([0871f43](https://github.com/quran-th/quran-api/commit/0871f4387fb0b9135378fab54eebd53abcd88d16))

# [1.15.0](https://github.com/quran-th/quran-api/compare/v1.14.1...v1.15.0) (2026-11-08)


### Features

* read ญะฮันนัม as Jahannam in translation audio ([eaec099](https://github.com/quran-th/quran-api/commit/eaec0997b6042b6be87081ea19205ec25ec9b08e))
* read ญะฮันนัม as Jahannam in translation audio ([#11](https://github.com/quran-th/quran-api/issues/11)) ([eec6a94](https://github.com/quran-th/quran-api/commit/eec6a94bfc9f2b51d05bc3cd95eeecc2ad7325d8))

## [1.14.1](https://github.com/quran-th/quran-api/compare/v1.14.0...v1.14.1) (2026-11-08)


### Bug Fixes

* recitation pauses for reciters recorded with echo ([17d03d6](https://github.com/quran-th/quran-api/commit/17d03d6e844c8e0519d6a60de28c27bc082b57e0))
* recitation pauses for reciters recorded with echo ([#9](https://github.com/quran-th/quran-api/issues/9)) ([bad3af8](https://github.com/quran-th/quran-api/commit/bad3af8bb43656c036d3ae9c150f699f657f816e))

# [1.14.0](https://github.com/quran-th/quran-api/compare/v1.13.1...v1.14.0) (2026-11-08)


### Features

* re-runnable recitation pause sync ([a464d81](https://github.com/quran-th/quran-api/commit/a464d81c390830371523003082edf75094d49ab0))
* re-runnable recitation pause sync ([#8](https://github.com/quran-th/quran-api/issues/8)) ([cc23fe3](https://github.com/quran-th/quran-api/commit/cc23fe32cb4d2640847c7570dd1029404d85aaf0))

## [1.13.1](https://github.com/quran-th/quran-api/compare/v1.13.0...v1.13.1) (2026-11-08)


### Bug Fixes

* cache unmeasured recitation timings for 1 hour ([#7](https://github.com/quran-th/quran-api/issues/7)) ([e93cd8d](https://github.com/quran-th/quran-api/commit/e93cd8d70390b85e48e37a85ff1d835c34827f59))
* cache unmeasured recitation timings for 1 hour, not 7 days ([f2c6897](https://github.com/quran-th/quran-api/commit/f2c68975870e7b1a822f124b2a92a2edf4e38bb1))

# [1.13.0](https://github.com/quran-th/quran-api/compare/v1.12.3...v1.13.0) (2026-11-08)


### Features

* measured recitation pauses in timings ([3a8e26d](https://github.com/quran-th/quran-api/commit/3a8e26d79e85a5a2d6d57d89811d3fb5febeb0e4))
* measured recitation pauses in timings ([#6](https://github.com/quran-th/quran-api/issues/6)) ([d4aafde](https://github.com/quran-th/quran-api/commit/d4aafde1c99f1275dc8018a45a2449b89ac566b8))

## [1.12.3](https://github.com/quran-th/quran-api/compare/v1.12.2...v1.12.3) (2026-11-08)


### Bug Fixes

* Mukhtasar 101:1-3 hearts terrified, not excited; lock ([0c59ff1](https://github.com/quran-th/quran-api/commit/0c59ff1d17c2025e769c2faa47c7cf2e9e3113d6))
* Mukhtasar 101:1-3 wording (ตื่นตระหนก) ([#5](https://github.com/quran-th/quran-api/issues/5)) ([686c462](https://github.com/quran-th/quran-api/commit/686c462ff866186fe1ff095a55da49c4b8ff1d4a))

## [1.12.2](https://github.com/quran-th/quran-api/compare/v1.12.1...v1.12.2) (2026-11-08)


### Bug Fixes

* translate both divine names in Mukhtasar 1:3 ([4275f21](https://github.com/quran-th/quran-api/commit/4275f2192b7d02edd550c03ea1edd03e80d4a256))
* translate both divine names in Mukhtasar 1:3 ([#4](https://github.com/quran-th/quran-api/issues/4)) ([286e0c7](https://github.com/quran-th/quran-api/commit/286e0c71ec4ea81717c6776fed6f248f2208987f))

## [1.12.1](https://github.com/quran-th/quran-api/compare/v1.12.0...v1.12.1) (2026-11-08)


### Bug Fixes

* lock hand-corrected translations against source sync; correct Mukhtasar 1:3 ([2376cdc](https://github.com/quran-th/quran-api/commit/2376cdcff2047697f5aa6bd8e2efc945716a550d))
* lock hand-corrected translations; correct Mukhtasar 1:3 ([#2](https://github.com/quran-th/quran-api/issues/2)) ([624b691](https://github.com/quran-th/quran-api/commit/624b6910a936fe9af5c35a806739bb8ca9b3063f))

# [1.12.0](https://github.com/quran-th/quran-api/compare/v1.11.0...v1.12.0) (2026-11-08)


### Features

* translation audio endpoint and TTS pipeline ([f3e8a89](https://github.com/quran-th/quran-api/commit/f3e8a89e92ce366480602dfed80389b4ed9bdecb))
* translation audio endpoint and TTS pipeline ([#3](https://github.com/quran-th/quran-api/issues/3)) ([6a16054](https://github.com/quran-th/quran-api/commit/6a1605417e3c8fb627e0525788cf17706954e440))

# [1.11.0](https://github.com/quran-th/quran-api/compare/v1.10.0...v1.11.0) (2026-11-01)


### Bug Fixes

* shorten /reciters cache to 5 minutes ([2fe19b9](https://github.com/quran-th/quran-api/commit/2fe19b93030ee8597b53416b60a32c69c6b0d567))


### Features

* add mp3quran reciters with ayah-level timings ([8910c95](https://github.com/quran-th/quran-api/commit/8910c959bc4b782e1c7f43078bc6f4fd19084126))

# [1.10.0](https://github.com/quran-th/quran-api/compare/v1.9.0...v1.10.0) (2026-10-30)


### Features

* reciters list and word-timing recitation endpoints ([1a8d23f](https://github.com/quran-th/quran-api/commit/1a8d23f6afccb7b1c31393834824c7975a17d231))

# [1.9.0](https://github.com/quran-th/quran-api/compare/v1.8.2...v1.9.0) (2026-04-16)


### Bug Fixes

* type errors for new sync api ([f215f43](https://github.com/quran-th/quran-api/commit/f215f43db8ade3013c8e95ffea27088e17e3a20f))


### Features

* add admin sync endpoints for gap detection and verse insertion ([7ba4ce7](https://github.com/quran-th/quran-api/commit/7ba4ce7916e0cd42070211a6a5f06a8a7e2fa1a2))

## [1.8.2](https://github.com/quran-th/quran-api/compare/v1.8.1...v1.8.2) (2026-04-15)


### Bug Fixes

* unblock response with `waitUntil` instead of await ([a95a9ed](https://github.com/quran-th/quran-api/commit/a95a9ed29dfd0f9fa125bc9827c34877fb33c1dd))

## [1.8.1](https://github.com/quran-th/quran-api/compare/v1.8.0...v1.8.1) (2026-04-15)


### Bug Fixes

* strip out `<br/>` from mukhtasar text ([44cb49b](https://github.com/quran-th/quran-api/commit/44cb49bf1fadddf2bfe10ba2279241906769626a))

# [1.8.0](https://github.com/quran-th/quran-api/compare/v1.7.0...v1.8.0) (2026-04-14)


### Features

* support admin management for external source ([7eb1f1b](https://github.com/quran-th/quran-api/commit/7eb1f1b08552766d5f304636affb9065149af20b))

# [1.7.0](https://github.com/quran-th/quran-api/compare/v1.6.0...v1.7.0) (2026-04-14)


### Features

* add external source with auto revalidating translation ([6d7e679](https://github.com/quran-th/quran-api/commit/6d7e67988d69a59f5a0c3dd0729d17f046e2cddd))
* add external source with auto revalidating translation ([5fda697](https://github.com/quran-th/quran-api/commit/5fda697d7d8f53e015a292e0e9703e9d16d191d8))

# [1.6.0](https://github.com/quran-th/quran-api/compare/v1.5.0...v1.6.0) (2026-04-01)


### Bug Fixes

* type errors ([799be89](https://github.com/quran-th/quran-api/commit/799be891deed23e6bd948d2891fc33adedd21145))


### Features

* add juz metadata api and issue to contribute api ([878e4d5](https://github.com/quran-th/quran-api/commit/878e4d518cd56248f54f82dad0e5f2a1db599d7a))

# [1.5.0](https://github.com/quran-th/quran-api/compare/v1.4.1...v1.5.0) (2026-03-29)


### Features

* add `surah_meaning_thai` prop to surahs ([9c29322](https://github.com/quran-th/quran-api/commit/9c2932220759fc0da127f608192545f106faf667))

## [1.4.1](https://github.com/quran-th/quran-api/compare/v1.4.0...v1.4.1) (2026-03-29)


### Bug Fixes

* type and lint errors ([18fba59](https://github.com/quran-th/quran-api/commit/18fba5924bf6a739b96ed6a89fa24bf3ea5ab681))

# [1.4.0](https://github.com/quran-th/quran-api/compare/v1.3.1...v1.4.0) (2026-03-29)


### Features

* add public report endpoints with Turnstile anti-spam ([8c9bda7](https://github.com/quran-th/quran-api/commit/8c9bda7354d20ddcbb682bf2d79ca7bc43931d58))

## [1.3.1](https://github.com/quran-th/quran-api/compare/v1.3.0...v1.3.1) (2026-03-09)


### Bug Fixes

* resolve all ESLint no-explicit-any and TypeScript errors ([e25cf79](https://github.com/quran-th/quran-api/commit/e25cf79500f8ab8ad7cb5616bbffd626a296ad42))

# [1.3.0](https://github.com/quran-th/quran-api/compare/v1.2.0...v1.3.0) (2026-03-09)

### Bug Fixes

- utilize d1 id and use route ([6e2a5d0](https://github.com/quran-th/quran-api/commit/6e2a5d052a49a03a032d1c507aaee333c20fa2df))

### Features

- add get verses by key endpoint ([f54f9fe](https://github.com/quran-th/quran-api/commit/f54f9feaa8de2d80e7b745e302e1d0889cc0fbfa))
- add multi-language support for word by word translations ([a49f877](https://github.com/quran-th/quran-api/commit/a49f877dcc54894cef0064b78ac41b8215e9dedf))

# [1.2.0](https://github.com/quran-th/quran-api/compare/v1.1.1...v1.2.0) (2026-03-05)

### Features

- add ESLint config and migrate asset fetching to R2 binding ([c5bc68f](https://github.com/quran-th/quran-api/commit/c5bc68f2cea4b7969002051cb005ecc452ae591b))

## [1.1.1](https://github.com/quran-th/quran-api/compare/v1.1.0...v1.1.1) (2026-03-04)

### Bug Fixes

- fix type error and access bucket through binding instead of slower http ([61e285a](https://github.com/quran-th/quran-api/commit/61e285a311fd59ffe5f1b1b417b39e6a81027778))

# [1.1.0](https://github.com/quran-th/quran-api/compare/v1.0.0...v1.1.0) (2026-03-04)

### Features

- utilize public assets bucket for quran word data ([872f26d](https://github.com/quran-th/quran-api/commit/872f26d654d02e2e0de4f621ace3469ff24683e9))

# 1.0.0 (2026-03-04)

### Bug Fixes

- resolve empty ayah result ([75060c5](https://github.com/quran-th/quran-api/commit/75060c50fb40efd8cc3af15c33e0bd9a660ec5e8))

### Features

- Add pagination, release workflow, and API improvements ([50fe7f0](https://github.com/quran-th/quran-api/commit/50fe7f0bc975cb861d21fc7e0267da6e151226ae))
- block deactivated users on write operations ([533c87b](https://github.com/quran-th/quran-api/commit/533c87b30efebdc65a032db6257e4e6a308edec1))
