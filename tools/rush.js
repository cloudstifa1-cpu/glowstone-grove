// Grove Rush tests + tuning: checks the chain blast and clock rules, then a bot plays timed games.
// Each drop costs THINK seconds of clock (animations don't use clock, like in the game).
// Usage: node tools/rush.js [games] [thinkSeconds]
const E = require("../engine.js");
const games = +process.argv[2] || 200, THINK = +process.argv[3] || 2;
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log("FAIL:", msg); } };

// --- rule tests ---
// three Embers in a row on the bottom: one merge, chain 1 -> 1 merge second, no chain bonus, no blast
{ const b = E.emptyBoard(); b[6][0] = 1; b[6][1] = 1; const res = E.play(b, 2, 1);
  check(res.chain === 1, "simple merge is chain 1"); check(E.rushGain(res) === E.RUSH.perMerge, "simple merge gives 1 merge of time");
  check(E.chainBlastCells(res) === null, "no blast for a single merge"); }
// find a real chain of 3+ by random search and check the blast
let found = 0;
for (let t = 0; t < 20000 && found < 50; t++) {
  const b = E.emptyBoard();
  for (let c = 0; c < E.COLS; c++) { const h = Math.floor(Math.random() * 6); for (let r = E.ROWS - 1; r >= E.ROWS - h; r--) b[r][c] = 1 + Math.floor(Math.random() * 4); }
  if (E.findGroups(b).length) continue;
  const res = E.play(b, Math.floor(Math.random() * E.COLS), 1 + Math.floor(Math.random() * 4));
  if (!res || res.chain < 2) continue;
  found++;
  const bl = E.chainBlastCells(res);
  check(E.rushGain(res) >= 3 + (res.chain - 1), "chain gives merge time plus chain bonus");
  if (!bl) continue; // nothing around the gem to clear
  check(res.board[bl.at[0]][bl.at[1]] > 0, "blast centre is the merged gem");
  check(!bl.cells.some(([r, c]) => r === bl.at[0] && c === bl.at[1]), "blast never clears the merged gem");
  check(bl.cells.every(([r, c]) => Math.abs(r - bl.at[0]) <= 1 && Math.abs(c - bl.at[1]) <= 1 && res.board[r][c] && !E.isCreature(res.board[r][c])), "blast only clears gems right around it");
  const after = E.blast(res.board, bl.cells);
  check(after && after.board, "blast resolves");
}
check(found > 0, "found chains to test");

// --- bot plays timed games ---
const count = b => b.flat().filter(v => v).length;
const val = res => -count(res.board) * 10 + res.score / 40 + E.rushGain(res) * 8 + (E.chainBlastCells(res) ? 40 : 0) + Math.random();
function choose(b, next) { let best = null, bv = -1e9; for (let c = 0; c < E.COLS; c++) { const r = E.play(b, c, next[0]); if (r && val(r) > bv) { bv = val(r); best = r; } } return best; }
const out = [];
for (let g = 0; g < games; g++) {
  let b = E.emptyBoard(), hi = 1, next = [E.spawnGem(1), E.spawnGem(1)], drops = 0, until = E.riseEvery(0), time = E.RUSH.start, played = 0, blasts = 0, end = "time";
  for (;;) {
    time -= THINK; played += THINK; if (time <= 0) break;
    const res = choose(b, next); if (!res) { end = "full"; break; }
    b = res.board; drops++; hi = Math.max(hi, E.highest(b)); next = [next[1], E.spawnGem(hi)];
    time = Math.min(E.RUSH.max, time + E.rushGain(res));
    const bl = E.chainBlastCells(res);
    if (bl) { const r2 = E.blast(b, bl.cells); b = r2.board; blasts++; time = Math.min(E.RUSH.max, time + E.RUSH.blast + E.rushGain(r2)); }
    if (E.isFull(b)) { end = "full"; break; }
    if (--until <= 0) { const r = E.rise(b, E.rootsPerRow(drops)); if (!r) { end = "full"; break; } b = r.board; until = E.riseEvery(drops); }
    if (played > 3600) { end = "cap"; break; }
  }
  check(end !== "cap", "game ends");
  out.push({ played, drops, blasts, end });
}
const avg = k => (out.reduce((a, o) => a + o[k], 0) / out.length).toFixed(1);
const secs = out.map(o => o.played).sort((a, z) => a - z);
console.log(`Rush: ${games} games, ${THINK}s per drop · avg ${avg("played")}s (median ${secs[secs.length >> 1]}s), ${avg("drops")} drops, ${avg("blasts")} blasts · ended by time ${out.filter(o => o.end === "time").length}, full ${out.filter(o => o.end === "full").length}`);
check(+avg("played") >= 60 && +avg("played") <= 900, "average game lasts 1-15 minutes");
check(+avg("blasts") >= 1, "blasts happen in a normal game");
if (fails) { console.log(fails + " check(s) failed"); process.exit(1); }
console.log("All Rush checks passed");
