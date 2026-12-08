// Glowstone Grove — Match Quest engine (Montezuma-style swap match-3). Pure logic, no screen code, so tests can run it.
// A tile is { id, c: color 1..6, s: special }  specials: "bomb" (3x3), "zap" (row + column), "time" (+seconds), "x2" (double score for a while)
const M3 = (() => {
  const N = 8, COLORS = 6;
  let nextId = 1;
  const rnd = (rng, n) => Math.floor(rng() * n);
  const tile = (c, s) => ({ id: nextId++, c, s: s || null });
  const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

  // How often bonus pieces fall in with new gems
  const DROP = { time: 0.025, x2: 0.008 };
  const BONUS = { time: 5, x2: 10, zapMatch: 5, bombMatch: 4 };

  // ---- matching ----
  function runs(b) {
    const out = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N;) {
      const t = b[r][c]; let e = c + 1;
      while (t && e < N && b[r][e] && b[r][e].c === t.c) e++;
      if (t && e - c >= 3) out.push({ dir: "h", cells: Array.from({ length: e - c }, (_, i) => [r, c + i]), c: t.c });
      c = e;
    }
    for (let c = 0; c < N; c++) for (let r = 0; r < N;) {
      const t = b[r][c]; let e = r + 1;
      while (t && e < N && b[e][c] && b[e][c].c === t.c) e++;
      if (t && e - r >= 3) out.push({ dir: "v", cells: Array.from({ length: e - r }, (_, i) => [r + i, c]), c: t.c });
      r = e;
    }
    return out;
  }
  const hasMatch = b => runs(b).length > 0;

  function swapped(b, a, z) { const n = b.map(r => r.slice()); const t = n[a[0]][a[1]]; n[a[0]][a[1]] = n[z[0]][z[1]]; n[z[0]][z[1]] = t; return n; }
  const adjacent = (a, z) => Math.abs(a[0] - z[0]) + Math.abs(a[1] - z[1]) === 1;
  function canSwap(b, a, z) { return adjacent(a, z) && hasMatch(swapped(b, a, z)); }
  function moves(b) {
    const out = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const z = [r + dr, c + dc]; if (inside(z[0], z[1]) && canSwap(b, [r, c], z)) out.push([[r, c], z]);
    }
    return out;
  }

  // ---- new board: no matches, at least one move ----
  function newBoard(rng = Math.random) {
    for (;;) {
      const b = [];
      for (let r = 0; r < N; r++) { b.push([]); for (let c = 0; c < N; c++) {
        let col; do { col = 1 + rnd(rng, COLORS); } while ((c >= 2 && b[r][c - 1].c === col && b[r][c - 2].c === col) || (r >= 2 && b[r - 1][c].c === col && b[r - 2][c].c === col));
        b[r].push(tile(col));
      } }
      if (moves(b).length) return b;
    }
  }
  function shuffle(b, rng = Math.random) {
    const all = b.flat();
    for (let tries = 0; tries < 200; tries++) {
      for (let i = all.length - 1; i > 0; i--) { const j = rnd(rng, i + 1); [all[i], all[j]] = [all[j], all[i]]; }
      const n = []; for (let r = 0; r < N; r++) n.push(all.slice(r * N, r * N + N));
      if (!hasMatch(n) && moves(n).length) return n;
    }
    return newBoard(rng);
  }

  // ---- one clear step: match, make specials, set off specials, fall, refill ----
  // swapAt: the cells the player swapped (a new bomb/zap appears where they moved)
  function step(b, swapAt, rng = Math.random) {
    const rs = runs(b); if (!rs.length) return null;
    const key = (r, c) => r * N + c, clear = new Map(), made = [], onCell = {};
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
    // specials caught in the clear go off (and can set each other off)
    const fired = [], queue = [...clear.values()].filter(([r, c]) => b[r][c].s === "bomb" || b[r][c].s === "zap"), seen = new Set();
    while (queue.length) {
      const [r, c] = queue.pop(), t = b[r][c]; if (seen.has(t.id)) continue; seen.add(t.id);
      const hit = [];
      if (t.s === "bomb") for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inside(r + dr, c + dc)) hit.push([r + dr, c + dc]);
      if (t.s === "zap") for (let i = 0; i < N; i++) { hit.push([r, i]); hit.push([i, c]); }
      fired.push({ r, c, kind: t.s });
      for (const [hr, hc] of hit) { if (!clear.has(key(hr, hc))) { clear.set(key(hr, hc), [hr, hc]); const h = b[hr][hc]; if (h.s === "bomb" || h.s === "zap") queue.push([hr, hc]); } }
    }
    // the cell where a new special is made keeps a (new) tile instead of clearing
    const n = b.map(r => r.slice()), got = {}, bonus = { time: 0, x2: 0 };
    for (const [r, c] of clear.values()) {
      const t = b[r][c]; got[t.c] = (got[t.c] || 0) + 1;
      if (t.s === "time") bonus.time += BONUS.time; if (t.s === "x2") bonus.x2 += BONUS.x2;
      n[r][c] = null;
    }
    const created = made.map(m => { const t = tile(m.color, m.kind); n[m.r][m.c] = t; return { r: m.r, c: m.c, id: t.id, kind: m.kind }; });
    // fall + refill
    const cleared = [...clear.values()].filter(([r, c]) => !made.some(m => m.r === r && m.c === c));
    const fresh = [];
    for (let c = 0; c < N; c++) {
      let w = N - 1;
      for (let r = N - 1; r >= 0; r--) if (n[r][c]) { const t = n[r][c]; n[r][c] = null; n[w][c] = t; w--; }
      for (let r = w, k = 1; r >= 0; r--, k++) {
        const x = rng(), s = x < DROP.time ? "time" : x < DROP.time + DROP.x2 ? "x2" : null;
        const t = tile(1 + rnd(rng, COLORS), s); n[r][c] = t; fresh.push({ id: t.id, r, c, from: -k });
      }
    }
    return { board: n, runs: rs, cleared, created, fired, got, bonus, fresh, count: cleared.length };
  }

  // Player swap: returns all steps (cascades) or null if the swap doesn't match
  function play(b, a, z, rng = Math.random) {
    if (!canSwap(b, a, z)) return null;
    let cur = swapped(b, a, z); const steps = [];
    for (let i = 0; i < 50; i++) { const s = step(cur, i === 0 ? [a, z] : null, rng); if (!s) break; steps.push(s); cur = s.board; }
    let shuffled = false; if (!moves(cur).length) { cur = shuffle(cur, rng); shuffled = true; }
    return { board: cur, steps, shuffled, afterSwap: swapped(b, a, z) };
  }

  // Levels: goals are counts of certain colors; later levels want more, of more colors
  function level(n) {
    const colors = [[1, 3, 5], [2, 4, 6], [1, 2, 3, 4], [3, 5, 6, 2], [1, 2, 3, 4, 5]][(n - 1) % 5];
    const amount = 24 + Math.min(n - 1, 15) * 5;
    return { n, time: 90, goals: colors.map(c => ({ c, need: amount + (c % 2) * 2, have: 0 })) };
  }
  // Totems you upgrade between levels with Quest points
  const TOTEMS = {
    clock: { name: "Clock Totem", icon: "⏱", info: lv => `+${lv * 10}s at the start of each level`, max: 3 },
    fire: { name: "Fire Totem", icon: "💣", info: lv => lv ? `A bomb lands every ${30 - lv * 6}s` : "Drops bombs onto the board", max: 3 },
    star: { name: "Star Totem", icon: "⭐", info: lv => `Combos can reach ×${5 + lv}`, max: 3 }
  };
  const totemCost = lv => [400, 900, 1600][lv] || 0;

  return { N, COLORS, BONUS, DROP, runs, hasMatch, canSwap, moves, newBoard, shuffle, step, play, level, TOTEMS, totemCost, adjacent, tile };
})();
if (typeof module !== "undefined") module.exports = M3;
