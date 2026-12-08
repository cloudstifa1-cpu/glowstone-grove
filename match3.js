// Glowstone Grove — Match Quest engine (Montezuma-style swap match-3). Pure logic, no screen code, so tests can run it.
// A tile is { id, c, s }  c: gem color 1..7 (7 = Star), or 8 = Star Heart treasure (never matches; bring it to the bottom row)
// s: special: "bomb" (3x3), "zap" (row + column), "time" (+seconds), "x2" (double score for a while)
const M3 = (() => {
  const ROWS = 9, COLS = 7, HEART = 8;
  const cfg = { colors: 6, heart: 0 }; // set per level with config()
  let nextId = 1;
  const rnd = (rng, n) => Math.floor(rng() * n);
  const tile = (c, s) => ({ id: nextId++, c, s: s || null });
  const inside = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
  const matchable = t => t && t.c !== HEART;
  function config(o) { Object.assign(cfg, o); }

  // How often bonus pieces fall in with new gems
  const DROP = { time: 0.025, x2: 0.008 };
  const BONUS = { time: 5, x2: 10 };

  // ---- matching ----
  function runs(b) {
    const out = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS;) {
      const t = b[r][c]; let e = c + 1;
      while (matchable(t) && e < COLS && b[r][e] && b[r][e].c === t.c) e++;
      if (matchable(t) && e - c >= 3) out.push({ dir: "h", cells: Array.from({ length: e - c }, (_, i) => [r, c + i]), c: t.c });
      c = e;
    }
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS;) {
      const t = b[r][c]; let e = r + 1;
      while (matchable(t) && e < ROWS && b[e][c] && b[e][c].c === t.c) e++;
      if (matchable(t) && e - r >= 3) out.push({ dir: "v", cells: Array.from({ length: e - r }, (_, i) => [r + i, c]), c: t.c });
      r = e;
    }
    return out;
  }
  const hasMatch = b => runs(b).length > 0;

  function swapped(b, a, z) { const n = b.map(r => r.slice()); const t = n[a[0]][a[1]]; n[a[0]][a[1]] = n[z[0]][z[1]]; n[z[0]][z[1]] = t; return n; }
  const adjacent = (a, z) => Math.abs(a[0] - z[0]) + Math.abs(a[1] - z[1]) === 1;
  function canSwap(b, a, z) { return adjacent(a, z) && inside(z[0], z[1]) && inside(a[0], a[1]) && hasMatch(swapped(b, a, z)); }
  function moves(b) {
    const out = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const z = [r + dr, c + dc]; if (inside(z[0], z[1]) && canSwap(b, [r, c], z)) out.push([[r, c], z]);
    }
    return out;
  }
  const hearts = b => b.flat().filter(t => t && t.c === HEART).length;

  // ---- new board: no matches, at least one move ----
  function newBoard(rng = Math.random) {
    for (;;) {
      const b = [];
      for (let r = 0; r < ROWS; r++) { b.push([]); for (let c = 0; c < COLS; c++) {
        let col; do { col = 1 + rnd(rng, cfg.colors); } while ((c >= 2 && b[r][c - 1].c === col && b[r][c - 2].c === col) || (r >= 2 && b[r - 1][c].c === col && b[r - 2][c].c === col));
        b[r].push(tile(col));
      } }
      if (cfg.heart) b[4][rnd(rng, COLS)] = tile(HEART); // first treasure starts halfway down
      if (!hasMatch(b) && moves(b).length) return b;
    }
  }
  function shuffle(b, rng = Math.random) {
    const all = b.flat();
    for (let tries = 0; tries < 200; tries++) {
      for (let i = all.length - 1; i > 0; i--) { const j = rnd(rng, i + 1); [all[i], all[j]] = [all[j], all[i]]; }
      const n = []; for (let r = 0; r < ROWS; r++) n.push(all.slice(r * COLS, r * COLS + COLS));
      if (!hasMatch(n) && moves(n).length) return n;
    }
    return newBoard(rng);
  }

  // fall + refill; returns the new tiles and where they start above the board
  function settle(n, rng) {
    const fresh = []; let heartsNow = hearts(n);
    for (let c = 0; c < COLS; c++) {
      let w = ROWS - 1;
      for (let r = ROWS - 1; r >= 0; r--) if (n[r][c]) { const t = n[r][c]; n[r][c] = null; n[w][c] = t; w--; }
      for (let r = w, k = 1; r >= 0; r--, k++) {
        let t;
        if (cfg.heart && heartsNow === 0 && rng() < cfg.heart) { t = tile(HEART); heartsNow++; }
        else { const x = rng(), s = x < DROP.time ? "time" : x < DROP.time + DROP.x2 ? "x2" : null; t = tile(1 + rnd(rng, cfg.colors), s); }
        n[r][c] = t; fresh.push({ id: t.id, r, c, from: -k });
      }
    }
    return fresh;
  }

  // ---- one clear step: match, make specials, set off specials, fall, refill ----
  // swapAt: the cells the player swapped (a new bomb/zap appears where they moved)
  function step(b, swapAt, rng = Math.random) {
    const rs = runs(b); if (!rs.length) return null;
    const key = (r, c) => r * COLS + c, clear = new Map(), made = [], onCell = {};
    for (const run of rs) for (const [r, c] of run.cells) { clear.set(key(r, c), [r, c]); (onCell[key(r, c)] = onCell[key(r, c)] || []).push(run); }
    // specials made by this match: 5+ in a line -> zap, 4 in a line or an L/T shape -> bomb
    const used = new Set();
    for (const run of rs) {
      const cross = run.cells.find(([r, c]) => onCell[key(r, c)].length > 1);
      const kind = run.cells.length >= 5 ? "zap" : run.cells.length === 4 || cross ? "bomb" : null;
      if (!kind) continue;
      let at = (swapAt || []).find(p => run.cells.some(([r, c]) => r === p[0] && c === p[1]));
      if (cross) at = cross;
      if (!at) at = run.cells[Math.floor(run.cells.length / 2)];
      if (used.has(key(at[0], at[1]))) continue;
      used.add(key(at[0], at[1])); made.push({ r: at[0], c: at[1], kind, color: run.c });
    }
    // specials caught in the clear go off (and can set each other off); treasure hearts are never destroyed
    const fired = [], queue = [...clear.values()].filter(([r, c]) => b[r][c].s === "bomb" || b[r][c].s === "zap"), seen = new Set();
    while (queue.length) {
      const [r, c] = queue.pop(), t = b[r][c]; if (seen.has(t.id)) continue; seen.add(t.id);
      const hit = [];
      if (t.s === "bomb") for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inside(r + dr, c + dc)) hit.push([r + dr, c + dc]);
      if (t.s === "zap") { for (let i = 0; i < COLS; i++) hit.push([r, i]); for (let i = 0; i < ROWS; i++) hit.push([i, c]); }
      fired.push({ r, c, kind: t.s });
      for (const [hr, hc] of hit) { const h = b[hr][hc]; if (h.c === HEART || clear.has(key(hr, hc))) continue; clear.set(key(hr, hc), [hr, hc]); if (h.s === "bomb" || h.s === "zap") queue.push([hr, hc]); }
    }
    // the cell where a new special is made keeps a (new) tile instead of clearing
    const n = b.map(r => r.slice()), got = {}, bonus = { time: 0, x2: 0 };
    for (const [r, c] of clear.values()) {
      const t = b[r][c]; got[t.c] = (got[t.c] || 0) + 1;
      if (t.s === "time") bonus.time += BONUS.time; if (t.s === "x2") bonus.x2 += BONUS.x2;
      n[r][c] = null;
    }
    const created = made.map(m => { const t = tile(m.color, m.kind); n[m.r][m.c] = t; return { r: m.r, c: m.c, id: t.id, kind: m.kind }; });
    const cleared = [...clear.values()].filter(([r, c]) => !made.some(m => m.r === r && m.c === c));
    const fresh = settle(n, rng);
    return { board: n, runs: rs, cleared, created, fired, got, bonus, fresh, count: cleared.length };
  }
  // A Star Heart on the bottom row is collected
  function collect(b, rng = Math.random) {
    const at = []; for (let c = 0; c < COLS; c++) if (b[ROWS - 1][c] && b[ROWS - 1][c].c === HEART) at.push([ROWS - 1, c]);
    if (!at.length) return null;
    const n = b.map(r => r.slice()); for (const [r, c] of at) n[r][c] = null;
    const fresh = settle(n, rng);
    return { board: n, runs: [], cleared: at, created: [], fired: [], got: { [HEART]: at.length }, bonus: { time: 0, x2: 0 }, fresh, count: 0, hearts: at.length };
  }

  // Player swap: returns all steps (cascades) or null if the swap doesn't match
  function play(b, a, z, rng = Math.random) {
    if (!canSwap(b, a, z)) return null;
    let cur = swapped(b, a, z); const steps = [];
    for (let i = 0; i < 60; i++) { const s = step(cur, i === 0 ? [a, z] : null, rng) || collect(cur, rng); if (!s) break; steps.push(s); cur = s.board; }
    let shuffled = false; if (!moves(cur).length) { cur = shuffle(cur, rng); shuffled = true; }
    return { board: cur, steps, shuffled, afterSwap: swapped(b, a, z) };
  }

  // Levels: goals are counts of certain gem colors; Stars join at level 4, Star Heart treasure at level 5
  function level(n) {
    const colors = n >= 4 ? 7 : 6;
    const sets = n >= 4 ? [[7, 1, 3], [2, 4, 7], [1, 3, 5, 7], [3, 5, 6, 7], [1, 2, 3, 4, 7]] : [[1, 3, 5], [2, 4, 6], [1, 2, 3, 4]];
    const pick = sets[(n - 1) % sets.length];
    const amount = n >= 4 ? 12 + Math.min(n - 4, 12) * 2 - (pick.length > 3 ? 3 : 0) : 20 + (n - 1) * 3;
    const heartGoal = n >= 5 && n % 2 === 1, amt = heartGoal ? Math.round(amount * .6) : amount;
    const goals = pick.map(c => ({ c, need: amt + (c % 2), have: 0 }));
    if (heartGoal) goals.push({ c: HEART, need: Math.min(3, 1 + Math.floor((n - 5) / 6)), have: 0 });
    return { n, time: 90, colors, heart: heartGoal ? 0.08 : 0, goals };
  }
  // Totems you upgrade between levels with Quest points
  const TOTEMS = {
    clock: { name: "Clock Totem", icon: "⏱", info: lv => `+${lv * 10}s at the start of each level`, max: 3 },
    fire: { name: "Fire Totem", icon: "💣", info: lv => lv ? `A bomb lands every ${30 - lv * 6}s` : "Drops bombs onto the board", max: 3 },
    star: { name: "Star Totem", icon: "⭐", info: lv => `Combos can reach ×${5 + lv}`, max: 3 }
  };
  const totemCost = lv => [400, 900, 1600][lv] || 0;

  return { ROWS, COLS, HEART, config, BONUS, DROP, runs, hasMatch, canSwap, moves, newBoard, shuffle, step, collect, play, level, TOTEMS, totemCost, adjacent, tile, hearts };
})();
if (typeof module !== "undefined") module.exports = M3;
