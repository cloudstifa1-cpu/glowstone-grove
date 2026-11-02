# Glowstone Grove

Merge puzzle for Android. Drop glowing gems, merge 3 into a brighter one, chain merges, and bring a cursed forest back to life.

- `engine.js` — puzzle rules (no drawing code). Runs in Node too.
- `app.js`, `style.css`, `index.html` — screens, animation, sound, saving.
- `tools/bot.js` — test bot: `node tools/bot.js 300` plays 300 games and reports game length.
- `android/` — Android wrapper. Build: `ANDROID_SDK=... KEYSTORE=... KSPASS=... android/build.sh`

## Phase status
- [x] Phase 1 — Core puzzle + Endless Grove
- [x] Phase 2 — Journey levels (300, bot-tested), goals, stars, level map, boss groves
- [x] Phase 3 — Forest background, merge sparkles, screen shake, glow, ambient music (made in code), splash
- [x] v0.9 — 10 areas with creatures (grab, grab two, turn to stone), area bosses every 30 levels, random creatures in Endless
- [x] v0.8 — Grove-building removed. Forest Path journey (wisp travels to next level), no stars, Row Bomb + Column Zap power-ups bought with Light, darker screen, soft gem glow
- [ ] Phase 5 — Daily systems
- [ ] Phase 6 — Ads, purchases, boosters, lives

## Making levels
`node tools/makelevels.js 300` builds `levels-data.js`: each level is made from a seed, then the test bot plays it
80 times per drop limit to find the drop count that hits the target win rate (easy ~85%, hard ~50%, boss ~35%).
`node tools/makelevels.js 300 fix` only redoes levels that failed.
`node tools/retune.js 8 300` then tightens drop limits with the look-ahead bot (plays like a real person): easy ~70%, hard ~38%, boss ~25% bot wins.
