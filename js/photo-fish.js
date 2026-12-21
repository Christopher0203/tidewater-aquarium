/* TIDEWATER v7.0.0 — photo-textured fish for the main tank.
   All 36 atlas species can enter the tank through the economy. Sprites load on
   demand (and can be warmed with ensureAll). AI and feeding stay in aquarium.js;
   each fish brings its own growth value, which gently scales the photo sprite. */
(function () {
  "use strict";

  const T = window.Tidewater = window.Tidewater || {};
  const DATA = window.TIDEWATER_ATLAS || [];
  const BY_NUM = new Map(DATA.map(function (e) { return [e.num, e]; }));
  const FEED_STYLE = {
    "mid-snap": { gape: 0.62, mouth: "snap" },
    "surface-snap": { gape: 0.55, mouth: "snap" },
    "ambush": { gape: 0.95, mouth: "gape" },
    "graze": { gape: 0.36, mouth: "graze" },
    "bottom-suck": { gape: 0.7, mouth: "suck" },
    "scavenge": { gape: 0, mouth: "none" },
    "cave-taste": { gape: 0.46, mouth: "snap" },
    "surface-gulp": { gape: 1.0, mouth: "gape" }
  };
  const banks = {};
  let loaded = 0;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function ensure(num) {
    if (banks[num]) return banks[num];
    const entry = BY_NUM.get(num);
    if (!entry) return null;
    const bank = { entry: entry, img: new Image(), ready: false };
    bank.img.decoding = "async";
    bank.img.onload = function () { bank.ready = true; loaded++; };
    bank.img.src = "assets/atlas/" + (num < 10 ? "0" + num : num) + ".png";
    banks[num] = bank;
    return bank;
  }

  function ensureAll() {
    DATA.forEach(function (e) { ensure(e.num); });
  }

  // Same lip language as the atlas: a small, lip-coloured opening anchored at
  // the species' photographed mouth point — never a black ellipse.
  function drawMouth(c, e, feed, open) {
    if (!feed || open <= 0.01) return;
    const mx = e.mouth[0] * 640;
    const my = e.mouth[1] * 320;
    const a = Math.min(1, open * 2);
    const ang = (e.mouthAngle || 0) * Math.PI / 180;
    const gape = feed.gape;
    const hw = (feed.mouth === "graze" ? 9 : feed.mouth === "suck" ? 11 : gape > 0.75 ? 22 : 14) *
      (0.58 + 0.62 * a * Math.max(0.45, gape));
    const hh = (feed.mouth === "graze" ? 3.2 : feed.mouth === "suck" ? 7.5 : gape > 0.75 ? 11 : 5.2) *
      (0.45 + 0.85 * a * Math.max(0.45, gape));

    c.save();
    c.translate(mx, my);
    c.rotate(ang);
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
      c.beginPath(); c.ellipse(hw * 0.05, 0, hw * 0.83, hh, 0, 0, Math.PI * 2); c.fill();
      c.lineWidth = 2.2 * a + 0.4;
      c.strokeStyle = "rgba(238, 194, 151, " + (0.52 * a) + ")";
      c.stroke();
      c.beginPath(); c.ellipse(-hw * 0.05, hh * 0.08, hw * 0.5, hh * 0.52, 0, 0, Math.PI * 2);
      c.fillStyle = "rgba(170, 83, 60, " + (0.62 * a) + ")";
      c.fill();
    } else {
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
    c.strokeStyle = "rgba(255, 246, 224, " + (0.55 * a) + ")";
    c.lineWidth = 1.05;
    c.beginPath();
    c.moveTo(-hw * 0.58, -hh * 0.55);
    c.quadraticCurveTo(-hw * 0.3, -hh * 0.79, -hw * 0.02, -hh * 0.48);
    c.stroke();
    c.restore();
  }

  function draw(ctx, fish, time) {
    const bank = ensure(fish.num);
    if (!bank || !bank.ready) return false;
    const e = bank.entry;
    const b = e.box;
    const bx = b[0] * 640, by = b[1] * 320, bw = b[2] * 640, bh = b[3] * 320;
    const cx0 = bx + bw / 2;
    const cy0 = by + bh / 2;
    const growth = fish.growth == null ? 100 : clamp(fish.growth, 0, 100);
    const targetLen = fish.len * 1.06 * (0.82 + 0.30 * growth / 100);
    const s = targetLen / bw;
    const lenUnits = fish.metrics && fish.metrics.lengthUnits ? fish.metrics.lengthUnits : 1;

    ctx.save();
    ctx.translate(fish.x, fish.y);
    ctx.rotate(fish.angle);
    if (Math.cos(fish.angle) < 0) ctx.scale(1, -1);
    if (fish.alpha != null) ctx.globalAlpha *= fish.alpha;
    ctx.scale(s, s);
    ctx.translate(-cx0, -cy0);

    const phase = fish.wavePhase || 0;
    const bend = fish.bend || 0;
    const amp = 0.035 + 0.08 * clamp(fish.tailVigor || 0.6, 0, 1.4) + (fish.strikeT > 0 ? 0.045 : 0);
    const N = 28;
    const sw = bw / N;
    const overlap = Math.max(0.8, sw * 0.1);
    for (let i = 0; i < N; i++) {
      const sx = bx + i * sw - overlap * 0.5;
      const xmid = bx + (i + 0.5) * sw;
      const sn = clamp((bx + bw - xmid) / bw, 0, 1);
      const shift = (bend * Math.pow(sn, 1.55) +
        amp * Math.pow(sn, 1.72) * Math.sin(phase - sn * 4.6 + 0.4)) * (bw / lenUnits);
      ctx.drawImage(
        bank.img,
        sx, by, sw + overlap, bh,
        sx, by + shift, sw + overlap, bh
      );
    }

    if (fish.strikeT > 0 && fish.strikeDur) {
      const progress = 1 - clamp(fish.strikeT / fish.strikeDur, 0, 1);
      const open = Math.sin(progress * Math.PI);
      const feed = FEED_STYLE[e.feed] || FEED_STYLE["mid-snap"];
      drawMouth(ctx, e, feed, open);
    }
    ctx.restore();
    return true;
  }

  T.PhotoFish = {
    draw: draw,
    ensure: ensure,
    ensureAll: ensureAll,
    ready: function () { return loaded >= DATA.length; },
    loaded: function () { return loaded; },
    total: DATA.length,
    banks: banks
  };
})();
