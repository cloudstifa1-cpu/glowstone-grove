// Glowstone Grove — puzzle engine (no drawing code; also runs in Node for the test bot)
const COLS = 6, ROWS = 7, STAR = 8, ROOT = 9;
// Creatures: 20+type = critter, 30+type = boss part with 1 hit left, 40+type = boss part with 2 hits left
const CRIT = 20, BOSS1 = 30, BOSS2 = 40;
const isCrit = v => v >= 20 && v < 30, isBoss = v => v >= 30 && v < 50, isCreature = v => v >= 20 && v < 50;
const typeOf = v => v % 10;
// What each creature type does on its turn: grab 1 gem, grab 2 gems, or turn a gem to stone
const POWER = ["grab", "grab", "grab", "grab2", "stone", "grab", "stone", "grab2", "grab", "grab2"];
const GEMS = [null,
  { name: "Ember", color: "#FF8A1F" },
  { name: "Sap", color: "#4CFF7A" },
  { name: "Tide", color: "#2FD8FF" },
  { name: "Dusk", color: "#A35CFF" },
  { name: "Bloom", color: "#FF5FC8" },
  { name: "Sun", color: "#FFD000" },
  { name: "Moon", color: "#EEF3FF" },
  { name: "Star Heart", color: "#FFFFFF" },
  { name: "Rootstone", color: "#9AA6E0" }];

function emptyBoard() { return Array.from({ length: ROWS }, () => Array(COLS).fill(0)); }
function cloneBoard(b) { return b.map(r => r.slice()); }

// Row a gem would land in for this column, or -1 if the column is full
function landingRow(b, c) { for (let r = ROWS - 1; r >= 0; r--) if (!b[r][c]) return r; return -1; }
function isFull(b) { return b[0].every(v => v); }
function highest(b) { let h = 0; for (const row of b) for (const v of row) if (v > h && v < ROOT) h = v; return h; }

// Which gems can drop next. Grows as the player makes bigger gems; low gems are most common.
function spawnGem(hi, rnd) {
  rnd = rnd || Math.random;
  // tuned with tools/bot.js: random play ~100 drops, good play ~200
  const top = Math.max(4, Math.min(6, hi - 1));
  const w = [];
  let sum = 0;
  for (let k = 1; k <= top; k++) { const x = top - k + 1; w.push(x); sum += x; }
  let p = rnd() * sum;
  for (let k = 1; k <= top; k++) { p -= w[k - 1]; if (p <= 0) return k; }
  return 1;
}

// Drops between rising rows: starts at 15, speeds up to every 7 (tuned with tools/bot.js)
function riseEvery(drops) { return Math.max(9, 17 - Math.floor(drops / 35)); } // 2 drops more breathing room than before
function rootsPerRow(drops) { return drops < 150 ? 2 : 3; }

function findGroups(b) {
  const seen = new Set(), groups = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = b[r][c], k = r * COLS + c;
    if (!v || v >= STAR || seen.has(k)) continue;
    const cells = [], stack = [[r, c]];
    seen.add(k);
    while (stack.length) {
      const [rr, cc] = stack.pop(); cells.push([rr, cc]);
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = rr + dr, nc = cc + dc, nk = nr * COLS + nc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc] === v && !seen.has(nk)) { seen.add(nk); stack.push([nr, nc]); }
      }
    }
    if (cells.length >= 3) groups.push({ level: v, cells });
  }
  return groups;
}

// Gems fall straight down. Returns new board + list of moves for animation.
function gravity(b) {
  const nb = emptyBoard(), moves = [];
  for (let c = 0; c < COLS; c++) {
    let w = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) if (b[r][c]) {
      nb[w][c] = b[r][c];
      if (w !== r) moves.push({ from: [r, c], to: [w, c] });
      w--;
    }
  }
  return { board: nb, moves };
}

// Drop a gem and resolve every merge and chain. Returns the full story for the UI to animate.
function play(board, col, gem) {
  const row = landingRow(board, col);
  if (row < 0) return null;
  const b = cloneBoard(board);
  b[row][col] = gem;
  const res = resolve(b, new Set([row * COLS + col]));
  return Object.assign(res, { row, col, gem, over: isFull(res.board) });
}

// Endless pressure: push a new row (with Rootstones) up from the bottom.
// Returns null if the top row is occupied (game over).
function rise(board, nRoots, rnd, kind) {
  rnd = rnd || Math.random;
  if (board[0].some(v => v)) return null;
  const nb = board.slice(1).map(r => r.slice());
  const spots = [...Array(COLS).keys()].sort(() => rnd() - .5).slice(0, nRoots);
  const row = Array.from({ length: COLS }, (_, c) => spots.includes(c) ? (kind ? kind(rnd) : ROOT) : 1 + Math.floor(rnd() * 4));
  nb.push(row);
  const res = resolve(nb, new Set(row.map((_, c) => (ROWS - 1) * COLS + c)));
  return Object.assign(res, { row: row.slice(), before: nb.map(r => r.slice()) });
}

function resolve(b, focus) {
  const steps = [];
  let score = 0, light = 0, chain = 0, stars = 0;
  for (;;) {
    const groups = findGroups(b);
    if (!groups.length) break;
    chain++;
    const merges = [], bursts = [];
    for (const g of groups) {
      // merged gem goes where the last gem landed/moved; otherwise the lowest cell of the group
      const pick = g.cells.filter(([r, c]) => focus.has(r * COLS + c));
      const pool = pick.length ? pick : g.cells;
      const target = pool.slice().sort((a, z) => z[0] - a[0] || a[1] - z[1])[0];
      const nl = g.level + 1;
      for (const [r, c] of g.cells) b[r][c] = 0;
      b[target[0]][target[1]] = nl;
      const pts = nl * g.cells.length * 10 * chain;
      score += pts; light += nl * (g.cells.length - 2);
      merges.push({ cells: g.cells, target, level: nl, pts });
    }
    // Rootstones and creatures next to a merge are hit. Stones and critters break; boss parts lose 1 hit.
    const roots = [], hurt = [], boss = [], hitNow = new Set();
    for (const m of merges) for (const [r, c] of m.cells) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = c + dc, nk = nr * COLS + nc;
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || hitNow.has(nk)) continue;
      const v = b[nr][nc];
      if (v === ROOT || isCrit(v)) { hitNow.add(nk); b[nr][nc] = 0; roots.push([nr, nc]); score += (isCrit(v) ? 40 : 25) * chain; light += isCrit(v) ? 2 : 1; }
      else if (v >= BOSS2 && v < 50) { hitNow.add(nk); b[nr][nc] = v - 10; hurt.push([nr, nc]); score += 60 * chain; }
      else if (v >= BOSS1 && v < 40) { hitNow.add(nk); b[nr][nc] = 0; boss.push([nr, nc]); score += 150 * chain; light += 5; }
    }
    // Star Heart: clears its whole row and column
    for (const m of merges) if (m.level === STAR) {
      const [tr, tc] = m.target, cleared = [];
      for (let c = 0; c < COLS; c++) if (b[tr][c] && !isBoss(b[tr][c])) cleared.push([tr, c]);
      for (let r = 0; r < ROWS; r++) if (r !== tr && b[r][tc] && !isBoss(b[r][tc])) cleared.push([r, tc]);
      for (const [r, c] of cleared) b[r][c] = 0;
      const pts = 500 * chain + cleared.length * 20;
      score += pts; light += 50; stars++;
      bursts.push({ at: m.target, cleared, pts });
    }
    const afterMerge = cloneBoard(b);
    const g = gravity(b);
    b = g.board;
    focus = new Set(g.moves.map(m => m.to[0] * COLS + m.to[1]));
    for (const m of merges) {
      const [tr, tc] = m.target;
      if (!g.moves.some(mv => mv.from[0] === tr && mv.from[1] === tc)) focus.add(tr * COLS + tc);
    }
    steps.push({ chain, merges, roots, hurt, boss, bursts, afterMerge, moves: g.moves, board: cloneBoard(b) });
  }
  return { steps, board: b, score, light, chain, stars };
}

// Power-ups: clear the given cells, gems fall, then any merges they cause play out
function blast(board, cells) {
  const b = cloneBoard(board), cleared = [];
  let roots = 0;
  for (const [r, c] of cells) if (b[r][c] && !isCreature(b[r][c])) { cleared.push([r, c]); if (b[r][c] === ROOT) roots++; b[r][c] = 0; }
  const afterClear = cloneBoard(b), g = gravity(b);
  const res = resolve(cloneBoard(g.board), new Set(g.moves.map(m => m.to[0] * COLS + m.to[1])));
  res.score += cleared.length * 15; res.light += roots;
  res.first = { cleared, roots, afterClear, moves: g.moves, board: cloneBoard(g.board) };
  return res;
}

// A creature's turn: one creature reaches for a gem next to it. It prefers gems you're
// about to match (ones with a matching neighbor). Grabbed gems vanish; "stone" turns the gem
// into a Rootstone. Returns null if no creature has a gem within reach.
function creatureTurn(board, rnd) {
  rnd = rnd || Math.random;
  const b = cloneBoard(board), acts = [];
  const pick = () => {
    let best = null, bv = -1;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (!isCreature(b[r][c])) continue;
      for (const [dr, dc] of [[-1, 0], [0, -1], [0, 1], [1, 0]]) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        const v = b[nr][nc]; if (!(v >= 1 && v <= 7)) continue;
        let pair = 0;
        for (const [er, ec] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xr = nr + er, xc = nc + ec; if (xr >= 0 && xr < ROWS && xc >= 0 && xc < COLS && b[xr][xc] === v) pair = 1; }
        const val = pair * 3 + v * .2 + rnd() + (isBoss(b[r][c]) ? .5 : 0);
        if (val > bv) { bv = val; best = { from: [r, c], to: [nr, nc], gem: v, type: typeOf(b[r][c]) }; }
      }
    }
    return best;
  };
  const first = pick(); if (!first) return null;
  const power = POWER[first.type];
  const n = power === "grab2" ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const a = i ? pick() : first; if (!a) break;
    if (i && a.type !== first.type) break;
    if (power === "stone") b[a.to[0]][a.to[1]] = ROOT; else b[a.to[0]][a.to[1]] = 0;
    acts.push(Object.assign(a, { power }));
  }
  const afterClear = cloneBoard(b), g = gravity(b);
  const res = resolve(cloneBoard(g.board), new Set(g.moves.map(m => m.to[0] * COLS + m.to[1])));
  res.first = { acts, power, afterClear, moves: g.moves, board: cloneBoard(g.board) };
  return res;
}
const hasCreature = b => b.some(row => row.some(isCreature));

// ---------- Grove Rush ----------
// A combo (2 or more merges from one drop, as a chain or side by side) ends in a blast that clears the gems around the last merged gem.
const BLAST_CHAIN = 2;
function chainBlastCells(res) {
  if (!res || !res.steps.length || res.steps.reduce((n, st) => n + st.merges.length, 0) < BLAST_CHAIN) return null;
  const last = res.steps[res.steps.length - 1], m = last.merges[last.merges.length - 1];
  let [tr, tc] = m.target;
  const mv = last.moves.find(v => v.from[0] === tr && v.from[1] === tc); if (mv) [tr, tc] = mv.to; // where it fell to
  const cells = [];
  for (let r = tr - 1; r <= tr + 1; r++) for (let c = tc - 1; c <= tc + 1; c++)
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS && !(r === tr && c === tc) && res.board[r][c] && !isCreature(res.board[r][c])) cells.push([r, c]);
  return cells.length ? { at: [tr, tc], cells } : null;
}
// Grove Rush clock (seconds): every merge gives time back, longer chains give more, a blast gives a bonus
const RUSH = { start: 60, max: 90, perMerge: 2, perChain: 1, blast: 3 };
function rushGain(res) {
  if (!res) return 0;
  let t = 0; for (const st of res.steps) t += st.merges.length * RUSH.perMerge;
  return t + Math.max(0, res.chain - 1) * RUSH.perChain;
}

if (typeof module !== "undefined") module.exports = { BLAST_CHAIN, chainBlastCells, RUSH, rushGain, CRIT, BOSS1, BOSS2, POWER, isCrit, isBoss, isCreature, typeOf, creatureTurn, hasCreature, blast, COLS, ROWS, STAR, ROOT, GEMS, rise, resolve, riseEvery, rootsPerRow, emptyBoard, landingRow, isFull, highest, spawnGem, findGroups, gravity, play };
