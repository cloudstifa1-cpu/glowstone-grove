// Glowstone Grove — Match Quest screen (Montezuma-style test mode). Uses match3.js for the rules.
// Clock always running, speed combos, bombs / lightning / time / ×2 pieces, color goals, totems between levels.
const Quest = (() => {
  const ROWS = M3.ROWS, COLS = M3.COLS;
  P.quest = Object.assign({ lv: 1, pts: 0, best: 0, tot: { clock: 0, fire: 0, star: 0 } }, P.quest || {});
  let Q = null, el = null, cell = 48, tiles = new Map(), tick = null;
  const BADGE = { bomb: "💣", zap: "⚡", time: "⏱", x2: "×2" };
  const COMBO_WINDOW = 2600; // ms between matches to keep a combo going

  function open() {
    if (!el) { el = document.createElement("div"); el.id = "quest"; document.body.appendChild(el); }
    el.hidden = false; start(P.quest.lv);
  }
  function close() { stopClock(); Q = null; if (el) el.hidden = true; homeScreen(); }

  function start(n) {
    const L = M3.level(n), t = P.quest.tot; M3.config({ colors: L.colors, heart: L.heart });
    Q = { n, goals: L.goals, time: L.time + t.clock * 10, board: M3.newBoard(), score: 0, combo: 0, last: 0, x2Until: 0, busy: false, sel: null, over: false,
      fireEvery: t.fire ? 30 - t.fire * 6 : 0, fireT: 0, idle: 0, maxCombo: 5 + t.star, moves: 0, bestCombo: 0 };
    cell = Math.floor(Math.min((innerWidth - 12) / COLS, (innerHeight - 170) / ROWS, 72));
    el.innerHTML = `
      <div class="q-top"><button class="icon-btn" id="qX" aria-label="Quit">✕</button>
        <div class="q-mid"><div class="mode">MATCH QUEST · LEVEL ${n}</div><div class="score" id="qScore">0</div></div>
        <div class="drops clock" id="qClock"><span>TIME</span><b>${Math.ceil(Q.time)}</b></div></div>
      <div class="q-goals" id="qGoals"></div>
      <div class="q-combo"><span id="qComboT">COMBO</span><i><b id="qComboBar"></b></i><span id="qX2" hidden>×2 SCORE</span></div>
      <div class="q-board" id="qb" style="width:${cell * COLS}px;height:${cell * ROWS}px;--qc:${cell}px"></div>
      <div class="q-panel" id="qPanel" hidden></div>`;
    $("qX").onclick = close;
    tiles.clear(); renderGoals(); draw(Q.board, true); bindBoard();
    if (n === 1) setTimeout(() => callout("SWIPE TO MATCH!"), 300);
    if (L.heart) setTimeout(() => callout("BRING ❤ TO THE BOTTOM!"), 300);
    startClock();
  }

  // ---------- drawing ----------
  const pos = (r, c) => `translate(${c * cell}px,${r * cell}px)`;
  function tileEl(t) {
    const d = document.createElement("div"); d.className = "qt" + (t.s ? " sp " + t.s : "");
    d.innerHTML = gemHTML(t.c) + (t.s ? `<em>${BADGE[t.s]}</em>` : "");
    $("qb").appendChild(d); tiles.set(t.id, d); return d;
  }
  // put every tile where the board says; new tiles start above the board (fresh: id -> rows above)
  function draw(b, instant, fresh) {
    const live = new Set();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = b[r][c]; live.add(t.id);
      let d = tiles.get(t.id);
      if (!d) {
        d = tileEl(t); const f = fresh && fresh[t.id];
        d.style.transition = "none"; d.style.transform = f != null ? pos(f, c) : pos(r, c);
        if (f == null && !instant) d.classList.add("born");
        void d.offsetWidth; d.style.transition = "";
      }
      d.style.transform = pos(r, c);
    }
    for (const [id, d] of tiles) if (!live.has(id)) { d.remove(); tiles.delete(id); }
  }
  function renderGoals() {
    $("qGoals").innerHTML = Q.goals.map(g => `<div class="q-goal${g.have >= g.need ? " done" : ""}"><div class="chip">${gemHTML(g.c)}</div><b>${Math.min(g.have, g.need)}/${g.need}</b></div>`).join("");
  }
  function renderTop() {
    $("qScore").textContent = Q.score.toLocaleString();
    const k = $("qClock"); k.querySelector("b").textContent = Math.max(0, Math.ceil(Q.time)); k.classList.toggle("low", Q.time <= 10);
    const left = Math.max(0, 1 - (performance.now() - Q.last) / COMBO_WINDOW);
    $("qComboT").textContent = Q.combo > 1 ? "COMBO ×" + Q.combo : "COMBO";
    $("qComboBar").style.width = (Q.combo > 0 ? left * 100 : 0) + "%";
    $("qX2").hidden = performance.now() > Q.x2Until;
  }
  const center = (r, c) => { const b = $("qb").getBoundingClientRect(); return [b.left + (c + .5) * cell, b.top + (r + .5) * cell]; };
  function pop(text, r, c, cls) {
    const [x, y] = center(r, c), d = document.createElement("div");
    d.className = "q-float" + (cls ? " " + cls : ""); d.textContent = text; d.style.left = x + "px"; d.style.top = y + "px";
    document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  }

  // ---------- input: swipe, or tap one gem then a neighbour ----------
  function bindBoard() {
    const b = $("qb"); let down = null;
    const at = e => { const r = b.getBoundingClientRect(); return [Math.floor((e.clientY - r.top) / cell), Math.floor((e.clientX - r.left) / cell)]; };
    b.onpointerdown = e => { if (Q.busy || Q.over) return; down = { p: at(e), x: e.clientX, y: e.clientY, used: false }; Q.idle = 0; clearHint(); };
    b.onpointermove = e => {
      if (!down || down.used) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * .35) return;
      down.used = true; const [r, c] = down.p, to = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
      select(null); trySwap([r, c], to);
    };
    b.onpointerup = () => {
      if (!down || down.used) { down = null; return; }
      const p = down.p; down = null;
      if (p[0] < 0 || p[0] >= ROWS || p[1] < 0 || p[1] >= COLS) return;
      if (Q.sel && M3.adjacent(Q.sel, p)) { const a = Q.sel; select(null); trySwap(a, p); }
      else select(Q.sel && Q.sel[0] === p[0] && Q.sel[1] === p[1] ? null : p);
    };
  }
  function select(p) {
    if (Q.sel) { const d = tiles.get(Q.board[Q.sel[0]][Q.sel[1]].id); d && d.classList.remove("sel"); }
    Q.sel = p; if (p) { tiles.get(Q.board[p[0]][p[1]].id).classList.add("sel"); sfx.tap(); }
  }
  function clearHint() { for (const d of tiles.values()) d.classList.remove("hint"); }

  // ---------- a move ----------
  async function trySwap(a, z) {
    if (Q.busy || Q.over || z[0] < 0 || z[0] >= ROWS || z[1] < 0 || z[1] >= COLS) return;
    Q.busy = true;
    const res = M3.play(Q.board, a, z);
    const ta = Q.board[a[0]][a[1]], tz = Q.board[z[0]][z[1]];
    tiles.get(ta.id).style.transform = pos(z[0], z[1]); tiles.get(tz.id).style.transform = pos(a[0], a[1]);
    await sleep(260);
    if (!res) { // no match: swap back
      tone(150, .12, "square", .04); buzz(20);
      tiles.get(ta.id).style.transform = pos(a[0], a[1]); tiles.get(tz.id).style.transform = pos(z[0], z[1]);
      await sleep(260); Q.busy = false; return;
    }
    const now = performance.now();
    Q.combo = now - Q.last < COMBO_WINDOW ? Math.min(Q.maxCombo, Q.combo + 1) : 1;
    Q.bestCombo = Math.max(Q.bestCombo, Q.combo); Q.moves++;
    if (Q.combo >= 3) { callout("COMBO ×" + Q.combo + "!"); }
    let cur = res.afterSwap;
    for (let i = 0; i < res.steps.length; i++) {
      const s = res.steps[i];
      // clear
      for (const [r, c] of s.cleared) { const d = tiles.get(cur[r][c].id); if (d) d.classList.add("gone"); }
      for (const f of s.fired) blastFX(f);
      const sample = s.cleared.length > 12 ? s.cleared.filter((_, k) => k % 3 === 0) : s.cleared;
      for (const [r, c] of sample) { const [x, y] = center(r, c), col = M3color(cur[r][c].c); FX.burstXY(x, y, [col, "#FFFFFF"], 5, false); }
      const mult = (performance.now() < Q.x2Until ? 2 : 1) * Q.combo * (1 + i * .5), pts = Math.round(s.count * 10 * mult) + (s.hearts || 0) * 250;
      if (s.hearts) { for (const [r, c] of s.cleared) { pop("+1 ❤", r, c, "make"); const [x, y] = center(r, c); FX.burstXY(x, y, ["#FF5FC8", "#FFD447", "#FFFFFF"], 26, true); } sfx.star(); }
      Q.score += pts;
      const [r0, c0] = s.cleared[Math.floor(s.cleared.length / 2)] || [3, 3]; pop("+" + pts, r0, c0);
      for (const g of Q.goals) g.have += s.got[g.c] || 0;
      if (s.bonus.time) { Q.time += s.bonus.time; pop("+" + s.bonus.time + "s", r0, c0, "time"); tone(1200, .15, "sine", .06); }
      if (s.bonus.x2) { Q.x2Until = Math.max(performance.now(), Q.x2Until) + s.bonus.x2 * 1000; callout("×2 SCORE!"); }
      for (const m of s.created) setTimeout(() => pop(m.kind === "zap" ? "LIGHTNING!" : "BOMB!", m.r, m.c, "make"), 60);
      sfx.merge(Math.min(i + 1, 6), Math.min(Q.combo + 1, 7));
      renderGoals(); renderTop();
      await sleep(s.hearts ? 300 : 420);
      // fall + refill
      const fresh = {}; for (const f of s.fresh) fresh[f.id] = f.from;
      draw(s.board, false, fresh); cur = s.board;
      await sleep(360);
    }
    Q.board = res.board; Q.last = performance.now();
    if (res.shuffled) { callout("SHUFFLE!"); draw(Q.board, true); }
    Q.busy = false; renderTop();
    if (Q.goals.every(g => g.have >= g.need)) end(true);
    else if (Q.time <= 0) end(false);
  }
  const M3color = c => (GEMS[c] && GEMS[c].color) || "#FFFFFF";
  function blastFX(f) {
    const [x, y] = center(f.r, f.c);
    FX.burstXY(x, y, ["#FFFFFF", "#FFD447", "#FF8A1F"], 24, true); FX.shake(f.kind === "zap" ? 6 : 4); buzz(90);
    tone(90, .4, "triangle", .2); tone(60, .5, "sine", .2, .03);
    if (f.kind === "zap") { tone(1400, .2, "sawtooth", .05); const b = $("qb"); for (const cls of ["zh", "zv"]) { const d = document.createElement("div"); d.className = "q-zap " + cls; d.style.setProperty("--r", f.r); d.style.setProperty("--c", f.c); b.appendChild(d); setTimeout(() => d.remove(), 450); } }
    document.body.classList.remove("flash"); void document.body.offsetWidth; document.body.classList.add("flash");
  }

  // ---------- clock, fire totem, hints ----------
  function startClock() {
    stopClock();
    tick = setInterval(() => {
      if (!Q || Q.over || document.hidden || el.hidden) return;
      const before = Math.ceil(Q.time); Q.time = Math.max(0, Q.time - .1);
      if (Math.ceil(Q.time) < before && Q.time <= 10 && Q.time > 0) tone(1000, .06, "square", .03);
      if (Q.combo && performance.now() - Q.last > COMBO_WINDOW && !Q.busy) Q.combo = 0;
      if (Q.fireEvery && !Q.busy && (Q.fireT += .1) >= Q.fireEvery) { Q.fireT = 0; fireTotem(); }
      if (!Q.busy && (Q.idle += .1) >= 7 && Q.idle < 7.11) showHint();
      renderTop();
      if (Q.time <= 0 && !Q.busy) end(false);
    }, 100);
  }
  function stopClock() { if (tick) clearInterval(tick); tick = null; }
  function fireTotem() {
    const plain = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!Q.board[r][c].s && Q.board[r][c].c !== M3.HEART) plain.push([r, c]);
    if (!plain.length) return;
    const [r, c] = plain[Math.floor(Math.random() * plain.length)], t = Q.board[r][c];
    t.s = "bomb"; tiles.get(t.id).remove(); tiles.delete(t.id); draw(Q.board, true);
    tiles.get(t.id).classList.add("born"); pop("💣 FIRE TOTEM", r, c, "make"); tone(300, .2, "triangle", .1);
  }
  function showHint() { const mv = M3.moves(Q.board); if (!mv.length) return; for (const [r, c] of mv[0]) tiles.get(Q.board[r][c].id).classList.add("hint"); }

  // ---------- end of level, totems ----------
  function end(win) {
    if (Q.over) return; Q.over = true; stopClock();
    const timeBonus = win ? Math.ceil(Q.time) * 50 : 0; Q.score += timeBonus;
    const earned = Math.round(Q.score / 20) + (win ? 150 : 0);
    P.quest.pts += earned; P.quest.best = Math.max(P.quest.best, Q.score);
    if (win) P.quest.lv = Math.max(P.quest.lv, Q.n + 1);
    saveAll(); win ? sfx.win() : sfx.over();
    const done = Math.round(100 * Q.goals.reduce((a, g) => a + Math.min(1, g.have / g.need), 0) / Q.goals.length);
    panel(`<div class="h2">${win ? "Level complete!" : "Time's up!"}</div>
      <div class="subtitle">${win ? "TIME BONUS +" + timeBonus.toLocaleString() : "GOALS " + done + "% DONE"}</div>
      <div class="score q-big">${Q.score.toLocaleString()}</div>
      <div class="stats">Best combo: <span class="g">×${Q.bestCombo}</span> &nbsp;·&nbsp; Moves: <span class="g">${Q.moves}</span><br>Quest points earned: <span class="g">+${earned}</span> (you have ${P.quest.pts})</div>
      <button class="btn lime big" id="qGo">${win ? "NEXT LEVEL" : "TRY AGAIN"}</button>
      <button class="btn gold" id="qTot">TOTEMS</button>
      <button class="btn cyan" id="qHome">HOME</button>`);
    $("qGo").onclick = () => start(win ? Q.n + 1 : Q.n);
    $("qTot").onclick = () => totems(win ? Q.n + 1 : Q.n);
    $("qHome").onclick = close;
  }
  function totems(nextLv) {
    const t = P.quest.tot;
    panel(`<div class="h2">Totems</div><div class="stats">Quest points: <span class="g">${P.quest.pts}</span></div>
      ${Object.entries(M3.TOTEMS).map(([k, T]) => { const lv = t[k], cost = M3.totemCost(lv), maxed = lv >= T.max;
        return `<div class="q-totem"><div class="ti">${T.icon}</div><div class="tt"><b>${T.name} ${"●".repeat(lv)}${"○".repeat(T.max - lv)}</b><span>${T.info(Math.max(lv, maxed ? lv : lv + 1))}</span></div>
        <button class="btn ${maxed ? "ghost" : P.quest.pts >= cost ? "gold" : "ghost"} small" data-k="${k}" ${maxed || P.quest.pts < cost ? "disabled" : ""}>${maxed ? "MAX" : cost}</button></div>`; }).join("")}
      <button class="btn lime big" id="qGo">PLAY LEVEL ${nextLv}</button>`);
    el.querySelectorAll(".q-totem button[data-k]").forEach(b => b.onclick = () => {
      const k = b.dataset.k, cost = M3.totemCost(t[k]); if (P.quest.pts < cost) return;
      P.quest.pts -= cost; t[k]++; saveAll(); sfx.star(); totems(nextLv);
    });
    $("qGo").onclick = () => start(nextLv);
  }
  function panel(html) { const p = $("qPanel"); p.innerHTML = html; p.hidden = false; }

  return { open, close, isOpen: () => !!el && !el.hidden, state: () => Q, swap: (a, z) => trySwap(a, z) };
})();
