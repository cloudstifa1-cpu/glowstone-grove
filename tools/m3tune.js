// Test bot for the match-3 levels. Plays each level many times like a quick, sensible player
// and sets the time limit so stars mean the same thing on every level:
//   1 star = finish, 2 stars = 20%+ time left, 3 stars = 40%+ time left.
// Usage: node tools/m3tune.js [runs]   -> writes m3levels.js
const E = require("../m3engine.js");
const fs = require("fs");
const RUNS = +process.argv[2] || 40;
const SEC_PER_MOVE = 2.6, SEC_PER_CASCADE = 0.45, SEEN = 4;

// goals: c = collect (break) that many, m = make (create by merging) that many
const DEFS = [
  { types: 5, goals: [{ t: "c", l: 1, n: 25 }], tight: 1.9 },
  { types: 5, goals: [{ t: "c", l: 2, n: 25 }, { t: "c", l: 3, n: 20 }], tight: 1.8 },
  { types: 5, goals: [{ t: "c", l: 1, n: 30 }, { t: "m", l: 6, n: 3 }], tight: 1.75, tb: .035 },
  { types: 5, goals: [{ t: "c", l: 3, n: 35 }, { t: "c", l: 4, n: 28 }], tight: 1.7, tb: .035 },
  { types: 5, goals: [{ t: "m", l: 6, n: 7 }, { t: "c", l: 2, n: 30 }], tight: 1.65, tb: .04 },
  { types: 5, goals: [{ t: "m", l: 6, n: 10 }], tight: 1.65, tb: .04 },
  { types: 5, goals: [{ t: "c", l: 1, n: 50 }, { t: "c", l: 5, n: 32 }], tight: 1.6, tb: .04 },
  { types: 5, goals: [{ t: "m", l: 6, n: 3 }, { t: "c", l: 6, n: 3 }], tight: 1.6, tb: .045 },
  { types: 5, goals: [{ t: "m", l: 6, n: 9 }, { t: "c", l: 4, n: 35 }], tight: 1.55, tb: .045 },
  { types: 5, goals: [{ t: "m", l: 6, n: 6 }, { t: "m", l: 7, n: 1 }, { t: "c", l: 3, n: 35 }], tight: 1.5, tb: .05, boss: true }
];

function gain(r, g) { return (g.t === "c" ? r.collected : r.made)[g.l] || 0; }
// How useful a move is for the goals still left
function value(r, goals, prog) {
  let v = 0;
  goals.forEach((g, i) => {
    const left = g.n - prog[i]; if (left <= 0) return;
    v += Math.min(gain(r, g), left) * 20;
    const need = g.t === "m" ? g.l - 1 : g.l; // making the gem one step below helps
    v += (r.made[need] || 0) * 7 + (g.t === "c" ? (r.made[g.l] || 0) * 6 : 0);
  });
  return v + r.steps.reduce((a, s) => a + s.clear.length, 0) * .3 + r.stars * 4;
}
function playLevel(def, seed) {
  const rng = E.rngFrom(seed), look = E.rngFrom(seed * 7 + 1);
  const ctx = { types: def.types, rng, tb: 0 };
  let b = E.newBoard(def.types, rng), prog = def.goals.map(() => 0), moves = 0, secs = 0;
  while (def.goals.some((g, i) => prog[i] < g.n)) {
    if (moves > 400) return null;
    if (!E.hasMove(b)) b = E.shuffle(b, rng);
    let best = null, bv = -1;
    const opts = [];
    for (let r = 0; r < E.N; r++) for (let c = 0; c < E.N; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const z = [r + dr, c + dc]; if (z[0] < E.N && z[1] < E.N && E.validSwap(b, [r, c], z)) opts.push([[r, c], z]);
    }
    // a person spots a few moves, not all of them: weigh about 4 at random
    for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(look() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    for (const [[r, c], z] of opts.slice(0, SEEN)) {
      const res = E.play(b, { types: def.types, rng: look, tb: 0 }, { swap: [[r, c], z] });
      const v = value(res, def.goals, prog) + look() * 2;
      if (v > bv) { bv = v; best = [[r, c], z]; }
    }
    const res = E.play(b, ctx, { swap: best });
    def.goals.forEach((g, i) => prog[i] += gain(res, g));
    b = res.board; moves++; secs += SEC_PER_MOVE + res.chain * SEC_PER_CASCADE;
  }
  return { moves, secs };
}

const out = DEFS.map((def, i) => {
  const times = [], mv = [];
  for (let s = 1; s <= RUNS; s++) { const r = playLevel(def, (i + 1) * 1000 + s); times.push(r ? r.secs : Infinity); if (r) mv.push(r.moves); }
  times.sort((a, b) => a - b);
  const med = times[Math.floor(times.length / 2)], fails = times.filter(t => t === Infinity).length;
  const time = Math.round(med * def.tight / 5) * 5;
  // how often a bot playing at this pace would earn each star count
  const s3 = times.filter(t => t <= time * .6).length / RUNS, s1 = times.filter(t => t <= time).length / RUNS;
  mv.sort((a, b) => a - b); console.log(`Level ${i + 1}: ~${mv[mv.length >> 1]} moves, median ${med.toFixed(0)}s -> time ${time}s | bot finish ${(s1 * 100).toFixed(0)}% | 3-star ${(s3 * 100).toFixed(0)}%${fails ? " | stuck " + fails : ""}`);
  return { types: def.types, goals: def.goals, time, tb: def.tb || 0, boss: !!def.boss };
});
fs.writeFileSync(__dirname + "/../m3levels.js", "// Made by tools/m3tune.js — do not edit by hand\nconst M3LEVELS = " + JSON.stringify(out) + ";\n");
