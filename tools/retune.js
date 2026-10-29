// Re-tune drop limits with the look-ahead "planner" bot (plays more like a real person than the greedy bot).
// Keeps every level's layout and goal; only changes drops. Levels 1-7 stay as easy first-session wins.
// Usage: node tools/retune.js [fromLevel] [toLevel]
const E = require("../engine.js"), LV = require("../levels.js"), fs = require("fs");
const LEVELS = require("../levels-data.js");
const count = b => b.flat().filter(v => v).length;
const val = (L, prog, r) => prog * (L.goal.t === "score" ? 0.2 : 1000) - count(r.board) * 10 + r.score / 40;
function playLevel(L, drops, rnd) {
  let b = L.start.map(r => r.slice()), prog = 0, until = L.rise, next = [LV.spawnFor(L.top, rnd), LV.spawnFor(L.top, rnd)];
  for (let d = 0; d < drops; d++) {
    let best = null, bv = -1e9;
    for (let c = 0; c < E.COLS; c++) {
      const r1 = E.play(b, c, next[0]); if (!r1) continue;
      const p1 = LV.progress(L.goal, r1);
      if (prog + p1 >= L.goal.c) { best = r1; bv = 1e9; break; }      // wins right now
      let v = -1e9;
      for (let c2 = 0; c2 < E.COLS; c2++) { const r2 = E.play(r1.board, c2, next[1]); if (r2) v = Math.max(v, val(L, p1 + LV.progress(L.goal, r2), r2)); }
      if (v === -1e9) v = val(L, p1, r1) - 5000;
      v += rnd() * 5;
      if (v > bv) { bv = v; best = r1; }
    }
    if (!best) return false;
    b = best.board; prog += LV.progress(L.goal, best);
    if (prog >= L.goal.c) return true;
    if (E.isFull(b)) return false;
    next = [next[1], LV.spawnFor(L.top, rnd)];
    if (L.rise && --until <= 0) { const r = E.rise(b, L.rpr, rnd); if (!r) return false; b = r.board; prog += LV.progress(L.goal, r); if (prog >= L.goal.c) return true; until = L.rise; }
  }
  return false;
}
function winRate(L, drops, games, seed) { const rnd = LV.rng(seed); let w = 0; for (let g = 0; g < games; g++) if (playLevel(L, drops, rnd)) w++; return w / games; }
const from = +process.argv[2] || 8, to = +process.argv[3] || LEVELS.length, GAMES = 40;
for (let n = from; n <= to; n++) {
  const L = LEVELS[n - 1], target = 0.75 - 0.5 * LV.SAW[(n - 1) % 10];   // easy ~70%, hard ~38%, boss ~25%
  let lo = 6, hi = L.drops;
  while (lo < hi) { const m = (lo + hi) >> 1; if (winRate(L, m, GAMES, n) >= target) hi = m; else lo = m + 1; }
  const old = L.drops; L.drops = Math.max(8, lo); L.planWin = Math.round(winRate(L, L.drops, GAMES, n + 7) * 100);
  if (n % 20 === 0) console.log(`level ${n}: ${old} -> ${L.drops} drops (planner wins ${L.planWin}%)`);
}
fs.writeFileSync(__dirname + "/../levels-data.js", "// Made by tools/makelevels.js, drops re-tuned by tools/retune.js — do not edit by hand\nconst LEVELS = " + JSON.stringify(LEVELS) + ";\nif (typeof module !== 'undefined') module.exports = LEVELS;\n");
console.log("done", from, "to", to);
