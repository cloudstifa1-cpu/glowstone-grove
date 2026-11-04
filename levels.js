// Glowstone Grove — Journey levels: generator, goals, stars. Runs in the game and in Node (tools/makelevels.js).
// Levels are made from a seed number, then the test bot sets each level's drop limit (see tools/makelevels.js).
(function (root) {
  const E = typeof module !== "undefined" ? require("./engine.js") : { emptyBoard, findGroups, ROWS, COLS, ROOT, GEMS, POWER };

  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // Sawtooth inside every 10 levels: 4 easier, 1 hard, a breather, climb again, then a Boss Grove
  const SAW = [0.1, 0.2, 0.3, 0.4, 0.75, 0.15, 0.3, 0.45, 0.55, 1.0];

  function spawnFor(top, rnd) {
    let sum = 0; for (let k = 1; k <= top; k++) sum += top - k + 1;
    let p = rnd() * sum; for (let k = 1; k <= top; k++) { p -= top - k + 1; if (p <= 0) return k; } return 1;
  }

  // Starting gems at the bottom, with no ready-made matches
  function startBoard(rows, roots, top, rnd, crit) {
    for (let tries = 0; tries < 200; tries++) {
      const b = E.emptyBoard();
      for (let r = E.ROWS - rows; r < E.ROWS; r++) for (let c = 0; c < E.COLS; c++) b[r][c] = 1 + Math.floor(rnd() * Math.max(2, top - 1));
      const cells = [];
      for (let r = E.ROWS - rows; r < E.ROWS; r++) for (let c = 0; c < E.COLS; c++) cells.push([r, c]);
      cells.sort(() => rnd() - .5).slice(0, roots).forEach(([r, c]) => b[r][c] = crit || E.ROOT);
      if (!E.findGroups(b).length) return b;
    }
    return E.emptyBoard();
  }

  // ---- Difficulty scaling ----
  // D = slow overall climb (never stops, flattens out). h = sawtooth inside each 10 levels.
  // B = this level's "difficulty budget", spent on a bigger goal and on twists.
  const curve = n => 1 - Math.exp(-n / 110);
  const budget = n => { const h = SAW[(n - 1) % 10]; return Math.min(1.1, 0.12 + 0.55 * curve(n) + 0.45 * h); };
  // Goal rotation: the order shifts every 10 levels and two levels in a row never share a goal type
  const PLAN = ["make", "roots", "score", "chain", "make", "multi", "roots", "make", "score", "multi"];
  const unlocked = (t, n) => t === "chain" ? n >= 8 : t === "multi" ? n >= 16 : true;
  const SEQ = [];
  function goalType(n) {
    if (n <= 3) return ["make", "make", "roots"][n - 1];
    if (SEQ[n]) return SEQ[n];
    const prev = goalType(n - 1), p = (n - 1) % 10, tier = Math.floor((n - 1) / 10), easy = SAW[p] <= 0.2;
    let t = null;
    if (p === 9 && n >= 16) t = "multi";                                   // Challenge levels: two goals at once
    for (let k = 0; !t && k < 10; k++) {
      const c = PLAN[(p + tier * 3 + k) % 10];
      if (c !== prev && unlocked(c, n) && !(easy && c === "multi") && !(p === 8 && c === "multi")) t = c;
    }
    return (SEQ[n] = t);
  }
  // Twists: extra rules that make a level feel different. More of them as the budget grows.
  const TWISTS = ["crowd", "rise", "swarm", "hungry", "colors"];
  const TWIST_NAMES = { crowd: "Crowded start", rise: "Rising rows", swarm: "Creature swarm", hungry: "Hungry creatures", colors: "Extra gem colors" };
  function twistsFor(n, B, top) {
    if (n < 6) return [];
    const p = (n - 1) % 10, k = p === 0 ? 0 : n < 12 ? 1 : B < 0.4 ? 1 : B < 0.8 ? 2 : 3;
    const pool = TWISTS.filter(t => !(t === "colors" && top >= 5) && !(t === "rise" && n < 12));
    const out = [];
    for (let i = 0; out.length < k && i < pool.length; i++) out.push(pool[(n * 2 + i) % pool.length]);
    return out;
  }
  const clamp = (v, a, z) => Math.max(a, Math.min(z, v));
  // One goal sized by budget b (0..1). top = how many gem types drop.
  function makeGoal(t, b, top, D, h, rnd) {
    if (t === "make") {
      const opts = [[top, 2], [top + 1, 1], [top, 3], [top + 1, 2], [top + 2, 1], [top + 1, 3]];
      const [l, c] = opts[clamp(Math.floor(b * opts.length + (rnd() - .5) * 1.5), 0, opts.length - 1)];
      return { t, l: Math.min(7, l), c: l > 7 ? 1 : c };
    }
    if (t === "roots") return { t, c: clamp(3 + Math.round(b * 5), 3, 8) };
    if (t === "chain") { const l = 2 + (b > 0.5) + (b > 0.9); return { t, l, c: l === 2 ? 2 + Math.round(b * 2) : l === 3 ? 1 + (b > 0.75) : 1 }; }
    return { t: "score", c: Math.round(1000 * (1 + D * 1.5) * (1 + b * .9) / 100) * 100 };
  }

  // The shape of level n (everything except the drop limit)
  function shape(n, seed, soft) {
    const rnd = rng(seed);
    const p = (n - 1) % 10, tier = Math.floor((n - 1) / 10), D = curve(n);
    const h = SAW[p], boss = p === 9, B = budget(n) * (1 - (soft || 0)), crit = 20 + Math.min(9, Math.floor((n - 1) / 30));
    if (n === 1) return { n, boss: false, h: 0, top: 2, goal: { t: "make", l: 2, c: 2 }, start: (() => { const b = E.emptyBoard(); b[6] = [1, 0, 1, 2, 0, 1]; return b; })(), rise: 0, rpr: 0, tw: [] };
    if (n === 2) return { n, boss: false, h: 0, top: 2, goal: { t: "make", l: 3, c: 1 }, start: (() => { const b = E.emptyBoard(); b[6] = [2, 1, 2, 1, 0, 2]; return b; })(), rise: 0, rpr: 0, tw: [] };
    if (n === 3) return { n, boss: false, h: 0, top: 3, goal: { t: "roots", c: 3 }, start: (() => { const b = E.emptyBoard(); b[6] = [9, 1, 2, 9, 3, 9]; b[5] = [1, 0, 0, 2, 0, 3]; return b; })(), rise: 0, rpr: 0, tw: [] };
    let top = Math.min(5, 3 + (n > 6) + (n > 25));  // more than 5 gem types makes matches too rare
    const tw = twistsFor(n, B, top);
    if (tw.includes("colors")) top++;
    const t = goalType(n);
    let goal, goal2 = null;
    if (t === "multi") {
      const pairs = [["make", "roots"], ["make", "chain"], ["roots", "score"], ["chain", "roots"], ["make", "score"]];
      const [a, z] = pairs[(n + tier) % pairs.length];
      goal = makeGoal(a, B * 0.6, top, D, h, rnd); goal2 = makeGoal(z, B * 0.6, top, D, h, rnd);
    } else goal = makeGoal(t, B, top, D, h, rnd);
    // creatures on the starting board
    const needRoots = [goal, goal2].reduce((s, g) => s + (g && g.t === "roots" ? g.c : 0), 0);
    const rise = tw.includes("rise") ? Math.round(13 - 5 * Math.min(1, B)) : 0, rpr = rise ? 1 + (B > 0.6) : 0;
    let crits = needRoots ? (rise ? Math.max(2, needRoots - rpr * 2) : needRoots) : 1 + Math.floor(rnd() * 2);
    if (tw.includes("swarm")) crits += 2 + (B > 0.7);
    crits = Math.min(10, crits);
    const rows = Math.min(3, tw.includes("crowd") ? 3 : 1 + Math.floor(rnd() * 2) + (crits > 6));
    const base = E.POWER[crit - 20] === "stone" ? 8 : 5, every = tw.includes("hungry") ? base - 2 : base;
    const L = { n, boss, h, top, goal, start: startBoard(rows, crits, top, rnd, crit), rise, rpr, every, tw };
    if (goal2) L.goal2 = goal2;
    return L;
  }

  // How much a turn moved the goal forward
  function progress(goal, res) {
    if (goal.t === "make") return res.steps.reduce((s, st) => s + st.merges.filter(m => m.level === goal.l).length, 0);
    if (goal.t === "roots") return res.steps.reduce((s, st) => s + st.roots.length, 0);
    if (goal.t === "boss") return res.steps.reduce((s, st) => s + (st.boss ? st.boss.length : 0), 0);
    if (goal.t === "chain") return res.steps.length >= goal.l ? 1 : 0;
    return res.score;
  }
  // Progress for both goals of a level, and whether the level is won
  const gains = (L, res) => [progress(L.goal, res), L.goal2 ? progress(L.goal2, res) : 0];
  const won = (L, p1, p2) => p1 >= L.goal.c && (!L.goal2 || p2 >= L.goal2.c);
  function stars(left, drops) { const f = left / drops; return f >= 0.3 ? 3 : f >= 0.12 ? 2 : 1; }
  function goalText(goal) {
    if (goal.t === "make") return `Make ${goal.c} ${E.GEMS[goal.l].name} gem${goal.c > 1 ? "s" : ""}`;
    if (goal.t === "roots") return `Break ${goal.c} ${goal.crit || "Rootstones"}`;
    if (goal.t === "boss") return `Defeat ${goal.name}`;
    if (goal.t === "chain") return goal.c > 1 ? `Make ${goal.c} chains of ×${goal.l}` : `Make a chain of ×${goal.l}`;
    return `Score ${goal.c.toLocaleString()} points`;
  }

  const API = { rng, SAW, shape, gains, won, budget, curve, TWIST_NAMES, spawnFor, progress, stars, goalText };
  if (typeof module !== "undefined") module.exports = API; else root.LV = API;
})(this);
