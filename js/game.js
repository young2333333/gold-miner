/* 黄金矿工·无敌版 — static canvas game. angle 0 points straight down. */
(() => {
  "use strict";

  const FONT = '"PingFang SC","Hiragino Sans GB","Noto Sans SC","Microsoft YaHei","WenQuanYi Micro Hei","Droid Sans Fallback",sans-serif';
  const BEST_KEY = "gminer-god-best";
  const MUTE_KEY = "gminer-god-mute";
  const MAX_UP = 6;
  const MAX_BOMB = 9;

  const TUNING = {
    maxAngle: 1.2,
    swingSpeed: 1.46,
    swingBrake: 0.18,
    extendTime: 0.72,
    retractFull: 0.44,
    bite: 0.08,
    tntRadius: 122,
    bombRadius: 170,
    bombCount: 5,
  };

  const TEMPLATES = {
    goldS: { kind: "gold", tier: "s", value: 80, weight: 0.75, r: 15 },
    goldM: { kind: "gold", tier: "m", value: 210, weight: 1.2, r: 23 },
    goldL: { kind: "gold", tier: "l", value: 500, weight: 1.75, r: 33 },
    diamond: { kind: "diamond", tier: "d", value: 720, weight: 0.28, r: 13 },
    stone: { kind: "stone", tier: "r", value: 40, weight: 2.35, r: 22 },
    bag: { kind: "bag", tier: "b", value: 0, weight: 0.6, r: 16 },
    tnt: { kind: "tnt", tier: "t", value: 130, weight: 0.5, r: 15 },
  };

  const $ = (id) => document.getElementById(id);
  const app = $("app");
  const stage = $("stage");
  const canvas = $("c");
  const ctx = canvas.getContext("2d", { alpha: false });
  const scoreEl = $("score");
  const levelEl = $("level");
  const remainEl = $("remain");
  const targetLabel = $("target-label");
  const barFill = $("bar-fill");
  const meter = $("meter");
  const muteBtn = $("mute");
  const restartBtn = $("restart");
  const endBtn = $("end-level");
  const bombBtn = $("bomb");
  const bombCountEl = $("bomb-count");
  const overlay = $("overlay");
  const titleCard = $("title-card");
  const shopCard = $("shop-card");
  const confirmCard = $("confirm-card");
  const startBtn = $("start-btn");
  const nextBtn = $("next-btn");
  const shopSub = $("shop-sub");
  const sums = $("sums");
  const shopList = $("shop-list");
  const bestLine = $("best-line");
  const bestEl = $("best");
  const confirmOk = $("confirm-ok");
  const confirmCancel = $("confirm-cancel");
  const liveEl = $("live");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const view = {
    w: 390,
    h: 700,
    dpr: 1,
    sc: 1,
    scale: 1,
    deckSurface: 74,
    wheelR: 13,
    pivot: { x: 195, y: 80 },
    miner: { x: 140, y: 74 },
    lever: { x: 170, y: 78 },
    mine: { x: 16, y: 100, w: 358, h: 520 },
    bottom: 66,
  };

  const state = {
    mode: "title",
    prevMode: "title",
    score: 0,
    best: 0,
    level: 1,
    pull: 0,
    luck: 0,
    claw: 0,
    bombs: 1,
    levelEarned: 0,
    bonus: 0,
    target: 500,
    targetHit: false,
    muted: false,
    taught: false,
    ending: false,
    shopQueued: false,
    shopTimer: 0,
    bannerT: 0,
    aimFlash: 0,
    time: 0,
    shake: 0,
    bombHintAt: 0,
    boomAt: 0,
  };

  const hook = {
    angle: -0.55,
    dir: 1,
    length: 64,
    phase: "swing",
    bite: 0,
    item: null,
    spin: 0,
  };

  let items = [];
  let seq = 1;
  const floats = [];
  const parts = [];
  const waves = [];
  const motes = Array.from({ length: 14 }, () => ({
    nx: Math.random(),
    ny: Math.random(),
    s: 0.35 + Math.random() * 0.8,
    p: Math.random() * Math.PI * 2,
  }));
  let bg = null;
  let audioCtx = null;
  let last = 0;
  let started = false;
  let bound = false;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function format(n) {
    return Math.round(n || 0).toLocaleString("zh-CN");
  }

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function valueScale() {
    return 1 + (state.level - 1) * 0.22;
  }

  function scaledValue(base) {
    if (!base) return 0;
    return Math.round(base * valueScale());
  }

  function desiredCount() {
    const byLevel = Math.min(7 + Math.floor((state.level - 1) * 0.7), 15);
    const m = view.mine;
    const cell = 86 * Math.max(0.75, view.scale);
    const cap = Math.max(5, Math.floor((m.w * m.h) / (cell * cell)));
    return Math.max(5, Math.min(byLevel, cap));
  }

  function computeTarget() {
    const expected = desiredCount() * 160 * valueScale();
    return Math.max(240, Math.round((expected * 0.55) / 10) * 10);
  }

function restLength() {
  const min = view.h < 560 ? 34 : 52;
  const max = view.h < 560 ? 58 : 112;
  return clamp(view.mine.h * 0.15, min, max);
}

  function priceOf(key) {
    if (key === "pull") return 160 + state.pull * 140;
    if (key === "luck") return 180 + state.luck * 150;
    if (key === "claw") return 200 + state.claw * 150;
    return 150;
  }

  function live(text) {
    liveEl.textContent = text;
  }

function getAudio() {
  if (state.muted || !audioCtx || audioCtx.state !== "running") return null;
  return audioCtx;
}

function unlockAudio() {
  if (state.muted) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  } catch (err) { /* sound is optional */ }
}

  function beep(opts) {
    if (state.muted) return;
    try {
      const actx = getAudio();
      if (!actx) return;
      const t = actx.currentTime + (opts.delay || 0);
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = opts.type || "sine";
      o.frequency.setValueAtTime(Math.max(40, opts.freq), t);
      if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), t + opts.dur);
      const gain = opts.gain == null ? 0.045 : opts.gain;
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur);
      o.connect(g);
      g.connect(actx.destination);
      o.start(t);
      o.stop(t + opts.dur + 0.03);
    } catch (err) { /* sound is optional */ }
  }

  function noise(dur, gain, freq) {
    if (state.muted) return;
    try {
      const actx = getAudio();
      if (!actx) return;
      const n = Math.max(1, Math.floor(actx.sampleRate * dur));
      const buf = actx.createBuffer(1, n, actx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < n; i++) {
        const env = 1 - i / n;
        data[i] = (Math.random() * 2 - 1) * env * env;
      }
      const src = actx.createBufferSource();
      src.buffer = buf;
      const filter = actx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = freq || 900;
      const g = actx.createGain();
      g.gain.value = gain;
      src.connect(filter);
      filter.connect(g);
      g.connect(actx.destination);
      src.start();
    } catch (err) { /* sound is optional */ }
  }

  function soundShoot() {
    beep({ freq: 340, to: 120, dur: 0.1, type: "triangle", gain: 0.04 });
  }
  function soundMiss() {
    noise(0.07, 0.035, 420);
    beep({ freq: 96, to: 60, dur: 0.09, type: "sine", gain: 0.03 });
  }
  function soundGrab(item) {
    const low = item.kind === "stone" || item.tier === "l";
    beep({ freq: low ? 210 : 540, dur: 0.06, type: "triangle", gain: 0.04 });
    beep({ freq: low ? 140 : 820, dur: 0.07, type: "sine", gain: 0.03, delay: 0.03 });
  }
  function soundScore(kind) {
    if (kind === "diamond") {
      beep({ freq: 880, dur: 0.08, gain: 0.04 });
      beep({ freq: 1175, dur: 0.09, gain: 0.035, delay: 0.07 });
      beep({ freq: 1568, dur: 0.12, gain: 0.03, delay: 0.14 });
    } else if (kind === "stone") {
      beep({ freq: 150, to: 90, dur: 0.1, type: "triangle", gain: 0.04 });
    } else if (kind === "bag") {
      beep({ freq: 620, dur: 0.07, gain: 0.035 });
      beep({ freq: 930, dur: 0.1, gain: 0.03, delay: 0.06 });
    } else {
      beep({ freq: 523, dur: 0.07, gain: 0.04 });
      beep({ freq: 784, dur: 0.1, gain: 0.035, delay: 0.06 });
    }
  }
  function soundBoom() {
    noise(0.28, 0.06, 680);
    beep({ freq: 160, to: 48, dur: 0.22, type: "sawtooth", gain: 0.03 });
  }
  function soundBuy() {
    beep({ freq: 660, dur: 0.06, gain: 0.035 });
    beep({ freq: 990, dur: 0.08, gain: 0.03, delay: 0.05 });
  }
  function soundChord() {
    beep({ freq: 523, dur: 0.18, gain: 0.03 });
    beep({ freq: 659, dur: 0.18, gain: 0.025 });
    beep({ freq: 784, dur: 0.22, gain: 0.025 });
  }
  function soundBonus() {
    beep({ freq: 988, dur: 0.08, gain: 0.035 });
    beep({ freq: 1318, dur: 0.12, gain: 0.03, delay: 0.07 });
  }

function buzz(ms) {
  try {
    if (!navigator.vibrate) return;
    const activation = navigator.userActivation;
    if (activation && !activation.isActive && !activation.hasBeenActive) return;
    navigator.vibrate(ms);
  } catch (err) { /* optional */ }
}

  function layout() {
    const w = view.w;
    const h = view.h;
    const short = h < 560;
    const deckSurface = short ? 46 : Math.round(clamp(h * 0.105, 70, 86));
    const bottom = short ? 52 : 66;
    const sc = Math.min(clamp(w / 390, 0.8, 1.16), (deckSurface - 4) / 58);
    const wheelR = 12.5 * sc;
    const pivot = { x: w * 0.5, y: deckSurface + wheelR * 0.42 };
    const mineTop = pivot.y + wheelR + 6;
    const wall = Math.max(12, Math.round(w * 0.04));
    view.sc = sc;
    view.deckSurface = deckSurface;
    view.wheelR = wheelR;
    view.pivot = pivot;
    view.miner = { x: pivot.x - 54 * sc, y: deckSurface - 1 };
    view.lever = { x: pivot.x - wheelR * 0.15, y: pivot.y - wheelR * 0.55 };
    view.bottom = bottom;
    view.mine = {
      x: wall,
      y: mineTop,
      w: Math.max(40, w - wall * 2),
      h: Math.max(48, h - mineTop - bottom),
    };
    view.scale = Math.min(view.mine.w / 340, Math.max(0.62, view.mine.h / 460));
  }

  function paintCave(g, w, h) {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#4a3422");
    sky.addColorStop(0.14, "#2a1b12");
    sky.addColorStop(0.55, "#1a100c");
    sky.addColorStop(1, "#0d0907");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    const rand = mulberry32(20251205);
    for (let i = 0; i < 20; i++) {
      const x = rand() * w;
      const y = h * 0.16 + rand() * h * 0.84;
      g.fillStyle = rand() > 0.55 ? "rgba(0,0,0,0.2)" : "rgba(255,214,160,0.045)";
      g.beginPath();
      g.ellipse(x, y, 26 + rand() * 80, 12 + rand() * 36, rand(), 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "rgba(0,0,0,0.28)";
    g.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      let x = rand() * w;
      let y = h * 0.2 + rand() * h * 0.55;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (rand() - 0.5) * 46;
        y += 12 + rand() * 26;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 90; i++) {
      const x = rand() * w;
      const y = h * 0.18 + rand() * h * 0.78;
      g.fillStyle = rand() > 0.88 ? "rgba(240,196,110,0.45)" : "rgba(255,230,200,0.07)";
      g.beginPath();
      g.arc(x, y, 0.6 + rand() * 1.5, 0, Math.PI * 2);
      g.fill();
    }

    const top = view.mine.y;
    g.fillStyle = "#3a2a1e";
    const fangs = [
      [view.mine.x + 8, 26],
      [view.mine.x + 28, 16],
      [view.mine.x + view.mine.w - 10, 30],
      [view.mine.x + view.mine.w - 34, 18],
    ];
    for (const [x, len] of fangs) {
      g.beginPath();
      g.moveTo(x - 7, top);
      g.lineTo(x, top + len);
      g.lineTo(x + 7, top);
      g.fill();
    }

    const floorY = view.mine.y + view.mine.h;
    g.fillStyle = "#120c09";
    g.fillRect(0, floorY, w, h - floorY);
    for (let i = 0; i < 9; i++) {
      const x = (i + 0.4) * (w / 9);
      const rw = 18 + rand() * 22;
      g.fillStyle = i % 2 ? "#3a2c22" : "#2a1e16";
      g.beginPath();
      g.ellipse(x, floorY + 10, rw, 12, 0, 0, Math.PI * 2);
      g.fill();
    }

    const left = g.createLinearGradient(0, 0, 26, 0);
    left.addColorStop(0, "rgba(0,0,0,0.38)");
    left.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = left;
    g.fillRect(0, 0, 26, h);
    const right = g.createLinearGradient(w, 0, w - 26, 0);
    right.addColorStop(0, "rgba(0,0,0,0.38)");
    right.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = right;
    g.fillRect(w - 26, 0, 26, h);
  }

  function rebuildBg() {
    const dpr = view.dpr;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(view.w * dpr));
    c.height = Math.max(1, Math.round(view.h * dpr));
    const g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintCave(g, view.w, view.h);
    bg = c;
  }

  function resize() {
    const vv = window.visualViewport;
    const vh = vv ? vv.height : window.innerHeight;
    document.body.style.height = vh + "px";
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w;
    view.h = h;
    view.dpr = dpr;
    layout();
    if (hook.phase === "swing") hook.length = restLength();
    rebuildBg();
  }

  function itemXY(nx, ny) {
    const m = view.mine;
    return { x: m.x + nx * m.w, y: m.y + ny * m.h };
  }

  function itemPos(it) {
    const p = itemXY(it.nx, it.ny);
    p.r = it.r * view.scale;
    return p;
  }

  function heldDrawPos(it) {
    const dirx = Math.sin(hook.angle);
    const diry = Math.cos(hook.angle);
    const hang = it.r * view.scale * 0.42;
    const tip = hookTip();
    return {
      x: tip.x + dirx * hang,
      y: tip.y + diry * hang,
      r: it.r * view.scale,
    };
  }

  function visualPos(it) {
    if (it.hooked && hook.item === it) return heldDrawPos(it);
    return itemPos(it);
  }

  function hookTip() {
    return {
      x: view.pivot.x + Math.sin(hook.angle) * hook.length,
      y: view.pivot.y + Math.cos(hook.angle) * hook.length,
    };
  }

  function makeShape(seed, n) {
    const rand = mulberry32(seed || 1);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const jag = 0.8 + rand() * 0.28;
      pts.push([Math.cos(a) * jag, Math.sin(a) * jag]);
    }
    return pts;
  }

  function makeItem(tmpl, nx, ny) {
    const seed = (Math.random() * 1e9) | 0;
    const n = tmpl.kind === "stone" ? 8 : tmpl.tier === "l" ? 9 : 7;
    return {
      id: seq++,
      kind: tmpl.kind,
      tier: tmpl.tier,
      weight: tmpl.weight,
      r: tmpl.r,
      value: scaledValue(tmpl.value),
      nx,
      ny,
      seed,
      rot: (seed % 628) / 100,
      alive: true,
      hooked: false,
      shape: makeShape(seed, n),
    };
  }

  function fits(nx, ny, worldR, pad) {
    const m = view.mine;
    const p = itemXY(nx, ny);
    if (p.x - worldR < m.x + 2 || p.x + worldR > m.x + m.w - 2) return false;
    if (p.y + worldR > m.y + m.h - 2) return false;
    const dx = p.x - view.pivot.x;
    const dy = p.y - view.pivot.y;
    if (dy < restLength() + worldR + 20) return false;
    const ang = Math.atan2(Math.abs(dx), dy);
    if (ang > TUNING.maxAngle - 0.05) return false;
    for (const other of items) {
      const o = itemPos(other);
      const min = worldR + o.r + pad;
      const ox = o.x - p.x;
      const oy = o.y - p.y;
      if (ox * ox + oy * oy < min * min) return false;
    }
    return true;
  }

  function rollTemplate() {
    const lv = state.level;
    const luck = state.luck;
    const bag = [
      ["goldS", 20],
      ["goldM", 16 + Math.min(lv, 12)],
      ["goldL", 8 + lv * 0.85 + luck * 2.4],
      ["diamond", 10 + luck * 3.6 + Math.min(lv, 10) * 0.55],
      ["stone", Math.max(5, 12 - luck * 1.1)],
      ["bag", 8 + luck * 1.5],
      ["tnt", 7],
    ];
    let sum = 0;
    for (const pair of bag) sum += pair[1];
    let r = Math.random() * sum;
    for (const pair of bag) {
      r -= pair[1];
      if (r <= 0) return TEMPLATES[pair[0]];
    }
    return TEMPLATES.goldM;
  }

  function placeOne(template, relaxed) {
    const pad = (relaxed ? 4 : 11) * view.scale;
    for (let t = 0; t < 40; t++) {
      const tmpl = template || rollTemplate();
      const worldR = tmpl.r * view.scale;
      const nx = 0.08 + Math.random() * 0.84;
      const ny = 0.12 + Math.random() * 0.8;
      if (!fits(nx, ny, worldR, pad)) continue;
      return makeItem(tmpl, nx, ny);
    }
    return null;
  }

  function generate() {
    const want = desiredCount();
    const plan = ["diamond", "goldM", "goldS", "goldL"];
    if (state.luck >= 1) plan.push("diamond");
    if (state.luck >= 3) plan.push("bag");
    if (state.level >= 2) plan.push("bag");
    if (want >= 8) plan.push("tnt");
    if (want >= 7) plan.push("stone");
    while (plan.length > want) plan.pop();
    while (plan.length < want) plan.push(null);
    items = [];
    for (const key of plan) {
      const item = placeOne(key ? TEMPLATES[key] : null, false);
      if (item) items.push(item);
    }
    let guard = 0;
    while (items.length < Math.min(want, 5) && guard++ < 60) {
      const item = placeOne(null, true);
      if (item) items.push(item);
    }
  }

  function beginLevel(advance) {
    if (advance) state.level += 1;
    state.levelEarned = 0;
    state.bonus = 0;
    state.targetHit = false;
    state.ending = false;
    state.shopQueued = false;
    state.shopTimer = 0;
    state.target = computeTarget();
    hook.phase = "swing";
    hook.item = null;
    hook.dir = 1;
    hook.angle = -TUNING.maxAngle * 0.45;
    hook.length = restLength();
    hook.spin = hook.angle * 2.2;
    items = [];
    floats.length = 0;
    parts.length = 0;
    waves.length = 0;
    generate();
    syncHud();
  }

  function showOverlay(which) {
    overlay.hidden = false;
    titleCard.hidden = which !== "title";
    shopCard.hidden = which !== "shop";
    confirmCard.hidden = which !== "confirm";
  }

  function hideOverlay() {
    overlay.hidden = true;
  }

  function showTitle() {
    state.mode = "title";
    const has = state.best > 0;
    bestLine.hidden = !has;
    if (has) bestEl.textContent = format(state.best);
    showOverlay("title");
    syncHud();
    live("准备开始");
  }

  function newRun() {
    state.score = 0;
    state.level = 1;
    state.pull = 0;
    state.luck = 0;
    state.claw = 0;
    state.bombs = 1;
    state.taught = false;
    state.bannerT = 0;
    state.mode = "title";
    beginLevel(false);
    showTitle();
  }

  function startPlay() {
    if (state.mode !== "title") return;
    unlockAudio();
    state.mode = "play";
    state.bannerT = 1.35;
    hideOverlay();
    syncHud();
    live("第 " + state.level + " 关");
  }

  function nextLevel() {
    if (state.mode !== "shop") return;
    beginLevel(true);
    state.mode = "play";
    state.bannerT = 1.35;
    hideOverlay();
    syncHud();
    live("第 " + state.level + " 关");
  }

  function openShop() {
    if (state.mode === "shop") return;
    state.mode = "shop";
    state.ending = false;
    state.shopQueued = false;
    state.bonus = 0;
    if (state.levelEarned >= state.target && state.target > 0) {
      state.bonus = Math.round(state.target * 0.2);
      state.score += state.bonus;
      rememberBest();
    }
    soundChord();
    renderShop();
    showOverlay("shop");
    syncHud();
    live("商店");
  }

  function rememberBest() {
    if (state.score > state.best) {
      state.best = state.score;
      try { localStorage.setItem(BEST_KEY, String(state.best)); } catch (err) { /* ignore */ }
    }
  }

  function popScore() {
    scoreEl.classList.remove("pop");
    void scoreEl.offsetWidth;
    scoreEl.classList.add("pop");
  }

  function syncHud() {
    scoreEl.textContent = format(state.score);
    levelEl.textContent = "关卡 " + state.level;
    const left = items.filter((it) => it.alive).length;
    if (state.mode === "shop") remainEl.textContent = "商店";
    else if (state.mode === "confirm") remainEl.textContent = "重开";
    else remainEl.textContent = "剩余 " + left;
    const pct = state.target ? clamp((state.levelEarned / state.target) * 100, 0, 100) : 0;
    barFill.style.width = pct + "%";
    barFill.classList.toggle("done", state.targetHit);
    targetLabel.classList.toggle("done", state.targetHit);
    targetLabel.textContent = state.targetHit ? "目标达成" : "目标 " + format(state.target);
    meter.setAttribute("aria-valuenow", String(Math.round(pct)));
    bombCountEl.textContent = String(state.bombs);
    bombBtn.classList.toggle("empty", state.bombs <= 0);
    bombBtn.setAttribute("aria-label", "炸药，剩余 " + state.bombs);
    const playing = state.mode === "play";
    endBtn.hidden = !playing;
    bombBtn.hidden = !playing;
    restartBtn.hidden = state.mode === "title";
    endBtn.textContent = state.ending ? "收绳中" : "收工";
    endBtn.disabled = !!state.ending;
    muteBtn.classList.toggle("is-muted", state.muted);
    muteBtn.setAttribute("aria-label", state.muted ? "打开音效" : "关闭音效");
    muteBtn.setAttribute("aria-pressed", state.muted ? "true" : "false");
  }

  function addSum(k, v) {
    const a = document.createElement("span");
    a.textContent = k;
    const b = document.createElement("b");
    b.textContent = v;
    sums.append(a, b);
  }

  function upRow(name, levelText, desc, key) {
    const row = document.createElement("div");
    row.className = "up";
    const info = document.createElement("div");
    const n = document.createElement("div");
    n.className = "up-name";
    n.append(document.createTextNode(name));
    const s = document.createElement("span");
    s.textContent = levelText;
    n.append(s);
    const d = document.createElement("div");
    d.className = "up-desc";
    d.textContent = desc;
    info.append(n, d);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "buy";
    const cur = key === "bomb" ? state.bombs : state[key];
    const max = key === "bomb" ? MAX_BOMB : MAX_UP;
    const price = priceOf(key);
    if (cur >= max) {
      btn.textContent = "已满";
      btn.disabled = true;
    } else if (state.score < price) {
      btn.textContent = format(price);
      btn.disabled = true;
    } else {
      btn.textContent = format(price) + " 购买";
      btn.addEventListener("click", () => buy(key));
    }
    row.append(info, btn);
    return row;
  }

  function renderShop() {
    shopSub.textContent = "第 " + state.level + " 关结束";
    sums.replaceChildren();
    addSum("本关收益", format(state.levelEarned));
    if (state.bonus > 0) addSum("达标奖励", "+" + format(state.bonus));
    addSum("当前得分", format(state.score));
    shopList.replaceChildren();
    shopList.append(
      upRow("拉力", state.pull + "/" + MAX_UP, "收回更快", "pull"),
      upRow("幸运", state.luck + "/" + MAX_UP, "钻石和福袋更多", "luck"),
      upRow("钩距", state.claw + "/" + MAX_UP, "更容易钩中", "claw"),
      upRow("炸药", state.bombs + "/" + MAX_BOMB, "炸开瞄准方向的一片矿", "bomb")
    );
  }

  function buy(key) {
    const price = priceOf(key);
    const cur = key === "bomb" ? state.bombs : state[key];
    const max = key === "bomb" ? MAX_BOMB : MAX_UP;
    if (cur >= max || state.score < price || state.mode !== "shop") return;
    state.score -= price;
    if (key === "bomb") state.bombs += 1;
    else state[key] += 1;
    soundBuy();
    popScore();
    syncHud();
    renderShop();
  }

  function spawnFloat(x, y, text, color) {
    const overlap = floats.filter((f) => Math.hypot(f.x - x, f.y - y) < 28).length;
    floats.push({
      x: x + (overlap ? (overlap % 2 ? 10 : -10) : 0),
      y: y - overlap * 16,
      text,
      color,
      life: 0.9,
      max: 0.9,
    });
    if (floats.length > 24) floats.shift();
  }

  function burst(x, y, colors, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.75);
      parts.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 18,
        life: 0.32 + Math.random() * 0.32,
        r: 1.4 + Math.random() * 2.1,
        color: colors[i % colors.length],
      });
    }
    if (parts.length > 180) parts.splice(0, parts.length - 180);
  }

  function addShake(n) {
    if (reduceMotion) return;
    state.shake = Math.min(7, state.shake + n);
  }

  const COLORS = {
    gold: ["#fff6d2", "#ffd15a", "#fff", "#e09a1a"],
    diamond: ["#ffffff", "#d8f7ff", "#7ee7ff"],
    stone: ["#ece7e0", "#b7b1a8", "#8d877e"],
    fire: ["#fff1c4", "#ffb15a", "#ff6a2a", "#fff"],
  };

  function openBag() {
    const s = valueScale();
    const roll = Math.random();
    const bombP = 0.16;
    const jackP = 0.12 + state.luck * 0.035;
    if (roll < bombP && state.bombs < MAX_BOMB) {
      state.bombs += 1;
      return { value: Math.round(50 * s), text: "炸药 +1", color: "#ffc2a1" };
    }
    if (roll < bombP + jackP) {
      const value = Math.round((680 + Math.random() * 440) * s);
      return { value, text: "+" + format(value), color: "#e7fbff" };
    }
    const value = Math.round((120 + Math.random() * 280) * s);
    return { value, text: "+" + format(value), color: "#ffe7ad" };
  }

  function payout(item, x, y, quiet) {
    let value = item.value;
    let text = "+" + format(value);
    let color = "#ffe7ad";
    if (item.kind === "bag") {
      const got = openBag();
      value = got.value;
      text = got.text;
      color = got.color;
    } else if (item.kind === "diamond") color = "#e7fbff";
    else if (item.kind === "stone") color = "#e6dfd4";
    else if (item.kind === "tnt") color = "#ffb089";
    const crossed = !state.targetHit && state.target > 0 && state.levelEarned + value >= state.target;
    state.score += value;
    state.levelEarned += value;
    if (crossed) {
      state.targetHit = true;
      soundBonus();
    }
    rememberBest();
    spawnFloat(x, y, text, color);
    if (!quiet) soundScore(item.kind);
    popScore();
    syncHud();
  }

  function collectItem(item, x, y, quiet) {
    if (!item.alive) return;
    item.alive = false;
    item.hooked = false;
    if (hook.item === item) hook.item = null;
    payout(item, x, y, quiet);
    const colors = item.kind === "diamond" ? COLORS.diamond
      : item.kind === "stone" ? COLORS.stone
      : item.kind === "tnt" ? COLORS.fire
      : COLORS.gold;
    burst(x, y, colors, item.kind === "diamond" ? 14 : 9, item.kind === "diamond" ? 120 : 80);
    if (item.tier === "l" || item.kind === "diamond") addShake(quiet ? 1.4 : 3);
    if (!quiet && (item.kind === "diamond" || item.tier === "l")) buzz(12);
  }

  function detonate(item) {
    if (!item || !item.alive) return;
    const p = visualPos(item);
    item.alive = false;
    item.hooked = false;
    if (hook.item === item) hook.item = null;
    payout(item, p.x, p.y, true);
    burst(p.x, p.y, COLORS.fire, 16, 170);
    waves.push({
      x: p.x,
      y: p.y,
      age: 0,
      max: 0.36,
      maxR: TUNING.tntRadius * view.scale,
      color: "255,196,110",
      width: 3,
    });
    addShake(4);
    if (state.time >= state.boomAt) {
      state.boomAt = state.time + 0.12;
      soundBoom();
    }
    const rad = TUNING.tntRadius * view.scale;
    const near = [];
    for (const other of items) {
      if (!other.alive) continue;
      const op = visualPos(other);
      if (Math.hypot(op.x - p.x, op.y - p.y) <= rad) near.push(other);
    }
    for (const other of near) {
      if (other.kind === "tnt") detonate(other);
      else {
        const op = visualPos(other);
        collectItem(other, op.x, op.y, true);
      }
    }
  }

  function hitPad() {
    return (12 + state.claw * 5) * view.scale;
  }

  function findHit() {
    const tip = hookTip();
    let best = null;
    let bestAlong = Infinity;
    for (const it of items) {
      if (!it.alive || it.hooked) continue;
      const p = itemPos(it);
      const dx = tip.x - p.x;
      const dy = tip.y - p.y;
      const reach = p.r + hitPad();
      if (dx * dx + dy * dy <= reach * reach) {
        const along = Math.hypot(p.x - view.pivot.x, p.y - view.pivot.y);
        if (along < bestAlong) {
          best = it;
          bestAlong = along;
        }
      }
    }
    return best;
  }

  function maxLengthInside() {
    const dirx = Math.sin(hook.angle);
    const diry = Math.cos(hook.angle);
    const m = view.mine;
    const px = view.pivot.x;
    const py = view.pivot.y;
    let limit = 5000;
    if (dirx < -0.0001) limit = Math.min(limit, (m.x - px) / dirx);
    else if (dirx > 0.0001) limit = Math.min(limit, (m.x + m.w - px) / dirx);
    if (diry > 0.0001) limit = Math.min(limit, (m.y + m.h - py) / diry);
    return Math.max(restLength(), limit - 0.5);
  }

  function extendSpeed() {
    return Math.max(200, view.mine.h) / TUNING.extendTime;
  }

  function retractSpeed(item) {
    const depth = Math.max(200, view.mine.h);
    let factor = 1.2;
    if (item) {
      const w = clamp(item.weight / 2.35, 0, 1);
      factor = 1.08 - w * 0.32;
    }
    factor *= 1 + state.pull * 0.17;
    return (depth / TUNING.retractFull) * factor;
  }

  function onHit(item) {
    const p = itemPos(item);
    const dx = p.x - view.pivot.x;
    const dy = p.y - view.pivot.y;
    hook.angle = clamp(Math.atan2(dx, dy), -TUNING.maxAngle - 0.08, TUNING.maxAngle + 0.08);
    if (item.kind === "tnt") {
      hook.length = Math.max(restLength(), Math.hypot(dx, dy) - p.r * 0.2);
      detonate(item);
      hook.item = null;
      hook.phase = "retract";
      buzz(20);
      return;
    }
    const hang = p.r * 0.42;
    hook.length = Math.max(32, Math.hypot(dx, dy) - hang);
    hook.phase = "bite";
    hook.bite = TUNING.bite;
    hook.item = item;
    item.hooked = true;
    soundGrab(item);
    buzz(10);
    burst(p.x, p.y, item.kind === "stone" ? COLORS.stone : COLORS.gold, item.tier === "l" ? 12 : 8, 70);
    waves.push({
      x: p.x, y: p.y, age: 0, max: 0.18, maxR: p.r + 16,
      color: "255,236,190", width: 2,
    });
    addShake(item.tier === "l" ? 2.6 : 1.3);
  }

  function shoot() {
    if (state.mode !== "play") return;
    if (hook.phase !== "swing") return;
    if (state.ending || state.shopQueued) return;
    if (!items.some((it) => it.alive)) return;
    state.taught = true;
    hook.phase = "extend";
    soundShoot();
  }

  function distToRay(px, py) {
    const rx = Math.sin(hook.angle);
    const ry = Math.cos(hook.angle);
    const dx = px - view.pivot.x;
    const dy = py - view.pivot.y;
    const along = dx * rx + dy * ry;
    const cx = view.pivot.x + rx * Math.max(0, along);
    const cy = view.pivot.y + ry * Math.max(0, along);
    return Math.hypot(px - cx, py - cy);
  }

  function useBomb() {
    if (state.mode !== "play" || state.ending || state.shopQueued) return;
    if (state.bombs <= 0) {
      if (state.time >= state.bombHintAt) {
        state.bombHintAt = state.time + 1.25;
        spawnFloat(view.w * 0.72, view.h - view.bottom - 8, "可在商店补充", "#f0dcc0");
      }
      return;
    }
    const alive = items.filter((it) => it.alive);
    if (!alive.length) return;
    let best = alive[0];
    let bestD = Infinity;
    for (const it of alive) {
      const p = visualPos(it);
      const d = distToRay(p.x, p.y);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    const c = visualPos(best);
    const rad = (TUNING.bombRadius + state.claw * 8) * view.scale;
    const victims = alive
      .map((it) => {
        const p = visualPos(it);
        return { it, d: Math.hypot(p.x - c.x, p.y - c.y) };
      })
      .filter((o) => o.it === best || o.d <= rad)
      .sort((a, b) => a.d - b.d)
      .slice(0, TUNING.bombCount)
      .map((o) => o.it);
    state.bombs -= 1;
    state.aimFlash = 0.28;
    addShake(4);
    buzz(16);
    let boomed = false;
    for (const it of victims) {
      if (!it.alive) continue;
      if (it.kind === "tnt") {
        detonate(it);
        boomed = true;
      } else {
        const p = visualPos(it);
        collectItem(it, p.x, p.y, true);
      }
    }
    if (!boomed) soundBoom();
    if ((hook.phase === "bite" || hook.phase === "extend" || hook.phase === "retract") && !hook.item) {
      hook.phase = "retract";
    }
    syncHud();
  }

  function updateHook(dt) {
    if (hook.phase === "swing") {
      const max = TUNING.maxAngle;
      const edge = Math.min(TUNING.swingBrake, max * 0.3);
      const fromEnd = max - Math.abs(hook.angle);
      let speed = TUNING.swingSpeed;
      if (fromEnd < edge) speed *= 0.32 + 0.68 * Math.max(0, fromEnd / edge);
      hook.angle += hook.dir * speed * dt;
      if (hook.angle >= max) {
        hook.angle = max;
        hook.dir = -1;
      } else if (hook.angle <= -max) {
        hook.angle = -max;
        hook.dir = 1;
      }
      hook.length = restLength();
      hook.spin = hook.angle * 2.4;
      return;
    }
    if (hook.phase === "extend") {
      const speed = extendSpeed();
      hook.spin += speed * dt * 0.01;
      const steps = 6;
      const dl = (speed * dt) / steps;
      for (let i = 0; i < steps; i++) {
        hook.length += dl;
        const cap = maxLengthInside();
        if (hook.length >= cap) {
          hook.length = cap;
          const tip = hookTip();
          burst(tip.x, tip.y, COLORS.stone, 6, 50);
          soundMiss();
          hook.item = null;
          hook.phase = "retract";
          return;
        }
        const hit = findHit();
        if (hit) {
          onHit(hit);
          return;
        }
      }
      return;
    }
    if (hook.phase === "bite") {
      hook.bite -= dt;
      if (hook.bite <= 0) hook.phase = "retract";
      return;
    }
    if (hook.phase === "retract") {
      const speed = retractSpeed(hook.item);
      hook.spin -= speed * dt * 0.01;
      hook.length -= speed * dt;
      if (hook.length <= restLength()) {
        hook.length = restLength();
        const held = hook.item;
        hook.item = null;
        hook.phase = "swing";
        if (held && held.alive) {
          const tip = hookTip();
          collectItem(held, clamp(tip.x + 46, 40, view.w - 40), tip.y + 22, false);
        }
      }
    }
  }

  function updateFx(dt) {
    for (const m of motes) {
      m.ny -= dt * 0.015 * m.s;
      m.nx += Math.sin(state.time * 0.6 + m.p) * dt * 0.012;
      if (m.ny < 0.02) {
        m.ny = 0.96;
        m.nx = Math.random();
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      p.vy += 160 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (let i = waves.length - 1; i >= 0; i--) {
      waves[i].age += dt;
      if (waves[i].age >= waves[i].max) waves.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.life -= dt;
      f.y -= 38 * dt;
      if (f.life <= 0) floats.splice(i, 1);
    }
  }

  function maybeShop(dt) {
    if (state.mode !== "play") return;
    const pending = items.some((it) => it.alive);
    if (!pending && hook.phase === "swing" && !state.ending && !state.shopQueued) {
      state.shopQueued = true;
      state.shopTimer = 0.7;
    }
    if (state.shopQueued) state.shopTimer -= dt;
    if (hook.phase !== "swing") return;
    if (state.ending || (state.shopQueued && state.shopTimer <= 0)) openShop();
  }

  function update(dt) {
    state.time += dt;
    if (state.bannerT > 0 && state.mode === "play") state.bannerT -= dt;
    if (state.aimFlash > 0) state.aimFlash -= dt;
    state.shake = Math.max(0, state.shake - dt * 22);
    updateHook(dt);
    updateFx(dt);
    maybeShop(dt);
  }

  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function traceShape(x, y, r, pts, rot) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const a = rot || 0;
      const px = pts[i][0] * r;
      const py = pts[i][1] * r;
      const rx = px * Math.cos(a) - py * Math.sin(a);
      const ry = px * Math.sin(a) + py * Math.cos(a);
      if (i === 0) ctx.moveTo(x + rx, y + ry);
      else ctx.lineTo(x + rx, y + ry);
    }
    ctx.closePath();
  }

  function drawShadow(x, y, r) {
    ctx.save();
    ctx.translate(x, y + r * 0.72);
    ctx.scale(1, 0.36);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fill();
    ctx.restore();
  }

  function drawGold(it, x, y, r) {
    traceShape(x, y, r, it.shape, it.rot * 0.15);
    const g = ctx.createRadialGradient(x - r * 0.28, y - r * 0.34, r * 0.1, x, y, r);
    g.addColorStop(0, "#fff7d4");
    g.addColorStop(0.42, it.tier === "l" ? "#ffd56a" : "#f5c14a");
    g.addColorStop(1, it.tier === "s" ? "#e0941c" : "#c97810");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = it.tier === "l" ? 2.4 : 1.7;
    ctx.strokeStyle = "#7a4a0c";
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x - r * 0.26, y - r * 0.32, r * 0.26, r * 0.14, -0.7, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fill();
  }

  function drawStone(it, x, y, r) {
    traceShape(x, y, r, it.shape, it.rot * 0.2);
    const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.2, x, y, r);
    g.addColorStop(0, "#d9d4cc");
    g.addColorStop(1, "#6e6962");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#2a2622";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r * 0.2, y - r * 0.1);
    ctx.lineTo(x + r * 0.15, y + r * 0.25);
    ctx.strokeStyle = "rgba(40,36,32,0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function drawDiamond(it, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(state.time * 0.8 + it.seed) * 0.08);
    const tw = 0.88 + Math.sin(state.time * 6 + it.seed) * 0.12;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.78, 0);
    ctx.lineTo(0, r * 1.08);
    ctx.lineTo(-r * 0.78, 0);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, "#f7fdff");
    g.addColorStop(0.45, "#8eecff");
    g.addColorStop(1, "#1492b8");
    ctx.globalAlpha = tw;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "#f3fdff";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.moveTo(-r * 0.78, 0);
    ctx.lineTo(r * 0.78, 0);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1;
    ctx.stroke();
    if (Math.sin(state.time * 5 + it.seed) > 0.55) {
      ctx.strokeStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(r * 0.15, -r * 0.62);
      ctx.lineTo(r * 0.15, -r * 0.28);
      ctx.moveTo(r * 0.0, -r * 0.45);
      ctx.lineTo(r * 0.32, -r * 0.45);
      ctx.stroke();
    }
    ctx.restore();
  }

function drawBag(it, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(state.time * 2 + it.seed) * 0.04);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.2);
  ctx.bezierCurveTo(-r * 1.15, -r * 0.35, -r * 1.2, r * 0.85, 0, r * 0.95);
  ctx.bezierCurveTo(r * 1.2, r * 0.85, r * 1.15, -r * 0.35, 0, -r * 0.2);
  ctx.closePath();
  const g = ctx.createLinearGradient(-r, -r * 0.2, r * 0.4, r);
  g.addColorStop(0, "#e08448");
  g.addColorStop(0.55, "#b45328");
  g.addColorStop(1, "#6e2c16");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#4a1c10";
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r * 0.16, -r * 0.16);
  ctx.quadraticCurveTo(-r * 0.42, -r * 0.55, -r * 0.08, -r * 0.62);
  ctx.quadraticCurveTo(r * 0.1, -r * 0.78, r * 0.28, -r * 0.48);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.28, r * 0.16, -r * 0.12);
  ctx.fillStyle = "#c46232";
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.18, r * 0.22, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#f2d7a2";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, r * 0.28, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe7ad";
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#a56a22";
  ctx.stroke();
  ctx.restore();
}

  function drawTnt(it, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    roundRect(-r * 0.7, -r * 0.82, r * 1.4, r * 1.64, r * 0.22);
    ctx.fillStyle = "#c4322a";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#6e1612";
    ctx.stroke();
    ctx.fillStyle = "#f4e6c8";
    ctx.fillRect(-r * 0.7, -r * 0.2, r * 1.4, r * 0.4);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.82);
    ctx.quadraticCurveTo(r * 0.45, -r * 1.25, r * 0.12, -r * 1.5);
    ctx.strokeStyle = "#24180f";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const spark = 0.5 + Math.sin(state.time * 18 + it.seed) * 0.5;
    ctx.beginPath();
    ctx.arc(r * 0.12, -r * 1.5, 1.8 + spark * 1.6, 0, Math.PI * 2);
    ctx.fillStyle = spark > 0.45 ? "#ffe08a" : "#ff8a3c";
    ctx.fill();
    ctx.restore();
  }

  function drawItem(it, x, y, r) {
    if (it.kind === "gold") drawGold(it, x, y, r);
    else if (it.kind === "stone") drawStone(it, x, y, r);
    else if (it.kind === "diamond") drawDiamond(it, x, y, r);
    else if (it.kind === "bag") drawBag(it, x, y, r);
    else drawTnt(it, x, y, r);
  }

  function drawRope() {
    const dirx = Math.sin(hook.angle);
    const diry = Math.cos(hook.angle);
    const hs = Math.min(1.2, view.scale);
    const x1 = view.pivot.x + dirx * (view.wheelR * 0.72);
    const y1 = view.pivot.y + diry * (view.wheelR * 0.72);
    const reach = Math.max(view.wheelR + 2, hook.length - 16 * hs);
    const x2 = view.pivot.x + dirx * reach;
    const y2 = view.pivot.y + diry * reach;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = "#4a2f1a";
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = "#d2b07a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawHook() {
    const tip = hookTip();
    const hs = Math.min(1.2, view.scale);
    const closing = hook.item ? 1 - clamp(hook.bite / TUNING.bite, 0, 1) : 0;
    const spread = 0.98 - closing * 0.62;
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(-hook.angle);
    ctx.scale(hs, hs);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const grad = ctx.createLinearGradient(-6, -18, 8, 16);
    grad.addColorStop(0, "#f7f9fc");
    grad.addColorStop(0.45, "#c5ced8");
    grad.addColorStop(1, "#66707c");
    ctx.strokeStyle = grad;
    ctx.fillStyle = "#dfe5ec";
    ctx.lineWidth = 3.3;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -16, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const claw = (sign) => {
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(sign * 15 * spread, 8, sign * 6.5 * spread, 15);
      ctx.quadraticCurveTo(sign * 2.4 * spread, 17.5, sign * spread, 11);
      ctx.stroke();
    };
    claw(-1);
    claw(1);
    ctx.restore();
  }

  function drawDeck() {
    const y2 = view.deckSurface;
    const w = view.w;
    const wall = ctx.createLinearGradient(0, 0, 0, y2);
    wall.addColorStop(0, "#3d2b1e");
    wall.addColorStop(1, "#24160f");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, y2 + 4);
    const plankH = 7;
    const floorTop = y2 - plankH * 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#6e4b31" : "#5c3d28";
      ctx.fillRect(0, floorTop + i * plankH, w, plankH - 1);
      ctx.strokeStyle = "rgba(0,0,0,0.15)";
      ctx.beginPath();
      ctx.moveTo(0, floorTop + i * plankH + 3);
      ctx.lineTo(w, floorTop + i * plankH + 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#3a2618";
    ctx.fillRect(0, y2 - 3, w, 7);
    ctx.fillStyle = "#e0c27a";
    for (const bx of [16, w - 16]) {
      ctx.beginPath();
      ctx.arc(bx, y2 - 7, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#4a3120";
    ctx.fillRect(7, 0, 11, y2);
    ctx.fillRect(w - 18, 0, 11, y2);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(7, 0, 3, y2);
    ctx.fillRect(w - 18, 0, 3, y2);
  }

  function drawWheel() {
    const x = view.pivot.x;
    const y = view.pivot.y;
    const r = view.wheelR;
    ctx.fillStyle = "#6b4e30";
    ctx.fillRect(x - 3.5, view.deckSurface - 2, 7, y - view.deckSurface + 2);
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 2, 0, 0, r);
    g.addColorStop(0, "#f3e0b4");
    g.addColorStop(0.55, "#b18445");
    g.addColorStop(1, "#5c3b1c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a2614";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.rotate(hook.spin);
    ctx.strokeStyle = "#3a2614";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-r + 3, 0);
      ctx.lineTo(r - 3, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = "#2a1a0e";
    ctx.fill();
    ctx.restore();
  }

  function drawMiner() {
    const sc = view.sc;
    const x = view.miner.x;
    const y = view.miner.y;
    const lx = (view.lever.x - x) / sc;
    const ly = (view.lever.y - y) / sc;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(2, 2, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2a211c";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-5, -16);
    ctx.lineTo(-6, -1);
    ctx.moveTo(5, -16);
    ctx.lineTo(8, -1);
    ctx.stroke();
    ctx.fillStyle = "#1a1410";
    ctx.beginPath();
    ctx.ellipse(-6, 0, 5.2, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(8, 0, 5.2, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    roundRect(-12, -40, 24, 26, 6);
    const jacket = ctx.createLinearGradient(-12, -40, 12, -14);
    jacket.addColorStop(0, "#8d4e34");
    jacket.addColorStop(1, "#5a2d1c");
    ctx.fillStyle = jacket;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#3a1c12";
    ctx.stroke();
    ctx.fillStyle = "#2a2118";
    ctx.fillRect(-12, -20, 24, 3.5);
    ctx.beginPath();
    ctx.arc(1, -48, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#e2b48a";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1, -54, 12, 9, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#3c4450";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1, -48, 13.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#2b3138";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(11, -52, 3.3, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe7a6";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(11, -52, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 214, 120, 0.28)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -32);
    ctx.quadraticCurveTo(lx * 0.45, Math.min(ly, -8) - 6, lx, ly);
    ctx.strokeStyle = "#6e3c28";
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = "#c4895c";
    ctx.fill();
    ctx.restore();
  }

  function drawAim() {
    if (state.aimFlash <= 0) return;
    const a = clamp(state.aimFlash / 0.28, 0, 1);
    const dirx = Math.sin(hook.angle);
    const diry = Math.cos(hook.angle);
    const len = Math.max(view.mine.h * 0.92, hook.length);
    ctx.save();
    ctx.globalAlpha = a * 0.75;
    ctx.strokeStyle = "#ffd089";
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(view.pivot.x + dirx * restLength(), view.pivot.y + diry * restLength());
    ctx.lineTo(view.pivot.x + dirx * len, view.pivot.y + diry * len);
    ctx.stroke();
    ctx.restore();
  }

function drawWorldFx() {
  for (const w of waves) {
    const u = w.age / w.max;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 6 + (w.maxR - 6) * u, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(" + w.color + "," + (1 - u) * 0.85 + ")";
    ctx.lineWidth = w.width;
    ctx.stroke();
  }
  for (const p of parts) {
    ctx.globalAlpha = clamp(p.life * 2.2, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats() {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const size = Math.round(20 * Math.min(view.scale, 1.2));
  ctx.font = "700 " + size + "px " + FONT;
  for (const f of floats) {
    ctx.globalAlpha = clamp(f.life / f.max, 0, 1);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(20,10,4,0.72)";
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

  function bannerAlpha() {
    const t = state.bannerT;
    if (t <= 0) return 0;
    if (t > 1.1) return clamp((1.35 - t) / 0.25, 0, 1);
    if (t < 0.35) return t / 0.35;
    return 1;
  }

  function drawCopy() {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const a = bannerAlpha();
    if (state.mode === "play" && a > 0) {
      const text = "第 " + state.level + " 关";
      const size = Math.round((view.h < 560 ? 26 : 34) * Math.min(view.scale, 1.15));
      ctx.font = "700 " + size + "px " + FONT;
      ctx.globalAlpha = a;
      const y = view.mine.y + view.mine.h * (view.h < 560 ? 0.7 : 0.36);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(16,9,5,0.72)";
      ctx.strokeText(text, view.w / 2, y);
      ctx.fillStyle = "#f6e0a8";
      ctx.fillText(text, view.w / 2, y);
      ctx.globalAlpha = 1;
    }
    if (state.mode === "play" && !state.taught && state.bannerT <= 0 && hook.phase === "swing") {
      const alpha = 0.45 + Math.sin(state.time * 3) * 0.25;
      ctx.globalAlpha = alpha;
      ctx.font = "600 " + Math.round(16 * Math.min(view.scale, 1.2)) + "px " + FONT;
      const y = view.pivot.y + restLength() + 28;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(16,9,5,0.7)";
      ctx.strokeText("点按放钩", view.w / 2, y);
      ctx.fillStyle = "#f6e6c8";
      ctx.fillText("点按放钩", view.w / 2, y);
      ctx.globalAlpha = 1;
    }
  }

  function draw() {
    const w = view.w;
    const h = view.h;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (state.shake > 0.2) {
      const s = state.shake;
      ctx.translate(Math.sin(state.time * 46) * s, Math.cos(state.time * 53) * s * 0.6);
    }
    if (bg) ctx.drawImage(bg, 0, 0, w, h);
    else {
      ctx.fillStyle = "#1a100c";
      ctx.fillRect(0, 0, w, h);
    }

    const flick = 0.92 + Math.sin(state.time * 8) * 0.04 + Math.sin(state.time * 21) * 0.02;
    const light = ctx.createRadialGradient(
      view.pivot.x, view.pivot.y, 12,
      view.pivot.x, view.pivot.y + 30,
      Math.max(w, h) * 0.72
    );
    light.addColorStop(0, "rgba(255, 198, 120, " + (0.2 * flick) + ")");
    light.addColorStop(0.4, "rgba(255, 160, 70, " + (0.06 * flick) + ")");
    light.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);

    const vig = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.2, w / 2, h * 0.5, h * 0.78);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.36)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    const m = view.mine;
    for (const mote of motes) {
      const x = m.x + ((mote.nx % 1) + 1) % 1 * m.w;
      const y = m.y + mote.ny * m.h;
      ctx.fillStyle = "rgba(255, 214, 160, 0.22)";
      ctx.beginPath();
      ctx.arc(x, y, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }

    const ordered = items.filter((it) => it.alive && !it.hooked).sort((a, b) => a.ny - b.ny);
    for (const it of ordered) {
      const p = itemPos(it);
      drawShadow(p.x, p.y, p.r);
      drawItem(it, p.x, p.y, p.r);
    }

    drawAim();
    drawRope();
    if (hook.item && hook.item.alive) {
      const p = heldDrawPos(hook.item);
      drawShadow(p.x, p.y, p.r);
      drawItem(hook.item, p.x, p.y, p.r);
    }
    drawHook();
    drawWorldFx();
    drawDeck();
    drawMiner();
    drawWheel();
    drawFloats();
    drawCopy();
    ctx.restore();
  }

  function frame(now) {
    if (!last) last = now;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function toggleMute() {
    state.muted = !state.muted;
    try { localStorage.setItem(MUTE_KEY, state.muted ? "1" : "0"); } catch (err) { /* ignore */ }
    syncHud();
    if (!state.muted) unlockAudio();
  }

  function loadSettings() {
    try {
      const best = localStorage.getItem(BEST_KEY);
      state.best = best ? Number(best) || 0 : 0;
      state.muted = localStorage.getItem(MUTE_KEY) === "1";
    } catch (err) {
      state.best = 0;
      state.muted = false;
    }
  }

  function bind() {
    stage.addEventListener("pointerdown", (e) => {
      unlockAudio();
      if (e.target.closest("button")) return;
      if (state.mode !== "play") return;
      e.preventDefault();
      shoot();
    }, { passive: false });
    stage.addEventListener("contextmenu", (e) => e.preventDefault());
    startBtn.addEventListener("click", startPlay);
    nextBtn.addEventListener("click", nextLevel);
    endBtn.addEventListener("click", () => {
      if (state.mode !== "play" || state.ending || state.shopQueued) return;
      state.ending = true;
      syncHud();
    });
    bombBtn.addEventListener("click", useBomb);
    muteBtn.addEventListener("click", toggleMute);
    restartBtn.addEventListener("click", () => {
      if (state.mode === "confirm") return;
      state.prevMode = state.mode;
      state.mode = "confirm";
      showOverlay("confirm");
      syncHud();
    });
    confirmCancel.addEventListener("click", () => {
      state.mode = state.prevMode || "play";
      if (state.mode === "play") hideOverlay();
      else showOverlay(state.mode);
      syncHud();
    });
    confirmOk.addEventListener("click", newRun);
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      unlockAudio();
      const onButton = e.target && e.target.tagName === "BUTTON";
      if (e.code === "Space") {
        if (onButton) return;
        e.preventDefault();
        if (state.mode === "title") startPlay();
        else if (state.mode === "shop") nextLevel();
        else if (state.mode === "play") shoot();
      } else if (e.code === "Enter") {
        if (onButton) return;
        if (state.mode === "title") startPlay();
        else if (state.mode === "shop") nextLevel();
      } else if (e.key === "m" || e.key === "M") {
        toggleMute();
      }
    });
    window.addEventListener("resize", resize);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => { last = performance.now(); });
  }

  function boot() {
    loadSettings();
    if (!bound) {
      bind();
      bound = true;
    }
    resize();
    if (view.h < 80) {
      requestAnimationFrame(boot);
      return;
    }
    if (!started) {
      started = true;
      newRun();
      requestAnimationFrame(frame);
    }
  }

  boot();
})();
