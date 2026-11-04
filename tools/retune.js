// Re-tune drop limits with the look-ahead "planner" bot (plays more like a real person than the greedy bot).
// Keeps every level's layout and goal; only changes drops. Levels 1-7 stay as easy first-session wins.
// Usage: node tools/retune.js [fromLevel] [toLevel]
const E = require("../engine.js"), LV = require("../levels.js"), fs = require("fs");
const LEVELS = require("../levels-data.js");
const { winRate: wr } = require("./sim.js");
const winRate = (L, d, g, s) => wr(L, d, g, s, true);
const from = +process.argv[2] || 8, to = +process.argv[3] || LEVELS.length, GAMES = 40;
for (let n = from; n <= to; n++) {
  if (n % 30 === 0) continue;   // area boss: tuned by bosssim.js
  const L = LEVELS[n - 1], target = Math.max(0.22, 0.75 - 0.5 * LV.SAW[(n - 1) % 10] - 0.1 * LV.curve(n));   // easy ~70%, hard ~35%, challenge ~20%; a little tighter later on
  let lo = 6, hi = L.drops;
  while (lo < hi) { const m = (lo + hi) >> 1; if (winRate(L, m, GAMES, n) >= target) hi = m; else lo = m + 1; }
  const old = L.drops; L.drops = Math.max(8, lo); L.planWin = Math.round(winRate(L, L.drops, GAMES, n + 7) * 100);
  if (n % 20 === 0) console.log(`level ${n}: ${old} -> ${L.drops} drops (planner wins ${L.planWin}%)`);
}
fs.writeFileSync(__dirname + "/../levels-data.js", "// Made by tools/makelevels.js, drops re-tuned by tools/retune.js — do not edit by hand\nconst LEVELS = " + JSON.stringify(LEVELS) + ";\nif (typeof module !== 'undefined') module.exports = LEVELS;\n");
console.log("done", from, "to", to);
