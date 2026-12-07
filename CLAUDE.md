# Glowstone Grove — rules and map for Claude

Read this first in any new chat. Update the "Done" and "Next" lists at the end of every work session.

## What it is
Drop-and-merge puzzle game for Android (Google Play). Drop glowing gems, merge 3 into a brighter one, chain merges.
Journey = a path through a dark, glowing forest (300 levels, bosses every 30). Endless mode too.

## Key rules
- Add features, never remove existing ones (unless Raven says so).
- Every feature gets tests (`tools/bot.js`, `tools/sim.js`, level tools).
- Edit only the parts that need changing.
- Text bright and high contrast.
- Code stays private in this repo. Public test build lives in `glowstone-play` (scrambled).
- No signing-key hassle: builds use the test key in `android/testkey/`.

## How builds work
Push to `main` → GitHub Actions runs the tests, builds the APK, and puts it on the **"latest" release**.
Raven downloads `GlowstoneGrove.apk` from Releases → latest on the phone.

## Decided
- Drop design kept (match-3 tried and dropped). Grove-building and 3 stars removed.
- 300 Journey levels; each level should have its own challenge, not the same goal with different move counts.
- Power-ups: Row Bomb, Column Zap (bought with Light), in Journey and Endless.
- Grove Rush (timed mode, Dec 2026): Endless board + countdown clock (start 60s, max 90s, +2s per merge, +1s per extra chain step, +3s per blast). Tuned with `tools/rush.js`.
- Combo blast: 2+ merges from one drop clears the 8 cells around the last merged gem (Rush and Endless only; Journey levels untouched so their tuning holds).

## Done
- Phases 1–4, v0.8, v0.9 (see README for details).
- v0.11.0: Grove Rush mode + combo blasts (Raven found the game boring; this adds pressure and big blowups).

## Next
- Phase 5 — Daily systems
- Phase 6 — Ads, purchases, boosters, lives
