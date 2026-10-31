// Glowstone Grove — Phase 4: the Grove Map. Spend Light to restore the cursed forest, area by area.
// Every piece is drawn in code (SVG). Unrestored pieces sit dark and gray; restoring lights them up.
const Grove = (function () {
  const halo = (x, y, r, c) => `<circle class="halo" cx="${x}" cy="${y}" r="${r}" fill="url(#halo)" style="color:${c}"/>`;
  const flower = (x, y, c) => { let s = ""; for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; s += `<circle cx="${(x + 5 * Math.cos(a)).toFixed(1)}" cy="${(y + 5 * Math.sin(a)).toFixed(1)}" r="4" fill="${c}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="2.6" fill="#FFF3B0"/><path d="M${x} ${y + 6} L${x} ${y + 18}" stroke="#4CFF7A" stroke-width="2"/>`; };
  const mush = (x, y, s) => `<rect x="${x - 3 * s}" y="${y - 6 * s}" width="${6 * s}" height="${9 * s}" rx="${2 * s}" fill="#FFF0D8"/><path d="M${x - 10 * s} ${y - 5 * s} Q${x} ${y - 20 * s} ${x + 10 * s} ${y - 5 * s}Z" fill="#FF5A5F"/><circle cx="${x - 3 * s}" cy="${y - 10 * s}" r="${1.8 * s}" fill="#fff"/><circle cx="${x + 4 * s}" cy="${y - 8 * s}" r="${1.4 * s}" fill="#fff"/>`;
  const crystal = (x, y, h, c) => `<path d="M${x} ${y} L${x - h * .22} ${y - h * .7} L${x} ${y - h} L${x + h * .22} ${y - h * .7}Z" fill="${c}" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><path d="M${x} ${y} L${x} ${y - h}" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>`;
  const dots = (pts, c, r) => pts.map(([x, y], i) => `<circle class="tw" style="animation-delay:${(i * .37) % 2}s" cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("");

  // ---------- the three areas ----------
  const AREAS = [
    {
      name: "Whispering Glade", sky: ["#16205a", "#0B1026"], ground: "#13204a",
      back: `<path d="M0 250 Q90 220 180 238 T360 228 L360 380 L0 380Z" fill="#13204a"/>`,
      spirit: { name: "Ember Fox", color: "#FF8A1F", x: 98, y: 210 },
      tasks: [
        { name: "Light the Lantern", cost: 25, x: 66, y: 245, c: "#FFD447",
          svg: `${halo(66, 245, 46, "#FFD447")}<rect x="63" y="250" width="6" height="80" fill="#6b5240"/><path d="M66 232 L80 238" stroke="#6b5240" stroke-width="4"/><rect x="54" y="232" width="24" height="28" rx="5" fill="#FFD447" stroke="#8a6a2a" stroke-width="3"/><path d="M58 232 L66 222 L74 232Z" fill="#8a6a2a"/>` },
        { name: "Wake the Old Oak", cost: 40, x: 278, y: 170, c: "#4CFF7A",
          svg: `${halo(278, 170, 70, "#4CFF7A")}<path d="M268 300 Q272 240 262 210 L294 210 Q284 240 290 300Z" fill="#7a5638"/><circle cx="278" cy="170" r="48" fill="#2fae5c"/><circle cx="246" cy="190" r="32" fill="#3dc96b"/><circle cx="312" cy="188" r="32" fill="#3dc96b"/><circle cx="270" cy="140" r="30" fill="#4CFF7A"/><circle cx="256" cy="176" r="5" fill="#FF5FC8"/><circle cx="300" cy="160" r="5" fill="#FF5FC8"/><circle cx="290" cy="196" r="5" fill="#FF5FC8"/>` },
        { name: "Clear the Stone Path", cost: 55, x: 180, y: 320, c: "#C6CCF5",
          svg: [[176, 372, 22], [190, 345, 19], [172, 320, 17], [186, 298, 15], [175, 279, 13], [184, 263, 11]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .45}" fill="#B4BCE8" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`).join("") },
        { name: "Bloom the Wildflowers", cost: 70, x: 120, y: 300, c: "#FF5FC8",
          svg: flower(36, 318, "#FF5FC8") + flower(52, 340, "#A35CFF") + flower(124, 292, "#FFD000") + flower(232, 340, "#FF5FC8") + flower(320, 318, "#A35CFF") + flower(338, 342, "#FFD000") + flower(250, 290, "#FF8A1F") },
        { name: "Free the Fireflies", cost: 85, x: 180, y: 150, c: "#D9FF6B",
          svg: dots([[40, 150], [90, 120], [140, 175], [200, 110], [228, 150], [320, 110], [340, 230], [120, 230], [30, 210], [210, 205], [160, 130], [300, 260]], "#D9FF6B", 4) },
        { name: "Grow the Mushroom Ring", cost: 100, x: 110, y: 352, c: "#FF5A5F",
          svg: mush(86, 360, 1.1) + mush(108, 368, 1.3) + mush(132, 360, 1) + mush(96, 344, .8) + mush(124, 344, .9) },
        { name: "Raise the Moon Shrine", cost: 120, x: 180, y: 205, c: "#3FE0FF",
          svg: `${halo(180, 200, 50, "#3FE0FF")}<rect x="148" y="180" width="12" height="62" fill="#8d96c9"/><rect x="200" y="180" width="12" height="62" fill="#8d96c9"/><rect x="138" y="168" width="84" height="14" rx="4" fill="#a8b0dd"/><path d="M144 168 L180 150 L216 168Z" fill="#8d96c9"/><circle cx="180" cy="160" r="6" fill="#3FE0FF"/>` },
        { name: "Rekindle the Heart Stone", cost: 150, x: 180, y: 212, c: "#FF5FC8",
          svg: `${halo(180, 212, 42, "#FF5FC8")}<use href="#s8" x="163" y="194" width="34" height="34"/>` }
      ]
    },
    {
      name: "Moonlit Pond", sky: ["#14205e", "#0a1030"], ground: "#0f1d45",
      back: `<path d="M0 230 Q120 210 200 222 T360 214 L360 380 L0 380Z" fill="#0f1d45"/>`,
      spirit: { name: "Moon Owl", color: "#EEF3FF", x: 66, y: 116 },
      tasks: [
        { name: "Fill the Pond", cost: 140, x: 190, y: 300, c: "#2FD8FF",
          svg: `<ellipse cx="190" cy="302" rx="150" ry="52" fill="#1a6c9a" stroke="#2FD8FF" stroke-width="3"/><ellipse cx="190" cy="296" rx="128" ry="38" fill="#2fa6d6" opacity=".55"/>` },
        { name: "Hang the Moon", cost: 170, x: 296, y: 64, c: "#EEF3FF",
          svg: `${halo(296, 64, 56, "#EEF3FF")}<circle cx="296" cy="64" r="24" fill="#EEF3FF"/><circle cx="288" cy="58" r="5" fill="#cfd6f5"/><circle cx="302" cy="72" r="3.5" fill="#cfd6f5"/>` },
        { name: "Catch the Reflection", cost: 200, x: 250, y: 300, c: "#EEF3FF",
          svg: `<ellipse cx="252" cy="292" rx="22" ry="6" fill="#EEF3FF" opacity=".9"/><ellipse cx="248" cy="304" rx="30" ry="4" fill="#EEF3FF" opacity=".55"/><ellipse cx="256" cy="315" rx="16" ry="3" fill="#EEF3FF" opacity=".4"/>` },
        { name: "Open the Lily Pads", cost: 230, x: 140, y: 300, c: "#4CFF7A",
          svg: [[110, 300], [150, 318], [176, 290], [96, 322]].map(([x, y], i) => `<path d="M${x} ${y} m-16 0 a16 7 0 1 0 32 0 L${x} ${y}Z" fill="#3dc96b"/>${i % 2 ? "" : `<circle cx="${x - 4}" cy="${y - 4}" r="5" fill="#FF5FC8"/><circle cx="${x - 4}" cy="${y - 4}" r="2" fill="#FFF3B0"/>`}`).join("") },
        { name: "Grow the Cattails", cost: 260, x: 40, y: 270, c: "#FFD447",
          svg: [[30, 300, 70], [44, 296, 84], [56, 304, 62], [330, 290, 76], [344, 298, 60]].map(([x, y, h]) => `<path d="M${x} ${y} L${x + 2} ${y - h}" stroke="#4CFF7A" stroke-width="3"/><rect x="${x - 2}" y="${y - h + 6}" width="8" height="20" rx="4" fill="#9a6a3a"/>`).join("") },
        { name: "Set the Stepping Stones", cost: 300, x: 190, y: 340, c: "#B4BCE8",
          svg: [[110, 352], [146, 344], [184, 350], [222, 342], [258, 350]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="6" fill="#B4BCE8" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>`).join("") },
        { name: "Build the Little Bridge", cost: 340, x: 320, y: 268, c: "#FFB067",
          svg: `<path d="M282 290 Q320 240 358 290" fill="none" stroke="#a87a4a" stroke-width="10"/><path d="M286 270 Q320 226 354 270" fill="none" stroke="#c99a62" stroke-width="4"/>${[292, 306, 320, 334, 348].map(x => `<path d="M${x} ${x === 320 ? 247 : x === 306 || x === 334 ? 252 : 262} L${x} 285" stroke="#c99a62" stroke-width="3"/>`).join("")}` },
        { name: "Float the Lanterns", cost: 380, x: 200, y: 280, c: "#FFD447",
          svg: [[130, 276], [200, 268], [238, 318], [290, 300], [168, 328]].map(([x, y]) => `${halo(x, y, 18, "#FFD447")}<rect x="${x - 5}" y="${y - 7}" width="10" height="10" rx="2" fill="#FFD447"/><path d="M${x - 8} ${y + 3} L${x + 8} ${y + 3}" stroke="#a87a4a" stroke-width="3"/>`).join("") },
        { name: "Wake the Weeping Willow", cost: 420, x: 66, y: 160, c: "#4CFF7A",
          svg: `${halo(66, 160, 70, "#4CFF7A")}<path d="M56 260 Q62 190 52 140 L80 140 Q70 190 78 260Z" fill="#7a5638"/><ellipse cx="66" cy="136" rx="58" ry="32" fill="#2fae5c"/>${[16, 30, 44, 58, 72, 86, 100, 114].map((x, i) => `<path d="M${x} 140 Q${x - 4} ${180 + (i % 3) * 14} ${x + 2} ${210 + (i % 2) * 18}" stroke="#4CFF7A" stroke-width="3" fill="none"/>`).join("")}` }
      ]
    },
    {
      name: "Crystal Caves", sky: ["#1b1446", "#090616"], ground: "#1c1240",
      back: `<path d="M0 0 L0 380 L40 380 Q20 200 70 90 Q180 30 290 90 Q340 200 320 380 L360 380 L360 0Z" fill="#120c2e"/><path d="M40 380 Q90 330 180 340 T320 380Z" fill="#1c1240"/>`,
      spirit: { name: "Crystal Stag", color: "#A35CFF", x: 278, y: 300 },
      tasks: [
        { name: "Wake the Glowworms", cost: 450, x: 180, y: 70, c: "#3FE0FF",
          svg: dots([[90, 100], [120, 78], [150, 66], [180, 60], [210, 64], [240, 76], [268, 96], [104, 120], [256, 118], [170, 88], [196, 84]], "#3FE0FF", 3) },
        { name: "Grow the Blue Crystals", cost: 500, x: 80, y: 290, c: "#2FD8FF",
          svg: `${halo(80, 290, 50, "#2FD8FF")}` + crystal(70, 330, 70, "#2FD8FF") + crystal(92, 330, 50, "#7fe8ff") + crystal(54, 336, 40, "#2FD8FF") },
        { name: "Grow the Violet Crystals", cost: 550, x: 290, y: 290, c: "#A35CFF",
          svg: `${halo(290, 290, 50, "#A35CFF")}` + crystal(296, 334, 74, "#A35CFF") + crystal(274, 336, 48, "#c79bff") + crystal(314, 340, 42, "#A35CFF") },
        { name: "Free the Hidden Stream", cost: 600, x: 180, y: 345, c: "#2FD8FF",
          svg: `<path d="M60 372 Q120 340 180 352 T310 344" fill="none" stroke="#2FD8FF" stroke-width="10" stroke-linecap="round" opacity=".85"/><path d="M80 366 Q130 344 180 354" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/>` },
        { name: "Plant the Pink Crystals", cost: 650, x: 180, y: 310, c: "#FF5FC8",
          svg: crystal(130, 334, 30, "#FF5FC8") + crystal(146, 338, 22, "#ff9fe0") + crystal(226, 334, 28, "#FF5FC8") + crystal(240, 340, 20, "#ff9fe0") },
        { name: "Spread the Glowing Moss", cost: 700, x: 180, y: 140, c: "#4CFF7A",
          svg: [[70, 160, 18], [62, 200, 14], [300, 150, 16], [306, 196, 12], [100, 110, 10], [262, 110, 11]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .55}" fill="#4CFF7A" opacity=".85"/>`).join("") },
        { name: "Raise the Crystal Arch", cost: 750, x: 180, y: 190, c: "#7fe8ff",
          svg: `${halo(180, 200, 70, "#7fe8ff")}<path d="M120 300 Q120 160 180 150 Q240 160 240 300" fill="none" stroke="#7fe8ff" stroke-width="8" opacity=".9"/>` + [[124, 250], [130, 200], [150, 166], [180, 156], [210, 166], [230, 200], [236, 250]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join("") },
        { name: "Light the Rune Stones", cost: 800, x: 180, y: 300, c: "#FFD447",
          svg: [[140, 300], [220, 300]].map(([x, y]) => `${halo(x, y - 10, 24, "#FFD447")}<path d="M${x - 14} ${y + 10} L${x - 10} ${y - 30} L${x + 10} ${y - 32} L${x + 14} ${y + 10}Z" fill="#6b6fa8"/><path d="M${x} ${y - 24} L${x} ${y - 2} M${x - 6} ${y - 16} L${x + 6} ${y - 10}" stroke="#FFD447" stroke-width="3" stroke-linecap="round"/>`).join("") },
        { name: "Open the Golden Geode", cost: 900, x: 180, y: 262, c: "#FFD000",
          svg: `${halo(180, 262, 44, "#FFD000")}<ellipse cx="180" cy="266" rx="30" ry="22" fill="#6b4a9a"/><ellipse cx="180" cy="264" rx="22" ry="15" fill="#FFD000"/>` + [[170, 260], [184, 256], [190, 268], [176, 270]].map(([x, y]) => `<path d="M${x} ${y} l3 -6 l3 6Z" fill="#fff6b0"/>`).join("") },
        { name: "Ignite the Star Crystal", cost: 1000, x: 180, y: 206, c: "#FFFFFF",
          svg: `${halo(180, 206, 52, "#FFFFFF")}<use href="#s7" x="156" y="182" width="48" height="48"/>` }
      ]
    }
  ];
  const SPIRIT_ART = {
    "Ember Fox": `<path d="M-20 10 Q-22 -6 -12 -14 L-16 -30 L-4 -18 L4 -18 L16 -30 L12 -14 Q22 -6 20 10 Q0 22 -20 10Z" fill="#FF8A1F"/><path d="M-10 4 Q0 14 10 4 Q0 18 -10 4Z" fill="#fff"/><circle cx="-7" cy="-4" r="2.6" fill="#0B1026"/><circle cx="7" cy="-4" r="2.6" fill="#0B1026"/><circle cx="0" cy="5" r="2.4" fill="#0B1026"/>`,
    "Moon Owl": `<ellipse cx="0" cy="4" rx="18" ry="22" fill="#cfd6f5"/><ellipse cx="0" cy="10" rx="11" ry="13" fill="#EEF3FF"/><path d="M-16 -12 L-12 -24 L-4 -16Z M16 -12 L12 -24 L4 -16Z" fill="#cfd6f5"/><circle cx="-7" cy="-6" r="7" fill="#fff"/><circle cx="7" cy="-6" r="7" fill="#fff"/><circle cx="-7" cy="-6" r="3.5" fill="#0B1026"/><circle cx="7" cy="-6" r="3.5" fill="#0B1026"/><path d="M-3 0 L0 5 L3 0Z" fill="#FFD447"/>`,
    "Crystal Stag": `<path d="M-6 -10 L-14 -30 M-11 -22 L-20 -26 M6 -10 L14 -30 M11 -22 L20 -26" stroke="#c79bff" stroke-width="3" stroke-linecap="round"/><path d="M-12 -8 Q0 -16 12 -8 L8 14 Q0 20 -8 14Z" fill="#A35CFF"/><circle cx="-5" cy="-2" r="2.4" fill="#fff"/><circle cx="5" cy="-2" r="2.4" fill="#fff"/><circle cx="0" cy="10" r="2.4" fill="#0B1026"/>`
  };
  const ALL = AREAS.flatMap((a, ai) => a.tasks.map((t, ti) => Object.assign({ ai, ti }, t)));
  const doneCount = () => Math.min(P.restored || 0, ALL.length);
  const current = () => ALL[doneCount()] || null; // the next task to restore
  const areaOf = () => current() ? current().ai : AREAS.length - 1;
  const areaDone = ai => doneCount() >= AREAS.slice(0, ai + 1).reduce((n, a) => n + a.tasks.length, 0);
  const firstIdx = ai => AREAS.slice(0, ai).reduce((n, a) => n + a.tasks.length, 0);
  let view = null;

  function scene(ai, justTi) {
    const A = AREAS[ai], start = firstIdx(ai), done = Math.max(0, Math.min(doneCount() - start, A.tasks.length));
    const dark = (.6 * (1 - done / A.tasks.length)).toFixed(2);
    let g = "";
    A.tasks.forEach((t, ti) => { g += `<g class="gel ${ti < done ? "on" : "off"}${ti === justTi ? " just" : ""}${ti === done ? " nexttask" : ""}" data-ti="${ti}" style="--gc:${t.c}">${t.svg}</g>`; });
    const sp = A.spirit, spOn = done >= A.tasks.length;
    const spirit = spOn ? `<g transform="translate(${sp.x} ${sp.y})"><g class="spirit${justTi === A.tasks.length - 1 ? " wake" : ""}" style="--gc:${sp.color}">${halo(0, 0, 34, sp.color)}${SPIRIT_ART[sp.name]}</g></g>` : "";
    const nt = A.tasks[done];
    const pin = nt ? `<g transform="translate(${nt.x} ${nt.y - 30})"><g class="pin"><circle r="13" fill="#7CFF6B"/><text y="6" text-anchor="middle" font-size="18" font-family="Fredoka" font-weight="700" fill="#000">!</text></g></g>` : "";
    return `<svg class="grove" viewBox="0 0 360 380" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="sky${ai}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${A.sky[0]}"/><stop offset="1" stop-color="${A.sky[1]}"/></linearGradient>
      <radialGradient id="halo"><stop offset="0" stop-color="currentColor" stop-opacity=".55"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
      <rect width="360" height="380" fill="url(#sky${ai})"/>${A.back}${g}${spirit}
      <rect width="360" height="380" fill="#050818" opacity="${dark}" pointer-events="none"/>${pin}</svg>`;
  }

  function home(justTi) {
    const saved = load("gg_game", null), cur = current(), ai = view == null ? areaOf() : view;
    const A = AREAS[ai], s0 = firstIdx(ai), done = Math.max(0, Math.min(doneCount() - s0, A.tasks.length));
    const lvl = Math.min(P.level, LEVELS.length), stars = Object.values(P.stars).reduce((a, b) => a + b, 0);
    const maxView = areaOf();
    let task = "";
    if (cur && cur.ai === ai) {
      const can = P.light >= cur.cost;
      task = `<button class="btn ${can ? "gold pulse" : "ghost"} restore" id="rBtn">${can ? "RESTORE: " : ""}${cur.name}<span>✦ ${cur.cost.toLocaleString()}${can ? "" : ` · need ${(cur.cost - P.light).toLocaleString()} more`}</span></button>`;
    } else if (!cur && ai === AREAS.length - 1) task = `<div class="gdone">The whole grove glows again! New areas are coming soon.</div>`;
    else task = `<div class="gdone">${A.name} is fully restored. The ${A.spirit.name} watches over it.</div>`;
    const sv = saved ? (saved.mode === "level" ? "CONTINUE LEVEL " + saved.n : "CONTINUE ENDLESS") : "";
    $("home").innerHTML = `<div class="ghead"><div class="glight">✦ ${P.light.toLocaleString()}</div><div class="gstars">★ ${stars}</div></div>
      <div class="garea"><button class="arrow" id="prevA" ${ai > 0 ? "" : "disabled"}>◀</button>
        <div><div class="gname">${A.name}</div><div class="gprog">${done} / ${A.tasks.length} restored</div></div>
        <button class="arrow" id="nextA" ${ai < maxView ? "" : "disabled"}>▶</button></div>
      <div class="gwrap">${scene(ai, justTi)}<i class="gbar" style="width:${100 * done / A.tasks.length}%"></i></div>
      ${task}
      ${saved ? `<button class="btn lime" id="contBtn">${sv}</button>` : ""}
      <button class="btn ${saved ? "cyan" : "lime"} big" id="lvlBtn">PLAY LEVEL ${lvl}</button>
      <div class="row"><button class="btn cyan" id="mapBtn">LEVEL MAP</button><button class="btn cyan" id="playBtn">ENDLESS</button></div>
      <div class="row"><button class="btn ghost" id="spBtn">SPIRITS</button><button class="btn ghost" id="helpBtn">HOW TO PLAY</button><button class="btn ghost" id="setBtn">SETTINGS</button></div>`;
    show("home");
    if (saved) $("contBtn").onclick = () => { G = saved; start(); };
    $("playBtn").onclick = () => { newGame(); start(); };
    $("lvlBtn").onclick = () => levelIntro(lvl);
    $("mapBtn").onclick = mapScreen;
    $("helpBtn").onclick = helpScreen;
    $("spBtn").onclick = spirits;
    $("setBtn").onclick = () => { $("help").innerHTML = `<div class="h2">Settings</div>${toggles()}<button class="btn cyan" id="hb">BACK</button>`; show("help"); $("hb").onclick = homeScreen; };
    $("prevA").onclick = () => { view = ai - 1; sfx.tap(); home(); };
    $("nextA").onclick = () => { view = ai + 1; sfx.tap(); home(); };
    if ($("rBtn")) $("rBtn").onclick = restore;
    $("home").querySelectorAll(".gel.nexttask,.pin").forEach(el => el.addEventListener("click", restore));
  }

  function restore() {
    const t = current();
    if (!t) return;
    if (P.light < t.cost) { buzz(40); sfx.tap(); const b = $("rBtn"); if (b) { b.classList.remove("nope"); void b.offsetWidth; b.classList.add("nope"); } return; }
    P.light -= t.cost; P.restored = doneCount() + 1; saveAll();
    view = t.ai;
    home(t.ti);
    [0, 4, 7, 12, 16].forEach((n, i) => tone(392 * Math.pow(2, n / 12), .9, "sine", .09, i * .08)); buzz(60);
    const el = $("home").querySelector(`.gel[data-ti="${t.ti}"]`);
    if (el) { const r = el.getBoundingClientRect(); setTimeout(() => FX.burstXY(r.left + r.width / 2, r.top + r.height / 2, [t.c, "#FFFFFF"], 34, true), 150); }
    if (areaDone(t.ai)) {
      const A = AREAS[t.ai];
      setTimeout(() => {
        sfx.win(); callout(A.spirit.name.toUpperCase() + " AWAKENS!");
        const s = $("home").querySelector(".spirit"); if (s) { const r = s.getBoundingClientRect(); FX.burstXY(r.left + r.width / 2, r.top + r.height / 2, [A.spirit.color, "#FFD447", "#FFFFFF"], 50, true); }
        if (AREAS[t.ai + 1]) setTimeout(() => { callout("NEW AREA: " + AREAS[t.ai + 1].name.toUpperCase()); view = null; setTimeout(() => home(), 1400); }, 2200);
      }, 900);
    }
  }

  function spirits() {
    const cards = AREAS.map((A, ai) => {
      const on = areaDone(ai), sp = A.spirit;
      return `<div class="spcard${on ? " on" : ""}" style="--gc:${sp.color}"><svg viewBox="-40 -40 80 80">${on ? `<circle r="36" fill="${sp.color}" opacity=".18"/>` : ""}<g class="${on ? "" : "locked"}">${SPIRIT_ART[sp.name]}</g></svg>
        <div><div class="spname">${on ? sp.name : "Sleeping Spirit"}</div><div class="sparea">${on ? "Guardian of " + A.name : "Restore " + A.name + " to wake it"}</div></div></div>`;
    }).join("");
    $("help").innerHTML = `<div class="h2">Forest Spirits</div>${cards}<div class="stats">More spirits wake as new grove areas open.</div><button class="btn cyan" id="hb">BACK</button>`;
    show("help"); $("hb").onclick = homeScreen;
  }

  return { home, canRestore: () => !!current() && P.light >= current().cost, AREAS, ALL };
})();
