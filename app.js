// Glowstone Grove — screens, input, animation, sound, saving
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- gem art (each gem has its own shape for color-blind players) ----------
(function buildDefs() {
  const light = ["", "#FFD08A", "#C8FFD6", "#C6F6FF", "#E3CCFF", "#FFD3F0", "#FFF3A6", "#FFFFFF"];
  let d = "";
  for (let i = 1; i <= 7; i++) d += `<linearGradient id="g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light[i]}"/><stop offset=".55" stop-color="${GEMS[i].color}"/><stop offset="1" stop-color="${GEMS[i].color}"/></linearGradient>`;
  d += `<linearGradient id="g8" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5FC8"/><stop offset=".25" stop-color="#FFD000"/><stop offset=".5" stop-color="#4CFF7A"/><stop offset=".75" stop-color="#2FD8FF"/><stop offset="1" stop-color="#A35CFF"/></linearGradient>`;
  const st = `stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linejoin="round"`;
  const pt = (a, r) => [50 + r * Math.cos(a), 50 + r * Math.sin(a)].map(n => n.toFixed(1)).join(" ");
  let petals = "", rays = "", star = "";
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; petals += `<circle cx="${(50 + 22 * Math.cos(a)).toFixed(1)}" cy="${(50 + 22 * Math.sin(a)).toFixed(1)}" r="18"/>`; }
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; rays += `M${pt(a - .2, 29)} L${pt(a, 46)} L${pt(a + .2, 29)} Z `; }
  for (let k = 0; k < 10; k++) star += (k ? "L" : "M") + pt(-Math.PI / 2 + k * Math.PI / 5, k % 2 ? 19 : 44) + " ";
  const shapes = {
    1: `<path ${st} d="M50 12 Q54 12 56 17 L88 78 Q90 86 82 86 L18 86 Q10 86 12 78 L44 17 Q46 12 50 12Z"/>`,
    2: `<path ${st} d="M50 8 C82 22 90 62 50 92 C10 62 18 22 50 8Z"/><path d="M50 22 L50 82 M50 45 L36 34 M50 60 L64 49" stroke="#0B1026" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    3: `<path ${st} d="M50 8 C62 28 82 46 82 63 A32 32 0 0 1 18 63 C18 46 38 28 50 8Z"/><ellipse cx="38" cy="62" rx="6" ry="10" fill="#fff" opacity=".5"/>`,
    4: `<path ${st} d="M62 8 A42 42 0 1 0 92 66 A33 33 0 1 1 62 8Z"/>`,
    5: `<g ${st}>${petals}</g><circle cx="50" cy="50" r="13" fill="#FFF3B0"/>`,
    6: `<path ${st} d="${rays}"/><circle ${st} cx="50" cy="50" r="24"/>`,
    7: `<path ${st} d="${star}Z"/>`,
    8: `<path stroke="#fff" stroke-width="4" stroke-linejoin="round" d="M50 88 C20 68 8 50 8 33 C8 18 19 9 31 9 C40 9 46 14 50 21 C54 14 60 9 69 9 C81 9 92 18 92 33 C92 50 80 68 50 88Z"/>`
  };
  d += `<linearGradient id="g9" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCE2FF"/><stop offset="1" stop-color="#6C78BC"/></linearGradient>`;
  shapes[9] = `<path stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-linejoin="round" d="M30 12 L70 10 L91 38 L84 80 L46 91 L12 74 L9 36 Z"/><path d="M42 28 L52 46 L44 60 M52 46 L68 52 L72 70" stroke="#1A1F4A" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  for (let i = 1; i <= 9; i++) d += `<symbol id="s${i}" viewBox="0 0 100 100"><g fill="url(#g${i})">${shapes[i]}</g></symbol>`;
  $("defs").innerHTML = d;
})();
// Bake each gem's shape AND its colored glow into one picture, once, at startup.
// The phone then just stamps pictures instead of recalculating dozens of blurs every frame.
(function bakeGems() {
  const SZ = 200, root = document.documentElement.style;
  for (let i = 1; i <= 9; i++) {
    const sym = document.getElementById("s" + i), grad = document.getElementById("g" + i);
    if (!sym || !grad) continue;
    const shape = sym.firstElementChild.innerHTML, col = i === 8 ? "#FF5FC8" : i === 9 ? null : GEMS[i].color;
    const defs = grad.outerHTML + (col ? `<radialGradient id="h"><stop offset="0" stop-color="${col}" stop-opacity=".86"/><stop offset=".5" stop-color="${col}" stop-opacity=".6"/><stop offset=".84" stop-color="${col}" stop-opacity="0"/></radialGradient><filter id="f" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"/></filter><filter id="f2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="12"/></filter>` : "");
    const glow = col ? `<circle cx="50" cy="50" r="100" fill="url(#h)"/><g fill="${col}" stroke="${col}" stroke-width="8" filter="url(#f2)" opacity=".8">${shape}</g><g fill="${col}" stroke="${col}" filter="url(#f)" opacity=".85">${shape}</g>` : "";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SZ}" height="${SZ}" viewBox="-50 -50 200 200"><defs>${defs}</defs>${glow}<g fill="url(#g${i})">${shape}</g></svg>`;
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    root.setProperty("--gi" + i, `url("${url}")`);
    const img = new Image();
    img.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = SZ; c.getContext("2d").drawImage(img, 0, 0, SZ, SZ); root.setProperty("--gi" + i, `url("${c.toDataURL()}")`); } catch (e) {} };
    img.src = url;
  }
})();
(function bakeCreatures() {
  const SZ = 200, root = document.documentElement.style;
  BIOMES.forEach((B, t) => [[20 + t, B.art(false), B.color], [30 + t, bossArt(t), "#FF5A5F"]].forEach(([key, inner, col]) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SZ}" height="${SZ}" viewBox="-25 -25 150 150"><defs><radialGradient id="h"><stop offset="0" stop-color="${col}" stop-opacity=".7"/><stop offset=".55" stop-color="${col}" stop-opacity=".3"/><stop offset=".85" stop-color="${col}" stop-opacity="0"/></radialGradient><filter id="f" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter></defs><circle cx="50" cy="50" r="74" fill="url(#h)"/><g filter="url(#f)" opacity=".8">${inner}</g>${inner}</svg>`;
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    root.setProperty("--gi" + key, `url("${url}")`);
    const img = new Image();
    img.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = SZ; c.getContext("2d").drawImage(img, 0, 0, SZ, SZ); root.setProperty("--gi" + key, `url("${c.toDataURL()}")`); } catch (e) {} };
    img.src = url;
  }));
})();
// 1-8 gems, 9 Rootstone, 20+ creatures, 30+/40+ boss parts (1 or 2 hits left)
function gemHTML(v, cls) {
  const art = v >= 40 ? v - 10 : v, hp = v >= 30 && v < 50 ? `<i class="hp">${v >= 40 ? "●●" : "●"}</i>` : "";
  return `<div class="gem g${art}${v >= 20 ? " crit" : ""}${v >= 30 ? " bosspart" : ""}${cls ? " " + cls : ""}"><i class="gi" style="background-image:var(--gi${art})"></i>${v <= 8 ? `<b class="num">${v}</b>` : ""}${hp}</div>`;
}

// ---------- saving ----------
function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const S = Object.assign({ sound: true, music: true, buzz: true, nums: false }, load("gg_settings", {}));
const P = Object.assign({ best: 0, light: 0, games: 0, tutorial: false, level: 1, stars: {}, seen: false, restored: 0, inv: { row: 2, col: 2 }, rushBest: 0 }, load("gg_profile", {}));
function saveAll() { save("gg_settings", S); save("gg_profile", P); }

// ---------- sound + vibration ----------
let AC = null;
function tone(f, d, type, vol, delay) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .12, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .05);
  } catch (e) {}
}
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
const note = i => 392 * Math.pow(2, PENTA[Math.min(i, PENTA.length - 1)] / 12);
function buzz(ms) { if (!S.buzz) return; try { if (window.Android && Android.vibrate) Android.vibrate(ms); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }
const sfx = {
  snatch(p) { if (p === "stone") { tone(200, .3, "square", .05); tone(140, .4, "square", .05, .1); } else { tone(700, .08, "sawtooth", .05); tone(350, .22, "sawtooth", .05, .06); } buzz(50); },
  drop() { tone(196, .12, "sine", .08); buzz(8); },
  merge(chain, level) { const f = note(chain + level - 1); tone(f, .7, "sine", .13); tone(f * 2, .5, "triangle", .05, .02); tone(f * 3.01, .25, "sine", .03, .01); buzz(14 + chain * 10); },
  win() { [0, 2, 4, 7, 9].forEach((n, i) => tone(note(n + 2), .45, "triangle", .1, i * .09)); [7, 9, 12].forEach(n => tone(note(n), 1.4, "sine", .07, .55)); buzz(180); },
  star() { [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(note(n + 3), .5, "triangle", .1, i * .07)); buzz(220); },
  over() { [4, 2, 0].forEach((n, i) => tone(note(n), .7, "sine", .1, i * .22)); buzz(120); },
  tap() { tone(660, .06, "sine", .05); },
  rise() { tone(98, .45, "triangle", .14); tone(73, .5, "sine", .14, .05); buzz(70); },
  crumble() { tone(260, .12, "square", .04); tone(180, .15, "square", .04, .05); buzz(25); }
};

// ---------- game state ----------
let G = null, busy = false;
function newGame() {
  G = { board: E.emptyBoard(), next: [E.spawnGem(1), E.spawnGem(1)], score: 0, light: 0, hi: 1, drops: 0, bestChain: 0, stars: 0, until: riseEvery(0), mode: "endless", grabIn: 6 };
  themeTo(BIOMES[0]);
  // first game: start with an easy setup so the first merge happens fast
  if (!P.tutorial) { G.board[6][1] = 1; G.board[6][3] = 1; G.next = [1, 2]; }
}
// Grove Rush: Endless board against a countdown clock
function newRush() { newGame(); G.mode = "rush"; G.time = E.RUSH.start; }
// Each level gets its area's creature (Rootstones become creatures) and every 30th level is the area boss
const BOSS_DROPS = [65, 70, 75, 80, 115, 70, 110, 80, 75, 85]; // tuned by tools/bosssim.js
const LCACHE = {};
const themeTo = B => { if (typeof FX !== "undefined") FX.theme(B); else setTimeout(() => themeTo(B), 50); };
function levelData(n) {
  if (LCACHE[n]) return LCACHE[n];
  const base = LEVELS[n - 1], t = biomeOf(n), B = BIOMES[t], crit = 20 + t;
  let L;
  if (isAreaBoss(n)) {
    const rnd = LV.rng(n * 7919 + 13); let start;
    for (;;) { start = E.emptyBoard(); start[ROWS - 1] = Array(COLS).fill(40 + t); for (let r = ROWS - 3; r < ROWS - 1; r++) for (let c = 0; c < COLS; c++) start[r][c] = 1 + Math.floor(rnd() * 3); if (!findGroups(start).length) break; }
    L = { n, boss: true, areaBoss: true, top: 4, goal: { t: "boss", c: COLS, name: B.boss, icon: 40 + t }, start, rise: 0, rpr: 0, drops: BOSS_DROPS[t] };
  } else {
    const start = base.start.map(r => r.map(v => v === ROOT ? crit : v));
    if (n > 3 && !start.some(r => r.includes(crit))) { const c = Math.floor(LV.rng(n * 31)() * COLS); if (start[ROWS - 1][c]) start[ROWS - 1][c] = crit; }
    const has = start.some(r => r.includes(crit)) || base.rpr > 0;
    const tag = g => g && g.t === "roots" ? Object.assign({}, g, { crit: B.crits, icon: crit }) : g;
    // new levels (with .every) were tuned by a bot that plays against creatures, so no extra drops needed
    L = Object.assign({}, base, { start, goal: tag(base.goal), goal2: tag(base.goal2), drops: has && !base.every ? Math.ceil(base.drops * 1.12) : base.drops });
  }
  L.t = t; L.every = E.POWER[t] === "stone" ? (L.areaBoss ? 7 : 8) : (L.areaBoss ? 3 : 5); // creatures act every 5 drops (stone-makers every 8)
  return (LCACHE[n] = L);
}
const LVL = () => levelData(G.n);
// Goal progress for both goals (most levels have one; Challenge levels can have two)
function addProg(res, extra) { const L = LVL(), [a, z] = LV.gains(L, res); G.prog += a + (extra && L.goal.t === "roots" ? extra : 0); G.prog2 = (G.prog2 || 0) + z + (extra && L.goal2 && L.goal2.t === "roots" ? extra : 0); }
const won = () => G.mode === "level" && LV.won(LVL(), G.prog, G.prog2 || 0);
const grabEvery = () => G.mode === "level" ? LVL().every : 6;
const ENDLESS_MAX_CREATURES = 4; // most creatures allowed on the Endless board at once
function newLevel(n) {
  const L = levelData(n); themeTo(BIOMES[L.t]);
  G = { mode: "level", n, board: L.start.map(r => r.slice()), next: [LV.spawnFor(L.top, Math.random), LV.spawnFor(L.top, Math.random)],
    score: 0, light: 0, hi: E.highest(L.start), drops: 0, bestChain: 0, stars: 0, until: L.rise || null, left: L.drops, prog: 0, prog2: 0, grabIn: L.every };
  if (n === 1) G.next = [1, 1];
}
function nextGem() { return G.mode === "level" ? LV.spawnFor(LVL().top, Math.random) : E.spawnGem(G.hi); }
function saveGame() { save("gg_game", G && !E.isFull(G.board) ? G : null); }
const E = { emptyBoard, landingRow, isFull, highest, spawnGem, play, rise, riseEvery, rootsPerRow, blast, creatureTurn, hasCreature, isCreature, POWER, chainBlastCells, rushGain, RUSH };

// ---------- layout ----------
// Make the board as big as the screen allows: start from the width limit and shrink until
// the power-up buttons fit above a small strip kept free for tips.
function fit() {
  const root = document.documentElement.style, pw = $("powers");
  let c = Math.floor(Math.min((innerWidth - 24) / COLS, 80));
  for (; c > 36; c--) { root.setProperty("--cell", c + "px"); if (!pw || pw.getBoundingClientRect().bottom <= innerHeight - 44) break; }
}
addEventListener("resize", fit); fit();
const cellPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cell"));

// ---------- drawing ----------
function render(board, cls) {
  cls = cls || {};
  let h = "";
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = board[r][c], k = r * COLS + c;
    const rest = v >= 20 && G && G.grabIn === 1 ? "restless" : "";
    h += `<div class="cell">${v ? gemHTML(v, [cls[k] && cls[k].c, rest].filter(Boolean).join(" ")) : ""}</div>`;
  }
  $("board").innerHTML = h;
  // apply fall distances
  for (const k in cls) if (cls[k].d) { const el = $("board").children[k].firstChild; if (el) { el.style.setProperty("--d", cls[k].d); el.style.setProperty("--t", (110 + 55 * cls[k].d) + "ms"); } }
}
function renderHud() {
  renderPowers();
  $("score").textContent = G.score.toLocaleString();
  const lv = G.mode === "level";
  $("modeLbl").textContent = lv ? (LVL().areaBoss ? "BOSS · LEVEL " : LVL().boss ? "CHALLENGE " : "LEVEL ") + G.n : G.mode === "rush" ? "GROVE RUSH" : "ENDLESS GROVE";
  $("modeLbl").classList.toggle("boss", lv && LVL().boss);
  $("hudR").innerHTML = lv ? `<div class="drops${G.left <= 5 ? " low" : ""}"><span>DROPS</span><b>${G.left}</b></div>`
    : G.mode === "rush" ? `<div class="drops clock${G.time <= 10 ? " low" : ""}" id="clock"><span>TIME</span><b>${Math.ceil(G.time)}</b></div>`
    : `<div class="best">BEST ${Math.max(P.best, G.score).toLocaleString()}</div><div class="light">✦ ${(P.light + G.light).toLocaleString()}</div>`;
  const gl = $("goal");
  gl.hidden = !lv;
  if (lv) {
    const L = LVL(), g = L.goal, pr = Math.min(G.prog, g.c);
    if (!L.goal2) gl.innerHTML = `<span class="gicon">${goalIcon(g)}</span><span class="gtxt">${LV.goalText(g)}</span><span class="gnum">${pr.toLocaleString()}/${g.c.toLocaleString()}</span><i style="width:${100 * pr / g.c}%"></i>`;
    else { const g2 = L.goal2, p2 = Math.min(G.prog2 || 0, g2.c), half = (x, p) => `<span class="ghalf${p >= x.c ? " done" : ""}"><span class="gicon">${goalIcon(x)}</span><span class="gnum">${p >= x.c ? "✓" : p.toLocaleString() + "/" + x.c.toLocaleString()}</span></span>`;
      gl.innerHTML = half(g, pr) + half(g2, p2) + `<i style="width:${50 * (pr / g.c + p2 / g2.c)}%"></i>`; }
  }
  $("next1").innerHTML = gemHTML(G.next[0]); $("next2").innerHTML = gemHTML(G.next[1]);
  $("rise").hidden = G.until == null;
  if (G.until == null) return;
  const rs = $("rise"), danger = G.until <= 2 && G.board[0].some(v => v);
  rs.innerHTML = `<span>▲ NEW ROW</span><b>${G.until}</b>`; rs.className = "rise-pill" + (G.until <= 2 ? " warn" : "") + (danger ? " danger" : "");
  document.body.classList.toggle("nums", S.nums);
}
function cellCenter(r, c) { const s = cellPx(); return [c * s + s / 2, r * s + s / 2]; }
function floatText(r, c, txt) {
  const [x, y] = cellCenter(r, c), el = document.createElement("div");
  el.className = "float"; el.textContent = txt; el.style.left = x + "px"; el.style.top = y + "px";
  $("fx").appendChild(el); setTimeout(() => el.remove(), 950);
}
function callout(txt) { const el = document.createElement("div"); el.className = "callout"; el.textContent = txt; document.body.appendChild(el); setTimeout(() => el.remove(), 1050); }
function beam(r, c) {
  const s = cellPx(), h = document.createElement("div"), v = document.createElement("div");
  h.className = v.className = "beam";
  Object.assign(h.style, { left: 0, right: 0, top: (r * s + s * .3) + "px", height: s * .4 + "px" });
  Object.assign(v.style, { top: 0, bottom: 0, left: (c * s + s * .3) + "px", width: s * .4 + "px", background: "linear-gradient(180deg,#fff0,#fff,#fff0)" });
  $("fx").append(h, v); setTimeout(() => { h.remove(); v.remove(); }, 500);
}

// ---------- a turn ----------
// Animate merges, chains, Star Hearts, crumbling Rootstones and falling gems
async function animSteps(steps, cur) {
  for (const st of steps) {
    // 1) the matching gems shrink into the target
    const cls = {};
    for (const m of st.merges) { for (const [r, c] of m.cells) cls[r * COLS + c] = { c: "mout" }; cls[m.target[0] * COLS + m.target[1]] = { c: "mtarget" }; }
    for (const [r, c] of st.roots) cls[r * COLS + c] = { c: "mout" };
    if (st.roots.length) sfx.crumble();
    for (const [r, c] of st.hurt || []) cls[r * COLS + c] = { c: "hurt" };
    for (const [r, c] of st.boss || []) { cls[r * COLS + c] = { c: "mout" }; FX.burst(r, c, 6, true); }
    if ((st.hurt || []).length || (st.boss || []).length) { tone(110, .25, "square", .07); tone(80, .35, "triangle", .1, .05); FX.shake(2); buzz(60); }
    if ((st.boss || []).length) callout("BOSS HIT!");
    render(cur, cls);
    await sleep(240);
    // 2) the new brighter gem pops in
    const pcls = {};
    for (const m of st.merges) pcls[m.target[0] * COLS + m.target[1]] = { c: "pop" };
    const shown = st.afterMerge.map(r => r.slice());
    for (const b of st.bursts) shown[b.at[0]][b.at[1]] = 8;
    render(shown, pcls);
    for (const m of st.merges) { sfx.merge(st.chain, m.level); floatText(m.target[0], m.target[1], "+" + m.pts); FX.burst(m.target[0], m.target[1], m.level); }
    if (st.chain >= 2) callout("CHAIN ×" + st.chain + "!");
    if (st.chain >= 3) FX.shake(st.chain - 2);
    await sleep(320);
    // 3) Star Heart blasts its row and column
    if (st.bursts.length) {
      for (const b of st.bursts) { beam(b.at[0], b.at[1]); floatText(b.at[0], b.at[1], "+" + b.pts); }
      sfx.star(); callout("STAR HEART!"); FX.shake(4); for (const b of st.bursts) FX.burst(b.at[0], b.at[1], 8, true);
      render(st.afterMerge);
      await sleep(420);
    }
    // 4) gems fall into the gaps
    const fcls = {};
    for (const mv of st.moves) fcls[mv.to[0] * COLS + mv.to[1]] = { c: "fall", d: mv.to[0] - mv.from[0] };
    render(st.board, fcls);
    const far = st.moves.reduce((a, m) => Math.max(a, m.to[0] - m.from[0]), 0);
    if (far) await sleep(110 + 55 * far + 30);
    cur = st.board.map(r => r.slice());
  }
  return cur;
}

async function dropInto(col) {
  if (busy || !G) return;
  if (G.aim) return usePower(col);
  const gem = G.next[0], res = E.play(G.board, col, gem);
  if (!res) { buzz(30); return; }
  busy = true; setTip();
  $("next1").innerHTML = "";  // gem leaves the NEXT box the instant you tap
  sfx.drop();
  // falling gem
  const s = cellPx(), el = document.createElement("div");
  el.className = "falling"; el.innerHTML = gemHTML(gem); el.style.left = col * s + "px"; el.style.top = -s + "px";
  $("fx").appendChild(el);
  const ms = 90 + 40 * (res.row + 1);
  el.style.transitionDuration = ms + "ms";
  requestAnimationFrame(() => requestAnimationFrame(() => { el.style.transform = `translateY(${(res.row + 1) * s}px)`; }));
  await sleep(ms);
  el.remove();
  let cur = G.board.map(r => r.slice()); cur[res.row][col] = gem;
  render(cur, { [res.row * COLS + col]: { c: "land" } });
  await sleep(140);
  cur = await animSteps(res.steps, cur);
  G.board = res.board; G.score += res.score; G.light += res.light; G.drops++;
  G.bestChain = Math.max(G.bestChain, res.chain); G.stars += res.stars;
  G.hi = Math.max(G.hi, E.highest(G.board), ...res.steps.flatMap(st => st.merges.map(m => m.level)));
  G.next = G.next.slice(1).concat(nextGem());  // always 3 upcoming gems
  if (res.steps.length && !P.tutorial) { P.tutorial = true; saveAll(); }
  if (G.until != null) G.until--;
  if (G.mode === "level") { G.left--; addProg(res); }
  if (G.mode === "rush") addTime(E.rushGain(res), res);
  if (G.mode !== "level") await comboBlast(res);
  render(G.board); renderHud();
  if (won()) { busy = false; levelEnd(true); return; }
  if (await creatureMaybe() && won()) { busy = false; levelEnd(true); return; }
  if (E.isFull(G.board)) { busy = false; G.mode === "level" ? levelEnd(false, "full") : gameOver(); return; }
  if (G.until != null && G.until <= 0 && !(await riseRow())) { busy = false; G.mode === "level" ? levelEnd(false, "full") : gameOver(); return; }
  if (won()) { busy = false; levelEnd(true); return; }
  if (G.mode === "level" && G.left <= 0) { busy = false; levelEnd(false, "drops"); return; }
  renderHud(); saveGame();
  busy = false; setTip();
}

// A creature's turn: it reaches out and grabs a gem next to it (or turns one to stone)
function tendril(fr, fc, tr, tc, color) {
  const s = cellPx(), x1 = fc * s + s / 2, y1 = fr * s + s / 2, x2 = tc * s + s / 2, y2 = tr * s + s / 2;
  const el = document.createElement("div"); el.className = "tendril";
  Object.assign(el.style, { left: x1 + "px", top: y1 + "px", width: Math.hypot(x2 - x1, y2 - y1) + "px", transform: `rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)`, "--tc": color });
  $("fx").appendChild(el); setTimeout(() => el.remove(), 600);
}
async function creatureMaybe() {
  if (!E.hasCreature(G.board)) { G.grabIn = grabEvery(); return false; }
  G.grabIn = (G.grabIn || grabEvery()) - 1;
  if (G.grabIn > 0) { render(G.board); return false; }
  G.grabIn = grabEvery();
  const res = E.creatureTurn(G.board); if (!res) return false;
  const f = res.first, s = cellPx();
  for (const a of f.acts) {
    const [fr, fc] = a.from, [tr, tc] = a.to;
    tendril(fr, fc, tr, tc, BIOMES[a.type].color);
    const el = $("board").children[tr * COLS + tc].firstChild;
    if (a.power === "stone") { if (el) el.classList.add("petrify"); floatText(tr, tc, "STONE!"); }
    else { if (el) { el.style.transition = "transform .42s ease-in, opacity .42s"; el.style.transform = `translate(${(fc - tc) * s}px,${(fr - tr) * s}px) scale(.15)`; el.style.opacity = 0; } floatText(fr, fc, "GRAB!"); }
  }
  sfx.snatch(f.power);
  await sleep(500);
  render(f.afterClear);
  const fcls = {}; let far = 0;
  for (const mv of f.moves) { const d = mv.to[0] - mv.from[0]; fcls[mv.to[0] * COLS + mv.to[1]] = { c: "fall", d }; far = Math.max(far, d); }
  render(f.board, fcls); if (far) await sleep(110 + 55 * far + 30);
  await animSteps(res.steps, f.board.map(r => r.slice()));
  G.board = res.board; G.score += res.score; G.light += res.light;
  if (G.mode === "level") addProg(res);
  render(G.board); renderHud();
  return true;
}

// Endless pressure: a row of gems and Rootstones pushes up from the bottom
async function riseRow() {
  // in levels, the area's creature rises; in Endless, creatures from any area sometimes replace Rootstones
  // Endless is capped at ENDLESS_MAX_CREATURES on the board at once (counting ones already there), so they can't pile up
  let crits = G.board.reduce((n, row) => n + row.filter(E.isCreature).length, 0);
  const kind = G.mode === "level" ? () => 20 + LVL().t : rnd => (G.drops >= 25 && crits < ENDLESS_MAX_CREATURES && rnd() < .3) ? (crits++, 20 + Math.floor(rnd() * BIOMES.length)) : ROOT;
  const r = E.rise(G.board, G.mode === "level" ? LVL().rpr : E.rootsPerRow(G.drops), Math.random, kind);
  if (!r) return false;
  sfx.rise(); FX.shake(1);
  const cls = {};
  for (let k = 0; k < ROWS * COLS; k++) cls[k] = { c: "rise" };
  render(r.before, cls);
  await sleep(420);
  await animSteps(r.steps, r.before.map(x => x.slice()));
  G.board = r.board; G.score += r.score; G.light += r.light; G.until = G.mode === "level" ? LVL().rise : E.riseEvery(G.drops);
  if (G.mode === "level") addProg(r);
  render(G.board);
  return true;
}

// ---------- input: tap a column; long-press a gem to see what it becomes ----------
(function input() {
  let h = "";
  for (let c = 0; c < COLS; c++) h += `<div class="col" data-c="${c}"></div>`;
  $("cols").innerHTML = h;
  let timer = null, longed = false, active = null;
  const clear = () => { clearTimeout(timer); if (active) active.classList.remove("on"); active = null; };
  $("cols").addEventListener("pointerdown", e => {
    const col = e.target.closest(".col"); if (!col || busy) return;
    active = col; col.classList.add("on"); longed = false;
    const rect = $("cols").getBoundingClientRect(), r = Math.floor((e.clientY - rect.top) / cellPx()), c = +col.dataset.c;
    tapRow = Math.max(0, Math.min(ROWS - 1, r));
    if (G && G.aim === "row") { col.classList.remove("on"); const hl = document.createElement("div"); hl.className = "rowhl"; hl.style.top = tapRow * cellPx() + "px"; hl.style.height = cellPx() + "px"; $("fx").appendChild(hl); setTimeout(() => hl.remove(), 350); return; }
    timer = setTimeout(() => { longed = true; showHold(r, c); }, 450);
  });
  $("cols").addEventListener("pointerup", e => {
    const col = active; clear();
    if (longed) { $("hold").hidden = true; return; }
    if (col) dropInto(+col.dataset.c);
  });
  $("cols").addEventListener("pointerleave", () => { clear(); $("hold").hidden = true; });
  $("cols").addEventListener("pointercancel", () => { clear(); $("hold").hidden = true; });
})();
function showHold(r, c) {
  const v = G && G.board[r] && G.board[r][c];
  if (!v) return;
  const el = $("hold");
  el.innerHTML = v === 9 ? `<div class="chip">${gemHTML(9)}</div> Rootstone: make a merge next to it to break it`
    : v === 8 ? `<div class="chip">${gemHTML(8)}</div> Star Heart clears its row and column`
    : v === 7 ? `3 <div class="chip">${gemHTML(7)}</div> make a <div class="chip">${gemHTML(8)}</div> Star Heart!`
    : `3 <div class="chip">${gemHTML(v)}</div> ${GEMS[v].name} make <div class="chip">${gemHTML(v + 1)}</div> ${GEMS[v + 1].name}`;
  el.hidden = false; buzz(10);
}
function setTip() {
  if (G && !P.pwHint && P.tutorial && !busy) { $("tip").innerHTML = "<b>New!</b> Tap <b>💥 Row Bomb</b> or <b>⚡ Column Zap</b> below, then tap a column."; return; }
  const t = $("tip"), old = document.querySelector(".hand");
  if (old) old.remove();
  const hand = (c, r) => { const s = cellPx(), hnd = document.createElement("div"); hnd.className = "hand"; hnd.textContent = "👇"; hnd.style.left = (c * s + s / 2 - 19) + "px"; hnd.style.top = (r * s) + "px"; $("fx").appendChild(hnd); };
  if (G.mode === "level") {
    const tips = { 1: G.drops === 0 ? "Tap a column to drop the gem.<br><b>Drop the Ember between the two Embers!</b>" : "<b>3 matching gems</b> touching side-by-side or up-and-down <b>merge</b> into a brighter gem.",
      2: "Merge 3 <b>Sap</b> gems to make a <b>Tide</b>.<br>Plan ahead with the <b>NEXT</b> gems!",
      3: "Gray <b>Rootstones</b> can't merge.<br>Make a merge <b>right next to one</b> to break it!" };
    t.innerHTML = tips[G.n] || "";
    if (G.n === 1 && G.drops === 0) hand(1, 5);
    return;
  }
  if (G.mode === "rush" && !P.rushHint && G.drops < 3) { t.innerHTML = "<b>Beat the clock!</b> Every merge adds time.<br>Make <b>2 merges from one drop</b> for a <b>COMBO BLAST</b>!"; return; }
  if (P.tutorial) { t.innerHTML = ""; return; }
  t.innerHTML = G.drops === 0 ? "Tap a column to drop the gem.<br><b>Drop it between the two Embers!</b>" : "<b>3 matching gems</b> touching side-by-side or up-and-down <b>merge</b> into a brighter gem.";
  if (G.drops === 0) hand(2, 4);
}

// ---------- screens ----------
function show(id) { if (G) { G.aim = null; document.body.classList.remove("aiming"); } for (const s of ["home", "pause", "over", "help", "map"]) $(s).hidden = s !== id; $("app").style.visibility = id && id !== "pause" && id !== "over" ? "hidden" : ""; }
function goalIcon(g) { return g.t === "chain" ? `<span class="gstar">×${g.l}</span>` : g.t === "make" ? `<span class="chip">${gemHTML(g.l)}</span>` : g.t === "roots" || g.t === "boss" ? `<span class="chip">${gemHTML(g.icon || 9)}</span>` : `<span class="gstar">★</span>`; }
const starRow = (n, big) => [1, 2, 3].map(i => `<span class="st${i <= n ? " on" : ""}${big ? " big" : ""}" style="animation-delay:${big ? i * 0.35 : 0}s">★</span>`).join("");
function settingsScreen() {
  $("help").innerHTML = `<div class="h2">Settings</div>${toggles()}
    <div class="resethead">RESET</div>
    <div class="row"><button class="btn danger" id="rsLevels">RESET LEVELS</button><button class="btn danger" id="rsEndless">RESET ENDLESS</button></div>
    <button class="btn cyan" id="hb">BACK</button>`;
  show("help"); $("hb").onclick = homeScreen;
  $("rsLevels").onclick = () => confirmReset("levels");
  $("rsEndless").onclick = () => confirmReset("endless");
}
// Ask before wiping anything. Light and power-ups are kept either way.
function confirmReset(which) {
  const lv = which === "levels";
  $("help").innerHTML = `<div class="h2">Reset ${lv ? "Levels" : "Endless"}?</div>
    <div class="card">${lv ? `This sends you back to <b>Level 1</b> at the start of the Forest Path and clears any level you have in progress.`
      : `This sets your <b>Endless best score</b> back to 0 and clears any Endless game in progress.`}<br><br>Your <b>✦ Light</b> and <b>power-ups</b> are kept. This can't be undone.</div>
    <button class="btn danger big" id="rsYes">YES, RESET</button><button class="btn cyan" id="rsNo">CANCEL</button>`;
  $("rsNo").onclick = settingsScreen;
  $("rsYes").onclick = () => {
    const saved = load("gg_game", null);
    if (lv) { P.level = 1; P.stars = {}; if (saved && saved.mode === "level") save("gg_game", null); }
    else { P.best = 0; if (saved && saved.mode !== "level") save("gg_game", null); }
    saveAll(); sfx.tap(); callout(lv ? "LEVELS RESET" : "ENDLESS RESET"); homeScreen();
  };
}
function toggles() {
  const t = (k, label) => `<button class="toggle${S[k] ? " on" : ""}" data-t="${k}">${label}<i>${S[k] ? "ON" : "OFF"}</i></button>`;
  return t("sound", "Sound effects") + t("music", "Music") + t("buzz", "Vibrate") + t("nums", "Show numbers on gems");
}
document.addEventListener("click", e => {
  const t = e.target.closest(".toggle"); if (!t) return;
  S[t.dataset.t] = !S[t.dataset.t]; saveAll(); sfx.tap();
  t.classList.toggle("on", S[t.dataset.t]); t.querySelector("i").textContent = S[t.dataset.t] ? "ON" : "OFF";
  document.body.classList.toggle("nums", S.nums);
});
function homeScreen() {
  const saved = load("gg_game", null);
  let row = ""; for (let i = 1; i <= 8; i++) row += `<div class="chip">${gemHTML(i)}</div>`;
  const lvl = Math.min(P.level, LEVELS.length);
  const sv = saved ? (saved.mode === "level" ? "CONTINUE LEVEL " + saved.n : saved.mode === "rush" ? "CONTINUE RUSH" : "CONTINUE ENDLESS") : "";
  $("home").innerHTML = `<div class="gemrow">${row}</div>
    <h1 class="title">Glowstone<br>Grove</h1><div class="subtitle">DROP · MERGE · GLOW</div>
    <div class="ghead"><div class="glight">✦ ${P.light.toLocaleString()}</div><div class="gstars">💥 ${P.inv.row} &nbsp; ⚡ ${P.inv.col}</div></div>
    ${saved ? `<button class="btn lime" id="contBtn">${sv}</button>` : ""}
    <button class="btn ${saved ? "cyan" : "lime"} big" id="lvlBtn">PLAY LEVEL ${lvl}</button>
    <div class="row"><button class="btn cyan" id="mapBtn">FOREST PATH</button><button class="btn cyan" id="playBtn">ENDLESS</button></div>
    <button class="btn gold big" id="rushBtn">⏱ GROVE RUSH</button>
    <button class="btn cyan big" id="questBtn">💎 MATCH QUEST <small>TEST</small></button>
    <div class="stats">ENDLESS BEST <span class="g">${P.best.toLocaleString()}</span> &nbsp;·&nbsp; RUSH BEST <span class="g">${P.rushBest.toLocaleString()}</span></div>
    <div class="row"><button class="btn gold" id="shopBtn">SHOP</button><button class="btn ghost" id="helpBtn">HELP</button><button class="btn ghost" id="setBtn">SETTINGS</button></div>`;
  show("home");
  if (saved) $("contBtn").onclick = () => { G = saved; start(); };
  $("playBtn").onclick = () => { newGame(); start(); };
  $("rushBtn").onclick = () => { newRush(); start(); };
  $("questBtn").onclick = () => Quest.open();
  $("lvlBtn").onclick = () => levelIntro(lvl);
  $("mapBtn").onclick = () => mapScreen();
  $("shopBtn").onclick = () => shopScreen(homeScreen);
  $("helpBtn").onclick = helpScreen;
  $("setBtn").onclick = settingsScreen;
}
function helpScreen() {
  let ch = ""; for (let i = 1; i <= 8; i++) ch += `<div><div class="chip">${gemHTML(i)}</div>${GEMS[i].name}</div>`;
  $("help").innerHTML = `<div class="h2">How to Play</div><div class="card">
    <p><b>Tap a column</b> to drop the next gem into it.</p>
    <p><b>3 or more</b> matching gems touching (side-by-side or up-and-down) <b>merge</b> into one brighter gem, right where your gem landed.</p>
    <p>Merges can set off <b>chains</b>. Each link in the chain multiplies your score.</p>
    <div class="chain">${ch}</div>
    <p>Three <b>Moons</b> make a <b>Star Heart</b>, which clears its whole row and column.</p>
    <p><b>Every few drops a new row rises</b> from the bottom with gray <b>Rootstones</b>. They can't merge; make a merge right next to one to break it. Watch the <b>▲ NEW ROW</b> counter.</p>
    <p><b>Creatures</b> live in each area of the Forest Path. Every few drops one reaches out to <b>grab</b> a gem beside it (some grab two, some turn gems to stone). Break them with a merge right beside them. Each area ends with a <b>boss</b> across the bottom row.</p>
    <p><b>⏱ Grove Rush:</b> beat the clock! Every merge adds time. Make <b>2 or more merges from one drop</b> for a <b>COMBO BLAST</b> that clears the gems around it (Rush and Endless).</p>
    <p><b>Power-ups:</b> 💥 <b>Row Bomb</b>: tap any row to blast it clean. ⚡ <b>Column Zap</b> clears a whole column. Using one doesn't cost a drop. Buy more with ✦ Light in the <b>Shop</b>.</p>
    <p>If a row rises while a gem sits in the <b>top row</b>, or every column is full, the game ends. <b>Hold your finger on a gem</b> to see what it becomes.</p></div>
    <button class="btn cyan" id="hb">BACK</button>`;
  show("help"); $("hb").onclick = homeScreen;
}
function pauseScreen() {
  if (busy) return;
  $("pause").innerHTML = `<div class="h2">Paused</div><button class="btn lime" id="resBtn">RESUME</button>${toggles()}
    <div class="row"><button class="btn ghost" id="restBtn">RESTART</button><button class="btn ghost" id="homeBtn">HOME</button></div>`;
  show("pause");
  $("resBtn").onclick = () => show(null);
  $("restBtn").onclick = () => { if (G.mode === "level") newLevel(G.n); else if (G.mode === "rush") newRush(); else newGame(); start(); };
  $("homeBtn").onclick = () => { saveGame(); homeScreen(); };
}

// ---------- Journey Mode ----------
// ---------- forest path: beat a level and a glowing wisp travels up to the next one ----------
const DECOR = [
  { c: "#FFD447", s: `<rect x="18.5" y="20" width="3" height="18" fill="#8a6a4a"/><rect x="12" y="8" width="16" height="15" rx="4" fill="#FFD447" stroke="#8a6a2a" stroke-width="2"/><path d="M14 8 L20 2 L26 8Z" fill="#8a6a2a"/>` },
  { c: "#3FE0FF", s: `<rect x="17" y="22" width="6" height="14" rx="2" fill="#E8F6FF"/><path d="M6 23 Q20 2 34 23Z" fill="#3FE0FF"/><circle cx="15" cy="16" r="2.2" fill="#fff"/><circle cx="24" cy="13" r="1.8" fill="#fff"/>` },
  { c: "#A35CFF", s: `<path d="M20 38 L13 16 L20 3 L27 16Z" fill="#A35CFF" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><path d="M11 38 L7 26 L11 18 L15 26Z" fill="#c79bff"/><path d="M29 38 L26 28 L30 21 L34 28Z" fill="#c79bff"/>` },
  { c: "#FF5FC8", s: `<path d="M20 22 L20 38" stroke="#4CFF7A" stroke-width="2.5"/>${[0, 1, 2, 3, 4].map(k => { const a = k * 1.2566 - 1.57; return `<circle cx="${(20 + 7 * Math.cos(a)).toFixed(1)}" cy="${(15 + 7 * Math.sin(a)).toFixed(1)}" r="5.5" fill="#FF5FC8"/>`; }).join("")}<circle cx="20" cy="15" r="3.5" fill="#FFF3B0"/>` },
  { c: "#4CFF7A", s: `<rect x="18" y="26" width="4" height="12" fill="#7a5638"/><circle cx="20" cy="17" r="12" fill="#2fae5c"/><circle cx="14" cy="14" r="2" fill="#D9FF6B"/><circle cx="25" cy="19" r="2" fill="#D9FF6B"/><circle cx="21" cy="10" r="1.6" fill="#D9FF6B"/>` }
];
const nodeX = n => Math.round(Math.sin(n * 0.85) * 80);
async function mapScreen(from) {
  const top = Math.min(LEVELS.length, P.level + 12), arrive = from ? from + 1 : 0;
  let h = "";
  for (let n = top; n >= 1; n--) {
    const L = levelData(n), open = n <= P.level, done = n < P.level || P.stars[n];
    const x = nodeX(n), side = x > 0 ? -1 : 1, d = DECOR[n % DECOR.length];
    const lit = open && n !== arrive;
    h += `<div class="node-row" style="transform:translateX(${x}px)">
      <svg class="deco${lit ? " lit" : ""}" data-n="${n}" viewBox="0 0 40 40" style="--dc:${d.c};transform:translate(calc(-50% + ${side * 96}px),-50%)">${d.s}</svg>
      <button class="node${open ? "" : " locked"}${n === P.level && !arrive ? " cur" : ""}${n === arrive ? " pending" : ""}${done && n !== P.level ? " done" : ""}${L.areaBoss ? " boss" : ""}" data-n="${n}" ${open ? "" : "disabled"}>${L.areaBoss ? "<small>BOSS</small>" : L.boss ? "<small>★</small>" : ""}${open ? n : "🔒"}</button></div>`;
    if ((n - 1) % 30 === 0) { const B = BIOMES[biomeOf(n)]; h += `<div class="areabanner" style="--ac:${B.color}"><span class="chip">${gemHTML(20 + biomeOf(n))}</span>${B.area.toUpperCase()}</div>`; }
  }
  $("map").innerHTML = `<div class="maphead"><button class="icon-btn" id="mapBack">←</button><div class="h2">Forest Path</div><div class="mstars">✦ ${P.light.toLocaleString()}</div></div><div class="path" id="path"><svg class="trail" id="trail"></svg>${h}</div>`;
  show("map");
  $("mapBack").onclick = homeScreen;
  $("map").querySelectorAll(".node:not(.locked)").forEach(b => b.onclick = () => { if (!busyMap) levelIntro(+b.dataset.n); });
  drawTrail(arrive);
  if (!from) { const c = $("map").querySelector(".node.cur"); if (c) c.scrollIntoView({ block: "center" }); return; }
  // travel from the level just beaten to the next one
  busyMap = true;
  const path = $("path"), a = path.querySelector(`.node[data-n="${from}"]`), b = path.querySelector(`.node[data-n="${arrive}"]`);
  a.scrollIntoView({ block: "center" });
  const pos = el => { const p = path.getBoundingClientRect(), r = el.getBoundingClientRect(); return [r.left - p.left + r.width / 2, r.top - p.top + r.height / 2]; };
  const w = document.createElement("div"); w.className = "wisp"; path.appendChild(w);
  const [ax, ay] = pos(a), [bx, by] = pos(b);
  w.style.left = ax + "px"; w.style.top = ay + "px";
  await sleep(450);
  w.style.transition = "left 1.5s ease-in-out, top 1.5s ease-in-out";
  w.style.left = bx + "px"; w.style.top = by + "px";
  b.scrollIntoView({ block: "center", behavior: "smooth" });
  [0, 4, 7].forEach((k, i) => tone(392 * Math.pow(2, k / 12), .6, "sine", .06, i * .4));
  const trailT = setInterval(() => { const r = w.getBoundingClientRect(); FX.burstXY(r.left + r.width / 2, r.top + r.height / 2, ["#D9FF6B", "#FFD447", "#FFFFFF"], 3, false); }, 90);
  await sleep(1550);
  clearInterval(trailT);
  b.classList.remove("pending"); b.classList.add("cur", "arrived");
  const dec = path.querySelector(`.deco[data-n="${arrive}"]`); if (dec) dec.classList.add("lit");
  drawTrail(0);
  const r = b.getBoundingClientRect(); FX.burstXY(r.left + r.width / 2, r.top + r.height / 2, ["#7CFF6B", "#FFD447", "#FFFFFF"], 36, true);
  [0, 4, 7, 12].forEach((k, i) => tone(523 * Math.pow(2, k / 12), .7, "triangle", .08, i * .08)); buzz(60);
  w.remove();
  await sleep(900);
  busyMap = false;
  if (!$("map").hidden) levelIntro(arrive);
}
let busyMap = false;
// glowing trail through the passed levels; dim dashes ahead
function drawTrail(arrive) {
  const path = $("path"), svg = $("trail"); if (!path || !svg) return;
  const p = path.getBoundingClientRect();
  svg.setAttribute("width", p.width); svg.setAttribute("height", path.scrollHeight);
  const nodes = [...path.querySelectorAll(".node")].map(el => { const r = el.getBoundingClientRect(); return { n: +el.dataset.n, x: r.left - p.left + r.width / 2, y: r.top - p.top + r.height / 2 }; }).sort((a, b) => a.n - b.n);
  let d = "";
  for (let i = 0; i + 1 < nodes.length; i++) {
    const a = nodes[i], b = nodes[i + 1], lit = b.n <= P.level && b.n !== arrive;
    d += `<path class="${lit ? "lit" : "dim"}" d="M${a.x} ${a.y} C${a.x} ${(a.y + b.y) / 2} ${b.x} ${(a.y + b.y) / 2} ${b.x} ${b.y}"/>`;
  }
  svg.innerHTML = d;
}
function levelIntro(n) {
  const L = levelData(n), B = BIOMES[L.t], pw = E.POWER[L.t];
  const does = pw === "grab2" ? "grab <b>two gems</b>" : pw === "stone" ? "turn a gem next to them <b>to stone</b>" : "<b>grab a gem</b> next to them";
  const hasCrit = L.start.some(r => r.some(v => v >= 20)) || L.rpr > 0;
  const tip = L.areaBoss ? `<div class="card tipcard">${B.boss} fills the bottom row. Each part takes <b>2 hits</b>: make merges right beside it. It will ${does.replace("them", "it")} every <b>${L.every}</b> drops. <b>Row Bombs and Column Zaps can't hurt it!</b></div>`
    : hasCrit ? `<div class="card tipcard crittip"><span class="chip">${gemHTML(20 + L.t)}</span><span><b>${B.crits}</b> ${does} every ${L.every} drops. Break them with a merge right beside them. Bombs and Zaps can't hurt them.</span></div>` : "";
  $("over").innerHTML = `${(n - 1) % 30 === 0 ? `<div class="areaname" style="--ac:${B.color}">AREA ${L.t + 1} · ${B.area.toUpperCase()}</div>` : ""}${L.areaBoss ? `<div class="bossbadge">AREA BOSS</div><div class="bossname">${B.boss}</div>` : L.boss ? `<div class="bossbadge">CHALLENGE</div>` : ""}<div class="h2">Level ${n}</div>
    <div class="card goalcard"><div class="bigicon">${goalIcon(L.goal)}</div><div class="gbig">${LV.goalText(L.goal)}</div>${L.goal2 ? `<div class="gand">AND</div><div class="bigicon">${goalIcon(L.goal2)}</div><div class="gbig">${LV.goalText(L.goal2)}</div>` : ""}<div>in <b>${L.drops}</b> drops</div>${L.tw && L.tw.length ? `<div class="twists">${L.tw.map(x => LV.TWIST_NAMES[x]).filter(Boolean).join(" · ")}</div>` : ""}${L.rise ? `<div class="warnline">▲ New rows rise every ${L.rise} drops</div>` : ""}</div>${tip}
    <div class="stats">Power-ups: 💥 ${P.inv.row} &nbsp; ⚡ ${P.inv.col}</div>
    <button class="btn lime big" id="goBtn">PLAY</button><button class="btn cyan" id="backBtn">FOREST PATH</button>`;
  show("over");
  themeTo(B);
  $("app").style.visibility = "hidden";
  $("goBtn").onclick = () => { sfx.tap(); newLevel(n); start(); };
  $("backBtn").onclick = () => mapScreen();
}

// ---------- power-ups: Row Bomb (tap any row to clear it) and Column Zap ----------
const POWERS = {
  row: { icon: "💥", name: "Row Bomb", short: "Row", cost: 60, desc: "Tap any row on the board to blast it clean.", aim: "Tap any <b>row</b> on the board to blast it with the <b>Row Bomb</b>." },
  col: { icon: "⚡", name: "Column Zap", short: "Column", cost: 50, desc: "Zap any column completely clean.", aim: "Tap a column to <b>zap</b> it clean." }
};
function renderPowers() {
  for (const k of ["row", "col"]) {
    const el = $(k === "row" ? "pRow" : "pCol"), p = POWERS[k];
    el.innerHTML = `${p.icon}<span>${p.name.toUpperCase()}</span><b>${P.inv[k]}</b>`;
    el.classList.toggle("on", !!G && G.aim === k);
    el.classList.toggle("hint", !P.pwHint);
  }
}
function aimPower(k) {
  if (busy || !G) return;
  if (P.inv[k] <= 0) { buzz(30); sfx.tap(); $("tip").innerHTML = `Out of ${POWERS[k].name}s. Buy more in the <b>Shop</b>.`; return; }
  G.aim = G.aim === k ? null : k; sfx.tap();
  if (!P.pwHint) { P.pwHint = true; saveAll(); }
  document.body.classList.toggle("aiming", !!G.aim);
  renderPowers();
  if (G.aim) $("tip").innerHTML = POWERS[k].aim; else setTip();
}
$("pRow").onclick = () => aimPower("row");
$("pCol").onclick = () => aimPower("col");
function lineBeam(kind, i) {
  const s = cellPx(), el = document.createElement("div"); el.className = "beam";
  if (kind === "row") Object.assign(el.style, { left: 0, right: 0, top: (i * s + s * .2) + "px", height: s * .6 + "px" });
  else Object.assign(el.style, { top: 0, bottom: 0, left: (i * s + s * .2) + "px", width: s * .6 + "px", background: "linear-gradient(180deg,#fff0,#fff,#fff0)", boxShadow: "0 0 30px #fff,0 0 60px #3FE0FF" });
  $("fx").appendChild(el); setTimeout(() => el.remove(), 500);
}
let tapRow = ROWS - 1;
async function usePower(col) {
  if (busy) return;
  const kind = G.aim; G.aim = null; document.body.classList.remove("aiming");
  P.inv[kind]--; saveAll(); busy = true; renderPowers(); $("tip").innerHTML = "";
  const s = cellPx();
  let cells, line;
  if (kind === "row") {
    // the row the player tapped
    line = tapRow;
    const el = document.createElement("div"); el.className = "pbomb pbombrow"; el.textContent = "💥";
    el.style.left = (COLS / 2 - .5) * s + "px"; el.style.top = line * s + "px"; el.style.width = el.style.height = s + "px"; $("fx").appendChild(el);
    tone(300, .3, "sine", .06);
    await sleep(220); el.remove();
    cells = [...Array(COLS).keys()].map(c => [line, c]);
  } else { line = col; cells = [...Array(ROWS).keys()].map(r => [r, col]); tone(1200, .25, "sawtooth", .03); }
  const res = E.blast(G.board, cells), cls = {};
  for (const [r, c] of res.first.cleared) cls[r * COLS + c] = { c: "mout" };
  render(G.board, cls); lineBeam(kind, line);
  tone(90, .4, "triangle", .2); tone(60, .5, "sine", .2, .03); buzz(90); FX.shake(3);
  for (const [r, c] of res.first.cleared) { const v = G.board[r][c]; FX.burst(r, c, v >= 1 && v <= 8 ? v : 7); }
  if (res.first.cleared.length) floatText(kind === "row" ? line : Math.floor(ROWS / 2), kind === "row" ? Math.floor(COLS / 2) : col, "+" + res.first.cleared.length * 15);
  await sleep(300);
  render(res.first.afterClear);
  const fcls = {}; let far = 0;
  for (const mv of res.first.moves) { const dd = mv.to[0] - mv.from[0]; fcls[mv.to[0] * COLS + mv.to[1]] = { c: "fall", d: dd }; far = Math.max(far, dd); }
  render(res.first.board, fcls);
  if (far) await sleep(110 + 55 * far + 30);
  await animSteps(res.steps, res.first.board.map(r => r.slice()));
  G.board = res.board; G.score += res.score; G.light += res.light; G.stars += res.stars;
  G.hi = Math.max(G.hi, E.highest(G.board));
  if (G.mode === "level") addProg(res, res.first.roots);
  render(G.board); renderHud(); saveGame();
  busy = false; setTip();
  if (won()) levelEnd(true);
}

// ---------- Grove Rush clock + combo blasts ----------
// Give time back and show "+Ns" by the last merge
function addTime(sec, res) {
  if (!sec || G.mode !== "rush") return;
  G.time = Math.min(E.RUSH.max, G.time + sec);
  const st = res && res.steps && res.steps[res.steps.length - 1], m = st && st.merges[st.merges.length - 1];
  if (m) setTimeout(() => floatText(Math.max(0, m.target[0] - 1), m.target[1], "+" + sec + "s"), 120);
  renderClock();
}
// 2+ merges from one drop: blast the gems around the last merged gem (Endless and Rush)
async function comboBlast(res) {
  const bl = E.chainBlastCells(res); if (!bl) return;
  const [ar, ac] = bl.at, out = E.blast(G.board, bl.cells), cls = {};
  for (const [r, c] of out.first.cleared) cls[r * COLS + c] = { c: "mout" };
  render(G.board, cls);
  document.querySelectorAll(".callout").forEach(x => x.remove());
  callout("COMBO BLAST!"); document.querySelector(".callout").classList.add("gold");
  tone(90, .4, "triangle", .2); tone(60, .5, "sine", .2, .03); tone(880, .25, "square", .04, .05); buzz(120); FX.shake(5);
  const v0 = G.board[ar][ac]; FX.burst(ar, ac, v0 >= 1 && v0 <= 8 ? v0 : 7, true);
  for (const [r, c] of out.first.cleared) { const v = G.board[r][c]; FX.burst(r, c, v >= 1 && v <= 8 ? v : 7); }
  document.body.classList.remove("flash"); void document.body.offsetWidth; document.body.classList.add("flash");
  await sleep(320);
  render(out.first.afterClear);
  const fcls = {}; let far = 0;
  for (const mv of out.first.moves) { const d = mv.to[0] - mv.from[0]; fcls[mv.to[0] * COLS + mv.to[1]] = { c: "fall", d }; far = Math.max(far, d); }
  render(out.first.board, fcls);
  if (far) await sleep(110 + 55 * far + 30);
  await animSteps(out.steps, out.first.board.map(r => r.slice()));
  G.board = out.board; G.score += out.score; G.light += out.light; G.stars += out.stars;
  G.hi = Math.max(G.hi, E.highest(G.board)); G.blasts = (G.blasts || 0) + 1;
  if (G.mode === "rush") addTime(E.RUSH.blast + E.rushGain(out), out.steps.length ? out : res);
}
function renderClock() {
  const el = $("clock"); if (!el || !G || G.mode !== "rush") return;
  el.querySelector("b").textContent = Math.ceil(G.time); el.classList.toggle("low", G.time <= 10);
}
// the clock only runs while you're playing (not during animations, menus, pause or with the app in the background)
setInterval(() => {
  if (!G || G.mode !== "rush" || busy || document.hidden || !$("pause").hidden || !$("over").hidden || $("app").style.visibility === "hidden") return;
  const before = Math.ceil(G.time);
  G.time = Math.max(0, G.time - 0.1);
  if (Math.ceil(G.time) < before && G.time <= 10 && G.time > 0) tone(1000, .06, "square", .03);
  renderClock();
  if (G.time <= 0) gameOver("time");
}, 100);

// ---------- shop ----------
function shopScreen(back) {
  $("help").innerHTML = `<div class="h2">Shop</div><div class="glight big">✦ ${P.light.toLocaleString()}</div>
    ${["row", "col"].map(k => { const p = POWERS[k]; return `<div class="item"><div class="iicon">${p.icon}</div><div class="itxt"><b>${p.name}</b><span>${p.desc}</span><span class="own">You have ${P.inv[k]}</span></div>
      <button class="btn ${P.light >= p.cost ? "gold" : "ghost"} buy" data-k="${k}">✦ ${p.cost}</button></div>`; }).join("")}
    <div class="stats">Use them during any game with the<br><b class="g">💥 ROW BOMB</b> and <b class="g">⚡ COLUMN ZAP</b><br>buttons under the board.</div>
    <button class="btn cyan" id="sb">DONE</button>`;
  show("help");
  $("help").querySelectorAll(".buy").forEach(b => b.onclick = () => {
    const k = b.dataset.k, p = POWERS[k];
    if (P.light < p.cost) { buzz(30); b.classList.remove("nope"); void b.offsetWidth; b.classList.add("nope"); return; }
    P.light -= p.cost; P.inv[k]++; saveAll();
    [0, 4, 7].forEach((n, i) => tone(523 * Math.pow(2, n / 12), .3, "sine", .08, i * .06));
    const r = b.getBoundingClientRect(); FX.burstXY(r.left + r.width / 2, r.top + r.height / 2, ["#FFD447", "#FFFFFF"], 16, false);
    shopScreen(back);
  });
  $("sb").onclick = back;
}

function levelEnd(win, why) {
  const n = G.n, L = LVL();
  let st = 0;
  if (win) {
    G.light += 20 + (L.boss ? 50 : 0);
    P.stars[n] = 1; P.level = Math.max(P.level, Math.min(n + 1, LEVELS.length));
    sfx.win();
  } else sfx.over();
  P.light += G.light; P.games++; saveAll(); save("gg_game", null);
  const g = L.goal;
  $("over").innerHTML = win
    ? `<div class="h2">${L.areaBoss ? L.goal.name + " Defeated!" : L.boss ? "Challenge Cleared!" : "Level Complete!"}</div>
       <div class="stats">Score <span class="g">${G.score.toLocaleString()}</span> &nbsp;·&nbsp; Drops left <span class="g">${G.left}</span><br>Light earned <span class="g">✦ ${G.light.toLocaleString()}</span></div>
       ${n < LEVELS.length ? `<button class="btn lime big" id="nextBtn">CONTINUE ▲</button>` : `<div class="gdone">You reached the end of the forest path!</div>`}<div class="row"><button class="btn gold" id="shopB">SHOP</button><button class="btn cyan" id="mapB">FOREST PATH</button></div>`
    : `<div class="h2">So close!</div><div class="subtitle">${why === "drops" ? "OUT OF DROPS" : "THE GROVE FILLED UP"}</div>
       <div class="card goalcard"><div class="bigicon">${goalIcon(g)}</div><div class="gbig">${Math.min(G.prog, g.c).toLocaleString()} / ${g.c.toLocaleString()}</div><div>${LV.goalText(g)}</div>${L.goal2 ? `<div class="gand">AND</div><div class="gbig">${Math.min(G.prog2 || 0, L.goal2.c).toLocaleString()} / ${L.goal2.c.toLocaleString()}</div><div>${LV.goalText(L.goal2)}</div>` : ""}</div>
       <div class="stats">Light earned <span class="g">✦ ${G.light.toLocaleString()}</span></div>
       <button class="btn lime big" id="retryBtn">TRY AGAIN</button><button class="btn cyan" id="mapB">LEVEL MAP</button>`;
  show("over");
  if ($("nextBtn")) $("nextBtn").onclick = () => mapScreen(n);
  if ($("shopB")) $("shopB").onclick = () => shopScreen(win && n < LEVELS.length ? () => mapScreen(n) : homeScreen);
  if ($("retryBtn")) $("retryBtn").onclick = () => { newLevel(n); start(); };
  $("mapB").onclick = mapScreen;
  G = null;
}
function gameOver(why) {
  sfx.over();
  const rush = G.mode === "rush", bk = rush ? "rushBest" : "best", newBest = G.score > P[bk];
  P[bk] = Math.max(P[bk], G.score); P.light += G.light; P.games++; if (rush) P.rushHint = true; saveAll(); save("gg_game", null);
  $("over").innerHTML = `<div class="h2">${why === "time" ? "Time's up!" : "So close!"}</div><div class="subtitle">${why === "time" ? "GROVE RUSH" : "THE GROVE IS FULL"}</div>
    ${newBest ? `<div class="newbest">NEW BEST!</div>` : ""}
    <div class="score" style="font-size:48px">${G.score.toLocaleString()}</div>
    <div class="stats">Light earned <span class="g">✦ ${G.light.toLocaleString()}</span><br>Biggest gem: <span class="g">${GEMS[G.hi].name}</span> &nbsp;·&nbsp; Best chain: <span class="g">×${G.bestChain || 1}</span><br>Gems dropped: <span class="g">${G.drops}</span>${G.blasts ? ` &nbsp;·&nbsp; Combo blasts: <span class="g">${G.blasts}</span>` : ""}</div>
    <button class="btn lime" id="againBtn">PLAY AGAIN</button><button class="btn gold" id="shopB">SHOP</button><button class="btn cyan" id="ohome">HOME</button>`;
  show("over");
  $("againBtn").onclick = () => { rush ? newRush() : newGame(); start(); };
  $("ohome").onclick = homeScreen;
  $("shopB").onclick = () => shopScreen(homeScreen);
  G = null;
}
function start() { while (G.next.length < 3) G.next.push(nextGem()); requestAnimationFrame(fit); if (!G.mode) G.mode = "endless"; if (G.mode === "endless" && G.until == null) G.until = riseEvery(G.drops); show(null); render(G.board); renderHud(); setTip(); saveGame(); }
$("pauseBtn").onclick = pauseScreen;

// Android back button: pause in game, otherwise go home / close
window.handleBack = function () {
  if (window.Quest && Quest.isOpen()) { Quest.close(); return true; }
  if (!$("home").hidden) return false;
  if (!$("help").hidden || !$("over").hidden || !$("map").hidden) { homeScreen(); return true; }
  if (!$("pause").hidden) { show(null); return true; }
  pauseScreen(); return true;
};

// First time ever: skip menus and open straight into Level 1
if (!P.seen) { P.seen = true; saveAll(); newLevel(1); start(); } else homeScreen();

// v0.10.5: help card. Tapping it closes it; it stays closed until a different tip comes up.
(function tipCard() {
  const t = $("tip"); let closed = "";
  new MutationObserver(() => t.classList.toggle("shut", !t.innerHTML || t.innerHTML === closed)).observe(t, { childList: true, subtree: true, characterData: true });
  t.addEventListener("click", () => {
    closed = t.innerHTML; t.classList.add("shut");
    if (!P.pwHint && /Row Bomb/.test(closed)) { P.pwHint = true; saveAll(); renderPowers(); }
  });
})();
