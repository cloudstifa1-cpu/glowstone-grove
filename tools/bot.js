// Test bot: plays many Endless games (with rising rows) and reports how long they last.
// "planner" looks at the NEXT gem too, like a real player. Usage: node tools/bot.js [games]
const E = require("../engine.js");
const count = b => b.flat().filter(v => v).length;
const height = b => { for (let r = 0; r < E.ROWS; r++) if (b[r].some(v => v)) return E.ROWS - r; return 0; };
const val = res => -count(res.board) * 10 - height(res.board) * 6 - res.board.flat().filter(v => v === E.ROOT).length * 8 + res.score / 40 + Math.random();
function choose(b, next, mode) {
  let best = null, bv = -1e9;
  for (let c = 0; c < E.COLS; c++) {
    const r1 = E.play(b, c, next[0]); if (!r1) continue;
    let v;
    if (mode === "random") v = Math.random();
    else if (mode === "greedy") v = val(r1);
    else { v = -1e9; for (let c2 = 0; c2 < E.COLS; c2++) { const r2 = E.play(r1.board, c2, next[1]); if (r2) v = Math.max(v, val(r2) + r1.score / 40); } if (v === -1e9) v = val(r1) - 500; }
    if (v > bv) { bv = v; best = r1; }
  }
  return best;
}
function runGame(mode) {
  let b = E.emptyBoard(), hi = 1, next = [E.spawnGem(1), E.spawnGem(1)], drops = 0, score = 0, until = E.riseEvery(0);
  for (;;) {
    const res = choose(b, next, mode); if (!res) break;
    b = res.board; drops++; score += res.score; hi = Math.max(hi, E.highest(b));
    next = [next[1], E.spawnGem(hi)];
    if (E.isFull(b)) break;
    if (--until <= 0) { const r = E.rise(b, E.rootsPerRow(drops)); if (!r) break; b = r.board; score += r.score; until = E.riseEvery(drops); }
    if (drops > 3000) break;
  }
  return { drops, score, hi };
}
const N = +process.argv[2] || 100;
for (const mode of ["random", "greedy", "planner"]) {
  const n = mode === "planner" ? Math.ceil(N / 3) : N;
  const rs = Array.from({ length: n }, () => runGame(mode)).sort((a, z) => a.drops - z.drops);
  console.log(mode.padEnd(8), "drops median", rs[n >> 1].drops, "min", rs[0].drops, "max", rs[n - 1].drops, "| median score", rs.map(r => r.score).sort((a, z) => a - z)[n >> 1], "| top gem", rs.map(r => r.hi).sort((a, z) => a - z)[n >> 1]);
}
