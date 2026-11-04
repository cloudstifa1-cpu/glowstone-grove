// Shared level simulator for the bot tools. Plays a Journey level the way the game does:
// drops, merges, rising rows (with creatures) and creature turns (grab / grab 2 / stone).
// plan=false: greedy bot (fast). plan=true: looks one drop ahead (plays more like a person).
const E = require("../engine.js"), LV = require("../levels.js");
const count = b => b.flat().filter(v => v).length;
function value(L, p1, p2, r) {
  const w = g => g.t === "score" ? 0.2 : 1000 / Math.max(1, g.c) * 2;
  return p1 * w(L.goal) + (L.goal2 ? p2 * w(L.goal2) : 0) - count(r.board) * 10 + r.score / 40;
}
function playLevel(L, drops, rnd, plan) {
  const crit = 20 + Math.min(9, Math.floor((L.n - 1) / 30)), every = L.every || 5;
  let b = L.start.map(r => r.slice()), p1 = 0, p2 = 0, until = L.rise, grabIn = every;
  let next = [LV.spawnFor(L.top, rnd), LV.spawnFor(L.top, rnd)];
  const add = r => { const [a, z] = LV.gains(L, r); p1 += a; p2 += z; return LV.won(L, p1, p2); };
  const cap = (p, g, c) => Math.min(p, Math.max(0, c - g));            // don't value progress past a finished goal
  for (let d = 0; d < drops; d++) {
    let best = null, bv = -1e9;
    for (let c = 0; c < E.COLS; c++) {
      const r1 = E.play(b, c, next[0]); if (!r1) continue;
      const [a1, z1] = LV.gains(L, r1);
      if (LV.won(L, p1 + a1, p2 + z1)) { best = r1; break; }
      let v = value(L, cap(a1, p1, L.goal.c), L.goal2 ? cap(z1, p2, L.goal2.c) : 0, r1);
      if (plan) {
        let v2 = -1e9;
        for (let c2 = 0; c2 < E.COLS; c2++) {
          const r2 = E.play(r1.board, c2, next[1]); if (!r2) continue;
          const [a2, z2] = LV.gains(L, r2);
          v2 = Math.max(v2, value(L, cap(a1 + a2, p1, L.goal.c), L.goal2 ? cap(z1 + z2, p2, L.goal2.c) : 0, r2));
        }
        v = v2 === -1e9 ? v - 5000 : v2;
      }
      v += rnd() * 5;
      if (v > bv) { bv = v; best = r1; }
    }
    if (!best) return false;
    b = best.board; if (add(best)) return true;
    if (E.isFull(b)) return false;
    next = [next[1], LV.spawnFor(L.top, rnd)];
    if (E.hasCreature(b) && --grabIn <= 0) { grabIn = every; const r = E.creatureTurn(b, rnd); if (r) { b = r.board; if (add(r)) return true; } }
    if (L.rise && --until <= 0) { const r = E.rise(b, L.rpr, rnd, () => crit); if (!r) return false; b = r.board; if (add(r)) return true; until = L.rise; }
  }
  return false;
}
function winRate(L, drops, games, seed, plan) { const rnd = LV.rng(seed); let w = 0; for (let g = 0; g < games; g++) if (playLevel(L, drops, rnd, plan)) w++; return w / games; }
module.exports = { playLevel, winRate };
