// Bot tester: builds Journey levels and sets each drop limit so the level is neither too easy nor too hard.
// For each level it tries drop limits until the test bot wins about the target share of games.
// Levels the bot can't win at all, or wins over 95% even with very few drops, get a new seed.
// Usage: node tools/makelevels.js 300   -> writes levels-data.js
const E = require("../engine.js"), LV = require("../levels.js"), fs = require("fs");
const { winRate } = require("./sim.js");
const N = +process.argv[2] || 300, GAMES = 80, FIX = process.argv[3] === "fix";
const out = FIX ? require("../levels-data.js") : [];   // "fix" mode: only redo levels that failed
for (let n = 1; n <= N; n++) {
  if (FIX && out[n - 1] && out[n - 1].botWin >= 0) continue;
  if (n % 30 === 0) { const L = LV.shape(n, n); delete L.h; out[n - 1] = Object.assign(L, { drops: 70, botWin: 0 }); continue; }   // area boss: the game builds this one
  let target = n <= 3 ? 0.97 : Math.max(0.2, Math.min(0.95, 0.9 - 0.55 * LV.SAW[(n - 1) % 10]));
  let done = null;
  for (let k = 0; k < 36 && !done; k++) {
    if (k === 12 || k === 24) target *= 0.75;           // hard to hit: accept a slightly harder level
    const L = LV.shape(n, n * 7919 + k * 104729, k >= 24 ? 0.3 : k >= 12 ? 0.15 : 0);   // still too hard: shrink the budget
    if (winRate(L, 70, GAMES, n) < target) continue;           // can't be won reliably: new seed
    let lo = 6, hi = 70;
    while (lo < hi) { const m = (lo + hi) >> 1; if (winRate(L, m, GAMES, n) >= target) hi = m; else lo = m + 1; }
    if (lo <= 7 && n > 3) continue;                              // trivially easy: new seed
    const drops = n <= 3 ? lo + 6 : lo;
    done = Object.assign(L, { drops, botWin: Math.round(winRate(L, drops, GAMES, n + 99) * 100) });
  }
  if (!done) { console.error("level", n, "failed, using fallback"); const L = LV.shape(n, n, 0.5); done = Object.assign(L, { drops: 70, botWin: -1 }); }
  delete done.h; out[n - 1] = done;
  if (n % 25 === 0) console.log("made", n, "levels");
}
fs.writeFileSync(__dirname + "/../levels-data.js", "// Made by tools/makelevels.js — do not edit by hand\nconst LEVELS = " + JSON.stringify(out) + ";\nif (typeof module !== 'undefined') module.exports = LEVELS;\n");
const s = out.map(l => `${l.n}${l.boss ? "B" : ""}:${l.goal.t}${l.goal.l || ""}x${l.goal.c}/${l.drops}d/${l.botWin}%`);
console.log(s.slice(0, 40).join("  "));
console.log("drops range", Math.min(...out.map(l => l.drops)), "-", Math.max(...out.map(l => l.drops)), "| fallbacks", out.filter(l => l.botWin < 0).length);
