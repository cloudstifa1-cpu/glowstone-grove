// Glowstone Grove (match-3 test) — screens, input, timer, animation, sound, shop, saving
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const E = { N, STAR, rngFrom, clone, newBoard, findGroups, validSwap, hasMove, shuffle, play, K, RC };
const COLS = N; // used by the effects file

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
  for (let i = 1; i <= 8; i++) d += `<symbol id="s${i}" viewBox="0 0 100 100"><g fill="url(#g${i})">${shapes[i]}</g></symbol>`;
  $("defs").innerHTML = d;
})();
const sym = l => l === STAR ? 8 : l;
function gemHTML(g, cls) {
  if (!g) return "";
  const c = g.l === STAR ? "#FF5FC8" : GEMS[g.l].color;
  return `<div class="gem g${sym(g.l)}${g.b ? " bomb" : ""}${g.t ? " tb" : ""}${cls ? " " + cls : ""}" style="--c:${c}"><svg viewBox="0 0 100 100"><use href="#s${sym(g.l)}"/></svg>${g.l ? `<b class="num">${g.l}</b>` : ""}${g.t ? `<i class="tbn${g.t <= 5 ? " hot" : ""}">${Math.ceil(g.t)}</i>` : ""}</div>`;
}
const icon = l => `<span class="chip">${gemHTML({ l })}</span>`;

// ---------- saving ----------
function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const S = Object.assign({ sound: true, music: true, buzz: true, nums: false }, load("gg_settings", {}));
const P = Object.assign({ level: 1, stars: {}, light: 0, inv: { bomb: 1, hour: 1 }, seen: false }, load("gg3_profile", {}));
function saveAll() { save("gg_settings", S); save("gg3_profile", P); }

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
  swap() { tone(330, .08, "sine", .06); buzz(6); },
  bad() { tone(160, .14, "square", .04); buzz(30); },
  merge(chain, level) { const f = note(chain + level - 1); tone(f, .6, "sine", .12); tone(f * 2, .4, "triangle", .045, .02); buzz(10 + chain * 8); },
  boom() { tone(90, .4, "triangle", .2); tone(60, .5, "sine", .2, .03); buzz(90); },
  star() { [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(note(n + 3), .5, "triangle", .1, i * .06)); buzz(160); },
  plus() { tone(note(7), .25, "sine", .1); tone(note(9), .3, "sine", .1, .08); },
  fizz() { tone(220, .3, "sawtooth", .05); tone(150, .35, "sawtooth", .05, .1); buzz(80); },
  tick() { tone(880, .05, "square", .03); },
  tap() { tone(660, .06, "sine", .05); },
  win() { [0, 2, 4, 7, 9].forEach((n, i) => tone(note(n + 2), .45, "triangle", .1, i * .09)); [7, 9, 12].forEach(n => tone(note(n), 1.4, "sine", .07, .55)); buzz(180); },
  over() { [4, 2, 0].forEach((n, i) => tone(note(n), .7, "sine", .1, i * .22)); buzz(120); }
};

// ---------- layout ----------
function fit() {
  const c = Math.floor(Math.min((innerWidth - 28) / N, (innerHeight - 300) / N, 60));
  document.documentElement.style.setProperty("--cell", Math.max(c, 32) + "px");
}
addEventListener("resize", fit); fit();
const cellPx = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cell"));

// ---------- game state ----------
let G = null, busy = false, sel = null;
const LV = () => M3LEVELS[G.n - 1];
const goalName = g => (g.t === "c" ? "Collect " : "Make ") + g.n + " " + GEMS[g.l].name + (g.n > 1 ? "s" : "");
function newLevel(n) {
  const L = M3LEVELS[n - 1];
  G = { n, board: E.newBoard(L.types, Math.random), time: L.time, score: 0, prog: L.goals.map(() => 0), over: false, aim: false, warned: 0 };
}
const ctx = () => ({ types: LV().types, rng: Math.random, tb: LV().tb });

// ---------- drawing ----------
function render(board, cls) {
  cls = cls || {};
  let h = "";
  for (let k = 0; k < N * N; k++) { const [r, c] = RC(k); h += `<div class="cell${sel === k ? " sel" : ""}" data-k="${k}">${gemHTML(board[r][c], cls[k] && cls[k].c)}</div>`; }
  $("board").innerHTML = h;
  for (const k in cls) if (cls[k].d) { const el = $("board").children[k].firstChild; if (el) { el.style.setProperty("--d", cls[k].d); el.style.setProperty("--t", (110 + 55 * cls[k].d) + "ms"); } }
}
function renderTime() {
  const t = Math.max(0, G.time), el = $("timer");
  el.querySelector("b").textContent = Math.ceil(t);
  el.className = "timer" + (t <= 10 ? " low" : "");
}
function renderHud() {
  const L = LV();
  $("modeLbl").textContent = (L.boss ? "BOSS LEVEL " : "LEVEL ") + G.n; $("modeLbl").classList.toggle("boss", L.boss);
  $("score").textContent = G.score.toLocaleString();
  $("goals").innerHTML = L.goals.map((g, i) => {
    const done = G.prog[i] >= g.n;
    return `<div class="goal${done ? " done" : ""}">${g.t === "m" ? `<em>MAKE</em>` : ""}${icon(g.l)}<span>${done ? "✓" : Math.min(G.prog[i], g.n) + "/" + g.n}</span></div>`;
  }).join("");
  $("pBomb").innerHTML = `💣<span>Bomb</span><b>${P.inv.bomb}</b>`; $("pBomb").classList.toggle("on", G.aim);
  $("pHour").innerHTML = `⏳<span>+15s</span><b>${P.inv.hour}</b>`;
  renderTime();
  document.body.classList.toggle("nums", S.nums);
}
function cellXY(k) { const s = cellPx(), [r, c] = RC(k); return [c * s + s / 2, r * s + s / 2]; }
function floatText(k, txt, cls) {
  const [x, y] = cellXY(k), el = document.createElement("div");
  el.className = "float" + (cls ? " " + cls : ""); el.textContent = txt; el.style.left = x + "px"; el.style.top = y + "px";
  $("fx").appendChild(el); setTimeout(() => el.remove(), 950);
}
function callout(txt) { const el = document.createElement("div"); el.className = "callout"; el.textContent = txt; document.body.appendChild(el); setTimeout(() => el.remove(), 1050); }
function pageXY(k) { const b = $("board").getBoundingClientRect(), s = b.width / N, [r, c] = RC(k); return [b.left + c * s + s / 2, b.top + r * s + s / 2]; }
function tip(t) { $("tip").innerHTML = t || ""; }

// ---------- a move ----------
async function animate(res, cur) {
  for (const st of res.steps) {
    const cls = {}, had = cur.map(r => r.slice());
    st.clear.forEach(k => cls[k] = { c: "mout" });
    st.creates.forEach(cr => cls[cr.k] = { c: "mtarget" });
    render(cur, cls);
    if (st.blasts.length) { sfx.boom(); FX.shake(Math.min(4, 1 + st.blasts.length)); st.blasts.forEach(k => FX.burstXY(...pageXY(k), ["#FF8A1F", "#FFD000", "#FFFFFF"], 26, true)); }
    if (st.chain === 1 && res.stars && !st.creates.length) { sfx.star(); callout("STAR HEART!"); FX.shake(3); }
    let top = 1; st.clear.forEach(k => { const g = had[RC(k)[0]][RC(k)[1]]; if (g && g.l > top) top = g.l; });
    sfx.merge(st.chain, top);
    await sleep(220);
    const pcls = {};
    st.creates.forEach(cr => { if (cr.gem) { pcls[cr.k] = { c: "pop" }; FX.burstXY(...pageXY(cr.k), [cr.gem.l ? GEMS[cr.gem.l].color : "#FF5FC8", "#FFFFFF"], cr.gem.l === STAR || cr.gem.b ? 22 : 10, false); } });
    render(st.afterClear, pcls);
    st.clear.forEach(k => { const g = had[RC(k)[0]][RC(k)[1]]; if (g && g.t) { floatText(k, "+5s", "good"); sfx.plus(); } });
    st.creates.forEach(cr => { if (cr.gem && cr.gem.l === STAR) floatText(cr.k, "STAR HEART!", "good"); else if (cr.gem && cr.gem.b) floatText(cr.k, "BOMB!", "hot"); });
    if (st.chain >= 3) callout("CHAIN ×" + st.chain + "!");
    await sleep(260);
    const fcls = {};
    let far = 0; st.falls.forEach(f => { fcls[f.k] = { c: "fall", d: f.d }; far = Math.max(far, f.d); });
    render(st.board, fcls);
    await sleep(110 + 55 * far + 30);
    cur = st.board.map(r => r.slice());
  }
}
function applyResult(res) {
  G.board = res.board; G.time += res.time; G.score += res.score;
  LV().goals.forEach((g, i) => G.prog[i] += ((g.t === "c" ? res.collected : res.made)[g.l] || 0));
}
async function finishMove() {
  render(G.board); renderHud();
  if (LV().goals.every((g, i) => G.prog[i] >= g.n)) { busy = false; return levelEnd(true); }
  if (!E.hasMove(G.board)) { callout("NO MOVES · SHUFFLE"); await sleep(500); G.board = E.shuffle(G.board, Math.random); render(G.board); }
  busy = false;
  if (G.time <= 0) levelEnd(false);
}
async function trySwap(a, z) {
  if (busy || !G || G.over) return;
  sel = null;
  const ka = K(...a), kz = K(...z);
  if (!E.validSwap(G.board, a, z)) {
    sfx.bad(); render(G.board);
    const ea = $("board").children[ka].firstChild, ez = $("board").children[kz].firstChild;
    [ea, ez].forEach(e => e && (e.classList.add("nope")));
    return;
  }
  busy = true; sfx.swap();
  // slide the two gems past each other
  render(G.board);
  const s = cellPx(), dx = (z[1] - a[1]) * s, dy = (z[0] - a[0]) * s;
  const ea = $("board").children[ka].firstChild, ez = $("board").children[kz].firstChild;
  [[ea, dx, dy], [ez, -dx, -dy]].forEach(([e, x, y]) => { if (e) { e.style.transition = "transform .16s ease-in-out"; e.style.transform = `translate(${x}px,${y}px)`; e.style.zIndex = 2; } });
  await sleep(170);
  const cur = E.clone(G.board); [cur[a[0]][a[1]], cur[z[0]][z[1]]] = [cur[z[0]][z[1]], cur[a[0]][a[1]]];
  const res = E.play(G.board, ctx(), { swap: [a, z] });
  await animate(res, cur);
  applyResult(res);
  await finishMove();
}
async function useBomb(k) {
  if (busy || !G.aim) return;
  G.aim = false; P.inv.bomb--; saveAll(); busy = true; tip("");
  const res = E.play(G.board, ctx(), { blast: RC(k) });
  res.steps[0].blasts.push(k);
  await animate(res, E.clone(G.board));
  applyResult(res);
  await finishMove();
}
function useHour() {
  if (!G || G.over) return;
  if (P.inv.hour <= 0) { sfx.bad(); tip("Out of Hourglasses. Buy more in the <b>Shop</b> between levels."); return; }
  P.inv.hour--; saveAll(); G.time += 15; sfx.plus(); callout("+15 SECONDS!"); renderHud();
}

// ---------- timer (also counts down time bombs) ----------
const paused = () => !G || G.over || !$("pause").hidden || !$("intro").hidden || FX.paused || document.hidden;
setInterval(() => {
  if (paused()) return;
  G.time -= .1;
  if (G.time <= 10.05 && Math.ceil(G.time) !== G.warned && G.time > 0) { G.warned = Math.ceil(G.time); sfx.tick(); }
  if (!busy) {
    let changed = false;
    for (let k = 0; k < N * N; k++) {
      const [r, c] = RC(k), g = G.board[r][c];
      if (!g || !g.t) continue;
      const before = Math.ceil(g.t); g.t -= .1;
      if (g.t <= 0) { delete g.t; G.time -= 5; floatText(k, "-5s", "bad"); sfx.fizz(); FX.shake(1); changed = true; }
      else if (Math.ceil(g.t) !== before) changed = true;
    }
    if (changed) render(G.board);
  }
  renderTime();
  if (G.time <= 0 && !busy) levelEnd(false);
}, 100);

// ---------- input: swipe a gem, or tap one then a neighbor ----------
(function input() {
  const bd = $("board");
  let start = null;
  const at = e => { const b = bd.getBoundingClientRect(), s = b.width / N, c = Math.floor((e.clientX - b.left) / s), r = Math.floor((e.clientY - b.top) / s); return r >= 0 && r < N && c >= 0 && c < N ? [r, c] : null; };
  bd.addEventListener("pointerdown", e => { if (busy || !G) return; const p = at(e); if (!p) return; start = { p, x: e.clientX, y: e.clientY, moved: false }; });
  bd.addEventListener("pointermove", e => {
    if (!start || start.moved) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y, lim = cellPx() * .35;
    if (Math.abs(dx) < lim && Math.abs(dy) < lim) return;
    start.moved = true;
    if (G.aim) return;
    const [r, c] = start.p, z = Math.abs(dx) > Math.abs(dy) ? [r, c + Math.sign(dx)] : [r + Math.sign(dy), c];
    if (z[0] >= 0 && z[0] < N && z[1] >= 0 && z[1] < N) trySwap(start.p, z);
  });
  addEventListener("pointerup", () => {
    if (!start) return; const s0 = start; start = null;
    if (s0.moved || busy) return;
    const k = K(...s0.p);
    if (G.aim) return useBomb(k);
    if (sel != null) {
      const a = RC(sel);
      if (Math.abs(a[0] - s0.p[0]) + Math.abs(a[1] - s0.p[1]) === 1) return trySwap(a, s0.p);
      sel = sel === k ? null : k;
    } else sel = k;
    sfx.tap(); render(G.board);
  });
  $("pBomb").onclick = () => {
    if (busy || !G) return;
    if (P.inv.bomb <= 0) { sfx.bad(); tip("Out of Bombs. Buy more in the <b>Shop</b> between levels."); return; }
    G.aim = !G.aim; sel = null; sfx.tap(); renderHud(); render(G.board);
    tip(G.aim ? "<b>Tap any spot</b> to blast it (3×3)." : "");
  };
  $("pHour").onclick = useHour;
})();

// ---------- screens ----------
const SCREENS = ["home", "pause", "over", "help", "shop", "intro"];
function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; $("app").style.visibility = id && id !== "pause" && id !== "over" && id !== "intro" ? "hidden" : ""; }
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
  G = null;
  let row = ""; for (let i = 1; i <= 7; i++) row += icon(i); row += icon(STAR);
  const lvl = Math.min(P.level, M3LEVELS.length), stars = Object.values(P.stars).reduce((a, b) => a + b, 0);
  const nodes = M3LEVELS.map((L, i) => {
    const n = i + 1, open = n <= P.level;
    return `<button class="lnode${open ? "" : " locked"}${n === lvl ? " cur" : ""}${L.boss ? " boss" : ""}" data-n="${n}" ${open ? "" : "disabled"}>${open ? n : "🔒"}<span class="nstars">${open && P.stars[n] ? starRow(P.stars[n]) : ""}</span></button>`;
  }).join("");
  $("home").innerHTML = `<div class="gemrow">${row}</div>
    <h1 class="title">Glowstone<br>Grove</h1><div class="subtitle">MATCH · MERGE · BEAT THE CLOCK</div>
    <div class="testtag">TEST VERSION · 10 LEVELS</div>
    <div class="ghead"><div class="glight">✦ ${P.light.toLocaleString()}</div><div class="gstars">★ ${stars} / 30</div></div>
    <button class="btn lime big" id="lvlBtn">PLAY LEVEL ${lvl}</button>
    <div class="lgrid">${nodes}</div>
    <div class="row"><button class="btn gold" id="shopBtn">SHOP</button><button class="btn ghost" id="helpBtn">HELP</button><button class="btn ghost" id="setBtn">SETTINGS</button></div>`;
  show("home");
  $("lvlBtn").onclick = () => levelIntro(lvl);
  $("home").querySelectorAll(".lnode:not(.locked)").forEach(b => b.onclick = () => { sfx.tap(); levelIntro(+b.dataset.n); });
  $("shopBtn").onclick = () => shopScreen(homeScreen);
  $("helpBtn").onclick = helpScreen;
  $("setBtn").onclick = () => { $("help").innerHTML = `<div class="h2">Settings</div>${toggles()}<button class="btn cyan" id="hb">BACK</button>`; show("help"); $("hb").onclick = homeScreen; };
}
function helpScreen() {
  let ch = ""; for (let i = 1; i <= 7; i++) ch += `<div>${icon(i)}${GEMS[i].name}</div>`;
  $("help").innerHTML = `<div class="h2">How to Play</div><div class="card">
    <p><b>Swipe a gem</b> (or tap two side by side) to swap them.</p>
    <p>Line up <b>3 or more</b> of the same gem. They break, and leave <b>one gem of the next kind</b> where they broke:</p>
    <div class="chain">${ch}</div>
    <p><b>Collect</b> goals count gems you break. <b>Make</b> goals count gems you create by merging.</p>
    <p>Line up <b>4</b> (or an L or T shape) and the new gem is a <b>Bomb</b> 💣 that blasts 3×3 when it breaks.</p>
    <p>Line up <b>5</b> to make a <b>Star Heart</b>. Swap it with any gem to clear <b>every gem of that kind</b>.</p>
    <p><b>Time bombs</b> show a countdown. Break them for <b>+5 seconds</b>. If one runs out, you <b>lose 5 seconds</b>.</p>
    <p>Finish all goals before time runs out. More time left = more <b>stars</b> and more <b>✦ Light</b> to spend in the Shop.</p></div>
    <button class="btn cyan" id="hb">BACK</button>`;
  show("help"); $("hb").onclick = homeScreen;
}
const TIPS = {
  1: "<b>Swipe</b> a gem to swap it with its neighbor. Line up <b>3</b> to break them. They leave one gem of the <b>next kind</b> behind.",
  2: "Line up <b>4</b> to make a <b>Bomb</b>. Line up <b>5</b> to make a <b>Star Heart</b>: swap it with any gem to clear every gem of that kind!",
  3: "<b>Time bombs</b> appear now. Break them for <b>+5 seconds</b>. Let one run out and you <b>lose 5</b>.<br><b>Make</b> goals: create that gem by merging 3 of the gem before it.",
  8: "To <b>collect</b> Suns you first have to <b>make</b> them, then line 3 of them up!"
};
function levelIntro(n) {
  const L = M3LEVELS[n - 1];
  newLevel(n); show("intro"); render(G.board); renderHud(); tip("");
  $("intro").innerHTML = `${L.boss ? `<div class="bossbadge">BOSS LEVEL</div>` : ""}<div class="h2">Level ${n}</div>
    <div class="card goalcard">${L.goals.map(g => `<div class="gline">${icon(g.l)}<span>${goalName(g)}</span></div>`).join("")}
    <div class="gtime">⏱ ${L.time} seconds</div></div>
    ${TIPS[n] ? `<div class="card tipcard">${TIPS[n]}</div>` : ""}
    <button class="btn lime big" id="goBtn">START</button><button class="btn ghost" id="ibk">BACK</button>`;
  $("goBtn").onclick = () => { sfx.tap(); show(null); };
  $("ibk").onclick = homeScreen;
}
function pauseScreen() {
  if (!G || G.over) return;
  $("pause").innerHTML = `<div class="h2">Paused</div>${toggles()}
    <button class="btn lime" id="resBtn">RESUME</button><button class="btn cyan" id="rstBtn">RESTART LEVEL</button><button class="btn ghost" id="phome">HOME</button>`;
  show("pause");
  $("resBtn").onclick = () => show(null);
  $("rstBtn").onclick = () => levelIntro(G.n);
  $("phome").onclick = homeScreen;
}
$("pauseBtn").onclick = pauseScreen;
function levelEnd(win) {
  if (!G || G.over) return;
  G.over = true; G.aim = false; sel = null;
  const n = G.n, L = LV();
  if (win) {
    const frac = Math.min(1, Math.max(0, G.time) / L.time), st = frac >= .4 ? 3 : frac >= .2 ? 2 : 1;
    const earned = 10 + st * 10 + (L.boss ? 30 : 0);
    P.light += earned; P.stars[n] = Math.max(P.stars[n] || 0, st); P.level = Math.max(P.level, Math.min(n + 1, M3LEVELS.length)); saveAll();
    sfx.win();
    $("over").innerHTML = `<div class="h2">${L.boss ? "Boss Beaten!" : "Level Complete!"}</div><div class="stars">${starRow(st, true)}</div>
      <div class="stats">Time left <span class="g">${Math.ceil(Math.max(0, G.time))}s</span> &nbsp;·&nbsp; Score <span class="g">${G.score.toLocaleString()}</span><br>Light earned <span class="g">✦ ${earned}</span> &nbsp;(you have ✦ ${P.light})</div>
      <div class="starkey">★★★ = 40%+ time left &nbsp;·&nbsp; ★★ = 20%+</div>
      ${n < M3LEVELS.length ? `<button class="btn lime big" id="nextBtn">NEXT LEVEL</button>` : `<div class="gdone">You beat all 10 test levels!</div>`}
      <div class="row"><button class="btn gold" id="oshop">SHOP</button><button class="btn cyan" id="ohome">HOME</button></div>`;
    show("over");
    if ($("nextBtn")) $("nextBtn").onclick = () => levelIntro(n + 1);
    $("oshop").onclick = () => shopScreen(n < M3LEVELS.length ? () => levelIntro(n + 1) : homeScreen);
  } else {
    sfx.over();
    $("over").innerHTML = `<div class="h2">Out of Time!</div>
      <div class="card goalcard">${L.goals.map((g, i) => `<div class="gline">${icon(g.l)}<span>${goalName(g)}</span><b>${Math.min(G.prog[i], g.n)}/${g.n}</b></div>`).join("")}</div>
      ${P.inv.hour > 0 ? `<button class="btn gold big" id="contBtn">⏳ +15 SECONDS ×${P.inv.hour}</button>` : ""}
      <button class="btn lime" id="retryBtn">TRY AGAIN</button>
      <div class="row"><button class="btn gold" id="oshop">SHOP</button><button class="btn cyan" id="ohome">HOME</button></div>`;
    show("over");
    if ($("contBtn")) $("contBtn").onclick = () => { P.inv.hour--; saveAll(); G.over = false; G.time = 15; G.warned = 0; sfx.plus(); show(null); renderHud(); callout("+15 SECONDS!"); };
    $("retryBtn").onclick = () => levelIntro(n);
    $("oshop").onclick = () => shopScreen(() => levelIntro(n));
  }
  $("ohome").onclick = homeScreen;
}
const ITEMS = [
  { id: "bomb", icon: "💣", name: "Bomb", desc: "Blast any 3×3 spot.", cost: 40 },
  { id: "hour", icon: "⏳", name: "Hourglass", desc: "+15 seconds, even after time runs out.", cost: 30 }
];
function shopScreen(back) {
  $("shop").innerHTML = `<div class="h2">Shop</div><div class="glight big">✦ ${P.light.toLocaleString()}</div>
    ${ITEMS.map(it => `<div class="item"><div class="iicon">${it.icon}</div><div class="itxt"><b>${it.name}</b><span>${it.desc}</span><span class="own">You have ${P.inv[it.id]}</span></div>
      <button class="btn ${P.light >= it.cost ? "gold" : "ghost"} buy" data-id="${it.id}">✦ ${it.cost}</button></div>`).join("")}
    <div class="stats">Earn ✦ Light by finishing levels.<br>More stars = more Light.</div>
    <button class="btn cyan" id="sb">DONE</button>`;
  show("shop");
  $("shop").querySelectorAll(".buy").forEach(b => b.onclick = () => {
    const it = ITEMS.find(x => x.id === b.dataset.id);
    if (P.light < it.cost) { sfx.bad(); b.classList.remove("nope"); void b.offsetWidth; b.classList.add("nope"); return; }
    P.light -= it.cost; P.inv[it.id]++; saveAll(); sfx.plus();
    const r = b.getBoundingClientRect(); FX.burstXY(r.left + r.width / 2, r.top + r.height / 2, ["#FFD447", "#FFFFFF"], 16, false);
    shopScreen(back);
  });
  $("sb").onclick = back;
}

// Android back button
window.handleBack = function () {
  if (!$("home").hidden) return false;
  if (!$("help").hidden || !$("shop").hidden || !$("intro").hidden) { homeScreen(); return true; }
  if (!$("over").hidden) { homeScreen(); return true; }
  if (!$("pause").hidden) { show(null); return true; }
  pauseScreen(); return true;
};

// First time ever: go straight into Level 1
if (!P.seen) { P.seen = true; saveAll(); levelIntro(1); } else homeScreen();
