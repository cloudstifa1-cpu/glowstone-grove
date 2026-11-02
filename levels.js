// Glowstone Grove — Journey levels: generator, goals, stars. Runs in the game and in Node (tools/makelevels.js).
// Levels are made from a seed number, then the test bot sets each level's drop limit (see tools/makelevels.js).
(function (root) {
  const E = typeof module !== "undefined" ? require("./engine.js") : { emptyBoard, findGroups, ROWS, COLS, ROOT, GEMS };

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // Sawtooth inside every 10 levels: 4 easier, 1 hard, a breather, climb again, then a Boss Grove
  const SAW = [0.1, 0.2, 0.3, 0.4, 0.75, 0.15, 0.3, 0.45, 0.55, 1.0];

  function spawnFor(top, rnd) {
    let sum = 0; for (let k = 1; k <= top; k++) sum += top - k + 1;
    let p = rnd() * sum; for (let k = 1; k <= top; k++) { p -= top - k + 1; if (p <= 0) return k; } return 1;
  }

  // Starting gems at the bottom, with no ready-made matches
  function startBoard(rows, roots, top, rnd) {
    for (let tries = 0; tries < 200; tries++) {
      const b = E.emptyBoard();
      for (let r = E.ROWS - rows; r < E.ROWS; r++) for (let c = 0; c < E.COLS; c++) b[r][c] = 1 + Math.floor(rnd() * Math.max(2, top - 1));
      const cells = [];
      for (let r = E.ROWS - rows; r < E.ROWS; r++) for (let c = 0; c < E.COLS; c++) cells.push([r, c]);
      cells.sort(() => rnd() - .5).slice(0, roots).forEach(([r, c]) => b[r][c] = E.ROOT);
      if (!E.findGroups(b).length) return b;
    }
    return E.emptyBoard();
  }

  // The shape of level n (everything except the drop limit)
  function shape(n, seed) {
    const rnd = rng(seed);
    const p = (n - 1) % 10, tier = Math.floor((n - 1) / 10), D = Math.min(1, tier / 15);
    const h = SAW[p], boss = p === 9;
    if (n === 1) return { n, boss: false, h: 0, top: 2, goal: { t: "make", l: 2, c: 2 }, start: (() => { const b = E.emptyBoard(); b[6] = [1, 0, 1, 2, 0, 1]; return b; })(), rise: 0, rpr: 0 };
    if (n === 2) return { n, boss: false, h: 0, top: 2, goal: { t: "make", l: 3, c: 1 }, start: (() => { const b = E.emptyBoard(); b[6] = [2, 1, 2, 1, 0, 2]; return b; })(), rise: 0, rpr: 0 };
    if (n === 3) return { n, boss: false, h: 0, top: 3, goal: { t: "roots", c: 3 }, start: (() => { const b = E.emptyBoard(); b[6] = [9, 1, 2, 9, 3, 9]; b[5] = [1, 0, 0, 2, 0, 3]; return b; })(), rise: 0, rpr: 0 };
    const top = Math.min(5, 3 + (n > 6) + (n > 25));  // more than 5 gem types makes matches too rare
    const roll = rnd();
    let goal, roots = 0;
    if (roll < 0.5) {
      const l = Math.max(3, Math.min(6, top + 1 + (h > 0.5 ? 1 : 0)));
      goal = { t: "make", l, c: 1 + Math.floor(rnd() * 2) + (boss ? 1 : 0) };
      roots = n > 10 ? Math.floor(rnd() * 3) : 0;
    } else if (roll < 0.75) {
      goal = { t: "score", c: Math.round(1200 * (1 + D * 1.2) * (1 + h * .8) / 100) * 100 };
      roots = n > 10 ? Math.floor(rnd() * 3) : 0;
    } else {
      roots = Math.min(8, 3 + Math.floor(h * 3 + D * 3));
      goal = { t: "roots", c: roots };
    }
    const rows = Math.min(3, 1 + Math.floor(rnd() * 2) + (D > .5 ? 1 : 0) + (goal.t === "roots" && roots > 6 ? 1 : 0));
    const rise = n >= 12 && (h >= 0.45 || boss) ? 12 - Math.round(D * 4) : 0;
    return { n, boss, h, top, goal, start: startBoard(rows, roots, top, rnd), rise, rpr: rise ? 1 + (D > .5 ? 1 : 0) : 0 };
  }

  // How much a turn moved the goal forward
  function progress(goal, res) {
    if (goal.t === "make") return res.steps.reduce((s, st) => s + st.merges.filter(m => m.level === goal.l).length, 0);
    if (goal.t === "roots") return res.steps.reduce((s, st) => s + st.roots.length, 0);
    if (goal.t === "boss") return res.steps.reduce((s, st) => s + (st.boss ? st.boss.length : 0), 0);
    return res.score;
  }
  function stars(left, drops) { const f = left / drops; return f >= 0.3 ? 3 : f >= 0.12 ? 2 : 1; }
  function goalText(goal) {
    if (goal.t === "make") return `Make ${goal.c} ${E.GEMS[goal.l].name} gem${goal.c > 1 ? "s" : ""}`;
    if (goal.t === "roots") return `Break ${goal.c} ${goal.crit || "Rootstones"}`;
    if (goal.t === "boss") return `Defeat ${goal.name}`;
    return `Score ${goal.c.toLocaleString()} points`;
  }

  const API = { rng, SAW, shape, spawnFor, progress, stars, goalText };
  if (typeof module !== "undefined") module.exports = API; else root.LV = API;
})(this);
