// Glowstone Grove — puzzle engine (no drawing code; also runs in Node for the test bot)
const COLS = 6, ROWS = 7, STAR = 8, ROOT = 9;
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
function riseEvery(drops) { return Math.max(7, 15 - Math.floor(drops / 35)); }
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
function rise(board, nRoots, rnd) {
  rnd = rnd || Math.random;
  if (board[0].some(v => v)) return null;
  const nb = board.slice(1).map(r => r.slice());
  const spots = [...Array(COLS).keys()].sort(() => rnd() - .5).slice(0, nRoots);
  const row = Array.from({ length: COLS }, (_, c) => spots.includes(c) ? ROOT : 1 + Math.floor(rnd() * 4));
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
    // Rootstones next to a merge crumble
    const roots = [];
    for (const m of merges) for (const [r, c] of m.cells) for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc] === ROOT) { b[nr][nc] = 0; roots.push([nr, nc]); score += 25 * chain; light += 1; }
    }
    // Star Heart: clears its whole row and column
    for (const m of merges) if (m.level === STAR) {
      const [tr, tc] = m.target, cleared = [];
      for (let c = 0; c < COLS; c++) if (b[tr][c]) cleared.push([tr, c]);
      for (let r = 0; r < ROWS; r++) if (r !== tr && b[r][tc]) cleared.push([r, tc]);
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
    steps.push({ chain, merges, roots, bursts, afterMerge, moves: g.moves, board: cloneBoard(b) });
  }
  return { steps, board: b, score, light, chain, stars };
}

// Power-ups: clear the given cells, gems fall, then any merges they cause play out
function blast(board, cells) {
  const b = cloneBoard(board), cleared = [];
  let roots = 0;
  for (const [r, c] of cells) if (b[r][c]) { cleared.push([r, c]); if (b[r][c] === ROOT) roots++; b[r][c] = 0; }
  const afterClear = cloneBoard(b), g = gravity(b);
  const res = resolve(cloneBoard(g.board), new Set(g.moves.map(m => m.to[0] * COLS + m.to[1])));
  res.score += cleared.length * 15; res.light += roots;
  res.first = { cleared, roots, afterClear, moves: g.moves, board: cloneBoard(g.board) };
  return res;
}

if (typeof module !== "undefined") module.exports = { blast, COLS, ROWS, STAR, ROOT, GEMS, rise, resolve, riseEvery, rootsPerRow, emptyBoard, landingRow, isFull, highest, spawnGem, findGroups, gravity, play };
