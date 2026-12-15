/* 黄金矿工·无敌版 — static canvas game. angle 0 points straight down. */
(() => {
  "use strict";

  const FONT = '"PingFang SC","Hiragino Sans GB","Noto Sans SC","Microsoft YaHei","WenQuanYi Micro Hei","Droid Sans Fallback",sans-serif';
  const BEST_KEY = "gminer-god-best";
  const BEST_REC_KEY = "goldminer.best.v1";
  const SLOT_KEYS = [
    "goldminer.save.v1.slot1",
    "goldminer.save.v1.slot2",
    "goldminer.save.v1.slot3",
  ];
  const SLOT_NAMES = ["存档一", "存档二", "存档三"];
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
  const scoreK = $("score-k");
  const netLine = $("net-line");
  const duoCard = $("duo-card");
  const roomCard = $("room-card");
  const joinCard = $("join-card");
  const dropCard = $("drop-card");
  const duoBtn = $("duo-btn");
  const createRoomBtn = $("create-room");
  const joinRoomBtn = $("join-room");
  const duoBackBtn = $("duo-back");
  const joinCodeInput = $("join-code");
  const joinErr = $("join-err");
  const roomCodeEl = $("room-code");
  const roomLinkInput = $("room-link");
  const copyLinkBtn = $("copy-link");
  const roomStatusEl = $("room-status");
  const roomBackBtn = $("room-back");
  const joinShowEl = $("join-show");
  const joinStatusEl = $("join-status");
  const joinBackBtn = $("join-back");
  const dropStatusEl = $("drop-status");
  const dropRetryBtn = $("drop-retry");
  const dropBackBtn = $("drop-back");
  const shopWaitEl = $("shop-wait");
  const shopNoteEl = $("shop-note");
  const confirmLede = $("confirm-lede");
  const confirmTitle = $("confirm-title");
  const slotsCard = $("slots-card");
  const slotCard = $("slot-card");
  const overCard = $("over-card");
  const slotList = $("slot-list");
  const slotsBackBtn = $("slots-back");
  const slotsBest = $("slots-best");
  const slotTitle = $("slot-title");
  const slotState = $("slot-state");
  const slotTime = $("slot-time");
  const slotContinueBtn = $("slot-continue");
  const slotRestartBtn = $("slot-restart");
  const slotDeleteBtn = $("slot-delete");
  const slotBackBtn = $("slot-back");
  const overRetryBtn = $("over-retry");
  const overSlotsBtn = $("over-slots");
  const overCancelBtn = $("over-cancel");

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
    bestLevel: 0,
    bestMoney: 0,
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

  const remote = {
    angle: 0.55,
    dir: -1,
    length: 64,
    phase: "swing",
    bite: 0,
    item: null,
    spin: 0,
  };

  const duo = {
    active: false,
    playing: false,
    role: "",
    seat: "a",
    id: "",
    code: "",
    peerId: "",
    peerOn: false,
    met: false,
    paused: false,
    online: false,
    ready: false,
    rev: 1,
    bonusDone: false,
    lastBonus: { a: 0, b: 0 },
    pendingClaim: null,
    tgt: null,
    stats: { score: 0, earned: 0, pull: 0, luck: 0, claw: 0, bombs: 1, ready: 0, rev: 0 },
    link: null,
    prevMode: "play",
    seenPay: {},
    seenBid: { a: 0, b: 0 },
    bid: 1,
    bombAt: 0,
    acc: 0,
    snapAcc: 0,
    joinAcc: 0,
    hiAcc: 0,
    claimAcc: 0,
    saveAcc: 0,
    lastPhase: "",
    queue: false,
    queueT: 0,
    onlineAt: 0,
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
  let activeSlot = -1;
  let pendingSlot = -1;
  let levelStartSnap = null;
  let confirmAction = null;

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

  function priceAt(key, level) {
    if (key === "pull") return 160 + level * 140;
    if (key === "luck") return 180 + level * 150;
    if (key === "claw") return 200 + level * 150;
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

  function heldDrawPos(it, h, pivot) {
    const hh = h || hook;
    const dirx = Math.sin(hh.angle);
    const diry = Math.cos(hh.angle);
    const hang = it.r * view.scale * 0.42;
    const tip = hookTip(hh, pivot);
    return {
      x: tip.x + dirx * hang,
      y: tip.y + diry * hang,
      r: it.r * view.scale,
    };
  }

  function visualPos(it) {
    if (it.hooked && hook.item === it) return heldDrawPos(it);
    if (duo.playing && remote.item === it) return heldDrawPos(it, remote, seatPivot(otherSeat()));
    return itemPos(it);
  }

  function hookTip(h, pivot) {
    const hh = h || hook;
    const pv = pivot || view.pivot;
    return {
      x: pv.x + Math.sin(hh.angle) * hh.length,
      y: pv.y + Math.cos(hh.angle) * hh.length,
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

  function parkHook() {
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
  }

  function beginLevel(advance, opts) {
    opts = opts || {};
    if (advance) state.level += 1;
    state.levelEarned = 0;
    state.bonus = 0;
    state.targetHit = false;
    state.ending = false;
    state.shopQueued = false;
    state.shopTimer = 0;
    state.target = opts.target != null ? Math.round(opts.target) : computeTarget();
    parkHook();
    generate();
    if (activeSlot >= 0 && !duo.active && !duo.playing) saveActive("level");
    syncHud();
  }

  function showOverlay(which) {
    overlay.hidden = false;
    titleCard.hidden = which !== "title";
    slotsCard.hidden = which !== "slots";
    slotCard.hidden = which !== "slot";
    shopCard.hidden = which !== "shop";
    confirmCard.hidden = which !== "confirm";
    overCard.hidden = which !== "over";
    duoCard.hidden = which !== "duo";
    roomCard.hidden = which !== "room";
    joinCard.hidden = which !== "join";
    dropCard.hidden = which !== "drop";
  }

  function hideOverlay() {
    overlay.hidden = true;
  }

  function showTitle() {
    state.mode = "title";
    refreshBestLine();
    showOverlay("title");
    syncHud();
    live("准备开始");
  }

  function newRun() {
    if (duo.active) return;
    activeSlot = -1;
    levelStartSnap = null;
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
    if (duo.active) return;
    if (state.mode !== "title") return;
    unlockAudio();
    showSlots();
  }

  function nextLevel() {
    if (duo.playing) {
      duoToggleReady();
      return;
    }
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
    saveActive("shop");
  }

  function rememberBest() {
    let level = state.bestLevel || 0;
    let money = state.bestMoney || 0;
    let changed = false;
    if (!duo.active && !duo.playing && state.level > level) {
      level = state.level | 0;
      changed = true;
    }
    const score = Math.round(state.score || 0);
    if (score > money) {
      money = score;
      changed = true;
    }
    if (!changed) return;
    state.bestLevel = level;
    state.bestMoney = money;
    state.best = money;
    try {
      localStorage.setItem(BEST_REC_KEY, JSON.stringify({ v: 1, level: level, money: money }));
    } catch (err) { /* ignore */ }
    try { localStorage.setItem(BEST_KEY, String(money)); } catch (err) { /* ignore */ }
    refreshBestLine();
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
    else if (state.mode === "confirm" || state.mode === "over") remainEl.textContent = "重开";
    else if (state.mode === "slots" || state.mode === "slot") remainEl.textContent = "存档";
    else if (state.mode === "drop") remainEl.textContent = "已断开";
    else if (duo.playing) remainEl.textContent = "剩余 " + left + " · 对方 " + format(duo.stats.score);
    else if (state.mode === "duo" || state.mode === "room" || state.mode === "join") remainEl.textContent = "双人";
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
    const quiet = state.mode === "title" || state.mode === "duo" || state.mode === "room" || state.mode === "join"
      || state.mode === "slots" || state.mode === "slot" || state.mode === "over";
    restartBtn.hidden = quiet;
    endBtn.textContent = state.ending ? "收绳中" : "收工";
    endBtn.disabled = !!state.ending;
    muteBtn.classList.toggle("is-muted", state.muted);
    refreshDuoChrome();
    if (state.mode === "shop") refreshShopWait();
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
    shopNoteEl.textContent = duo.playing ? "可以不买。矿按两人里较高的幸运来。" : "这些升级都可以不买。";
    if (!duo.playing) {
      shopWaitEl.hidden = true;
      nextBtn.textContent = "下一关";
    } else refreshShopWait();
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
    if (duo.playing) duoAfterBuy(key);
    else saveActive("shop");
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
    if (duo.playing) {
      duoHit(item);
      return;
    }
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
    if (duo.paused) return;
    if (hook.phase !== "swing") return;
    if (state.ending || state.shopQueued) return;
    if (!items.some((it) => it.alive)) return;
    state.taught = true;
    hook.phase = "extend";
    soundShoot();
    if (duo.playing) sendHook();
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
    if (duo.playing) {
      duoBomb();
      return;
    }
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
    if (hook.phase === "hold") {
      const held = hook.item;
      if (held && held.alive && held.claim === "pending") return;
      const finish = held && held.alive && held.claim === "locked";
      hook.item = null;
      hook.phase = "swing";
      if (finish) duoFinish(held);
      return;
    }
    if (hook.phase === "swing") {
      const max = duo.playing ? 1.35 : TUNING.maxAngle;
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
        if (duo.playing && held && held.alive && held.claim === "pending") {
          hook.phase = "hold";
          return;
        }
        hook.item = null;
        hook.phase = "swing";
        if (held && held.alive) {
          if (duo.playing) {
            if (held.claim === "locked") duoFinish(held);
          } else {
            const tip = hookTip();
            collectItem(held, clamp(tip.x + 46, 40, view.w - 40), tip.y + 22, false);
          }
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
    if (duo.playing) {
      if (!duo.paused) {
        const savedPivot = view.pivot;
        view.pivot = seatPivot(mySeat());
        updateHook(dt);
        view.pivot = savedPivot;
        updatePeer(dt);
        maybeShopDuo(dt);
      }
      duoTick(dt);
    } else {
      updateHook(dt);
      if (duo.active) duoTick(dt);
      else maybeShop(dt);
    }
    updateFx(dt);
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

  function drawRope(h, pivot, tone) {
    const hh = h || hook;
    const pv = pivot || view.pivot;
    const cool = tone === "b";
    const dirx = Math.sin(hh.angle);
    const diry = Math.cos(hh.angle);
    const hs = Math.min(1.2, view.scale);
    const x1 = pv.x + dirx * (view.wheelR * 0.72);
    const y1 = pv.y + diry * (view.wheelR * 0.72);
    const reach = Math.max(view.wheelR + 2, hh.length - 16 * hs);
    const x2 = pv.x + dirx * reach;
    const y2 = pv.y + diry * reach;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = cool ? "#24323c" : "#4a2f1a";
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = cool ? "#9eb6c6" : "#d2b07a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawHook(h, pivot, tone) {
    const hh = h || hook;
    const tip = hookTip(hh, pivot);
    const hs = Math.min(1.2, view.scale);
    const closing = hh.item ? 1 - clamp((hh.bite || 0) / TUNING.bite, 0, 1) : 0;
    const spread = 0.98 - closing * 0.62;
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(-hh.angle);
    ctx.scale(hs, hs);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const grad = ctx.createLinearGradient(-6, -18, 8, 16);
    if (tone === "b") {
      grad.addColorStop(0, "#fff6d4");
      grad.addColorStop(0.45, "#f0c56a");
      grad.addColorStop(1, "#8a5a16");
      ctx.fillStyle = "#ffe7ad";
    } else {
      grad.addColorStop(0, "#f7f9fc");
      grad.addColorStop(0.45, "#c5ced8");
      grad.addColorStop(1, "#66707c");
      ctx.fillStyle = "#dfe5ec";
    }
    ctx.strokeStyle = grad;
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

  function drawWheel(px, py, spin, tone) {
    const x = px == null ? view.pivot.x : px;
    const y = py == null ? view.pivot.y : py;
    const sp = spin == null ? hook.spin : spin;
    const r = view.wheelR;
    ctx.fillStyle = "#6b4e30";
    ctx.fillRect(x - 3.5, view.deckSurface - 2, 7, y - view.deckSurface + 2);
    ctx.save();
    ctx.translate(x, y);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 2, 0, 0, r);
    g.addColorStop(0, "#f3e0b4");
    g.addColorStop(0.55, tone === "b" ? "#d7b56a" : "#b18445");
    g.addColorStop(1, tone === "b" ? "#6a5428" : "#5c3b1c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a2614";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.rotate(sp);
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

  function drawMiner(mx, my, style) {
    const sc = view.sc;
    const x = mx == null ? view.miner.x : mx;
    const y = my == null ? view.miner.y : my;
    const flip = !!(style && style.flip);
    let lx;
    let ly;
    if (style && style.wheelX != null) {
      const dx = (style.wheelX - x) / sc;
      const dy = ((style.wheelY == null ? view.pivot.y : style.wheelY) - y) / sc;
      lx = flip ? -dx : dx;
      ly = dy;
    } else {
      lx = (view.lever.x - x) / sc;
      ly = (view.lever.y - y) / sc;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -sc : sc, sc);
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
    jacket.addColorStop(0, style && style.j0 ? style.j0 : "#8d4e34");
    jacket.addColorStop(1, style && style.j1 ? style.j1 : "#5a2d1c");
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
    if (style && style.badge) {
      ctx.save();
      ctx.font = "700 " + Math.round(13 * Math.max(0.8, view.sc)) + "px " + FONT;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(16,9,5,0.75)";
      const by = y - 62 * view.sc;
      ctx.strokeText(style.badge, x, by);
      ctx.fillStyle = style.me ? "#ffe7ad" : "#e7d3b4";
      ctx.fillText(style.badge, x, by);
      ctx.restore();
    }
  }

  function drawAim(h, pivot) {
    const hh = h || hook;
    const pv = pivot || view.pivot;
    if (state.aimFlash <= 0) return;
    const a = clamp(state.aimFlash / 0.28, 0, 1);
    const dirx = Math.sin(hh.angle);
    const diry = Math.cos(hh.angle);
    const len = Math.max(view.mine.h * 0.92, hh.length);
    ctx.save();
    ctx.globalAlpha = a * 0.75;
    ctx.strokeStyle = "#ffd089";
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pv.x + dirx * restLength(), pv.y + diry * restLength());
    ctx.lineTo(pv.x + dirx * len, pv.y + diry * len);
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
      const pivot = duo.playing ? seatPivot(mySeat()) : view.pivot;
      const y = pivot.y + restLength() + 28;
      const x = duo.playing ? pivot.x : view.w / 2;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(16,9,5,0.7)";
      ctx.strokeText("点按放钩", x, y);
      ctx.fillStyle = "#f6e6c8";
      ctx.fillText("点按放钩", x, y);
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

    if (duo.playing) drawDuoRigs();
    else {
      drawAim();
      drawRope();
      if (hook.item && hook.item.alive) {
        const p = heldDrawPos(hook.item);
        drawShadow(p.x, p.y, p.r);
        drawItem(hook.item, p.x, p.y, p.r);
      }
      drawHook();
    }
    drawWorldFx();
    drawDeck();
    if (duo.playing) drawDuoCast();
    else {
      drawMiner();
      drawWheel();
    }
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
    state.bestLevel = 0;
    state.bestMoney = 0;
    state.best = 0;
    state.muted = false;
    try {
      const raw = localStorage.getItem(BEST_REC_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && typeof data === "object" && !Array.isArray(data)) {
          state.bestLevel = sane(data.level, 0, 9999, 0) | 0;
          state.bestMoney = Math.round(sane(data.money, 0, 1e12, 0));
        }
      }
    } catch (err) { /* corrupt best record is ignored */ }
    try {
      const legacy = Number(localStorage.getItem(BEST_KEY));
      if (isFinite(legacy) && legacy > state.bestMoney) state.bestMoney = Math.round(legacy);
    } catch (err) { /* ignore */ }
    state.best = state.bestMoney;
    try {
      state.muted = localStorage.getItem(MUTE_KEY) === "1";
    } catch (err) {
      state.muted = false;
    }
  }

  function bestText() {
    const level = state.bestLevel || 0;
    const money = state.bestMoney || 0;
    if (level <= 0 && money <= 0) return "";
    if (level > 0 && money > 0) return "第" + level + "关 · 最高 $" + format(money);
    if (level > 0) return "第" + level + "关";
    return "$" + format(money);
  }

  function refreshBestLine() {
    const text = bestText();
    bestLine.hidden = !text;
    if (text) bestEl.textContent = text;
    if (slotsBest) {
      slotsBest.hidden = !text;
      slotsBest.textContent = text ? ("最佳 " + text) : "";
    }
  }

  function captureSnap() {
    return {
      level: state.level | 0,
      score: Math.round(state.score || 0),
      target: Math.round(state.target || 0),
      levelEarned: Math.round(state.levelEarned || 0),
      bonus: Math.round(state.bonus || 0),
      pull: state.pull | 0,
      luck: state.luck | 0,
      claw: state.claw | 0,
      bombs: state.bombs | 0,
      taught: !!state.taught,
    };
  }

  function cloneSnap(snap) {
    return {
      level: snap.level | 0,
      score: Math.round(snap.score || 0),
      target: Math.round(snap.target || 0),
      levelEarned: Math.round(snap.levelEarned || 0),
      bonus: Math.round(snap.bonus || 0),
      pull: snap.pull | 0,
      luck: snap.luck | 0,
      claw: snap.claw | 0,
      bombs: snap.bombs | 0,
      taught: !!snap.taught,
    };
  }

  function readSnap(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    if (raw.level == null || raw.level === "") return null;
    const level = Math.round(sane(raw.level, 1, 9999, 0));
    if (!level) return null;
    return {
      level: level,
      score: Math.round(sane(raw.score, 0, 1e12, 0)),
      target: Math.round(sane(raw.target, 1, 1e12, 500)),
      levelEarned: Math.round(sane(raw.levelEarned, 0, 1e12, 0)),
      bonus: Math.round(sane(raw.bonus, 0, 1e12, 0)),
      pull: Math.round(sane(raw.pull, 0, MAX_UP, 0)),
      luck: Math.round(sane(raw.luck, 0, MAX_UP, 0)),
      claw: Math.round(sane(raw.claw, 0, MAX_UP, 0)),
      bombs: Math.round(sane(raw.bombs, 0, MAX_BOMB, 1)),
      taught: raw.taught === true || raw.taught === 1,
    };
  }

  function readSlot(index) {
    if (index < 0 || index > 2) return null;
    let text = null;
    try { text = localStorage.getItem(SLOT_KEYS[index]); }
    catch (err) { return null; }
    if (text == null || text === "") return null;
    let data = null;
    try { data = JSON.parse(text); }
    catch (err) { return null; }
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    if (data.v !== 1) return null;
    const resume = readSnap(data);
    if (!resume) return null;
    const phase = data.phase === "shop" ? "shop" : "level";
    const levelStart = readSnap(data.levelStart) || cloneSnap(resume);
    return {
      phase: phase,
      savedAt: sane(data.savedAt, 0, 1e15, 0),
      resume: resume,
      levelStart: levelStart,
    };
  }

  function saveActive(phase) {
    if (activeSlot < 0 || activeSlot > 2 || duo.active || duo.playing) return;
    if (state.mode !== "play" && state.mode !== "shop") return;
    const resume = captureSnap();
    if (phase === "level") levelStartSnap = cloneSnap(resume);
    const start = cloneSnap(levelStartSnap || resume);
    const data = {
      v: 1,
      savedAt: Date.now(),
      phase: phase === "shop" ? "shop" : "level",
      level: resume.level,
      score: resume.score,
      target: resume.target,
      levelEarned: resume.levelEarned,
      bonus: resume.bonus,
      pull: resume.pull,
      luck: resume.luck,
      claw: resume.claw,
      bombs: resume.bombs,
      taught: resume.taught,
      levelStart: start,
    };
    try { localStorage.setItem(SLOT_KEYS[activeSlot], JSON.stringify(data)); }
    catch (err) { /* ignore quota and private mode */ }
    rememberBest();
  }

  function restoreProgress(snap) {
    state.level = snap.level;
    state.score = snap.score;
    state.target = snap.target;
    state.levelEarned = snap.levelEarned;
    state.bonus = snap.bonus;
    state.pull = snap.pull;
    state.luck = snap.luck;
    state.claw = snap.claw;
    state.bombs = snap.bombs;
    state.taught = !!snap.taught;
    state.targetHit = state.target > 0 && state.levelEarned >= state.target;
    state.ending = false;
    state.shopQueued = false;
    state.shopTimer = 0;
  }

  function resetProgress() {
    state.score = 0;
    state.level = 1;
    state.pull = 0;
    state.luck = 0;
    state.claw = 0;
    state.bombs = 1;
    state.taught = false;
    state.bannerT = 0;
    state.levelEarned = 0;
    state.bonus = 0;
    state.targetHit = false;
  }

  function slotSummary(snap) {
    return "第" + snap.level + "关 · $" + format(snap.score);
  }

  function formatSavedAt(ts) {
    const n = Number(ts);
    if (!isFinite(n) || n <= 0) return "";
    const d = new Date(n);
    if (isNaN(d.getTime())) return "";
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    const hm = hh + ":" + mm;
    const now = new Date();
    const sameDay = d.getFullYear() === now.getFullYear()
      && d.getMonth() === now.getMonth()
      && d.getDate() === now.getDate();
    if (sameDay) return "今天 " + hm;
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + "月" + d.getDate() + "日 " + hm;
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日 " + hm;
  }

  function renderSlots() {
    slotList.replaceChildren();
    for (let i = 0; i < 3; i++) {
      const saved = readSlot(i);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot" + (saved ? "" : " empty");
      const name = document.createElement("div");
      name.className = "slot-name";
      name.textContent = SLOT_NAMES[i];
      const meta = document.createElement("div");
      meta.className = "slot-meta";
      btn.append(name, meta);
      if (!saved) {
        meta.textContent = "空";
        btn.setAttribute("aria-label", SLOT_NAMES[i] + "，空");
      } else {
        const summary = slotSummary(saved.resume);
        meta.textContent = summary;
        const when = formatSavedAt(saved.savedAt);
        if (when) {
          const time = document.createElement("div");
          time.className = "slot-time";
          time.textContent = when;
          btn.append(time);
        }
        btn.setAttribute("aria-label", SLOT_NAMES[i] + "，" + summary);
      }
      btn.addEventListener("click", () => onSlotTap(i));
      slotList.append(btn);
    }
    refreshBestLine();
  }

  function showSlots() {
    if (duo.active) return;
    state.mode = "slots";
    renderSlots();
    showOverlay("slots");
    syncHud();
    live("选择存档");
  }

  function onSlotTap(index) {
    unlockAudio();
    const saved = readSlot(index);
    if (!saved) {
      startNewInSlot(index);
      return;
    }
    openSlotDetail(index, saved);
  }

  function openSlotDetail(index, saved) {
    const slot = saved || readSlot(index);
    if (!slot) {
      showSlots();
      return;
    }
    pendingSlot = index;
    slotTitle.textContent = SLOT_NAMES[index];
    slotState.textContent = slotSummary(slot.resume);
    const when = formatSavedAt(slot.savedAt);
    slotTime.textContent = when;
    slotTime.hidden = !when;
    state.mode = "slot";
    showOverlay("slot");
    syncHud();
    live(SLOT_NAMES[index]);
  }

  function startNewInSlot(index) {
    if (duo.active || index < 0 || index > 2) return;
    unlockAudio();
    activeSlot = index;
    levelStartSnap = null;
    resetProgress();
    state.mode = "play";
    beginLevel(false);
    state.bannerT = 1.35;
    hideOverlay();
    syncHud();
    live("第 " + state.level + " 关");
  }

  function continueSlot(index) {
    if (duo.active || index < 0 || index > 2) return;
    const saved = readSlot(index);
    if (!saved) {
      startNewInSlot(index);
      return;
    }
    unlockAudio();
    activeSlot = index;
    levelStartSnap = cloneSnap(saved.levelStart);
    restoreProgress(saved.resume);
    if (saved.phase === "shop") {
      parkHook();
      state.mode = "shop";
      renderShop();
      showOverlay("shop");
      syncHud();
      live("商店");
      return;
    }
    state.mode = "play";
    const target = state.target;
    beginLevel(false, { target: target });
    state.bannerT = 1.35;
    hideOverlay();
    syncHud();
    live("第 " + state.level + " 关");
  }

  function showGameOver() {
    if (duo.active || duo.playing) return;
    if (state.mode !== "play" && state.mode !== "shop") return;
    state.prevMode = state.mode;
    state.mode = "over";
    showOverlay("over");
    syncHud();
    live("从本关重来，或返回选档");
  }

  function retryLevel() {
    if (duo.active || duo.playing) return;
    let snap = levelStartSnap;
    if (!snap && activeSlot >= 0) {
      const saved = readSlot(activeSlot);
      if (saved) snap = saved.levelStart;
    }
    if (!snap) {
      activeSlot = -1;
      levelStartSnap = null;
      showSlots();
      return;
    }
    restoreProgress(snap);
    state.mode = "play";
    beginLevel(false, { target: snap.target });
    state.bannerT = 1.35;
    hideOverlay();
    syncHud();
    live("第 " + state.level + " 关");
  }

  function leaveRunToSlots() {
    activeSlot = -1;
    levelStartSnap = null;
    resetProgress();
    state.mode = "slots";
    beginLevel(false);
    showSlots();
  }

  function cancelOver() {
    const back = state.prevMode === "shop" ? "shop" : "play";
    state.mode = back;
    if (back === "play") hideOverlay();
    else showOverlay("shop");
    syncHud();
  }

  function askConfirm(title, lede, okText, action) {
    confirmAction = action;
    confirmTitle.textContent = title;
    confirmLede.textContent = lede;
    confirmOk.textContent = okText || "确定";
    state.prevMode = state.mode;
    state.mode = "confirm";
    showOverlay("confirm");
    syncHud();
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
    slotsBackBtn.addEventListener("click", () => {
      if (duo.active) return;
      newRun();
    });
    slotBackBtn.addEventListener("click", showSlots);
    slotContinueBtn.addEventListener("click", () => {
      if (pendingSlot < 0) return;
      continueSlot(pendingSlot);
    });
    slotRestartBtn.addEventListener("click", () => {
      if (pendingSlot < 0) return;
      const index = pendingSlot;
      const name = SLOT_NAMES[index];
      askConfirm(
        "重新开始？",
        name + "会从第 1 关重新开始，现在的进度会被盖掉。",
        "重新开始",
        () => startNewInSlot(index)
      );
    });
    slotDeleteBtn.addEventListener("click", () => {
      if (pendingSlot < 0) return;
      const index = pendingSlot;
      const name = SLOT_NAMES[index];
      askConfirm(
        "删除存档？",
        name + "删除后不能恢复。",
        "删除",
        () => {
          try { localStorage.removeItem(SLOT_KEYS[index]); }
          catch (err) { /* ignore */ }
          if (activeSlot === index) {
            activeSlot = -1;
            levelStartSnap = null;
          }
          showSlots();
        }
      );
    });
    overRetryBtn.addEventListener("click", retryLevel);
    overSlotsBtn.addEventListener("click", leaveRunToSlots);
    overCancelBtn.addEventListener("click", cancelOver);
    nextBtn.addEventListener("click", nextLevel);
    endBtn.addEventListener("click", () => {
      if (duo.playing) {
        duoRequestEnd();
        return;
      }
      if (state.mode !== "play" || state.ending || state.shopQueued) return;
      state.ending = true;
      syncHud();
    });
    bombBtn.addEventListener("click", useBomb);
    muteBtn.addEventListener("click", toggleMute);
    restartBtn.addEventListener("click", () => {
      if (state.mode === "confirm" || state.mode === "over") return;
      if (!duo.active) {
        showGameOver();
        return;
      }
      state.prevMode = state.mode;
      state.mode = "confirm";
      confirmAction = null;
      confirmTitle.textContent = "重新开始？";
      confirmOk.textContent = "确定";
      confirmLede.textContent = duo.playing ? "两人的分数和升级都会清零。" : "本局得分会清零。";
      showOverlay("confirm");
      syncHud();
    });
    confirmCancel.addEventListener("click", () => {
      confirmAction = null;
      confirmOk.textContent = "确定";
      confirmTitle.textContent = "重新开始？";
      state.mode = state.prevMode || "play";
      if (state.mode === "play") hideOverlay();
      else showOverlay(state.mode);
      syncHud();
    });
    confirmOk.addEventListener("click", () => {
      if (duo.active) {
        confirmAction = null;
        confirmOk.textContent = "确定";
        confirmTitle.textContent = "重新开始？";
        if (duo.role === "host") hostReset();
        else {
          netSend({ t: "reset" });
          const back = state.prevMode === "shop" ? "shop" : "play";
          state.mode = back;
          if (back === "play") hideOverlay();
          else showOverlay("shop");
          syncHud();
        }
        return;
      }
      const action = confirmAction;
      confirmAction = null;
      confirmOk.textContent = "确定";
      confirmTitle.textContent = "重新开始？";
      if (typeof action === "function") {
        action();
        return;
      }
      newRun();
    });
    duoBtn.addEventListener("click", showDuoMenu);
    createRoomBtn.addEventListener("click", duoCreate);
    joinRoomBtn.addEventListener("click", duoJoinFromInput);
    duoBackBtn.addEventListener("click", () => {
      state.mode = "title";
      showOverlay("title");
      syncHud();
    });
    roomBackBtn.addEventListener("click", duoLeave);
    joinBackBtn.addEventListener("click", duoLeave);
    dropBackBtn.addEventListener("click", duoLeave);
    dropRetryBtn.addEventListener("click", duoRetry);
    copyLinkBtn.addEventListener("click", copyRoomLink);
    joinCodeInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        duoJoinFromInput();
      }
    });
    window.addEventListener("pagehide", () => {
      if (duo.active) netSend({ t: "bye" });
    });
    window.addEventListener("keydown", (e) => {
      if (e.repeat) return;
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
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

  function mySeat() {
    return duo.seat === "b" ? "b" : "a";
  }

  function otherSeat() {
    return mySeat() === "a" ? "b" : "a";
  }

  function seatOf(from) {
    if (from && from === duo.id) return mySeat();
    if (from && duo.peerId && from === duo.peerId) return otherSeat();
    return "";
  }

  function seatPivot(seat) {
    const m = view.mine;
    const nx = seat === "b" ? 0.74 : 0.26;
    return { x: m.x + m.w * nx, y: view.pivot.y };
  }

  function freshStats() {
    return { score: 0, earned: 0, pull: 0, luck: 0, claw: 0, bombs: 1, ready: 0, rev: 0 };
  }

  function sane(v, lo, hi, fallback) {
    const n = Number(v);
    if (!isFinite(n)) return fallback;
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
  }

  function readSeat(seat) {
    if (seat === mySeat()) {
      return {
        score: state.score,
        earned: state.levelEarned,
        pull: state.pull,
        luck: state.luck,
        claw: state.claw,
        bombs: state.bombs,
        ready: duo.ready ? 1 : 0,
        rev: duo.rev,
      };
    }
    const s = duo.stats;
    return {
      score: s.score || 0,
      earned: s.earned || 0,
      pull: s.pull || 0,
      luck: s.luck || 0,
      claw: s.claw || 0,
      bombs: s.bombs == null ? 1 : s.bombs,
      ready: s.ready ? 1 : 0,
      rev: s.rev || 0,
    };
  }

  function writeSeat(seat, s) {
    if (!s) return;
    if (seat === mySeat()) {
      if (s.score != null) state.score = s.score;
      if (s.earned != null) state.levelEarned = s.earned;
      if (s.pull != null) state.pull = s.pull;
      if (s.luck != null) state.luck = s.luck;
      if (s.claw != null) state.claw = s.claw;
      if (s.bombs != null) state.bombs = s.bombs;
      if (s.ready != null) duo.ready = !!s.ready;
      if (s.rev != null && s.rev > duo.rev) duo.rev = s.rev;
      state.targetHit = state.target > 0 && state.levelEarned >= state.target;
      return;
    }
    if (s.score != null) duo.stats.score = s.score;
    if (s.earned != null) duo.stats.earned = s.earned;
    if (s.pull != null) duo.stats.pull = s.pull;
    if (s.luck != null) duo.stats.luck = s.luck;
    if (s.claw != null) duo.stats.claw = s.claw;
    if (s.bombs != null) duo.stats.bombs = s.bombs;
    if (s.ready != null) duo.stats.ready = s.ready ? 1 : 0;
    if (s.rev != null) duo.stats.rev = s.rev;
  }

  function cleanSeat(s, prev) {
    const base = prev || freshStats();
    if (!s) return base;
    return {
      score: Math.round(sane(s.score, 0, 99999999, base.score)),
      earned: Math.round(sane(s.earned, 0, 99999999, base.earned)),
      pull: Math.round(sane(s.pull, 0, MAX_UP, base.pull)),
      luck: Math.round(sane(s.luck, 0, MAX_UP, base.luck)),
      claw: Math.round(sane(s.claw, 0, MAX_UP, base.claw)),
      bombs: Math.round(sane(s.bombs, 0, MAX_BOMB, base.bombs)),
      ready: s.ready ? 1 : 0,
      rev: sane(s.rev, 0, 1e9, base.rev || 0),
    };
  }

  function canonDist(it, nx, ny) {
    const dx = (it.nx - nx) * 340;
    const dy = (it.ny - ny) * 460;
    return Math.hypot(dx, dy);
  }

  function normCode(s) {
    const raw = String(s || "").trim();
    const found = raw.match(/room=([A-Za-z0-9]+)/i);
    const src = found ? found[1] : raw;
    return src.toUpperCase().replace(/[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g, "").slice(0, 4);
  }

  function roomQuery() {
    try { return new URLSearchParams(location.search).get("room") || ""; }
    catch (err) { return ""; }
  }

  function makeCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = new Uint8Array(4);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < 4; i++) bytes[i] = Math.floor(Math.random() * 256);
    let out = "";
    for (let i = 0; i < 4; i++) out += alphabet[bytes[i] % alphabet.length];
    return out;
  }

  function playerId() {
    if (duo.id) return duo.id;
    let id = "";
    try { id = sessionStorage.getItem("gminer-pid") || ""; } catch (err) { id = ""; }
    if (!/^p[a-z0-9]{5,}$/.test(id)) {
      id = "p" + Math.random().toString(36).slice(2, 8);
      try { sessionStorage.setItem("gminer-pid", id); } catch (err) { /* ignore */ }
    }
    duo.id = id;
    return id;
  }

  function linkFor(code) {
    if (window.GMNet && GMNet.roomURL) return GMNet.roomURL(code);
    return location.origin + location.pathname + "?room=" + code;
  }

  function historyReplace(code) {
    try {
      const u = new URL(location.href);
      if (code) u.searchParams.set("room", code);
      else u.searchParams.delete("room");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    } catch (err) { /* ignore */ }
  }

  function netSend(obj) {
    if (!duo.link || !obj) return false;
    return duo.link.send(obj);
  }

  function round3(n) {
    return Math.round((Number(n) || 0) * 1000) / 1000;
  }

  function packItems() {
    return items.slice(0, 20).map((it) => ({
      id: it.id,
      kind: it.kind,
      tier: it.tier,
      weight: it.weight,
      r: it.r,
      value: it.value,
      nx: round3(it.nx),
      ny: round3(it.ny),
      seed: it.seed | 0,
      rot: round3(it.rot),
      alive: it.alive ? 1 : 0,
      owner: it.owner || "",
    }));
  }

  function inflateItem(it) {
    const n = it.kind === "stone" ? 8 : it.tier === "l" ? 9 : 7;
    const owner = it.owner === "a" || it.owner === "b" ? it.owner : "";
    return {
      id: it.id | 0,
      kind: it.kind || "gold",
      tier: it.tier || "m",
      weight: Number(it.weight) || 1,
      r: Number(it.r) || 16,
      value: it.value | 0,
      nx: clamp(Number(it.nx) || 0.5, 0.02, 0.98),
      ny: clamp(Number(it.ny) || 0.5, 0.02, 0.98),
      seed: it.seed | 0,
      rot: Number(it.rot) || 0,
      alive: !!it.alive,
      hooked: !!owner,
      owner: owner,
      claim: "",
      shape: makeShape((it.seed | 0) || 1, n),
    };
  }

  function relinkOwned() {
    remote.item = null;
    for (const it of items) {
      if (!it.alive || !it.owner) continue;
      it.hooked = true;
      if (it.owner === otherSeat()) remote.item = it;
      if (it.owner === mySeat() && !hook.item) {
        it.claim = "locked";
        hook.item = it;
        hook.phase = "retract";
        hook.length = Math.max(restLength() + 24, view.mine.h * 0.42);
      }
    }
  }

  function relinkRemote() {
    let found = null;
    for (const it of items) {
      if (it.alive && it.owner === otherSeat()) found = it;
    }
    remote.item = found;
  }

  function unpackItems(list) {
    const mine = (list || []).slice(0, 20).map(inflateItem).filter((it) => it.id > 0);
    if (!mine.length) return false;
    const same = mine.length === items.length && mine.every((it, i) => items[i] && items[i].id === it.id);
    if (!same) {
      items = mine;
      let maxId = 1;
      for (const it of items) if (it.id >= maxId) maxId = it.id + 1;
      seq = Math.max(seq, maxId);
      hook.item = null;
      hook.phase = "swing";
      hook.angle = -0.5;
      hook.length = restLength();
      remote.item = null;
      remote.angle = 0.5;
      remote.dir = -1;
      remote.phase = "swing";
      remote.length = restLength();
      floats.length = 0;
      parts.length = 0;
      waves.length = 0;
      duo.seenPay = {};
      duo.queue = false;
      duo.pendingClaim = null;
      state.ending = false;
      state.bannerT = 1.25;
      relinkOwned();
      return true;
    }
    for (let i = 0; i < mine.length; i++) {
      const src = mine[i];
      const it = items[i];
      const pending = it.claim === "pending" && hook.item === it;
      if (!src.alive) {
        it.alive = false;
        it.hooked = false;
        it.owner = "";
        it.claim = "";
        if (hook.item === it) {
          hook.item = null;
          if (hook.phase === "hold" || hook.phase === "bite") hook.phase = "swing";
          else if (hook.phase !== "swing") hook.phase = "retract";
        }
        if (remote.item === it) remote.item = null;
        continue;
      }
      if (pending && src.owner !== otherSeat()) {
        if (src.owner === mySeat()) it.claim = "locked";
        continue;
      }
      if (src.owner === otherSeat() && hook.item === it) {
        hook.item = null;
        it.claim = "";
        if (hook.phase !== "swing") hook.phase = "retract";
        spawnFloat(seatPivot(mySeat()).x, seatPivot(mySeat()).y + 72, "没抢到", "#ffd0b0");
      }
      if (!pending) {
        it.owner = src.owner || "";
        it.hooked = !!it.owner;
      }
    }
    relinkRemote();
    return false;
  }

  function sendSnap(bonus) {
    if (duo.role !== "host") return;
    if (bonus) duo.lastBonus = bonus;
    netSend({
      t: "snap",
      mode: state.mode === "shop" ? "shop" : (duo.playing ? "play" : "wait"),
      level: state.level,
      target: state.target,
      ending: state.ending ? 1 : 0,
      bonus: duo.lastBonus || { a: 0, b: 0 },
      a: readSeat("a"),
      b: readSeat("b"),
      items: packItems(),
    });
  }

  function sendHook() {
    if (!duo.playing) return;
    const h = Math.max(1, view.mine.h);
    netSend({
      t: "hook",
      angle: round3(hook.angle),
      norm: round3(hook.length / h),
      phase: hook.phase,
      dir: hook.dir,
      spin: round3(hook.spin % 6.2832),
      item: hook.item && hook.item.alive ? hook.item.id : 0,
    });
  }

  function saveSession() {
    if (!duo.active || !duo.code) return;
    try {
      const data = {
        v: 1,
        role: duo.role,
        code: duo.code,
        peerId: duo.peerId,
        playing: duo.playing ? 1 : 0,
        level: state.level,
        target: state.target,
        mode: state.mode === "shop" ? "shop" : (duo.playing ? "play" : "wait"),
        bonusDone: duo.bonusDone ? 1 : 0,
        bonus: duo.lastBonus,
        a: readSeat("a"),
        b: readSeat("b"),
        items: duo.playing ? packItems() : null,
      };
      sessionStorage.setItem("gminer-duo", JSON.stringify(data));
    } catch (err) { /* ignore */ }
  }

  function announce() {
    if (!duo.active) return;
    if (duo.role === "host") {
      netSend({ t: "hi", role: "host" });
      if (duo.playing) sendSnap();
    } else netSend({ t: "join", role: "guest" });
  }

  function connectNet() {
    if (duo.link) {
      duo.link.stop();
      duo.link = null;
    }
    duo.id = playerId();
    if (!window.GMNet || !window.MiniMQTT) {
      duo.online = false;
      refreshDuoChrome();
      return;
    }
    try {
      duo.link = GMNet.start({
        code: duo.code,
        id: duo.id,
        onStatus: (s) => {
          const up = s === "online";
          if (up && !duo.online) duo.onlineAt = performance.now();
          duo.online = up;
          refreshDuoChrome();
          if (up) announce();
        },
        onLink: () => announce(),
        onPeer: () => {},
        onMessage: (msg) => onNetMessage(msg),
      });
    } catch (err) {
      duo.online = false;
      refreshDuoChrome();
    }
  }

  function refreshDuoChrome() {
    if (!netLine) return;
    if (!duo.active) {
      netLine.hidden = true;
      scoreK.textContent = "得分";
      return;
    }
    netLine.hidden = false;
    scoreK.textContent = duo.playing ? "我" : "得分";
    let text = "双人 · 正在连接";
    let warn = false;
    if (!duo.online) text = "双人 · 正在连接";
    else if (duo.met && !duo.peerOn) {
      text = "双人 · 对方已断开";
      warn = true;
    } else if (!duo.peerOn) text = duo.role === "host" ? "双人 · 等待对方" : "双人 · 正在加入";
    else text = "双人 · 已连接";
    netLine.textContent = text;
    netLine.classList.toggle("warn", warn);
    if (state.mode === "room") {
      roomStatusEl.textContent = !duo.online ? "正在连接…" : (duo.peerOn ? "对方已加入" : "已连接，等对方加入");
    }
    if (state.mode === "join") {
      const waited = duo.onlineAt && performance.now() - duo.onlineAt > 8000;
      if (!duo.online) joinStatusEl.textContent = "正在连接…";
      else if (duo.peerOn) joinStatusEl.textContent = "已连上，马上开始";
      else if (waited) joinStatusEl.textContent = "还没有人。让对方先创建这个房间。";
      else joinStatusEl.textContent = "已连接，等待房间…";
    }
    if (state.mode === "drop") {
      dropStatusEl.textContent = duo.online ? "线还在，等对方回来" : "正在重试连接…";
    }
  }

  function refreshShopWait() {
    if (!shopWaitEl) return;
    if (!duo.playing || state.mode !== "shop") {
      if (!duo.playing) {
        shopWaitEl.hidden = true;
        nextBtn.textContent = "下一关";
      }
      return;
    }
    shopWaitEl.hidden = false;
    if (duo.ready && duo.stats.ready) shopWaitEl.textContent = "两人都好了，马上开始";
    else if (duo.stats.ready) shopWaitEl.textContent = "对方已准备";
    else if (duo.ready) shopWaitEl.textContent = "等待对方";
    else shopWaitEl.textContent = "买完后点准备，两人都准备才进下一关";
    nextBtn.textContent = duo.ready ? "取消准备" : "准备好了";
  }

  function showDuoMenu() {
    if (duo.active) return;
    unlockAudio();
    joinErr.hidden = true;
    joinErr.textContent = "";
    state.mode = "duo";
    showOverlay("duo");
    syncHud();
    live("双人");
  }

  function showRoom() {
    roomCodeEl.textContent = duo.code;
    roomLinkInput.value = linkFor(duo.code);
    state.mode = "room";
    showOverlay("room");
    refreshDuoChrome();
    syncHud();
    live("房间 " + duo.code);
  }

  function showJoin(code) {
    joinShowEl.textContent = code;
    state.mode = "join";
    showOverlay("join");
    refreshDuoChrome();
    syncHud();
    live("加入 " + code);
  }

  function duoCreate() {
    unlockAudio();
    duo.active = true;
    duo.role = "host";
    duo.seat = "a";
    duo.code = makeCode();
    duo.id = playerId();
    duo.playing = false;
    duo.met = false;
    duo.peerOn = false;
    duo.peerId = "";
    duo.paused = false;
    showRoom();
    historyReplace(duo.code);
    saveSession();
    connectNet();
  }

  function duoJoinFromInput() {
    const code = normCode(joinCodeInput.value);
    if (code.length !== 4) {
      joinErr.hidden = false;
      joinErr.textContent = "房间码是 4 位";
      return;
    }
    joinErr.hidden = true;
    startGuest(code);
  }

  function startGuest(code) {
    unlockAudio();
    duo.active = true;
    duo.role = "guest";
    duo.seat = "b";
    duo.code = code;
    duo.id = playerId();
    duo.playing = false;
    duo.met = false;
    duo.peerOn = false;
    duo.peerId = "";
    duo.paused = false;
    if (!items.length) beginLevel(false);
    showJoin(code);
    historyReplace(code);
    saveSession();
    connectNet();
  }

  function duoLeave() {
    try { netSend({ t: "bye" }); } catch (err) { /* already leaving */ }
    if (duo.link) duo.link.stop();
    duo.link = null;
    duo.active = false;
    duo.playing = false;
    duo.paused = false;
    duo.met = false;
    duo.peerOn = false;
    duo.peerId = "";
    duo.role = "";
    duo.tgt = null;
    try { sessionStorage.removeItem("gminer-duo"); } catch (err) { /* ignore */ }
    historyReplace("");
    newRun();
  }

  function duoRetry() {
    dropStatusEl.textContent = "正在重试…";
    if (duo.link) duo.link.kick();
    else connectNet();
    announce();
  }

  function clearDrop() {
    duo.paused = false;
    let back = duo.prevMode || (duo.playing ? "play" : "room");
    if (back === "drop" || back === "confirm") back = duo.playing ? "play" : "room";
    state.mode = back;
    if (back === "play") hideOverlay();
    else if (back === "shop") showOverlay("shop");
    else if (back === "room") showOverlay("room");
    else if (back === "join") showOverlay("join");
    else hideOverlay();
    syncHud();
  }

  function markPeerGone() {
    if (!duo.met || !duo.active) {
      duo.peerOn = false;
      refreshDuoChrome();
      return;
    }
    if (duo.byeTimer) return;
    duo.byeTimer = setTimeout(() => {
      duo.byeTimer = 0;
      if (!duo.active || !duo.met) return;
      if (duo.peerSeen && performance.now() - duo.peerSeen < 1600) return;
      duo.peerOn = false;
      duo.paused = true;
      if (state.mode !== "drop") {
        duo.prevMode = state.mode === "confirm" ? (state.prevMode || "play") : state.mode;
        state.mode = "drop";
        showOverlay("drop");
        live("对方已断开");
      }
      syncHud();
    }, 1400);
  }

  function touchPeer(from) {
    if (!from || from === duo.id) return;
    if (duo.peerId && from !== duo.peerId) return;
    if (duo.byeTimer) {
      clearTimeout(duo.byeTimer);
      duo.byeTimer = 0;
    }
    duo.peerSeen = performance.now();
    const back = !duo.peerOn;
    duo.peerOn = true;
    if (duo.peerId) duo.met = true;
    if (back && state.mode === "drop") clearDrop();
    if (back) refreshDuoChrome();
  }

  function watchPeer() {
    if (!duo.active || !duo.met || !duo.peerOn || !duo.peerSeen) return;
    if (performance.now() - duo.peerSeen > 6500) markPeerGone();
  }

  function copyRoomLink() {
    const url = linkFor(duo.code);
    roomLinkInput.value = url;
    const done = () => {
      copyLinkBtn.textContent = "已复制";
      setTimeout(() => { copyLinkBtn.textContent = "复制链接"; }, 1400);
    };
    const fallback = () => {
      roomLinkInput.focus();
      roomLinkInput.select();
      try { document.execCommand("copy"); } catch (err) { /* manual copy still works */ }
      done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(fallback);
    } else fallback();
  }

  function withGenLuck(luck, fn) {
    const prev = state.luck;
    state.luck = luck;
    try { fn(); }
    finally { state.luck = prev; }
  }

  function hostStart() {
    state.score = 0;
    state.level = 1;
    state.pull = 0;
    state.luck = 0;
    state.claw = 0;
    state.bombs = 1;
    state.taught = false;
    duo.stats = freshStats();
    duo.ready = false;
    duo.rev = 1;
    duo.bonusDone = false;
    duo.lastBonus = { a: 0, b: 0 };
    duo.playing = true;
    duo.paused = false;
    duo.met = true;
    beginLevel(false);
    remote.angle = 0.55;
    remote.dir = -1;
    remote.phase = "swing";
    remote.item = null;
    remote.length = restLength();
    state.mode = "play";
    state.bannerT = 1.35;
    hideOverlay();
    syncHud();
    live("第 1 关");
    sendSnap();
    saveSession();
  }

  function hostReset() {
    hostStart();
  }

  function hostOpenShop() {
    if (duo.role !== "host" || state.mode === "shop") return;
    const a = readSeat("a");
    const b = readSeat("b");
    const bonus = { a: 0, b: 0 };
    if (!duo.bonusDone && state.target > 0) {
      if (a.earned >= state.target) bonus.a = Math.round(state.target * 0.2);
      if (b.earned >= state.target) bonus.b = Math.round(state.target * 0.2);
      a.score += bonus.a;
      b.score += bonus.b;
      writeSeat("a", a);
      writeSeat("b", b);
      duo.bonusDone = true;
    }
    duo.lastBonus = bonus;
    state.bonus = bonus[mySeat()] || 0;
    state.mode = "shop";
    state.ending = false;
    duo.ready = false;
    duo.stats.ready = 0;
    duo.queue = false;
    soundChord();
    renderShop();
    showOverlay("shop");
    syncHud();
    live("商店");
    sendSnap(bonus);
    saveSession();
  }

  function hostNext() {
    if (duo.role !== "host" || state.mode !== "shop") return;
    duo.ready = false;
    duo.stats.ready = 0;
    duo.bonusDone = false;
    duo.stats.earned = 0;
    const luck = Math.max(state.luck || 0, duo.stats.luck || 0);
    withGenLuck(luck, () => beginLevel(true));
    duo.playing = true;
    state.mode = "play";
    state.bannerT = 1.35;
    remote.angle = 0.55;
    remote.phase = "swing";
    remote.item = null;
    hideOverlay();
    syncHud();
    live("第 " + state.level + " 关");
    sendSnap({ a: 0, b: 0 });
    saveSession();
  }

  function enterPlay() {
    duo.playing = true;
    duo.ready = false;
    duo.paused = false;
    if (state.mode === "drop" || state.mode === "confirm") return;
    state.mode = "play";
    hideOverlay();
    live("第 " + state.level + " 关");
  }

  function enterShop(msg) {
    duo.playing = true;
    duo.paused = false;
    state.mode = "shop";
    state.ending = false;
    duo.ready = false;
    state.bonus = (msg.bonus && msg.bonus[mySeat()]) || 0;
    soundChord();
    renderShop();
    showOverlay("shop");
    live("商店");
  }

  function applySnap(msg) {
    if (duo.role !== "guest" || !msg) return;
    if (!duo.peerId) duo.peerId = msg.from;
    duo.met = true;
    touchPeer(msg.from);
    state.level = Math.round(sane(msg.level, 1, 999, state.level));
    state.target = Math.round(sane(msg.target, 0, 99999999, state.target));
    state.ending = !!msg.ending;
    const mine = cleanSeat(msg[mySeat()], readSeat(mySeat()));
    const other = cleanSeat(msg[otherSeat()], readSeat(otherSeat()));
    const stale = state.mode === "shop" && mine.rev < duo.rev;
    if (!stale) writeSeat(mySeat(), mine);
    writeSeat(otherSeat(), other);
    if (msg.bonus) duo.lastBonus = { a: msg.bonus.a || 0, b: msg.bonus.b || 0 };
    const fresh = unpackItems(msg.items || []);
    const mode = msg.mode || "play";
    if (state.mode !== "drop" && state.mode !== "confirm") {
      if (mode === "shop" && state.mode !== "shop") enterShop(msg);
      else if (mode === "play" && (state.mode !== "play" || fresh)) enterPlay();
    }
    syncHud();
  }

  function guestSeeHost(from) {
    if (duo.role !== "guest" || !from) return;
    if (!duo.peerId) duo.peerId = from;
    duo.met = true;
    touchPeer(from);
  }

  function applyLock(itemId, owner) {
    const it = items.find((x) => x.id === itemId);
    if (!it || !it.alive) return;
    it.hooked = true;
    it.owner = owner;
    if (owner === mySeat()) {
      it.claim = "locked";
      duo.pendingClaim = null;
      if (hook.phase === "hold" && hook.item === it) {
        hook.phase = "swing";
        hook.item = null;
        duoFinish(it);
      }
      return;
    }
    if (hook.item === it || it.claim === "pending") {
      it.claim = "";
      if (hook.item === it) {
        hook.item = null;
        if (hook.phase !== "swing") hook.phase = "retract";
      }
      spawnFloat(seatPivot(mySeat()).x, seatPivot(mySeat()).y + 72, "没抢到", "#ffd0b0");
    }
    remote.item = it;
  }

  function applyNope(itemId) {
    const it = items.find((x) => x.id === itemId);
    if (it) {
      if (it.owner === mySeat() || it.claim === "pending") {
        it.hooked = false;
        it.owner = "";
        it.claim = "";
      }
    }
    duo.pendingClaim = null;
    if (hook.item && hook.item.id === itemId) {
      hook.item = null;
      if (hook.phase !== "swing") hook.phase = "retract";
      spawnFloat(seatPivot(mySeat()).x, seatPivot(mySeat()).y + 72, "没抢到", "#ffd0b0");
    }
  }

  function duoHit(item) {
    const p = itemPos(item);
    const pv = view.pivot;
    const dx = p.x - pv.x;
    const dy = p.y - pv.y;
    hook.angle = clamp(Math.atan2(dx, dy), -1.5, 1.5);
    const tip = hookTip();
    const nx = (tip.x - view.mine.x) / Math.max(1, view.mine.w);
    const ny = (tip.y - view.mine.y) / Math.max(1, view.mine.h);
    const msg = { t: "claim", item: item.id, nx: round3(nx), ny: round3(ny) };
    if (item.kind === "tnt") {
      hook.length = Math.max(restLength(), Math.hypot(dx, dy) - p.r * 0.2);
      hook.item = null;
      hook.phase = "retract";
      buzz(20);
      if (duo.role === "host") {
        hostClaim(Object.assign({ from: duo.id }, msg));
        if (item.alive && item.owner === mySeat()) item.claim = "locked";
      } else {
        duo.pendingClaim = msg;
        netSend(msg);
      }
      return;
    }
    const hang = p.r * 0.42;
    hook.length = Math.max(32, Math.hypot(dx, dy) - hang);
    hook.phase = "bite";
    hook.bite = TUNING.bite;
    hook.item = item;
    item.hooked = true;
    item.owner = mySeat();
    item.claim = "pending";
    soundGrab(item);
    buzz(10);
    burst(p.x, p.y, item.kind === "stone" ? COLORS.stone : COLORS.gold, item.tier === "l" ? 12 : 8, 70);
    waves.push({
      x: p.x, y: p.y, age: 0, max: 0.18, maxR: p.r + 16,
      color: "255,236,190", width: 2,
    });
    addShake(item.tier === "l" ? 2.6 : 1.3);
    if (duo.role === "host") {
      hostClaim(Object.assign({ from: duo.id }, msg));
      if (item.alive && item.owner === mySeat()) item.claim = "locked";
    } else {
      duo.pendingClaim = msg;
      duo.claimAcc = 0;
      netSend(msg);
    }
  }

  function duoFinish(held) {
    const tip = hookTip();
    const fx = clamp(tip.x + 36, 28, view.w - 28) / Math.max(1, view.w);
    const fy = (tip.y + 18) / Math.max(1, view.h);
    const msg = { t: "landed", item: held.id, fx: round3(fx), fy: round3(fy) };
    if (duo.role === "host") hostLanded(Object.assign({ from: duo.id }, msg));
    else netSend(msg);
  }

  function rollBag(luck, bombs) {
    const s = valueScale();
    const roll = Math.random();
    const bombP = 0.16;
    const jackP = 0.12 + luck * 0.035;
    if (roll < bombP && bombs < MAX_BOMB) {
      return { value: Math.round(50 * s), text: "炸药 +1", color: "#ffc2a1", bomb: 1 };
    }
    if (roll < bombP + jackP) {
      const value = Math.round((680 + Math.random() * 440) * s);
      return { value: value, text: "+" + format(value), color: "#e7fbff", bomb: 0 };
    }
    const value = Math.round((120 + Math.random() * 280) * s);
    return { value: value, text: "+" + format(value), color: "#ffe7ad", bomb: 0 };
  }

  function hostPayItems(list, seat, reason, fx, fy) {
    const st = readSeat(seat);
    const pops = [];
    const dead = [];
    const queue = list.slice();
    let ding = "";
    for (let i = 0; i < queue.length && i < 24; i++) {
      const it = queue[i];
      if (!it || !it.alive || dead.indexOf(it.id) >= 0) continue;
      it.alive = false;
      it.hooked = false;
      it.owner = "";
      it.claim = "";
      dead.push(it.id);
      let value = it.value || 0;
      let text = "+" + format(value);
      let color = "#ffe7ad";
      if (it.kind === "bag") {
        const got = rollBag(st.luck, st.bombs);
        value = got.value;
        text = got.text;
        color = got.color;
        if (got.bomb) st.bombs = Math.min(MAX_BOMB, st.bombs + 1);
      } else if (it.kind === "diamond") color = "#e7fbff";
      else if (it.kind === "stone") color = "#e6dfd4";
      else if (it.kind === "tnt") color = "#ffb089";
      const before = st.earned;
      st.score += value;
      st.earned += value;
      if (!ding && state.target > 0 && before < state.target && st.earned >= state.target) ding = seat;
      pops.push({
        id: it.id,
        text: text,
        color: color,
        kind: it.kind,
        nx: it.nx,
        ny: it.ny,
        fx: i === 0 ? fx : null,
        fy: i === 0 ? fy : null,
      });
      if (it.kind === "tnt") {
        for (const other of items) {
          if (!other.alive || dead.indexOf(other.id) >= 0) continue;
          if (canonDist(other, it.nx, it.ny) <= TUNING.tntRadius + other.r) queue.push(other);
        }
      }
    }
    if (hook.item && dead.indexOf(hook.item.id) >= 0) {
      hook.item = null;
      if (hook.phase === "hold" || hook.phase === "bite") hook.phase = "swing";
    }
    writeSeat(seat, st);
    const pay = {
      t: "pay",
      pid: reason + ":" + (dead[0] || 0) + ":" + duo.levelPay,
      by: seat,
      ding: ding,
      dead: dead,
      pops: pops,
      a: readSeat("a"),
      b: readSeat("b"),
    };
    duo.levelPay = (duo.levelPay || 0) + 1;
    netSend(pay);
    showPay(pay);
  }

  function hostClaim(msg) {
    const seat = seatOf(msg.from);
    const it = items.find((x) => x.id === msg.item);
    if (!seat || !it || !it.alive || (it.hooked && it.owner && it.owner !== seat)) {
      netSend({ t: "nope", item: msg.item, to: msg.from });
      if (msg.from === duo.id) applyNope(msg.item);
      return;
    }
    if (it.owner === seat && it.hooked) {
      if (seat === mySeat()) it.claim = "locked";
      netSend({ t: "lock", item: it.id, owner: seat });
      return;
    }
    const claw = seat === mySeat() ? state.claw : (duo.stats.claw || 0);
    const pad = 12 + claw * 5 + 48;
    if (canonDist(it, Number(msg.nx), Number(msg.ny)) > it.r + pad) {
      netSend({ t: "nope", item: msg.item, to: msg.from });
      if (msg.from === duo.id) applyNope(msg.item);
      return;
    }
    it.hooked = true;
    it.owner = seat;
    if (seat === mySeat()) it.claim = "locked";
    netSend({ t: "lock", item: it.id, owner: seat });
    if (it.kind === "tnt") hostPayItems([it], seat, "tnt" + it.id);
  }

  function hostLanded(msg) {
    const seat = seatOf(msg.from);
    const it = items.find((x) => x.id === msg.item);
    if (!seat || !it || !it.alive || it.owner !== seat) return;
    hostPayItems([it], seat, "land" + it.id, msg.fx, msg.fy);
  }

  function hostBoom(msg) {
    const seat = seatOf(msg.from);
    if (!seat) return;
    const bid = msg.bid | 0;
    if (bid && duo.seenBid[seat] === bid) return;
    const st = readSeat(seat);
    if (st.bombs <= 0) return;
    if (bid) duo.seenBid[seat] = bid;
    st.bombs -= 1;
    writeSeat(seat, st);
    const ids = msg.ids || [];
    const victims = [];
    const claw = st.claw || 0;
    const rad = TUNING.bombRadius + claw * 8;
    for (let i = 0; i < ids.length; i++) {
      const it = items.find((x) => x.id === ids[i]);
      if (!it || !it.alive) continue;
      if (it.hooked && it.owner && it.owner !== seat) continue;
      if (i > 0 && canonDist(it, Number(msg.nx), Number(msg.ny)) > rad + it.r + 48) continue;
      victims.push(it);
      if (victims.length >= TUNING.bombCount) break;
    }
    if (!victims.length) {
      const pay = {
        t: "pay",
        pid: "boom" + bid,
        by: seat,
        dead: [],
        pops: [],
        a: readSeat("a"),
        b: readSeat("b"),
      };
      netSend(pay);
      showPay(pay);
      return;
    }
    hostPayItems(victims, seat, "boom" + bid);
  }

  function hostOnBuild(msg) {
    if (duo.role !== "host") return;
    const seat = seatOf(msg.from);
    if (seat !== otherSeat()) return;
    const cur = readSeat(seat);
    if (msg.rev != null && Number(msg.rev) < cur.rev) return;
    const next = {
      score: cur.score,
      earned: cur.earned,
      pull: cur.pull,
      luck: cur.luck,
      claw: cur.claw,
      bombs: cur.bombs,
      ready: msg.ready ? 1 : 0,
      rev: msg.rev != null ? Number(msg.rev) : cur.rev,
    };
    const key = msg.key;
    if (key === "pull" || key === "luck" || key === "claw" || key === "bomb") {
      const before = key === "bomb" ? cur.bombs : cur[key];
      const reported = Number(key === "bomb" ? msg.bombs : msg[key]);
      const max = key === "bomb" ? MAX_BOMB : MAX_UP;
      if (reported === before + 1 && before < max) {
        const price = priceAt(key, before);
        if (cur.score >= price) {
          next.score = cur.score - price;
          if (key === "bomb") next.bombs = before + 1;
          else next[key] = before + 1;
        }
      }
    }
    writeSeat(seat, next);
    touchPeer(msg.from);
    if (state.mode === "shop" && readSeat("a").ready && readSeat("b").ready) hostNext();
    else {
      sendSnap();
      if (state.mode === "shop") refreshShopWait();
    }
  }

  function showPay(msg) {
    if (!msg) return;
    const fresh = !msg.pid || !duo.seenPay[msg.pid];
    if (msg.pid) duo.seenPay[msg.pid] = 1;
    const dead = msg.dead || [];
    for (let i = 0; i < dead.length; i++) {
      const it = items.find((x) => x.id === dead[i]);
      if (!it) continue;
      const p = itemPos(it);
      it.alive = false;
      it.hooked = false;
      it.owner = "";
      it.claim = "";
      if (hook.item === it) {
        hook.item = null;
        if (hook.phase === "hold" || hook.phase === "bite") hook.phase = "swing";
        else if (hook.phase !== "swing") hook.phase = "retract";
      }
      if (remote.item === it) remote.item = null;
      if (!fresh) continue;
      const pop = (msg.pops || []).find((x) => x.id === it.id);
      if (!pop) continue;
      let x = p.x;
      let y = p.y;
      if (pop.fx != null && msg.by === mySeat()) {
        x = pop.fx * view.w;
        y = pop.fy * view.h;
      }
      spawnFloat(x, y, pop.text, pop.color || "#ffe7ad");
      const colors = it.kind === "diamond" ? COLORS.diamond
        : it.kind === "stone" ? COLORS.stone
        : it.kind === "tnt" ? COLORS.fire
        : COLORS.gold;
      burst(p.x, p.y, colors, 8, 90);
    }
    if (state.mode === "play" || state.mode === "confirm") {
      if (msg.a) writeSeat("a", msg.a);
      if (msg.b) writeSeat("b", msg.b);
    }
    if (fresh && msg.by === mySeat() && (msg.pops || []).length) {
      const kind = msg.pops[0].kind || "gold";
      if ((msg.pops || []).some((p) => p.kind === "tnt")) soundBoom();
      else soundScore(kind);
      popScore();
      rememberBest();
      if (msg.ding === mySeat()) soundBonus();
    }
    syncHud();
  }

  function applyRemoteHook(msg) {
    const h = Math.max(1, view.mine.h);
    duo.tgt = {
      angle: Number(msg.angle) || 0,
      length: (Number(msg.norm) || 0) * h,
      phase: msg.phase || "swing",
      dir: msg.dir < 0 ? -1 : 1,
      spin: Number(msg.spin) || 0,
      item: msg.item | 0,
    };
  }

  function updatePeer(dt) {
    const tgt = duo.tgt;
    if (!tgt) return;
    const k = Math.min(1, dt * 10);
    if (tgt.phase === "swing") {
      remote.dir = tgt.dir || 1;
      remote.angle += remote.dir * TUNING.swingSpeed * dt;
      if (remote.angle > 1.35) remote.angle = 1.35;
      if (remote.angle < -1.35) remote.angle = -1.35;
      remote.angle += (tgt.angle - remote.angle) * Math.min(1, dt * 8);
      remote.length = restLength();
    } else {
      const step = tgt.phase === "extend" ? extendSpeed() : -retractSpeed(remote.item);
      remote.length += step * dt;
      remote.length += ((tgt.length || restLength()) - remote.length) * k;
      remote.angle += ((tgt.angle || 0) - remote.angle) * k;
      if (remote.length < 24) remote.length = 24;
    }
    remote.phase = tgt.phase || "swing";
    remote.spin = tgt.spin || 0;
    remote.bite = tgt.phase === "bite" ? TUNING.bite * 0.45 : 0;
    if (tgt.item) {
      const it = items.find((x) => x.id === tgt.item && x.alive);
      if (it && it.owner !== mySeat() && it.claim !== "pending") {
        remote.item = it;
        it.hooked = true;
        if (!it.owner) it.owner = otherSeat();
      } else if (!it) remote.item = null;
    } else if (remote.phase === "swing" || remote.phase === "extend") remote.item = null;
  }

  function duoBomb() {
    if (state.mode !== "play" || state.ending || duo.paused) return;
    if (state.bombs <= 0) {
      if (state.time >= state.bombHintAt) {
        state.bombHintAt = state.time + 1.25;
        spawnFloat(view.w * 0.72, view.h - view.bottom - 8, "可在商店补充", "#f0dcc0");
      }
      return;
    }
    if (performance.now() < duo.bombAt) return;
    const pivot = seatPivot(mySeat());
    const alive = items.filter((it) => it.alive && !(it.hooked && it.owner && it.owner !== mySeat()));
    if (!alive.length) return;
    const rx = Math.sin(hook.angle);
    const ry = Math.cos(hook.angle);
    let best = alive[0];
    let bestD = Infinity;
    for (const it of alive) {
      const p = itemPos(it);
      const dx = p.x - pivot.x;
      const dy = p.y - pivot.y;
      const along = dx * rx + dy * ry;
      const cx = pivot.x + rx * Math.max(0, along);
      const cy = pivot.y + ry * Math.max(0, along);
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    const rad = TUNING.bombRadius + state.claw * 8;
    const victims = alive.filter((it) => it === best || canonDist(it, best.nx, best.ny) <= rad + it.r)
      .sort((a, b) => canonDist(a, best.nx, best.ny) - canonDist(b, best.nx, best.ny))
      .slice(0, TUNING.bombCount);
    duo.bombAt = performance.now() + 650;
    duo.bid += 1;
    const msg = { t: "boom", bid: duo.bid, nx: best.nx, ny: best.ny, ids: victims.map((it) => it.id) };
    state.aimFlash = 0.28;
    addShake(3);
    if (duo.role === "host") hostBoom(Object.assign({ from: duo.id }, msg));
    else netSend(msg);
    syncHud();
  }

  function duoRequestEnd() {
    if (state.mode !== "play" || state.ending || duo.paused) return;
    state.ending = true;
    syncHud();
    netSend({ t: "end" });
  }

  function duoAfterBuy(key) {
    if (duo.ready) duo.ready = false;
    duo.rev += 1;
    const s = readSeat(mySeat());
    netSend({
      t: "build",
      key: key,
      rev: duo.rev,
      ready: 0,
      score: s.score,
      pull: s.pull,
      luck: s.luck,
      claw: s.claw,
      bombs: s.bombs,
    });
    if (duo.role === "host") sendSnap();
    refreshShopWait();
  }

  function duoToggleReady() {
    if (state.mode !== "shop" || duo.paused) return;
    duo.ready = !duo.ready;
    duo.rev += 1;
    const s = readSeat(mySeat());
    netSend({
      t: "ready",
      rev: duo.rev,
      ready: duo.ready ? 1 : 0,
      score: s.score,
      pull: s.pull,
      luck: s.luck,
      claw: s.claw,
      bombs: s.bombs,
    });
    if (duo.role === "host") {
      if (duo.ready && duo.stats.ready) hostNext();
      else sendSnap();
    }
    refreshShopWait();
  }

  function maybeShopDuo(dt) {
    if (duo.role !== "host" || state.mode !== "play" || duo.paused) return;
    const pending = items.some((it) => it.alive);
    const home = (ph) => ph === "swing" || ph === "hold";
    const meHome = home(hook.phase);
    const peerHome = home(remote.phase) || !duo.tgt;
    if (!pending && meHome && peerHome && !state.ending && !duo.queue) {
      duo.queue = true;
      duo.queueT = 0.65;
    }
    if (duo.queue) duo.queueT -= dt;
    if (!meHome || !peerHome) return;
    if (state.ending || (duo.queue && duo.queueT <= 0)) hostOpenShop();
  }

  function duoTick(dt) {
    watchPeer();
    const phaseChanged = hook.phase !== duo.lastPhase;
    duo.acc += dt;
    if (duo.playing && !duo.paused && (phaseChanged || duo.acc >= 0.1)) {
      duo.acc = 0;
      sendHook();
    }
    duo.lastPhase = hook.phase;
    if (duo.role === "host" && duo.playing && !duo.paused) {
      duo.snapAcc += dt;
      if (duo.snapAcc >= 0.5) {
        duo.snapAcc = 0;
        sendSnap();
      }
    }
    if (duo.role !== "host" && !duo.playing) {
      duo.joinAcc += dt;
      if (duo.joinAcc >= 1) {
        duo.joinAcc = 0;
        netSend({ t: "join", role: "guest" });
      }
    }
    if (duo.role === "host" && !duo.playing) {
      duo.hiAcc += dt;
      if (duo.hiAcc >= 1) {
        duo.hiAcc = 0;
        netSend({ t: "hi", role: "host" });
      }
    }
    if (duo.pendingClaim && duo.role !== "host") {
      const it = items.find((x) => x.id === duo.pendingClaim.item);
      if (it && it.claim === "pending") {
        duo.claimAcc += dt;
        if (duo.claimAcc >= 0.25) {
          duo.claimAcc = 0;
          netSend(duo.pendingClaim);
        }
      } else duo.pendingClaim = null;
    }
    duo.saveAcc += dt;
    if (duo.saveAcc >= 2) {
      duo.saveAcc = 0;
      saveSession();
    }
  }

  function onNetMessage(msg) {
    if (!msg || msg.v !== 1 || !duo.active) return;
    if (msg.to && msg.to !== duo.id) return;
    if (msg.t === "full") {
      if (duo.role !== "host") {
        joinStatusEl.textContent = "这个房间已经有两个人了";
        live("房间已满");
      }
      return;
    }
    if (msg.t === "bye") {
      if (!duo.peerId || msg.from === duo.peerId) markPeerGone();
      return;
    }
    if (msg.t === "hi" && msg.role === "host" && duo.role === "host" && !duo.playing && !duo.met && !duo.reshuffle) {
      duo.reshuffle = true;
      duo.code = makeCode();
      showRoom();
      historyReplace(duo.code);
      connectNet();
      return;
    }
    if (msg.t === "hi" || msg.t === "join" || msg.t === "hb") {
      if (duo.role === "host" && (msg.t === "join" || msg.role === "guest")) hostAdmit(msg.from);
      else if (duo.role === "guest" && msg.role === "host") guestSeeHost(msg.from);
      else if (!duo.peerId || msg.from === duo.peerId) touchPeer(msg.from);
      if (msg.t === "hb") return;
      if (msg.t === "hi" && msg.role === "host") return;
      if (msg.t !== "join") return;
    }
    if (duo.peerId && msg.from !== duo.peerId && msg.from !== duo.id) return;
    touchPeer(msg.from);
    if (msg.t === "snap") applySnap(msg);
    else if (msg.t === "hook") applyRemoteHook(msg);
    else if (msg.t === "lock") applyLock(msg.item, msg.owner);
    else if (msg.t === "nope") applyNope(msg.item);
    else if (msg.t === "pay") showPay(msg);
    else if (msg.t === "claim" && duo.role === "host") hostClaim(msg);
    else if (msg.t === "landed" && duo.role === "host") hostLanded(msg);
    else if (msg.t === "boom" && duo.role === "host") hostBoom(msg);
    else if (msg.t === "end") {
      state.ending = true;
      syncHud();
    } else if ((msg.t === "build" || msg.t === "ready") && duo.role === "host") hostOnBuild(msg);
    else if (msg.t === "reset" && duo.role === "host") hostReset();
  }

  function hostAdmit(from) {
    if (duo.role !== "host" || !from || from === duo.id) return;
    if (duo.peerId && duo.peerId !== from && duo.peerOn) {
      netSend({ t: "full", to: from });
      return;
    }
    duo.peerId = from;
    duo.met = true;
    duo.peerOn = true;
    duo.peerSeen = performance.now();
    duo.paused = false;
    if (state.mode === "drop") clearDrop();
    if (!duo.playing) hostStart();
    else sendSnap();
    saveSession();
    refreshDuoChrome();
  }

  function restoreHost(data) {
    duo.active = true;
    duo.role = "host";
    duo.seat = "a";
    duo.code = data.code;
    duo.id = playerId();
    duo.peerId = data.peerId || "";
    duo.met = !!data.peerId;
    duo.playing = !!data.playing;
    duo.bonusDone = !!data.bonusDone;
    duo.paused = false;
    if (data.bonus) duo.lastBonus = data.bonus;
    state.level = data.level || 1;
    state.target = data.target || 500;
    if (data.a) writeSeat("a", cleanSeat(data.a, readSeat("a")));
    if (data.b) writeSeat("b", cleanSeat(data.b, readSeat("b")));
    if (data.items && data.items.length) {
      items = [];
      unpackItems(data.items);
    } else {
      duo.playing = false;
    }
    if (data.mode === "shop" && duo.playing) {
      state.mode = "shop";
      state.bonus = (data.bonus && data.bonus.a) || 0;
      renderShop();
      showOverlay("shop");
    } else if (duo.playing) {
      state.mode = "play";
      hideOverlay();
    } else showRoom();
    historyReplace(duo.code);
    connectNet();
    syncHud();
  }

  function resumeDuo(code) {
    duo.id = playerId();
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem("gminer-duo") || "null"); }
    catch (err) { saved = null; }
    if (saved && saved.v === 1 && saved.role === "host" && saved.code === code) {
      restoreHost(saved);
      return true;
    }
    startGuest(code);
    return true;
  }

  function drawOneRig(seat) {
    const pivot = seatPivot(seat);
    const h = seat === mySeat() ? hook : remote;
    const tone = seat === "b" ? "b" : "a";
    if (seat === mySeat()) drawAim(h, pivot);
    drawRope(h, pivot, tone);
    if (h.item && h.item.alive) {
      const pos = heldDrawPos(h.item, h, pivot);
      drawShadow(pos.x, pos.y, pos.r);
      drawItem(h.item, pos.x, pos.y, pos.r);
    }
    drawHook(h, pivot, tone);
  }

  function drawDuoRigs() {
    drawOneRig(otherSeat());
    drawOneRig(mySeat());
  }

  function drawDuoSide(seat) {
    const pivot = seatPivot(seat);
    const h = seat === mySeat() ? hook : remote;
    const flip = seat === "b";
    const mx = pivot.x + (flip ? 1 : -1) * 50 * view.sc;
    const my = view.deckSurface - 1;
    drawMiner(mx, my, {
      wheelX: pivot.x,
      wheelY: pivot.y,
      flip: flip,
      badge: seat === mySeat() ? "我" : (seat === "a" ? "甲" : "乙"),
      me: seat === mySeat(),
      j0: seat === "b" ? "#4e6e8c" : "#8d4e34",
      j1: seat === "b" ? "#243848" : "#5a2d1c",
    });
    drawWheel(pivot.x, pivot.y, h.spin, seat === "b" ? "b" : "a");
  }

  function drawDuoCast() {
    drawDuoSide("a");
    drawDuoSide("b");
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
      const rawRoom = roomQuery();
      const code = normCode(rawRoom);
      if (code.length === 4 && resumeDuo(code)) {
        requestAnimationFrame(frame);
        return;
      }
      newRun();
      if (rawRoom && code.length !== 4) {
        showDuoMenu();
        joinErr.hidden = false;
        joinErr.textContent = "房间码是 4 位";
      }
      requestAnimationFrame(frame);
    }
  }

  boot();
})();
