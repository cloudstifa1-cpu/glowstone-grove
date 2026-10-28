// Test bot: plays many Endless games and reports how long they last.
// Usage: node tools/bot.js [games]
const E = require("../engine.js");
function count(b) { let n = 0; for (const r of b) for (const v of r) if (v) n++; return n; }
function runGame(smart) {
  let b = E.emptyBoard(), hi = 1, next = [E.spawnGem(1), E.spawnGem(1)], drops = 0, score = 0, stars = 0, maxChain = 0;
  for (;;) {
    const gem = next[0];
    let best = null, bestV = -1e9;
    for (let c = 0; c < E.COLS; c++) {
      const res = E.play(b, c, gem); if (!res) continue;
      const v = smart ? (-count(res.board) * 10 + res.score / 50 - Math.max(...res.board.map((r, i) => r.some(x => x) ? E.ROWS - i : 0)) + Math.random()) : Math.random();
      if (v > bestV) { bestV = v; best = res; }
    }
    if (!best) break;
    b = best.board; drops++; score += best.score; stars += best.stars; maxChain = Math.max(maxChain, best.chain);
    hi = Math.max(hi, E.highest(b));
    next = [next[1], E.spawnGem(hi)];
    if (best.over || drops > 5000) break;
  }
  return { drops, score, stars, maxChain, hi };
}
const N = +process.argv[2] || 200;
for (const smart of [false, true]) {
  const rs = Array.from({ length: N }, () => runGame(smart)).sort((a, z) => a.drops - z.drops);
  const avg = k => Math.round(rs.reduce((s, r) => s + r[k], 0) / N);
  console.log(smart ? "smart bot " : "random bot", "drops median", rs[N >> 1].drops, "min", rs[0].drops, "max", rs[N - 1].drops,
    "| avg score", avg("score"), "| Star Hearts/game", (rs.reduce((s, r) => s + r.stars, 0) / N).toFixed(2), "| best chain", Math.max(...rs.map(r => r.maxChain)), "| top gem median", rs.map(r => r.hi).sort((a, z) => a - z)[N >> 1]);
}
