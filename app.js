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
function gemHTML(v, cls) {
  return `<div class="gem g${v}${cls ? " " + cls : ""}" style="--c:${v === 8 ? "#FF5FC8" : GEMS[v].color}"><svg viewBox="0 0 100 100"><use href="#s${v}"/></svg><b class="num">${v}</b></div>`;
}

// ---------- saving ----------
function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const S = Object.assign({ sound: true, music: true, buzz: true, nums: false }, load("gg_settings", {}));
const P = Object.assign({ best: 0, light: 0, games: 0, tutorial: false, level: 1, stars: {}, seen: false }, load("gg_profile", {}));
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
  G = { board: E.emptyBoard(), next: [E.spawnGem(1), E.spawnGem(1)], score: 0, light: 0, hi: 1, drops: 0, bestChain: 0, stars: 0, until: riseEvery(0), mode: "endless" };
  // first game: start with an easy setup so the first merge happens fast
  if (!P.tutorial) { G.board[6][1] = 1; G.board[6][3] = 1; G.next = [1, 2]; }
}
const LVL = () => LEVELS[G.n - 1];
function newLevel(n) {
  const L = LEVELS[n - 1];
  G = { mode: "level", n, board: L.start.map(r => r.slice()), next: [LV.spawnFor(L.top, Math.random), LV.spawnFor(L.top, Math.random)],
    score: 0, light: 0, hi: E.highest(L.start), drops: 0, bestChain: 0, stars: 0, until: L.rise || null, left: L.drops, prog: 0 };
  if (n === 1) G.next = [1, 1];
}
function nextGem() { return G.mode === "level" ? LV.spawnFor(LVL().top, Math.random) : E.spawnGem(G.hi); }
function saveGame() { save("gg_game", G && !E.isFull(G.board) ? G : null); }
const E = { emptyBoard, landingRow, isFull, highest, spawnGem, play, rise, riseEvery, rootsPerRow };

// ---------- layout ----------
function fit() {
  const c = Math.floor(Math.min((innerWidth - 40) / COLS, (innerHeight - 280) / ROWS, 76));
  document.documentElement.style.setProperty("--cell", Math.max(c, 36) + "px");
}
addEventListener("resize", fit); fit();
const cellPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cell"));

// ---------- drawing ----------
function render(board, cls) {
  cls = cls || {};
  let h = "";
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = board[r][c], k = r * COLS + c;
    h += `<div class="cell">${v ? gemHTML(v, cls[k] && cls[k].c) : ""}</div>`;
  }
  $("board").innerHTML = h;
  // apply fall distances
  for (const k in cls) if (cls[k].d) { const el = $("board").children[k].firstChild; if (el) { el.style.setProperty("--d", cls[k].d); el.style.setProperty("--t", (110 + 55 * cls[k].d) + "ms"); } }
}
function renderHud() {
  $("score").textContent = G.score.toLocaleString();
  const lv = G.mode === "level";
  $("modeLbl").textContent = lv ? (LVL().boss ? "BOSS GROVE " : "LEVEL ") + G.n : "ENDLESS GROVE";
  $("modeLbl").classList.toggle("boss", lv && LVL().boss);
  $("hudR").innerHTML = lv ? `<div class="drops${G.left <= 5 ? " low" : ""}"><span>DROPS</span><b>${G.left}</b></div>`
    : `<div class="best">BEST ${Math.max(P.best, G.score).toLocaleString()}</div><div class="light">✦ ${(P.light + G.light).toLocaleString()}</div>`;
  const gl = $("goal");
  gl.hidden = !lv;
  if (lv) { const g = LVL().goal, pr = Math.min(G.prog, g.c); gl.innerHTML = `<span class="gicon">${goalIcon(g)}</span><span class="gtxt">${LV.goalText(g)}</span><span class="gnum">${pr.toLocaleString()}/${g.c.toLocaleString()}</span><i style="width:${100 * pr / g.c}%"></i>`; }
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
  const gem = G.next[0], res = E.play(G.board, col, gem);
  if (!res) { buzz(30); return; }
  busy = true; setTip();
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
  G.next = [G.next[1], nextGem()];
  if (res.steps.length && !P.tutorial) { P.tutorial = true; saveAll(); }
  if (G.until != null) G.until--;
  if (G.mode === "level") { G.left--; G.prog += LV.progress(LVL().goal, res); }
  render(G.board); renderHud();
  if (G.mode === "level" && G.prog >= LVL().goal.c) { busy = false; levelEnd(true); return; }
  if (E.isFull(G.board)) { busy = false; G.mode === "level" ? levelEnd(false, "full") : gameOver(); return; }
  if (G.until != null && G.until <= 0 && !(await riseRow())) { busy = false; G.mode === "level" ? levelEnd(false, "full") : gameOver(); return; }
  if (G.mode === "level" && G.prog >= LVL().goal.c) { busy = false; levelEnd(true); return; }
  if (G.mode === "level" && G.left <= 0) { busy = false; levelEnd(false, "drops"); return; }
  renderHud(); saveGame();
  busy = false; setTip();
}

// Endless pressure: a row of gems and Rootstones pushes up from the bottom
async function riseRow() {
  const r = E.rise(G.board, G.mode === "level" ? LVL().rpr : E.rootsPerRow(G.drops));
  if (!r) return false;
  sfx.rise(); FX.shake(1);
  const cls = {};
  for (let k = 0; k < ROWS * COLS; k++) cls[k] = { c: "rise" };
  render(r.before, cls);
  await sleep(420);
  await animSteps(r.steps, r.before.map(x => x.slice()));
  G.board = r.board; G.score += r.score; G.light += r.light; G.until = G.mode === "level" ? LVL().rise : E.riseEvery(G.drops);
  if (G.mode === "level") G.prog += LV.progress(LVL().goal, r);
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
  if (P.tutorial) { t.innerHTML = ""; return; }
  t.innerHTML = G.drops === 0 ? "Tap a column to drop the gem.<br><b>Drop it between the two Embers!</b>" : "<b>3 matching gems</b> touching side-by-side or up-and-down <b>merge</b> into a brighter gem.";
  if (G.drops === 0) hand(2, 4);
}

// ---------- screens ----------
function show(id) { for (const s of ["home", "pause", "over", "help", "map"]) $(s).hidden = s !== id; $("app").style.visibility = id && id !== "pause" && id !== "over" ? "hidden" : ""; }
function goalIcon(g) { return g.t === "make" ? `<span class="chip">${gemHTML(g.l)}</span>` : g.t === "roots" ? `<span class="chip">${gemHTML(9)}</span>` : `<span class="gstar">★</span>`; }
const starRow = (n, big) => [1, 2, 3].map(i => `<span class="st${i <= n ? " on" : ""}${big ? " big" : ""}" style="animation-delay:${big ? i * 0.35 : 0}s">★</span>`).join("");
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
  const lvl = Math.min(P.level, LEVELS.length), stars = Object.values(P.stars).reduce((a, b) => a + b, 0);
  const sv = saved ? (saved.mode === "level" ? "CONTINUE LEVEL " + saved.n : "CONTINUE ENDLESS") : "";
  $("home").innerHTML = `<div class="gemrow">${row}</div>
    <h1 class="title">Glowstone<br>Grove</h1><div class="subtitle">MERGE · GLOW · RESTORE</div>
    ${saved ? `<button class="btn lime" id="contBtn">${sv}</button>` : ""}
    <button class="btn ${saved ? "cyan" : "lime"} big" id="lvlBtn">PLAY LEVEL ${lvl}</button>
    <div class="row"><button class="btn cyan" id="mapBtn">LEVEL MAP</button><button class="btn cyan" id="playBtn">ENDLESS</button></div>
    <div class="stats">★ <span class="g">${stars}</span> stars &nbsp;·&nbsp; LIGHT <span class="g">✦ ${P.light.toLocaleString()}</span><br>ENDLESS BEST <span class="g">${P.best.toLocaleString()}</span></div>
    <div class="row"><button class="btn ghost" id="helpBtn">HOW TO PLAY</button><button class="btn ghost" id="setBtn">SETTINGS</button></div>`;
  show("home");
  if (saved) $("contBtn").onclick = () => { G = saved; start(); };
  $("playBtn").onclick = () => { newGame(); start(); };
  $("lvlBtn").onclick = () => levelIntro(lvl);
  $("mapBtn").onclick = mapScreen;
  $("helpBtn").onclick = helpScreen;
  $("setBtn").onclick = () => { $("help").innerHTML = `<div class="h2">Settings</div>${toggles()}<button class="btn cyan" id="hb">BACK</button>`; show("help"); $("hb").onclick = homeScreen; };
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
  $("restBtn").onclick = () => { if (G.mode === "level") newLevel(G.n); else newGame(); start(); };
  $("homeBtn").onclick = () => { saveGame(); homeScreen(); };
}

// ---------- Journey Mode ----------
function mapScreen() {
  const top = Math.min(LEVELS.length, P.level + 12);
  let h = "";
  for (let n = top; n >= 1; n--) {
    const L = LEVELS[n - 1], open = n <= P.level, st = P.stars[n] || 0, cur = n === P.level;
    const x = Math.round(Math.sin(n * 0.85) * 80);
    h += `<div class="node-row" style="transform:translateX(${x}px)"><button class="node${open ? "" : " locked"}${cur ? " cur" : ""}${L.boss ? " boss" : ""}" data-n="${n}" ${open ? "" : "disabled"}>${L.boss ? "<small>BOSS</small>" : ""}${open ? n : "🔒"}</button>${open && st ? `<div class="nstars">${starRow(st)}</div>` : ""}</div>`;
  }
  $("map").innerHTML = `<div class="maphead"><button class="icon-btn" id="mapBack">←</button><div class="h2">Journey</div><div class="mstars">★ ${Object.values(P.stars).reduce((a, b) => a + b, 0)}</div></div><div class="path">${h}</div>`;
  show("map");
  $("mapBack").onclick = homeScreen;
  $("map").querySelectorAll(".node:not(.locked)").forEach(b => b.onclick = () => levelIntro(+b.dataset.n));
  const c = $("map").querySelector(".node.cur"); if (c) c.scrollIntoView({ block: "center" });
}
function levelIntro(n) {
  const L = LEVELS[n - 1], st = P.stars[n] || 0;
  $("over").innerHTML = `${L.boss ? `<div class="bossbadge">BOSS GROVE</div>` : ""}<div class="h2">Level ${n}</div>
    <div class="card goalcard"><div class="bigicon">${goalIcon(L.goal)}</div><div class="gbig">${LV.goalText(L.goal)}</div><div>in <b>${L.drops}</b> drops</div>${L.rise ? `<div class="warnline">▲ New rows rise every ${L.rise} drops</div>` : ""}</div>
    ${st ? `<div class="stars">${starRow(st)}</div>` : ""}
    <button class="btn lime big" id="goBtn">PLAY</button><button class="btn cyan" id="backBtn">LEVEL MAP</button>`;
  show("over");
  $("goBtn").onclick = () => { sfx.tap(); newLevel(n); start(); };
  $("backBtn").onclick = mapScreen;
}
function levelEnd(win, why) {
  const n = G.n, L = LVL();
  let st = 0;
  if (win) {
    st = LV.stars(G.left, L.drops);
    G.light += st * 10 + (L.boss ? 50 : 0);
    P.stars[n] = Math.max(P.stars[n] || 0, st); P.level = Math.max(P.level, Math.min(n + 1, LEVELS.length));
    sfx.win();
  } else sfx.over();
  P.light += G.light; P.games++; saveAll(); save("gg_game", null);
  const g = L.goal;
  $("over").innerHTML = win
    ? `<div class="h2">${L.boss ? "Boss Grove Cleared!" : "Level Complete!"}</div><div class="stars">${starRow(st, true)}</div>
       <div class="stats">Score <span class="g">${G.score.toLocaleString()}</span> &nbsp;·&nbsp; Drops left <span class="g">${G.left}</span><br>Light earned <span class="g">✦ ${G.light.toLocaleString()}</span></div>
       ${n < LEVELS.length ? `<button class="btn lime big" id="nextBtn">NEXT LEVEL</button>` : ""}<button class="btn cyan" id="mapB">LEVEL MAP</button>`
    : `<div class="h2">So close!</div><div class="subtitle">${why === "drops" ? "OUT OF DROPS" : "THE GROVE FILLED UP"}</div>
       <div class="card goalcard"><div class="bigicon">${goalIcon(g)}</div><div class="gbig">${Math.min(G.prog, g.c).toLocaleString()} / ${g.c.toLocaleString()}</div><div>${LV.goalText(g)}</div></div>
       <div class="stats">Light earned <span class="g">✦ ${G.light.toLocaleString()}</span></div>
       <button class="btn lime big" id="retryBtn">TRY AGAIN</button><button class="btn cyan" id="mapB">LEVEL MAP</button>`;
  show("over");
  if ($("nextBtn")) $("nextBtn").onclick = () => levelIntro(n + 1);
  if ($("retryBtn")) $("retryBtn").onclick = () => { newLevel(n); start(); };
  $("mapB").onclick = mapScreen;
  G = null;
}
function gameOver() {
  sfx.over();
  const newBest = G.score > P.best;
  P.best = Math.max(P.best, G.score); P.light += G.light; P.games++; saveAll(); save("gg_game", null);
  $("over").innerHTML = `<div class="h2">So close!</div><div class="subtitle">THE GROVE IS FULL</div>
    ${newBest ? `<div class="newbest">NEW BEST!</div>` : ""}
    <div class="score" style="font-size:48px">${G.score.toLocaleString()}</div>
    <div class="stats">Light earned <span class="g">✦ ${G.light.toLocaleString()}</span><br>Biggest gem: <span class="g">${GEMS[G.hi].name}</span> &nbsp;·&nbsp; Best chain: <span class="g">×${G.bestChain || 1}</span><br>Gems dropped: <span class="g">${G.drops}</span></div>
    <button class="btn lime" id="againBtn">PLAY AGAIN</button><button class="btn cyan" id="ohome">HOME</button>`;
  show("over");
  $("againBtn").onclick = () => { newGame(); start(); };
  $("ohome").onclick = homeScreen;
  G = null;
}
function start() { if (!G.mode) G.mode = "endless"; if (G.mode === "endless" && G.until == null) G.until = riseEvery(G.drops); show(null); render(G.board); renderHud(); setTip(); saveGame(); }
$("pauseBtn").onclick = pauseScreen;

// Android back button: pause in game, otherwise go home / close
window.handleBack = function () {
  if (!$("home").hidden) return false;
  if (!$("help").hidden || !$("over").hidden || !$("map").hidden) { homeScreen(); return true; }
  if (!$("pause").hidden) { show(null); return true; }
  pauseScreen(); return true;
};

// First time ever: skip menus and open straight into Level 1
if (!P.seen) { P.seen = true; saveAll(); newLevel(1); start(); } else homeScreen();
