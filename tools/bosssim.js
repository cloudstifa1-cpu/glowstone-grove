// Tunes boss-level drop limits. A sensible bot plays each boss type many times
// (creatures act every 3 drops). Usage: node tools/bosssim.js
const E = require("../engine.js"), LV = require("../levels.js");
function bossStart(t, rnd) {
  for (;;) {
    const b = E.emptyBoard(); b[6] = Array(6).fill(E.BOSS2 + t);
    for (let r = 4; r <= 5; r++) for (let c = 0; c < 6; c++) b[r][c] = 1 + Math.floor(rnd() * 3);
    if (!E.findGroups(b).length) return b;
  }
}
function run(t, seed, every) {
  const rnd = LV.rng(seed); let b = bossStart(t, rnd), killed = 0, drops = 0, next = [LV.spawnFor(4, rnd), LV.spawnFor(4, rnd)];
  while (killed < 6) {
    if (drops > 250) return Infinity;
    let best = null, bv = -1;
    for (let c = 0; c < 6; c++) {
      const r = E.play(b, c, next[0]); if (!r) continue;
      const hits = r.steps.reduce((s, st) => s + st.hurt.length + st.boss.length * 1.5, 0);
      const v = hits * 20 + r.steps.reduce((s, st) => s + st.merges.length, 0) * 3 - (r.over ? 999 : 0) - E.landingRow(b, c) * -0.3 + rnd() * 2;
      if (v > bv) { bv = v; best = r; }
    }
    if (!best || best.over) return Infinity;
    killed += best.steps.reduce((s, st) => s + st.boss.length, 0); b = best.board; drops++;
    next = [next[1], LV.spawnFor(4, rnd)];
    if (drops % every === 0) { const ct = E.creatureTurn(b, rnd); if (ct) { b = ct.board; killed += ct.steps.reduce((s, st) => s + st.boss.length, 0); } }
  }
  return drops;
}
const out = [];
for (let t = 0; t < 10; t++) {
  const d = []; for (let s = 1; s <= 120; s++) d.push(run(t, t * 1000 + s, E.POWER[t] === "stone" ? 7 : 3));
  d.sort((a, b) => a - b);
  const med = d[60], fail = d.filter(x => x === Infinity).length, drops = Math.ceil(med * 1.6 / 5) * 5;
  console.log(`type ${t} (${E.POWER[t]}): median ${med} drops, stuck ${fail}/120 -> limit ${drops}, bot wins ${(d.filter(x => x <= drops).length / 1.2).toFixed(0)}%`);
  out.push(drops);
}
console.log("BOSS_DROPS =", JSON.stringify(out));
