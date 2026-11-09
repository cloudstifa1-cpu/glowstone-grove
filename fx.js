// Glowstone Grove — Phase 3: living forest background, merge sparkles, screen shake, music, splash
// Kept light for 2 GB phones: low frame rate background, pre-drawn glow sprites, everything stops when the app is hidden.
const FX = (function () {
  let THEME = { sky: ["#090d26", "#03050f", "#010205"], trees: ["#111838", "#090d22"] };
  const DPR = 1; // soft glows look the same at low resolution and cost far less
  const hidden = () => document.hidden || FX.paused;

  // ---------- glow sprite (drawn once per color, then stamped) ----------
  const sprites = {};
  function sprite(color) {
    if (sprites[color]) return sprites[color];
    const c = document.createElement("canvas"); c.width = c.height = 32;
    const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "#ffffff"); g.addColorStop(.25, color); g.addColorStop(1, color + "00");
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return (sprites[color] = c);
  }

  // ---------- 1) living forest background ----------
  const bg = document.createElement("canvas"); bg.id = "forest"; document.body.prepend(bg);
  const bx = bg.getContext("2d");
  let W = 0, H = 0, still = null, flies = [], twinkles = [];
  function rand(a, b) { return a + Math.random() * (b - a); }
  function tree(x, ctx, base, h, w, color) {
    // simple layered pine: three stacked triangles and a trunk
    ctx.fillStyle = color;
    ctx.fillRect(x - w * .06, base - h * .18, w * .12, h * .2);
    for (let i = 0; i < 3; i++) {
      const top = base - h + i * h * .24, bot = base - h * .14 - (2 - i) * h * .2;
      const half = w * (.32 + i * .1);
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + half, bot); ctx.lineTo(x - half, bot); ctx.closePath(); ctx.fill();
    }
  }
  function drawStill() {
    still = document.createElement("canvas"); still.width = W * DPR; still.height = H * DPR;
    const x = still.getContext("2d"); x.scale(DPR, DPR);
    const sky = x.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, THEME.sky[0]); sky.addColorStop(.45, THEME.sky[1]); sky.addColorStop(1, THEME.sky[2]);
    x.fillStyle = sky; x.fillRect(0, 0, W, H);
    // moon glow
    const mx = W * .8, my = H * .09, mg = x.createRadialGradient(mx, my, 0, mx, my, W * .35);
    mg.addColorStop(0, "#EEF3FF33"); mg.addColorStop(.12, "#EEF3FF11"); mg.addColorStop(1, "#EEF3FF00");
    x.fillStyle = mg; x.fillRect(0, 0, W, H * .6);
    x.fillStyle = "#EEF3FF99"; x.beginPath(); x.arc(mx, my, Math.max(10, W * .035), 0, 7); x.fill();
    // fixed dim stars
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(238,243,255,${rand(.15, .55)})`; x.fillRect(rand(0, W), rand(0, H * .55), 1.5, 1.5); }
    // two rows of tree silhouettes (back lighter, front darker)
    let px = -20; while (px < W + 40) { const h = rand(H * .16, H * .26); tree(px, x, H + 4, h, h * .55, THEME.trees[0]); px += rand(26, 48); }
    px = -10; while (px < W + 40) { const h = rand(H * .1, H * .17); tree(px, x, H + 6, h, h * .6, THEME.trees[1]); px += rand(30, 60); }
  }
  function resize() {
    W = innerWidth; H = innerHeight;
    bg.width = W * DPR; bg.height = H * DPR; bx.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawStill();
    flies = Array.from({ length: W > 500 ? 22 : 16 }, () => ({ x: rand(0, W), y: rand(H * .35, H), a: rand(0, 6.3), s: rand(.15, .45), p: rand(0, 6.3), r: rand(5, 9), c: Math.random() < .75 ? "#D9FF6B" : "#FFD447" }));
    twinkles = Array.from({ length: 14 }, () => ({ x: rand(0, W), y: rand(0, H * .5), p: rand(0, 6.3), sp: rand(.6, 1.6) }));
    frame(performance.now(), true);
  }
  let lastBg = 0;
  function frame(t, force) {
    if (!force) requestAnimationFrame(frame);
    if (!force && (hidden() || t - lastBg < 45)) return; // about 22 fps is plenty for a calm background
    const dt = Math.min((t - lastBg) / 16.7, 3); lastBg = t;
    bx.drawImage(still, 0, 0, W, H);
    const sec = t / 1000;
    for (const s of twinkles) { const a = .25 + .6 * Math.max(0, Math.sin(sec * s.sp + s.p)); bx.globalAlpha = a; bx.drawImage(sprite("#EEF3FF"), s.x - 4, s.y - 4, 8, 8); }
    for (const f of flies) {
      f.a += rand(-.08, .08) * dt; f.x += Math.cos(f.a) * f.s * dt; f.y += Math.sin(f.a) * f.s * dt * .7;
      if (f.x < -10) f.x = W + 10; if (f.x > W + 10) f.x = -10; if (f.y < H * .3) f.a = Math.PI / 2; if (f.y > H + 10) f.a = -Math.PI / 2;
      bx.globalAlpha = .15 + .85 * Math.pow(Math.max(0, Math.sin(sec * 1.3 + f.p)), 2);
      bx.drawImage(sprite(f.c), f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    bx.globalAlpha = 1;
  }
  addEventListener("resize", () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 150); });
  resize(); requestAnimationFrame(frame);

  // ---------- 2) merge sparkles ----------
  const sc = document.createElement("canvas"); sc.id = "sparks"; document.body.appendChild(sc);
  const sx = sc.getContext("2d");
  let parts = [], running = false;
  function sizeSparks() { sc.width = innerWidth * DPR; sc.height = innerHeight * DPR; sx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  addEventListener("resize", sizeSparks); sizeSparks();
  function cellPage(r, c) { const b = document.getElementById("fx").getBoundingClientRect(), s = b.width / COLS; return [b.left + c * s + s / 2, b.top + r * s + s / 2]; }
  function burst(r, c, level, big) {
    const [x, y] = cellPage(r, c), n = big ? 40 : 10 + Math.min(level, 8) * 2;
    const colors = level >= 8 ? ["#FF5FC8", "#FFD000", "#4CFF7A", "#2FD8FF", "#A35CFF"] : [GEMS[level].color, "#FFFFFF"];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = (big ? rand(3, 9) : rand(1.5, 4.5));
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2, life: 1, d: rand(.018, .032), r: rand(5, big ? 13 : 10), c: colors[i % colors.length] });
    }
    if (parts.length > 140) parts.splice(0, parts.length - 140);
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function burstXY(x, y, colors, n, big) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = big ? rand(3, 9) : rand(1.5, 4.5); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2, life: 1, d: rand(.014, .026), r: rand(5, 13), c: colors[i % colors.length] }); }
    if (parts.length > 140) parts.splice(0, parts.length - 140);
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    sx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += .12; p.vx *= .97; p.life -= p.d;
      if (p.life <= 0) continue;
      sx.globalAlpha = p.life; const r = p.r * (.5 + p.life * .5);
      sx.drawImage(sprite(p.c), p.x - r, p.y - r, r * 2, r * 2);
    }
    sx.globalAlpha = 1;
    parts = parts.filter(p => p.life > 0);
    if (parts.length) requestAnimationFrame(tick); else { running = false; sx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  // ---------- 3) screen shake ----------
  function shake(power) {
    const el = document.getElementById("boardWrap");
    el.style.setProperty("--sh", Math.min(power, 4) * 2.5 + "px");
    el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
  }

  // ---------- 4) ambient forest music (made live in code: harp, soft pad, wind, crickets) ----------
  const Music = (function () {
    let master = null, timer = null, nextBar = 0, bar = 0, wind = null;
    const A = 220, semi = n => A * Math.pow(2, n / 12);
    // A minor feel: Am, F, C, G (notes as semitones from A3)
    const chords = [[0, 3, 7, 12], [-4, 0, 3, 8], [3, 7, 10, 15], [-2, 2, 5, 10]];
    const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
    const BAR = 3.6;
    function ctx() { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); return AC; }
    function out() {
      if (master) return master;
      const c = ctx(); master = c.createGain(); master.gain.value = 0;
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3800;
      master.connect(lp); lp.connect(c.destination);
      return master;
    }
    function pluck(f, t, vol) {
      const c = ctx(), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
      o.type = "triangle"; o2.type = "sine"; o.frequency.value = f; o2.frequency.value = f * 2;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + 2.2);
      const g2 = c.createGain(); g2.gain.value = .25;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out());
      o.start(t); o2.start(t); o.stop(t + 2.3); o2.stop(t + 2.3);
    }
    function pad(notes, t) {
      const c = ctx();
      for (const n of notes.slice(0, 3)) for (const det of [-6, 6]) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o.frequency.value = semi(n - 12); o.detune.value = det;
        g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.022, t + 1.2); g.gain.linearRampToValueAtTime(.0001, t + BAR + 1);
        o.connect(g); g.connect(out()); o.start(t); o.stop(t + BAR + 1.1);
      }
    }
    function chirp(t) {
      const c = ctx(), o = c.createOscillator(), g = c.createGain();
      o.type = "sine"; o.frequency.value = rand(4100, 4700);
      g.gain.setValueAtTime(0, t);
      for (let k = 0; k < 3; k++) { const s = t + k * .07; g.gain.linearRampToValueAtTime(.006, s + .01); g.gain.linearRampToValueAtTime(0, s + .045); }
      o.connect(g); g.connect(out()); o.start(t); o.stop(t + .3);
    }
    function startWind() {
      const c = ctx(), len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 500;
      const g = c.createGain(); g.gain.value = .05;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .07; lg.gain.value = .035;
      lfo.connect(lg); lg.connect(g.gain);
      src.connect(f); f.connect(g); g.connect(out()); src.start(); lfo.start();
      wind = [src, lfo];
    }
    function schedule() {
      const c = ctx();
      while (nextBar < c.currentTime + 1.5) {
        const ch = chords[bar % 4], t0 = nextBar;
        pad(ch, t0);
        // gentle harp: an arpeggio up the chord, then a few wandering scale notes
        const beats = [0, .45, .9, 1.35, 1.8, 2.25, 2.7, 3.15];
        beats.forEach((b, i) => {
          if (i < 4) { if (bar % 2 === 0 || i % 2 === 0) pluck(semi(ch[i] + 12), t0 + b, .05); }
          else if (Math.random() < .5) pluck(semi(scale[Math.floor(rand(3, scale.length))] + 12), t0 + b, .035);
        });
        if (Math.random() < .6) chirp(t0 + rand(.5, 3));
        nextBar += BAR; bar++;
      }
    }
    function fadeTo(v) { const c = ctx(); out().gain.cancelScheduledValues(c.currentTime); out().gain.setTargetAtTime(v, c.currentTime, .6); }
    return {
      on() {
        if (timer || !S.music) return;
        const c = ctx(); if (c.state === "suspended") c.resume();
        out(); if (!wind) startWind();
        nextBar = Math.max(nextBar, c.currentTime + .1);
        timer = setInterval(schedule, 400); schedule();
        fadeTo(.9);
      },
      off() { if (!timer) return; clearInterval(timer); timer = null; if (master) fadeTo(0); },
      sync() { S.music ? this.on() : this.off(); }
    };
  })();

  // ---------- 5) splash ----------
  function splash() {
    const el = document.createElement("div"); el.id = "splash";
    el.innerHTML = `<div class="studio">EVERLAST SOFTWARE</div><div class="sgem"><svg viewBox="0 0 100 100"><use href="#s8"/></svg></div><div class="title">Glowstone<br>Grove</div><div class="subtitle">TAP TO BEGIN</div>`;
    document.body.appendChild(el);
    let gone = false; const t0 = Date.now();
    const close = () => { if (gone) return; gone = true; el.classList.add("out"); setTimeout(() => el.remove(), 600); };
    el.addEventListener("pointerdown", () => { if (Date.now() - t0 > 1500) close(); }); // studio name stays at least 1.5s
    setTimeout(close, 4000);
  }
  splash();

  // music starts on the first touch (phones block sound before that)
  addEventListener("pointerdown", () => Music.sync(), { capture: true });
  document.addEventListener("click", e => { const t = e.target.closest(".toggle"); if (t && t.dataset.t === "music") Music.sync(); });

  // stop everything when the app goes to the background
  function pauseAll() { FX.paused = true; Music.off(); try { AC && AC.suspend(); } catch (e) {} }
  function resumeAll() { FX.paused = false; try { AC && AC.resume(); } catch (e) {} Music.sync(); }
  document.addEventListener("visibilitychange", () => document.hidden ? pauseAll() : resumeAll());
  window.appPause = pauseAll; window.appResume = resumeAll;

  return { burst, burstXY, shake, Music, paused: false, theme(B) { if (THEME.sky[0] === B.sky[0]) return; THEME = B; drawStill(); frame(performance.now(), true); } };
})();
