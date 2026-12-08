// Match Quest tests + tuning. Rule checks, then a bot plays timed levels.
// Clock model: each move costs THINK seconds + animation time (the in-game clock keeps running during animations).
// Usage: node tools/match3.js [gamesPerLevel] [thinkSeconds]
const M3 = require("../match3.js");
const games = +process.argv[2] || 60, THINK = +process.argv[3] || 2;
let fails = 0; const check = (ok, msg) => { if (!ok) { fails++; console.log("FAIL:", msg); } };
let seed = 7; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const T = (c, s) => M3.tile(c, s);
const fill = () => { const b = []; let k = 0; for (let r = 0; r < 8; r++) { b.push([]); for (let c = 0; c < 8; c++) b[r].push(T(1 + ((r * 3 + c * 2 + Math.floor(r / 2)) % 6))); } return b; };

// new boards: no ready-made matches, always a move
for (let i = 0; i < 200; i++) { const b = M3.newBoard(rng); check(!M3.hasMatch(b), "new board has no matches"); check(M3.moves(b).length > 0, "new board has a move"); }
// a plain 3-match clears 3 and refills to a full board
{ const b = fill(); for (let c = 0; c < 8; c++) b[7][c] = T(c % 2 ? 2 : 3); b[7][0] = T(1); b[7][1] = T(1); b[6][2] = T(1); b[7][2] = T(4); b[6][0] = T(5); b[6][1] = T(6);
  if (M3.canSwap(b, [6, 2], [7, 2])) { const res = M3.play(b, [6, 2], [7, 2], rng); check(res && res.steps[0].got[1] >= 3, "3-match collects 3 Embers"); check(res.board.flat().every(t => t), "board refilled"); } }
// 4 in a row makes a bomb, 5 makes a zap, an L makes a bomb
{ const b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => T(2 + ((r + c * 2) % 5))));
  for (let c = 0; c < 4; c++) b[4][c] = T(1); const s = M3.step(b, [[4, 1]], rng);
  check(s && s.created.length === 1 && s.created[0].kind === "bomb", "4 in a row makes a bomb"); }
{ const b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => T(2 + ((r + c * 2) % 5))));
  for (let c = 0; c < 5; c++) b[4][c] = T(1); const s = M3.step(b, [[4, 2]], rng);
  check(s && s.created.some(x => x.kind === "zap"), "5 in a row makes lightning"); }
{ const b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => T(2 + ((r + c * 2) % 5))));
  b[2][2] = T(1); b[3][2] = T(1); b[4][2] = T(1); b[4][3] = T(1); b[4][4] = T(1); const s = M3.step(b, null, rng);
  check(s && s.created.some(x => x.kind === "bomb" && x.r === 4 && x.c === 2), "L shape makes a bomb at the corner"); }
// a bomb in a match clears its 3x3; a zap clears its row and column; time piece gives seconds
{ const b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => T(2 + ((r + c * 2) % 5))));
  b[4][3] = T(1, "bomb"); b[4][4] = T(1); b[4][5] = T(1); const s = M3.step(b, null, rng);
  check(s && s.fired.some(f => f.kind === "bomb") && s.cleared.length >= 9, "bomb clears around it"); }
{ const b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => T(2 + ((r + c * 2) % 5))));
  b[4][3] = T(1, "zap"); b[4][4] = T(1); b[4][5] = T(1); const s = M3.step(b, null, rng);
  check(s && s.cleared.length >= 15, "lightning clears row and column"); }
{ const b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => T(2 + ((r + c * 2) % 5))));
  b[4][3] = T(1, "time"); b[4][4] = T(1); b[4][5] = T(1); const s = M3.step(b, null, rng);
  check(s && s.bonus.time === M3.BONUS.time, "time piece adds seconds"); }
// swaps that don't match are refused; cascades end; there's always a move after
{ let b = M3.newBoard(rng);
  for (let i = 0; i < 300; i++) {
    const mv = M3.moves(b); check(mv.length > 0, "always a move");
    const [a, z] = mv[Math.floor(rng() * mv.length)];
    const res = M3.play(b, a, z, rng); check(res && res.steps.length >= 1 && res.steps.length < 50, "swap resolves");
    check(!M3.hasMatch(res.board), "board settles with no matches left"); check(res.board.flat().every(t => t && t.c >= 1 && t.c <= 6), "every cell has a gem");
    const ids = new Set(res.board.flat().map(t => t.id)); check(ids.size === 64, "tile ids unique");
    b = res.board;
  }
  const mv = M3.moves(b), all = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 7; c++) all.push([[r, c], [r, c + 1]]);
  const bad = all.find(([a, z]) => !mv.some(([x, y]) => (x + "" === a + "" && y + "" === z + "")) && !M3.canSwap(b, a, z));
  if (bad) check(M3.play(b, bad[0], bad[1], rng) === null, "non-matching swap refused");
}

// ---- bot plays timed levels ----
function score(res, goals) { let v = 0; for (const s of res.steps) for (const g of goals) v += Math.min(s.got[g.c] || 0, Math.max(0, g.need - g.have)) * 3 + (s.got[g.c] || 0) * .3; return v + res.steps.length + rng() * .5; }
function playLevel(n, think) {
  const L = M3.level(n); let b = M3.newBoard(rng), time = L.time, moves = 0;
  while (time > 0) {
    let best = null, bv = -1;
    for (const [a, z] of M3.moves(b)) { const res = M3.play(b, a, z, rng); const v = score(res, L.goals); if (v > bv) { bv = v; best = res; } }
    moves++; time -= think + .45 + .35 * best.steps.length;
    for (const s of best.steps) { for (const g of L.goals) g.have += s.got[g.c] || 0; time += s.bonus.time; }
    b = best.board;
    if (L.goals.every(g => g.have >= g.need)) return { win: true, left: time, moves };
  }
  return { win: false, moves, done: L.goals.reduce((a, g) => a + Math.min(1, g.have / g.need), 0) / L.goals.length };
}
for (const lv of [1, 2, 3, 5, 8, 12]) {
  const out = Array.from({ length: games }, () => playLevel(lv, THINK)), w = out.filter(o => o.win);
  console.log(`Level ${lv}: bot wins ${Math.round(100 * w.length / games)}% at ${THINK}s/move · avg moves ${(out.reduce((a, o) => a + o.moves, 0) / games).toFixed(0)} · avg time left on wins ${w.length ? (w.reduce((a, o) => a + o.left, 0) / w.length).toFixed(0) + "s" : "-"}`);
  if (lv === 1) check(w.length / games >= 0.6, "level 1 is winnable most of the time");
}
if (fails) { console.log(fails + " check(s) failed"); process.exit(1); }
console.log("All Match Quest checks passed");
