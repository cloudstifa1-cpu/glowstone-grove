# Glowstone Grove

Merge puzzle for Android. Drop glowing gems, merge 3 into a brighter one, chain merges, and bring a cursed forest back to life.

- `engine.js` — puzzle rules (no drawing code). Runs in Node too.
- `app.js`, `style.css`, `index.html` — screens, animation, sound, saving.
- `tools/bot.js` — test bot: `node tools/bot.js 300` plays 300 games and reports game length.
- `android/` — Android wrapper. Build: `ANDROID_SDK=... KEYSTORE=... KSPASS=... android/build.sh`

## Phase status
- [x] Phase 1 — Core puzzle + Endless Grove
- [ ] Phase 2 — Journey levels, generator, stars, bot tester
- [ ] Phase 3 — Art and sound polish, music
- [ ] Phase 4 — Grove Map meta layer
- [ ] Phase 5 — Daily systems
- [ ] Phase 6 — Ads, purchases, boosters, lives
