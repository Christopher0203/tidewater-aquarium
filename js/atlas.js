/* TIDEWATER v4.0.0 · 赛博图鉴
   Each fish gets its own photo-derived sprite plus a parameter set for a
   characteristic swim cycle and a distinct feeding/predation stroke.
   Photo textures are pre-processed; this file only animates. */
(function () {
  "use strict";

  const DATA = window.TIDEWATER_ATLAS || [];
  const W = 640, H = 320, SCALE = 0.86, TAU = Math.PI * 2;

  // freq: beats per second · amp: fraction of sprite height · k: waves along body
  const SWIM = {
    school:  { freq: 2.10, amp: 0.044, k: 1.62, bob: 2.8, tilt: 1.15, lane: 0, envPow: 1.3 },
    dart:    { freq: 2.45, amp: 0.058, k: 1.72, bob: 3.2, tilt: 1.55, lane: 0, envPow: 1.2 },
    cruise:  { freq: 1.25, amp: 0.040, k: 1.12, bob: 3.0, tilt: 1.0,  lane: 0, envPow: 1.32 },
    long:    { freq: 0.74, amp: 0.090, k: 2.45, bob: 4.0, tilt: 1.5,  lane: 8, envPow: 1.05 },
    sturgeon:{ freq: 0.82, amp: 0.052, k: 1.45, bob: 2.2, tilt: 0.55, lane: 14, envPow: 1.2, tailOnly: true },
    perch:   { freq: 0.56, amp: 0.017, k: 1.06, bob: 1.5, tilt: 1.1,  lane: 30, envPow: 1.8, hop: 13, hopPeriod: 3.7 },
    hill:    { freq: 0.82, amp: 0.021, k: 1.15, bob: 1.9, tilt: 1.7,  lane: 26, envPow: 1.75, hop: 6, hopPeriod: 4.6 },
    loach:   { freq: 1.00, amp: 0.056, k: 2.20, bob: 1.7, tilt: 0.9,  lane: 29, envPow: 1.05 },
    shrimp:  { freq: 1.32, amp: 0.014, k: 1.03, bob: 2.0, tilt: 1.6,  lane: 22, envPow: 1.4, shrimp: true },
    cave:    { freq: 0.73, amp: 0.040, k: 1.48, bob: 3.0, tilt: 1.0,  lane: 9,  envPow: 1.25 },
    arowana: { freq: 0.64, amp: 0.050, k: 1.15, bob: 3.6, tilt: 1.05, lane: -12, envPow: 1.15 },
    ambush:  { freq: 1.05, amp: 0.026, k: 1.10, bob: 1.4, tilt: 0.6,  lane: 0, envPow: 1.5 },
    catfish: { freq: 0.62, amp: 0.040, k: 1.02, bob: 2.8, tilt: 0.8,  lane: 6, envPow: 1.3 },
    armored: { freq: 0.56, amp: 0.036, k: 1.02, bob: 2.8, tilt: 0.8,  lane: 4, envPow: 1.3 }
  };

  // Seconds, gape (0..1), mouth style, prey offset from the mouth, and lunge.
  const FEED = {
    "mid-snap": {
      seconds: 1.9, gape: 0.62, mouth: "snap", vOffset: 0, lunge: 24, tilt: -1.5,
      note: "轻轻一抿，把漂在嘴前的小食截住。"
    },
    "surface-snap": {
      seconds: 1.85, gape: 0.55, mouth: "snap", vOffset: -42, lunge: 23, tilt: -7,
      note: "抬头一点，在水面啄一下，再落回原位。"
    },
    "ambush": {
      seconds: 2.25, gape: 0.95, mouth: "gape", vOffset: 0, lunge: 44, tilt: -2,
      note: "先静住，随后整身弹出，一口咬住猎物。"
    },
    "graze": {
      seconds: 2.3, gape: 0.36, mouth: "graze", vOffset: 37, lunge: 9, tilt: 11,
      note: "低头贴着石面啃一小口藻，再抬身回游。"
    },
    "bottom-suck": {
      seconds: 2.05, gape: 0.7, mouth: "suck", vOffset: 37, lunge: 14, tilt: 12,
      note: "身体一沉，用管状口把底砂上的小虫吸进去。"
    },
    "scavenge": {
      seconds: 2.0, gape: 0, mouth: "none", vOffset: 34, lunge: 9, tilt: 5,
      note: "步足先探过去，尾扇一弹，前足把食物抱到嘴边。"
    },
    "cave-taste": {
      seconds: 2.45, gape: 0.46, mouth: "snap", vOffset: 37, lunge: 9, tilt: 12,
      note: "在暗处慢慢落下，先用唇须试探，再轻轻一含。"
    },
    "surface-gulp": {
      seconds: 2.25, gape: 1.0, mouth: "gape", vOffset: -44, lunge: 22, tilt: -8,
      note: "头部抬出水面，整张嘴张开，一口吞下。"
    }
  };

  const TIER_LABEL = {
    "入门": "入门首选",
    "中阶": "中阶经典",
    "进阶": "进阶挑战",
    "国家一级": "国家一级 · 镇缸巨兽",
    "国家二级": "国家二级 · 溪流精灵",
    "CITES I": "CITES I · 巨物",
    "CITES II": "CITES II · 巨物"
  };

  const FILTERS = [
    { id: "all", label: "全部", test: function () { return true; } },
    { id: "入门", label: "入门首选", test: function (e) { return e.tier === "入门"; } },
    { id: "中阶", label: "中阶经典", test: function (e) { return e.tier === "中阶"; } },
    { id: "进阶", label: "进阶挑战", test: function (e) { return e.tier === "进阶"; } },
    { id: "国家一级", label: "国家一级", test: function (e) { return e.badge === "国家一级"; } },
    { id: "国家二级", label: "国家二级", test: function (e) { return e.badge === "国家二级"; } },
    { id: "CITES", label: "CITES", test: function (e) { return e.tier.indexOf("CITES") === 0; } }
  ];

  const $ = function (id) { return document.getElementById(id); };
  const grid = $("atlasGrid");
  const tabsEl = $("atlasTabs");
  const statusEl = $("atlasStatus");
  const searchEl = $("atlasSearch");
  const autoBtn = $("autoBtn");

  const state = { filter: "all", query: "", auto: false };
  const actors = [];
  const byEl = new Map();

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function smoothstep(a, b, x) {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function hexToRgba(hex, a) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return "rgba(140, 210, 190, " + a + ")";
    const v = parseInt(m[1], 16);
    return "rgba(" + ((v >> 16) & 255) + ", " + ((v >> 8) & 255) + ", " + (v & 255) + ", " + a + ")";
  }

  /* ---------- Card construction ---------- */

  function buildCard(e) {
    const card = document.createElement("article");
    card.className = "atlas-card";
    card.dataset.id = pad2(e.num);
    card.dataset.tier = e.tier;
    card.style.setProperty("--accent", e.accent);
    card.style.setProperty("--glow", hexToRgba(e.accent, 0.26));

    const tierLabel = TIER_LABEL[e.tier] || e.tier;
    let chips = '<span class="chip chip-tier">' + tierLabel + "</span>";
    if (e.badge) {
      const same = e.badge === e.tier;
      const bothCites = e.tier.indexOf("CITES") === 0 && e.badge.indexOf("CITES") === 0;
      if (!same && !bothCites) chips += '<span class="chip chip-badge">' + e.badge + "</span>";
    }
    const standin = e.credit.standin
      ? '<p class="standin-note">贴图参考：' + e.credit.standin + "</p>"
      : "";
    const author = (e.credit.author || "Wikimedia Commons 上传者");
    const feedNote = FEED[e.feed] ? FEED[e.feed].note : "";
    const sp = e.speed || { cruise: 0.6, burst: 6, basis: "" };

    card.innerHTML =
      '<div class="card-head"><span class="card-num">NO. ' + pad2(e.num) + "</span>" + chips + "</div>" +
      '<div class="card-stage">' +
        '<canvas width="' + W + '" height="' + H + '" role="img" aria-label="' + e.zh + "：" + e.swimLabel + "游泳与" + e.feedLabel + '捕食动素"></canvas>' +
        '<span class="state-pill">游姿 · ' + e.swimLabel + "</span>" +
      "</div>" +
      '<div class="card-body">' +
        '<h2 class="card-title">' + e.zh + "</h2>" +
        '<p class="latin">' + e.latin + "</p>" +
        '<p class="profile">' + e.profile + "</p>" +
        '<p class="facts"><span><b>成体</b> ' + e.size + '</span><span><b>水温</b> ' + e.temp + "</span></p>" +
        '<p class="speed-line" title="巡游 → 捕食冲刺，单位 BL/s（体长/秒）。依据：' + sp.basis + '"><span class="speed-key">游速</span> 巡游 <b>' + sp.cruise + '</b> · 捕食 <b>' + sp.burst + '</b> <span class="speed-unit">BL/s</span></p>' +
        standin +
        '<div class="motions">' +
          '<div class="motion-row"><span class="motion-key">游姿</span><strong>' + e.swimLabel + "</strong><small>" + e.swimNote + "</small></div>" +
          '<div class="motion-row"><span class="motion-key">捕食</span><strong>' + e.feedLabel + "</strong><small>食物：" + e.prey + "</small></div>" +
        "</div>" +
        '<p class="motion-note">' + feedNote + "</p>" +
        '<div class="motion-controls">' +
          '<button class="act-btn" type="button" data-act="swim" aria-pressed="true" aria-label="' + e.zh + '：播放游姿">游姿</button>' +
          '<button class="act-btn" type="button" data-act="feed" aria-pressed="false" aria-label="' + e.zh + '：演示捕食">捕食</button>' +
        "</div>" +
        '<p class="credit-line">图源：<a href="' + e.credit.page + '" target="_blank" rel="noopener">' + author + "</a> · " + e.credit.license + "</p>" +
      "</div>";

    const actor = {
      entry: e,
      card: card,
      canvas: card.querySelector("canvas"),
      ctx: card.querySelector("canvas").getContext("2d"),
      img: new Image(),
      ready: false,
      visible: true,
      state: "swim",
      feedStart: 0,
      struck: false,
      particles: [],
      ring: 0,
      flash: null,
      seed: (e.num * 0.6180339887) % 1,
      nextAuto: 0,
      pill: card.querySelector(".state-pill"),
      btnSwim: card.querySelector('[data-act="swim"]'),
      btnFeed: card.querySelector('[data-act="feed"]')
    };
    card.dataset.cruise = String(sp.cruise);
    card.dataset.burst = String(sp.burst);
    actor.img.decoding = "async";
    actor.img.onload = function () { actor.ready = true; loaded += 1; afterAssetLoad(); };
    actor.img.onerror = function () { actor.ready = false; loaded += 1; afterAssetLoad(); };
    actor.img.src = "assets/atlas/" + pad2(e.num) + ".png";

    actor.btnSwim.addEventListener("click", function () { returnToSwim(actor); });
    actor.btnFeed.addEventListener("click", function () { triggerFeed(actor); });
    actor.canvas.addEventListener("dblclick", function () { triggerFeed(actor); });

    byEl.set(card, actor);
    actors.push(actor);
    card.dataset.loaded = "0";
    grid.appendChild(card);
    return actor;
  }

  /* ---------- State helpers ---------- */

  function syncState(actor) {
    const feeding = actor.state === "feed";
    actor.card.classList.toggle("is-feeding", feeding);
    actor.card.dataset.state = actor.state;
    actor.pill.textContent = feeding ? "捕食 · " + actor.entry.feedLabel : "游姿 · " + actor.entry.swimLabel;
    actor.btnSwim.setAttribute("aria-pressed", feeding ? "false" : "true");
    actor.btnFeed.setAttribute("aria-pressed", feeding ? "true" : "false");
  }

  function triggerFeed(actor) {
    if (!actor.ready) return;
    actor.state = "feed";
    actor.feedStart = performance.now() / 1000;
    actor.struck = false;
    actor.particles = [];
    actor.ring = 0;
    syncState(actor);
  }

  function returnToSwim(actor) {
    actor.state = "swim";
    actor.feedStart = 0;
    actor.struck = false;
    actor.particles = [];
    actor.ring = 0;
    actor.nextAuto = performance.now() / 1000 + 4 + actor.seed * 5;
    syncState(actor);
  }

  /* ---------- Filtering and tabs ---------- */

  function tabCount(f) { return DATA.filter(f.test).length; }

  function buildTabs() {
    FILTERS.forEach(function (f) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "atlas-tab" + (f.id === "all" ? " is-active" : "");
      b.dataset.filter = f.id;
      b.setAttribute("aria-pressed", f.id === "all" ? "true" : "false");
      b.innerHTML = "<span>" + f.label + '</span><span class="tab-count">' + tabCount(f) + "</span>";
      b.addEventListener("click", function () {
        state.filter = f.id;
        tabsEl.querySelectorAll(".atlas-tab").forEach(function (x) {
          const on = x.dataset.filter === f.id;
          x.classList.toggle("is-active", on);
          x.setAttribute("aria-pressed", on ? "true" : "false");
        });
        applyFilter();
      });
      tabsEl.appendChild(b);
    });
  }

  function matches(e) {
    const f = FILTERS.filter(function (x) { return x.id === state.filter; })[0] || FILTERS[0];
    if (!f.test(e)) return false;
    const q = state.query.trim().toLowerCase();
    if (!q) return true;
    const hay = [e.zh, e.latin, e.slug, e.profile, e.swimLabel, e.feedLabel, e.prey, e.tier, e.badge].join(" ").toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  let totalReady = 0;
  function applyFilter() {
    let shown = 0;
    actors.forEach(function (a) {
      const ok = matches(a.entry);
      a.card.hidden = !ok;
      if (ok) shown += 1;
    });
    const q = state.query.trim();
    statusEl.textContent = q
      ? "搜索「" + q + "」：显示 " + shown + " / " + DATA.length + " 种"
      : "显示 " + shown + " / " + DATA.length + " 种 · 贴图已加载 " + totalReady + " / " + DATA.length;
  }

  let loaded = 0;
  function afterAssetLoad() {
    totalReady = actors.filter(function (a) { return a.ready; }).length;
    actors.forEach(function (a) { a.card.dataset.loaded = a.ready ? "1" : "0"; });
    applyFilter();
    if (loaded >= actors.length) {
      // Let the first frame render before exposing readiness for screenshots.
      window.setTimeout(function () {
        window.__atlasReady = true;
        document.documentElement.dataset.atlasReady = "1";
      }, 160);
    }
  }

  /* ---------- Drawing ---------- */

  function restMouth(actor) {
    const e = actor.entry, p = SWIM[e.swim];
    const mx = e.mouth[0] * W;
    const my = e.mouth[1] * H;
    return {
      x: W / 2 + (mx - W / 2) * SCALE,
      y: H / 2 + (my - H / 2) * SCALE + (p.lane || 0)
    };
  }

  function targetFor(actor) {
    const e = actor.entry, f = FEED[e.feed];
    const m = restMouth(actor);
    return { x: clamp(m.x + lungeFor(actor, f) + 3, 16, W - 18), y: clamp(m.y + f.vOffset, 18, H - 16) };
  }

  function speedBurstFactor(actor) {
    const sp = actor.entry.speed || { burst: 6 };
    return clamp(Math.sqrt(sp.burst / 8), 0.65, 1.55);
  }

  function lungeFor(actor, feed) {
    // Leave room for the mouth to stay inside the 640px stage: fast ambush
    // species (e.g. Zacco) would otherwise finish their boosted lunge off-canvas.
    const room = Math.max(8, W - 18 - restMouth(actor).x);
    return Math.min(feed.lunge * speedBurstFactor(actor), room);
  }

  function drawPrey(c, kind, x, y, alpha, t, entry) {
    if (alpha <= 0.01) return;
    c.save();
    c.globalAlpha = alpha;
    const g = c.createRadialGradient(x, y, 0, x, y, 30);
    g.addColorStop(0, "rgba(255, 228, 164, 0.3)");
    g.addColorStop(0.35, "rgba(255, 220, 150, 0.12)");
    g.addColorStop(1, "rgba(255, 220, 150, 0)");
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, 30, 0, TAU); c.fill();

    if (kind === "daphnia") {
      c.fillStyle = "rgba(238, 245, 209, 0.95)";
      c.beginPath(); c.ellipse(x, y, 6.3, 4.4, -0.2, 0, TAU); c.fill();
      c.fillStyle = "rgba(40, 32, 20, 0.8)";
      c.beginPath(); c.arc(x + 3.6, y - 0.8, 1.0, 0, TAU); c.fill();
      c.strokeStyle = "rgba(227, 238, 192, 0.7)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x - 4, y - 2); c.lineTo(x - 10, y - 7); c.stroke();
      c.beginPath(); c.moveTo(x - 4, y + 2); c.lineTo(x - 9, y + 5); c.stroke();
    } else if (kind === "insect") {
      c.fillStyle = "rgba(99, 70, 42, 0.94)";
      c.beginPath(); c.ellipse(x, y, 8, 3.2, -0.4, 0, TAU); c.fill();
      c.fillStyle = "rgba(209, 223, 199, 0.42)";
      c.beginPath(); c.ellipse(x - 1, y - 5, 7, 3, -0.8, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(x + 2, y - 4, 6, 2.5, 0.5, 0, TAU); c.fill();
      c.strokeStyle = "rgba(50, 35, 22, 0.8)"; c.lineWidth = 0.9;
      c.beginPath(); c.moveTo(x + 5, y - 1); c.lineTo(x + 12, y - 5); c.stroke();
      c.beginPath(); c.moveTo(x + 5, y + 1); c.lineTo(x + 12, y + 5); c.stroke();
    } else if (kind === "worm") {
      c.strokeStyle = "rgba(180, 80, 64, 0.94)"; c.lineWidth = 3.1; c.lineCap = "round";
      c.beginPath();
      for (let i = 0; i <= 12; i++) {
        const xx = x - 13 + i * 2.2;
        const yy = y + Math.sin(i * 1.1 + t * 4 + entry.num) * 4;
        if (i === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy);
      }
      c.stroke();
    } else if (kind === "shrimp") {
      c.fillStyle = "rgba(235, 154, 135, 0.94)";
      c.beginPath();
      c.moveTo(x - 10, y);
      c.quadraticCurveTo(x - 4, y + 8, x + 8, y + 1);
      c.quadraticCurveTo(x - 1, y - 3, x - 10, y);
      c.fill();
      c.strokeStyle = "rgba(244, 187, 165, 0.8)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x - 17, y - 4); c.stroke();
      c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x - 17, y + 3); c.stroke();
    } else if (kind === "fish") {
      c.fillStyle = "rgba(189, 211, 204, 0.93)";
      c.beginPath(); c.ellipse(x, y, 13, 5.2, 0.05, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x - 20, y - 6); c.lineTo(x - 20, y + 6); c.closePath(); c.fill();
      c.fillStyle = "rgba(35, 40, 38, 0.8)";
      c.beginPath(); c.arc(x + 7, y - 1, 1.2, 0, TAU); c.fill();
    } else {
      // algae / biofilm / detritus: a small swarm of green-brown flecks
      const dots = [[-8, 2, 3.2], [-1, -3, 4.2], [6, 2, 3.0], [1, 5, 2.4], [-4, -6, 1.8], [9, -4, 1.6]];
      for (let i = 0; i < dots.length; i++) {
        const p = dots[i];
        c.fillStyle = i % 2 ? "rgba(127, 166, 100, 0.79)" : "rgba(184, 161, 96, 0.62)";
        c.beginPath(); c.arc(x + p[0] + Math.sin(t * 1.4 + i) * 0.8, y + p[1], p[2], 0, TAU); c.fill();
      }
    }
    c.restore();
  }

  function drawMouth(c, actor, feed, open) {
    const e = actor.entry;
    const mx = e.mouth[0] * W;
    const my = e.mouth[1] * H;
    const a = Math.min(1, open * 2);
    const ang = (e.mouthAngle || 0) * Math.PI / 180;
    const gape = feed.gape;

    // Sizes are deliberately modest and anchored to the photographed lip.
    // They are lens-shaped in deep lip red rather than black circles so the
    // opening reads as a jaw, not a hole floating over the photo.
    const hw = (feed.mouth === "graze" ? 9 : feed.mouth === "suck" ? 11 : gape > 0.75 ? 22 : 14)
      * (0.58 + 0.62 * a * Math.max(0.45, gape));
    const hh = (feed.mouth === "graze" ? 3.2 : feed.mouth === "suck" ? 7.5 : gape > 0.75 ? 11 : 5.2)
      * (0.45 + 0.85 * a * Math.max(0.45, gape));

    c.save();
    c.translate(mx, my);
    c.rotate(ang);

    // A soft crease at the jaw hinge, behind the lips.
    if (gape > 0.6) {
      c.strokeStyle = "rgba(31, 20, 15, " + (0.24 * a) + ")";
      c.lineWidth = 1.7;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-hw * 2.0, -hh * 0.2);
      c.quadraticCurveTo(-hw * 1.0, -hh * 0.9, -hw * 0.2, -hh * 0.55);
      c.stroke();
    }

    const grad = c.createLinearGradient(0, -hh, 0, hh);
    grad.addColorStop(0, "rgba(45, 14, 12, " + (0.89 * a) + ")");
    grad.addColorStop(0.5, "rgba(92, 34, 26, " + (0.94 * a) + ")");
    grad.addColorStop(1, "rgba(142, 63, 46, " + (0.78 * a) + ")");
    c.fillStyle = grad;

    if (feed.mouth === "suck") {
      // A fleshy puckered ring instead of a flat dot.
      c.beginPath(); c.ellipse(hw * 0.05, 0, hw * 0.83, hh, 0, 0, TAU); c.fill();
      c.lineWidth = 2.2 * a + 0.4;
      c.strokeStyle = "rgba(238, 194, 151, " + (0.52 * a) + ")";
      c.stroke();
      c.beginPath(); c.ellipse(-hw * 0.05, hh * 0.08, hw * 0.5, hh * 0.52, 0, 0, TAU);
      c.fillStyle = "rgba(170, 83, 60, " + (0.62 * a) + ")";
      c.fill();
    } else {
      // Upper and lower lips meet at the photographed mouth corner.
      c.beginPath();
      c.moveTo(-hw, -hh * 0.22);
      c.quadraticCurveTo(-hw * 0.48, -hh * 0.96, hw * 0.34, -hh * 0.08);
      c.quadraticCurveTo(hw * 0.1, hh * 0.84, -hw, hh * 0.2);
      c.quadraticCurveTo(-hw * 0.5, -hh * 0.02, -hw, -hh * 0.22);
      c.closePath();
      c.fill();
      c.lineWidth = 1.15;
      c.strokeStyle = "rgba(250, 222, 178, " + (0.5 * a) + ")";
      c.beginPath();
      c.moveTo(-hw, -hh * 0.22);
      c.quadraticCurveTo(-hw * 0.48, -hh * 0.96, hw * 0.34, -hh * 0.08);
      c.stroke();
      c.lineWidth = 1;
      c.strokeStyle = "rgba(252, 224, 184, " + (0.24 * a) + ")";
      c.beginPath();
      c.moveTo(hw * 0.28, -hh * 0.04);
      c.quadraticCurveTo(hw * 0.1, hh * 0.8, -hw * 0.9, hh * 0.18);
      c.stroke();
    }

    // A wet glint on the upper lip — the thing a black hole never had.
    c.strokeStyle = "rgba(255, 246, 224, " + (0.55 * a) + ")";
    c.lineWidth = 1.05;
    c.beginPath();
    c.moveTo(-hw * 0.58, -hh * 0.55);
    c.quadraticCurveTo(-hw * 0.3, -hh * 0.79, -hw * 0.02, -hh * 0.48);
    c.stroke();
    c.restore();
  }

  let lastFrame = 0;

  function drawActor(actor, t, dt) {
    const e = actor.entry, s = SWIM[e.swim], f = FEED[e.feed];
    const speed = e.speed || { cruise: 0.6, burst: 6 };
    const cruiseK = clamp(speed.cruise / 0.6, 0.15, 2.5);
    const b = e.box;
    const bx = b[0] * W, by = b[1] * H, bw = b[2] * W, bh = b[3] * H;
    const c = actor.ctx;
    c.clearRect(0, 0, W, H);

    let offX = 0, offY = 0, tilt = 0, mouthOpen = 0, feedT = 0, struckNow = false;
    const feeding = actor.state === "feed";
    if (feeding) {
      feedT = clamp((t - actor.feedStart) / f.seconds, 0, 1);
      const lungeOut = smoothstep(0.20, 0.38, feedT);
      const recover = smoothstep(0.66, 1.0, feedT);
      const lunge = lungeFor(actor, f);
      offX = feedT < 0.20 ? -5 * smoothstep(0, 0.20, feedT) : lunge * lungeOut * (1 - recover) - 5 * (1 - smoothstep(0, 0.20, feedT));
      offY = f.vOffset * 0.24 * lungeOut * (1 - recover);
      tilt = f.tilt * smoothstep(0.14, 0.32, feedT) * (1 - smoothstep(0.66, 0.9, feedT));
      mouthOpen = smoothstep(0.29, 0.39, feedT) * (1 - smoothstep(0.57, 0.69, feedT));
      struckNow = !actor.struck && feedT >= 0.49;
    } else {
      const bob = Math.sin(t * TAU * s.freq + actor.seed * 7) * s.bob;
      offY = s.lane + bob;
      const swayRate = 0.24 * (0.5 + 0.9 * cruiseK);
      const swayAmp = 4.2 * (0.6 + 1.0 * cruiseK);
      offX = Math.sin(t * swayRate + actor.seed * 5.3) * swayAmp;
      tilt = Math.sin(t * 0.52 + actor.seed * 4) * s.tilt;
      if (s.hop) {
        const hp = ((t / (s.hopPeriod || 4) + actor.seed) % 1 + 1) % 1;
        if (hp < 0.16) offY -= Math.sin((hp / 0.16) * Math.PI) * s.hop;
      }
    }

    if (struckNow) {
      actor.struck = true;
      const target = targetFor(actor);
      actor.ring = 1;
      actor.flash = { x: target.x, y: target.y, t0: t };
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * TAU;
        const v = 14 + Math.random() * 36;
        actor.particles.push({
          x: target.x, y: target.y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 8,
          r: 1.2 + Math.random() * 2.2,
          life: 0.45 + Math.random() * 0.5,
          age: 0
        });
      }
    }

    // Bottom shadow for shelf-dwellers.
    if (s.lane > 10) {
      c.fillStyle = "rgba(188, 208, 175, 0.07)";
      c.beginPath(); c.ellipse(W * 0.51, H - 20, W * 0.36, 21, 0, 0, TAU); c.fill();
    }

    c.save();
    c.translate(W / 2 + offX, H / 2 + offY);
    c.rotate(tilt * Math.PI / 180);
    c.scale(SCALE, SCALE);
    c.translate(-W / 2, -H / 2);

    const phase = t * TAU * s.freq + actor.seed * TAU;
    let amp = s.amp * (feeding ? 1.05 : 1);
    if (s.shrimp) {
      // occasional tail-flick pulse
      const flick = Math.max(0, Math.sin(t * 1.5 + actor.seed * 4));
      amp *= 0.7 + Math.pow(flick, 12) * 3.3;
    }
    const N = 30;
    const step = bw / N;
    const envPow = s.tailOnly ? 3.4 : (s.envPow || 1.25);
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N;
      const env = Math.pow(1 - u, envPow);
      const wave = Math.sin(phase + u * s.k * TAU) * env * amp * bh;
      const sx = bx + i * step;
      const sw = step + 1.4;
      c.drawImage(actor.img, sx, by, Math.min(sw, W - sx), bh, sx, by + wave, sw, bh);
    }

    if (mouthOpen > 0.01 && f.mouth !== "none") drawMouth(c, actor, f, mouthOpen);
    c.restore();

    // Particles & capture ring live in screen space.
    if (actor.ring > 0) {
      const age = t - (actor.flash ? actor.flash.t0 : t);
      if (age < 0.55) {
        c.save();
        c.globalAlpha = Math.max(0, 1 - age / 0.55) * 0.42;
        c.strokeStyle = "rgba(248, 226, 172, 1)";
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(actor.flash.x, actor.flash.y, 8 + age * 135, 0, TAU);
        c.stroke();
        c.restore();
      } else actor.ring = 0;
    }
    if (actor.particles.length) {
      let alive = 0;
      for (const p of actor.particles) {
        p.age += dt;
        if (p.age > p.life) continue;
        alive += 1;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 15 * dt;
        const a = 1 - p.age / p.life;
        c.beginPath();
        c.strokeStyle = "rgba(242, 229, 188, " + (a * 0.7) + ")";
        c.lineWidth = 1.2;
        c.arc(p.x, p.y, p.r, 0, TAU); c.stroke();
      }
      actor.particles = actor.particles.filter(function (p) { return p.age <= p.life; });
      if (!alive) actor.particles = [];
    }

    // Prey appears in front; it vanishes at the strike instant.
    if (feeding && feedT < 0.505) {
      const target = targetFor(actor);
      const appear = smoothstep(0, 0.16, feedT);
      const fade = 1 - smoothstep(0.455, 0.505, feedT);
      drawPrey(c, e.preyKind, target.x + Math.sin(t * 7 + actor.seed * 9) * 1.8,
        target.y + Math.cos(t * 5.3 + actor.seed * 7) * 1.5, appear * fade, t, e);
    }
  }

  /* ---------- Main loop ---------- */

  function frame(now) {
    const t = now / 1000;
    const dt = lastFrame ? Math.min(0.1, Math.max(0, t - lastFrame)) : 0;
    lastFrame = t;
    for (const actor of actors) {
      if (actor.card.hidden || !actor.visible || !actor.ready) continue;
      if (actor.state === "feed" && t - actor.feedStart >= FEED[actor.entry.feed].seconds) {
        returnToSwim(actor);
      }
      if (state.auto && actor.state === "swim" && t >= actor.nextAuto) {
        triggerFeed(actor);
        actor.nextAuto = t + 5 + actor.seed * 5;
      }
      drawActor(actor, t, dt);
    }
    window.requestAnimationFrame(frame);
  }

  /* ---------- Wiring ---------- */

  DATA.forEach(function (e, i) { const a = buildCard(e); a.nextAuto = 3 + i * 0.2 + a.seed * 4; });
  actors.forEach(syncState);
  buildTabs();
  applyFilter();

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        const actor = byEl.get(en.target);
        if (actor) actor.visible = en.isIntersecting;
      });
    }, { rootMargin: "120px 0px" });
    actors.forEach(function (a) { io.observe(a.card); });
  } else {
    actors.forEach(function (a) { a.visible = true; });
  }

  searchEl.addEventListener("input", function () {
    state.query = searchEl.value || "";
    applyFilter();
  });

  autoBtn.addEventListener("click", function () {
    state.auto = !state.auto;
    autoBtn.setAttribute("aria-pressed", state.auto ? "true" : "false");
    autoBtn.lastChild.nodeValue = state.auto ? "自动演示 · 开" : "自动演示";
    if (state.auto) {
      const t = performance.now() / 1000;
      actors.forEach(function (a) { if (a.visible) a.nextAuto = t + 0.8 + a.seed * 3; });
    }
  });

  // The credits list is generated from the same per-entry metadata used by cards.
  const creditList = $("creditList");
  if (creditList) {
    actors.forEach(function (a) {
      const e = a.entry, cr = e.credit, li = document.createElement("li");
      const author = cr.author || "Wikimedia Commons 上传者";
      const title = cr.title || ("观察 " + e.num);
      li.innerHTML =
        '<span class="credit-num">NO. ' + pad2(e.num) + " · " + e.zh + "</span>" +
        "<span>" + e.latin + " — " + title + " · " + author + " · " + cr.license +
        ' · <a href="' + cr.page + '" target="_blank" rel="noopener">原始来源</a>' +
        (cr.standin ? " · <small>参考：" + cr.standin + "</small>" : "") + "</span>";
      creditList.appendChild(li);
    });
  }

  // Autoplay is not forced; this exposes helpers for tests and the demo.
  window.__atlas = {
    entries: DATA, actors: actors, state: state,
    triggerFeed: triggerFeed, returnToSwim: returnToSwim, applyFilter: applyFilter
  };
  window.requestAnimationFrame(function (now) { lastFrame = now / 1000; frame(now); });
})();
