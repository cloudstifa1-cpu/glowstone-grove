// Glowstone Grove (match-3 test) — puzzle rules only, no drawing. Runs in Node too, for the test bot.
// Swap two gems. 3+ in a row break and leave ONE gem of the next level where they broke.
// Match 4 (or an L/T shape) leaves that next gem as a BOMB (3x3 blast when it breaks).
// Match 5 leaves a STAR HEART: swap it with any gem to clear every gem of that kind.
// Time bombs count down; break one for +5 seconds, let it run out and lose 5 seconds.
const N = 8, STAR = 0;
const GEMS = [{ name: "Star Heart", color: "#FF5FC8" },
  { name: "Ember", color: "#FF8A1F" }, { name: "Sap", color: "#4CFF7A" }, { name: "Tide", color: "#2FD8FF" },
  { name: "Dusk", color: "#A35CFF" }, { name: "Bloom", color: "#FF5FC8" }, { name: "Sun", color: "#FFD000" },
  { name: "Moon", color: "#EEF3FF" }];
const SPAWN_W = [26, 24, 20, 16, 14];

function rngFrom(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const K = (r, c) => r * N + c, RC = k => [Math.floor(k / N), k % N];
function clone(b) { return b.map(row => row.map(g => g && Object.assign({}, g))); }

function spawnGem(types, rng, tb) {
  let tot = 0; for (let i = 0; i < types; i++) tot += SPAWN_W[i];
  let x = rng() * tot, l = types;
  for (let i = 0; i < types; i++) { x -= SPAWN_W[i]; if (x < 0) { l = i + 1; break; } }
  const g = { l }; if (tb && rng() < tb) g.t = 15;
  return g;
}

function newBoard(types, rng) {
  for (let tries = 0; tries < 50; tries++) {
    const b = [];
    for (let r = 0; r < N; r++) {
      b.push([]);
      for (let c = 0; c < N; c++) {
        let g;
        do g = spawnGem(types, rng, 0);
        while ((c >= 2 && b[r][c - 1].l === g.l && b[r][c - 2].l === g.l) || (r >= 2 && b[r - 1][c].l === g.l && b[r - 2][c].l === g.l));
        b[r].push(g);
      }
    }
    if (hasMove(b)) return b;
  }
}

// Groups of matching gems (runs of 3+ in a row or column; touching runs of the same gem join)
function findGroups(b) {
  const info = new Map();
  const rec = k => info.get(k) || (info.set(k, { h: 0, v: 0 }), info.get(k));
  for (let r = 0; r < N; r++) for (let c = 0; c < N;) {
    const g = b[r][c]; if (!g || g.l < 1) { c++; continue; }
    let e = c + 1; while (e < N && b[r][e] && b[r][e].l === g.l) e++;
    if (e - c >= 3) for (let x = c; x < e; x++) rec(K(r, x)).h = e - c;
    c = e;
  }
  for (let c = 0; c < N; c++) for (let r = 0; r < N;) {
    const g = b[r][c]; if (!g || g.l < 1) { r++; continue; }
    let e = r + 1; while (e < N && b[e][c] && b[e][c].l === g.l) e++;
    if (e - r >= 3) for (let y = r; y < e; y++) rec(K(y, c)).v = e - r;
    r = e;
  }
  const seen = new Set(), groups = [];
  for (const k0 of info.keys()) {
    if (seen.has(k0)) continue;
    const [r0, c0] = RC(k0), l = b[r0][c0].l, cells = [], q = [k0];
    seen.add(k0);
    let run = 0, hh = false, vv = false;
    while (q.length) {
      const k = q.pop(), [r, c] = RC(k), it = info.get(k);
      cells.push(k); run = Math.max(run, it.h, it.v); if (it.h) hh = true; if (it.v) vv = true;
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr, nc = c + dc, nk = K(nr, nc);
        if (nr >= 0 && nr < N && nc >= 0 && nc < N && !seen.has(nk) && info.has(nk) && b[nr][nc].l === l) { seen.add(nk); q.push(nk); }
      }
    }
    groups.push({ l, cells, run, cross: hh && vv });
  }
  return groups;
}

function around(k, rad) {
  const [r, c] = RC(k), out = [];
  for (let y = r - rad; y <= r + rad; y++) for (let x = c - rad; x <= c + rad; x++) if (y >= 0 && y < N && x >= 0 && x < N) out.push(K(y, x));
  return out;
}

function validSwap(b, a, z) {
  const ga = b[a[0]][a[1]], gz = b[z[0]][z[1]];
  if (!ga || !gz || Math.abs(a[0] - z[0]) + Math.abs(a[1] - z[1]) !== 1) return false;
  if (ga.l === STAR || gz.l === STAR) return true;
  const t = clone(b); t[a[0]][a[1]] = gz; t[z[0]][z[1]] = ga;
  return findGroups(t).length > 0;
}
function hasMove(b) {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (c + 1 < N && validSwap(b, [r, c], [r, c + 1])) return true;
    if (r + 1 < N && validSwap(b, [r, c], [r + 1, c])) return true;
  }
  return false;
}
function shuffle(b, rng) {
  const gems = b.flat();
  for (let tries = 0; tries < 200; tries++) {
    for (let i = gems.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [gems[i], gems[j]] = [gems[j], gems[i]]; }
    const nb = []; for (let r = 0; r < N; r++) nb.push(gems.slice(r * N, r * N + N));
    if (!findGroups(nb).length && hasMove(nb)) return nb;
  }
  return newBoard(5, rng);
}

// Play one move. init: {swap:[a,z]} or {blast:[r,c]}. ctx: {types, rng, tb}
// Returns null for an invalid swap, else the animation steps and totals.
function play(b0, ctx, init) {
  let b = clone(b0);
  const res = { collected: {}, made: {}, time: 0, score: 0, bombs: 0, stars: 0, steps: [] };
  let pending = null, prefer = [];
  if (init.swap) {
    const [a, z] = init.swap;
    if (!validSwap(b, a, z)) return null;
    const ga = b[a[0]][a[1]], gz = b[z[0]][z[1]];
    b[a[0]][a[1]] = gz; b[z[0]][z[1]] = ga;
    if (ga.l === STAR || gz.l === STAR) {
      const target = ga.l === STAR ? gz.l : ga.l, cells = [K(...a), K(...z)];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (b[r][c] && (target === STAR || b[r][c].l === target)) cells.push(K(r, c));
      pending = { cells: [...new Set(cells)], creates: [] }; res.stars++;
    }
    prefer = [K(...z), K(...a)];
  } else if (init.blast) pending = { cells: around(K(...init.blast), 1), creates: [] };

  for (let chain = 1; chain <= 40; chain++) {
    const clear = new Set(), creates = [];
    if (pending) { pending.cells.forEach(k => clear.add(k)); pending = null; }
    else {
      const groups = findGroups(b);
      if (!groups.length) break;
      for (const g of groups) {
        g.cells.forEach(k => clear.add(k));
        const at = (chain === 1 && g.cells.find(k => prefer.includes(k))) ?? g.cells.slice().sort((x, y) => x - y)[Math.floor(g.cells.length / 2)];
        let gem = null;
        if (g.run >= 5) gem = { l: STAR };
        else if (g.l < 7) gem = g.run >= 4 || g.cross ? { l: g.l + 1, b: 1 } : { l: g.l + 1 };
        else res.score += 500 * chain; // three Moons: big bonus
        creates.push({ k: at, gem });
      }
    }
    // bombs caught in the clear explode, and can set off more bombs
    const q = [...clear], blasts = [];
    while (q.length) {
      const k = q.pop(), [r, c] = RC(k), g = b[r][c];
      if (g && g.b) { blasts.push(k); res.bombs++; for (const n of around(k, 1)) if (!clear.has(n)) { clear.add(n); q.push(n); } }
    }
    for (const k of clear) {
      const [r, c] = RC(k), g = b[r][c]; if (!g) continue;
      if (g.l >= 1) { res.collected[g.l] = (res.collected[g.l] || 0) + 1; res.score += 10 * g.l * chain; }
      if (g.t) res.time += 5;
      b[r][c] = null;
    }
    for (const cr of creates) if (cr.gem) { const [r, c] = RC(cr.k); b[r][c] = cr.gem; if (cr.gem.l >= 1) res.made[cr.gem.l] = (res.made[cr.gem.l] || 0) + 1; }
    const afterClear = clone(b);
    // gravity and refill (at most 2 time bombs on the board)
    let timers = b.flat().filter(g => g && g.t).length;
    const falls = [];
    for (let c = 0; c < N; c++) {
      let w = N - 1;
      for (let r = N - 1; r >= 0; r--) if (b[r][c]) { if (w !== r) { b[w][c] = b[r][c]; b[r][c] = null; falls.push({ k: K(w, c), d: w - r }); } w--; }
      const holes = w + 1;
      for (let r = w; r >= 0; r--) {
        const g = spawnGem(ctx.types, ctx.rng, timers < 2 ? ctx.tb : 0); if (g.t) timers++;
        b[r][c] = g; falls.push({ k: K(r, c), d: holes });
      }
    }
    res.steps.push({ chain, clear: [...clear], creates, blasts, afterClear, board: clone(b), falls });
  }
  res.chain = res.steps.length; res.board = b;
  return res;
}

if (typeof module !== "undefined") module.exports = { N, STAR, GEMS, rngFrom, clone, spawnGem, newBoard, findGroups, validSwap, hasMove, shuffle, play, K, RC };
