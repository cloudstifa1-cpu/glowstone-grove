# Match-3 test version (branch match3-test)

Trying a new core game for Glowstone Grove, in the style of Treasures of Montezuma, with a merge twist.

- Swap gems on an 8x8 board. 3+ in a row break and leave one gem of the next kind.
- Match 4 / L / T = Bomb (3x3). Match 5 = Star Heart (clears every gem of the kind you swap it with).
- Every level is timed. Time bombs: break for +5s, let them run out for -5s.
- Goals: collect (break) or make (create by merging).
- Shop: Bomb (40 Light), Hourglass +15s (30 Light).
- 10 levels tuned by `node tools/m3tune.js 40` (human-like bot). Stars: 3 = 40%+ time left, 2 = 20%+.

Files: `m3engine.js` (rules, runs in Node), `m3levels.js` (made by the tuner), `m3app.js` (screens), `m3.css`.
The APK is a separate app (com.ravens.glowstonegrove.test, "Glowstone Test") so it installs beside the main game.
The old drop-merge game is untouched on `main`.
