/* TIDEWATER — the living tank.
   A self-contained Canvas 2D scene: static reef painted once, live caustics, swaying
   plants, fish with light boid behaviour, feeding, currents, bubbles and day/night grading. */
(function () {
  "use strict";

  const TAU = Math.PI * 2;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function smoothClosedPath(c, pts) {
    const n = pts.length;
    if (!n) return;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const p3 = pts[(i + 2) % n];
      c.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6,
        p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6,
        p2[1] - (p3[1] - p1[1]) / 6,
        p2[0],
        p2[1]
      );
    }
    c.closePath();
  }

  function blobPoints(cx, cy, rx, ry, rng, count) {
    const pts = [];
    const n = count || 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const j = 0.84 + rng() * 0.28;
      pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]);
    }
    return pts;
  }

  function computeNightTarget(mode, date) {
    if (mode === "day") return 0;
    if (mode === "night") return 1;
    const h = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
    if (h < 5.2) return 1;
    if (h < 7.4) return 1 - smoothstep(5.2, 7.4, h);
    if (h < 17.6) return 0;
    if (h < 20.6) return smoothstep(17.6, 20.6, h);
    return 1;
  }

  /* ------------------------------------------------------------------ */
  /* Static reef painting                                               */
  /* ------------------------------------------------------------------ */

  function paintRock(c, pts, style, rng) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      if (p[0] < minX) minX = p[0];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
    }
    const w = maxX - minX;
    const h = maxY - minY;

    c.save();
    smoothClosedPath(c, pts);
    c.clip();
    const g = c.createLinearGradient(minX + w * 0.3, minY, minX + w * 0.6, maxY);
    g.addColorStop(0, style.top);
    g.addColorStop(0.36, style.mid);
    g.addColorStop(1, style.bottom);
    c.fillStyle = g;
    c.fillRect(minX - 8, minY - 8, w + 16, h + 16);

    const lit = c.createRadialGradient(minX + w * 0.35, minY + h * 0.12, 1, minX + w * 0.35, minY + h * 0.12, w * 0.72);
    lit.addColorStop(0, style.light || "rgba(210, 222, 184, 0.22)");
    lit.addColorStop(0.55, "rgba(210, 222, 184, 0.045)");
    lit.addColorStop(1, "rgba(210, 222, 184, 0)");
    c.fillStyle = lit;
    c.fillRect(minX, minY, w, h);

    // Broad mineral facets
    for (let i = 0; i < 13; i++) {
      const x = lerp(minX, maxX, rng());
      const y = lerp(minY, maxY, rng());
      const rx = Math.max(8, w * (0.07 + rng() * 0.13));
      const ry = Math.max(6, h * (0.035 + rng() * 0.085));
      c.beginPath();
      c.ellipse(x, y, rx, ry, rng() * TAU, 0, TAU);
      c.fillStyle = rng() < 0.46 ? "rgba(3, 16, 22, 0.2)" : "rgba(208, 224, 190, 0.075)";
      c.fill();
    }

    // Cracks and their warm tinted lips
    const crackCount = Math.max(3, Math.round(w / 88));
    for (let i = 0; i < crackCount; i++) {
      const sx = lerp(minX + w * 0.12, maxX - w * 0.1, rng());
      const sy = lerp(minY + h * 0.06, minY + h * 0.45, rng());
      const len = Math.max(25, h * (0.16 + rng() * 0.25));
      const seg = 7;
      const ptsLine = [];
      let cx = sx;
      for (let k = 0; k <= seg; k++) {
        ptsLine.push([cx, sy + (k / seg) * len]);
        cx += (rng() - 0.52) * Math.max(7, w * 0.035);
      }
      c.beginPath();
      c.moveTo(ptsLine[0][0], ptsLine[0][1]);
      for (let k = 1; k < ptsLine.length; k++) c.lineTo(ptsLine[k][0], ptsLine[k][1]);
      c.strokeStyle = "rgba(1, 10, 15, 0.43)";
      c.lineWidth = Math.max(1, w * 0.005 + rng() * 0.9);
      c.lineCap = "round";
      c.lineJoin = "round";
      c.stroke();
      c.save();
      c.translate(0.9, 0.5);
      c.beginPath();
      c.moveTo(ptsLine[0][0], ptsLine[0][1]);
      for (let k = 1; k < ptsLine.length; k++) c.lineTo(ptsLine[k][0], ptsLine[k][1]);
      c.strokeStyle = "rgba(225, 236, 208, 0.11)";
      c.lineWidth = 0.8;
      c.stroke();
      c.restore();
    }

    // Coralline algae blooms
    const blooms = Math.max(4, Math.round(w / 72));
    for (let i = 0; i < blooms; i++) {
      const bx = lerp(minX + w * 0.13, maxX - w * 0.1, rng());
      const by = lerp(minY + h * 0.08, minY + h * 0.68, rng());
      const pink = rng() < 0.62;
      const dots = 7 + Math.floor(rng() * 10);
      for (let k = 0; k < dots; k++) {
        const a = rng() * TAU;
        const rr = Math.pow(rng(), 0.7) * Math.max(8, w * 0.04);
        c.beginPath();
        c.arc(bx + Math.cos(a) * rr, by + Math.sin(a) * rr * 0.6, 0.7 + rng() * Math.max(1.2, w * 0.014), 0, TAU);
        c.fillStyle = pink
          ? "rgba(151, 98, 117, " + (0.17 + rng() * 0.22) + ")"
          : "rgba(163, 126, 92, " + (0.14 + rng() * 0.16) + ")";
        c.fill();
      }
    }

    // Fine grain
    const grains = Math.min(150, Math.round((w * h) / 420));
    for (let i = 0; i < grains; i++) {
      const x = lerp(minX, maxX, rng());
      const y = lerp(minY, maxY, rng());
      const s = 0.45 + rng() * 1.3;
      c.beginPath();
      c.ellipse(x, y, s, s * 0.5, rng() * 3, 0, TAU);
      c.fillStyle = rng() < 0.55 ? "rgba(2, 13, 19, 0.26)" : "rgba(234, 239, 208, 0.14)";
      c.fill();
    }

    // Ground the rock with a deep, soft base shadow
    const shade = c.createLinearGradient(0, maxY - h * 0.32, 0, maxY + 2);
    shade.addColorStop(0, "rgba(0, 9, 14, 0)");
    shade.addColorStop(1, "rgba(0, 8, 13, 0.34)");
    c.fillStyle = shade;
    c.fillRect(minX, maxY - h * 0.38, w, h * 0.44);
    c.restore();

    c.save();
    smoothClosedPath(c, pts);
    c.strokeStyle = "rgba(211, 232, 205, 0.14)";
    c.lineWidth = 1.15;
    c.stroke();
    c.restore();
  }

  function paintBrainCoral(c, cx, baseY, r, rng, palette) {
    c.save();
    c.fillStyle = "rgba(1, 15, 20, 0.28)";
    c.beginPath();
    c.ellipse(cx + 1, baseY + 1.5, r * 1.14, r * 0.23, 0, 0, TAU);
    c.fill();

    const pts = [[cx - r * 1.14, baseY + 1]];
    const n = 10;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / n) * Math.PI;
      const j = 0.92 + rng() * 0.15;
      pts.push([cx + Math.cos(a) * r * 1.08 * j, baseY + Math.sin(a) * r * 0.92 * j]);
    }
    pts.push([cx + r * 1.14, baseY + 1]);
    smoothClosedPath(c, pts);
    const g = c.createLinearGradient(0, baseY - r, 0, baseY);
    g.addColorStop(0, palette.light);
    g.addColorStop(0.45, palette.mid);
    g.addColorStop(1, palette.dark);
    c.fillStyle = g;
    c.fill();
    c.save();
    smoothClosedPath(c, pts);
    c.clip();

    const hi = c.createRadialGradient(cx - r * 0.3, baseY - r * 0.62, 0, cx - r * 0.3, baseY - r * 0.62, r * 1.15);
    hi.addColorStop(0, "rgba(255, 227, 206, 0.34)");
    hi.addColorStop(1, "rgba(255, 227, 206, 0)");
    c.fillStyle = hi;
    c.fillRect(cx - r * 1.3, baseY - r * 1.05, r * 2.6, r * 1.2);

    // Winding ridges — the "brain" surface
    for (let k = 0; k < 8; k++) {
      const yy = baseY - r * (0.13 + k * 0.103);
      for (let pass = 0; pass < 2; pass++) {
        c.beginPath();
        for (let xx = -1.2; xx <= 1.2; xx += 0.08) {
          const px = cx + xx * r;
          const py = yy + Math.sin(xx * 4.3 + k * 1.8) * r * 0.043 + Math.sin(xx * 9.4 - k * 0.7) * r * 0.018;
          if (xx <= -1.2) c.moveTo(px, py + (pass ? -r * 0.026 : 0));
          else c.lineTo(px, py + (pass ? -r * 0.026 : 0));
        }
        c.strokeStyle = pass ? "rgba(255, 227, 210, 0.14)" : "rgba(59, 28, 38, 0.27)";
        c.lineWidth = Math.max(0.75, r * 0.044);
        c.lineCap = "round";
        c.stroke();
      }
    }
    for (let i = 0; i < 42; i++) {
      const px = cx + (rng() * 2 - 1) * r;
      const py = baseY - r * rng() * 0.9;
      c.beginPath();
      c.arc(px, py, Math.max(0.45, rng() * r * 0.034), 0, TAU);
      c.fillStyle = rng() < 0.5 ? "rgba(255, 225, 205, 0.17)" : "rgba(51, 22, 31, 0.22)";
      c.fill();
    }
    const sh = c.createLinearGradient(0, baseY - r * 0.42, 0, baseY + 2);
    sh.addColorStop(0, "rgba(0, 8, 13, 0)");
    sh.addColorStop(1, "rgba(0, 8, 13, 0.36)");
    c.fillStyle = sh;
    c.fillRect(cx - r * 1.25, baseY - r * 0.5, r * 2.5, r * 0.62);
    c.restore();

    smoothClosedPath(c, pts);
    c.strokeStyle = "rgba(255, 224, 203, 0.16)";
    c.lineWidth = 1;
    c.stroke();
    c.restore();
  }

  function paintTubeSponge(c, x, baseY, h, w, lean, colors, rng) {
    const xL = x - w * 0.5;
    const xR = x + w * 0.5;
    const xt = x + lean;
    const wTop = w * 0.82;

    c.save();
    c.fillStyle = "rgba(1, 12, 18, 0.22)";
    c.beginPath();
    c.ellipse(x, baseY + 2, w * 0.8, w * 0.24, 0, 0, TAU);
    c.fill();

    const g = c.createLinearGradient(x - w * 0.5, 0, x + w * 0.5, 0);
    g.addColorStop(0, colors.light);
    g.addColorStop(0.44, colors.mid);
    g.addColorStop(1, colors.dark);
    c.beginPath();
    c.moveTo(xL, baseY);
    c.bezierCurveTo(xL - w * 0.08, baseY - h * 0.45, xt - wTop * 0.72, baseY - h * 0.78, xt - wTop * 0.5, baseY - h);
    c.lineTo(xt + wTop * 0.5, baseY - h);
    c.bezierCurveTo(xt + wTop * 0.72, baseY - h * 0.78, xR + w * 0.08, baseY - h * 0.45, xR, baseY);
    c.closePath();
    c.fillStyle = g;
    c.fill();

    c.save();
    c.clip();
    for (let i = 0; i < 6; i++) {
      const off = (rng() * 2 - 1) * w * 0.34;
      c.beginPath();
      c.moveTo(x + off, baseY);
      c.quadraticCurveTo(x + off + lean * 0.55, baseY - h * 0.55, xt + off * 0.72, baseY - h);
      c.strokeStyle = i % 2 ? "rgba(255, 230, 196, 0.12)" : "rgba(40, 17, 15, 0.16)";
      c.lineWidth = 0.8 + rng() * 0.8;
      c.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const yy = baseY - h * (0.08 + rng() * 0.85);
      const xx = x + (rng() * 2 - 1) * w * 0.32 + lean * (baseY - yy) / h;
      c.beginPath();
      c.arc(xx, yy, 0.5 + rng() * 1.2, 0, TAU);
      c.fillStyle = "rgba(39, 16, 13, 0.21)";
      c.fill();
    }
    c.restore();

    // Open rim
    c.beginPath();
    c.ellipse(xt, baseY - h, wTop * 0.5, wTop * 0.24, 0, 0, TAU);
    c.fillStyle = colors.light;
    c.fill();
    c.strokeStyle = "rgba(255, 235, 204, 0.3)";
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    c.ellipse(xt, baseY - h + 0.5, wTop * 0.34, wTop * 0.15, 0, 0, TAU);
    c.fillStyle = "rgba(12, 11, 17, 0.82)";
    c.fill();
    c.restore();
  }

  function paintStarfish(c, cx, cy, r, rng) {
    c.save();
    c.translate(cx, cy);
    c.rotate(0.28);
    c.fillStyle = "rgba(0, 12, 17, 0.25)";
    c.beginPath();
    c.ellipse(1.5, 2.6, r * 1.05, r * 0.43, 0, 0, TAU);
    c.fill();
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * TAU;
      const rad = i % 2 === 0 ? r * (0.95 + rng() * 0.12) : r * 0.34;
      pts.push([Math.cos(a) * rad, Math.sin(a) * rad * 0.64]);
    }
    smoothClosedPath(c, pts);
    const g = c.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0, "#e2ad82");
    g.addColorStop(0.55, "#b77758");
    g.addColorStop(1, "#6d4439");
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "rgba(57, 28, 23, 0.46)";
    c.lineWidth = 1;
    c.stroke();
    c.save();
    smoothClosedPath(c, pts);
    c.clip();
    const hi = c.createRadialGradient(-r * 0.2, -r * 0.3, 0, 0, 0, r);
    hi.addColorStop(0, "rgba(255, 225, 186, 0.38)");
    hi.addColorStop(1, "rgba(255, 225, 186, 0)");
    c.fillStyle = hi;
    c.fillRect(-r, -r, r * 2, r * 2);
    for (let i = 0; i < 26; i++) {
      const a = rng() * TAU;
      const rad = rng() * r * 0.9;
      c.beginPath();
      c.arc(Math.cos(a) * rad, Math.sin(a) * rad * 0.64, 0.5 + rng() * 1.1, 0, TAU);
      c.fillStyle = rng() < 0.55 ? "rgba(255, 229, 193, 0.34)" : "rgba(86, 44, 33, 0.26)";
      c.fill();
    }
    c.restore();
    c.restore();
  }

  function paintShell(c, cx, cy, r) {
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.35);
    c.fillStyle = "rgba(0, 12, 17, 0.23)";
    c.beginPath();
    c.ellipse(1, 2, r * 1.05, r * 0.34, 0, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-r * 1.2, -r * 0.15, -r * 1.05, -r * 1.05, 0, -r * 1.05);
    c.bezierCurveTo(r * 1.05, -r * 1.05, r * 1.2, -r * 0.15, 0, 0);
    c.closePath();
    const g = c.createLinearGradient(0, -r, 0, 0);
    g.addColorStop(0, "#ead8c5");
    g.addColorStop(0.5, "#c7ab98");
    g.addColorStop(1, "#8b7166");
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "rgba(255, 237, 220, 0.34)";
    c.lineWidth = 0.8;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(0, -r * 0.1);
      c.quadraticCurveTo(i * r * 0.23, -r * 0.52, i * r * 0.27, -r * 0.95);
      c.stroke();
    }
    c.strokeStyle = "rgba(67, 42, 36, 0.42)";
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-r * 0.3, 0.5);
    c.quadraticCurveTo(0, -r * 0.15, r * 0.3, 0.5);
    c.stroke();
    c.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Aquarium                                                           */
  /* ------------------------------------------------------------------ */

  class Aquarium {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.options = options || {};
      this.W = 1;
      this.H = 1;
      this.scale = 1;
      this.dpr = 1;
      this.time = 0;
      this.lastFrame = 0;
      this.raf = 0;
      this.running = false;
      this.reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.motionScale = this.reducedMotion ? 0.55 : 1;

      this.atmosphere = "auto";
      this.night = computeNightTarget("auto", new Date());
      this.nightTarget = this.night;
      this.moodCheck = 0;
      this.onMood = null;
      this.onFrame = null;

      this.fish = [];
      this.pellets = [];
      this.bubbles = [];
      this.ripples = [];
      this.sparkles = [];
      this.streaks = [];
      this.plants = [];
      this.motes = [];
      this.distant = [];
      this.emitters = [];
      this.fan = null;
      this.anemone = null;
      this.sandTop = function () { return this.H * 0.8; };
      this._lastDisturbVisual = 0;
      this._fishId = 0;
      this._causticTick = -1;
      this._causticCanvas = null;
      this._causticCtx = null;
      this._firstFrameDone = false;
      this._frame = this._frame.bind(this);

      this.resize(true);
      this.start();
    }

    /* ---------- layout & build ---------- */

    resize(initial) {
      const oldW = this.W;
      const oldH = this.H;
      const W = Math.max(280, Math.floor(window.innerWidth || document.documentElement.clientWidth || 1));
      const H = Math.max(240, Math.floor(window.innerHeight || document.documentElement.clientHeight || 1));
      this.W = W;
      this.H = H;
      this.scale = clamp(Math.min(W / 900, H / 430), 0.68, 1.35);
      const maxDpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = Math.min(maxDpr, Math.max(1, Math.sqrt(3600000 / (W * H))));
      this.canvas.width = Math.round(W * this.dpr);
      this.canvas.height = Math.round(H * this.dpr);

      const self = this;
      this.sandTop = function (x) {
        const u = x / W;
        return H * (0.795 + Math.sin(u * 4.4 + 0.4) * 0.03 + Math.sin(u * 11.3 + 1.7) * 0.01);
      };
      this.anemone = {
        x: W * 0.133,
        y: H * 0.646,
        radius: clamp(Math.min(W, H) * 0.062, 17, 46)
      };
      this.fanAnchor = { x: W * 0.892, y: H * 0.612, height: clamp(H * 0.43, 90, 330) };

      this._buildEnvironment();

      if (initial || !this.fish.length) {
        this._createFish();
      } else {
        this._rescaleFish(oldW, oldH);
      }
      this._seedBubbles();
      this._updateCausticCanvas(0, true);
      void self;
    }

    _buildEnvironment() {
      this._paintStatic();
      this._buildPlants();
      this._buildSeaFan();
      this._buildAnemone();
      this._buildMotes();
      this._buildDistant();
      this._setupEmitters();
      this._setupCaustics();
    }

    _paintStatic() {
      const W = this.W;
      const H = this.H;
      const dpr = this.dpr;
      const layer = document.createElement("canvas");
      layer.width = Math.round(W * dpr);
      layer.height = Math.round(H * dpr);
      const c = layer.getContext("2d");
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rng = mulberry32(0x5eedc0de);
      const sy = this.sandTop;

      // --- Water column
      let g = c.createLinearGradient(W * 0.1, 0, W * 0.82, H);
      g.addColorStop(0, "#106069");
      g.addColorStop(0.28, "#0b4d5b");
      g.addColorStop(0.66, "#073945");
      g.addColorStop(1, "#042a36");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);

      const bloom = c.createRadialGradient(W * 0.4, -H * 0.22, 0, W * 0.4, -H * 0.22, Math.max(W * 0.72, H * 1.05));
      bloom.addColorStop(0, "rgba(183, 252, 227, 0.5)");
      bloom.addColorStop(0.28, "rgba(95, 196, 179, 0.24)");
      bloom.addColorStop(0.62, "rgba(25, 97, 100, 0.08)");
      bloom.addColorStop(1, "rgba(0, 40, 55, 0)");
      c.fillStyle = bloom;
      c.fillRect(0, 0, W, H);

      g = c.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "rgba(0, 18, 27, 0.17)");
      g.addColorStop(0.23, "rgba(0, 18, 27, 0)");
      g.addColorStop(0.78, "rgba(0, 16, 24, 0)");
      g.addColorStop(1, "rgba(0, 16, 24, 0.2)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);

      // --- Hazy far reef silhouettes
      const farShapes = [
        {
          pts: [[-0.08 * W, 0.66 * H], [0.02 * W, 0.565 * H], [0.085 * W, 0.525 * H], [0.155 * W, 0.55 * H], [0.21 * W, 0.61 * H], [0.27 * W, 0.665 * H], [0.31 * W, 0.75 * H], [0.33 * W, 0.86 * H], [-0.08 * W, 0.96 * H]],
          top: "rgba(13, 68, 77, 0.86)",
          bottom: "rgba(4, 38, 50, 0.92)"
        },
        {
          pts: [[0.3 * W, 0.87 * H], [0.36 * W, 0.785 * H], [0.43 * W, 0.76 * H], [0.5 * W, 0.79 * H], [0.57 * W, 0.775 * H], [0.63 * W, 0.83 * H], [0.67 * W, 0.9 * H], [0.3 * W, 0.96 * H]],
          top: "rgba(13, 65, 75, 0.8)",
          bottom: "rgba(4, 37, 49, 0.92)"
        },
        {
          pts: [[0.66 * W, 0.86 * H], [0.72 * W, 0.73 * H], [0.79 * W, 0.665 * H], [0.86 * W, 0.62 * H], [0.94 * W, 0.59 * H], [1.02 * W, 0.555 * H], [1.08 * W, 0.56 * H], [1.08 * W, 0.96 * H], [0.66 * W, 0.96 * H]],
          top: "rgba(11, 62, 72, 0.86)",
          bottom: "rgba(3, 33, 46, 0.93)"
        }
      ];
      for (const far of farShapes) {
        const fg = c.createLinearGradient(0, 0.5 * H, 0, 0.95 * H);
        fg.addColorStop(0, far.top);
        fg.addColorStop(1, far.bottom);
        smoothClosedPath(c, far.pts);
        c.fillStyle = fg;
        c.fill();
      }

      // A breath of water haze pushes the far shapes back
      g = c.createLinearGradient(0, H * 0.3, 0, H * 0.9);
      g.addColorStop(0, "rgba(16, 81, 91, 0)");
      g.addColorStop(1, "rgba(15, 72, 83, 0.24)");
      c.fillStyle = g;
      c.fillRect(0, H * 0.3, W, H * 0.62);

      // --- Sand bed
      c.save();
      c.beginPath();
      c.moveTo(-2, sy(-2));
      const stepX = Math.max(8, W / 130);
      for (let x = 0; x <= W + stepX; x += stepX) c.lineTo(x, sy(x));
      c.lineTo(W + 2, H + 2);
      c.lineTo(-2, H + 2);
      c.closePath();
      g = c.createLinearGradient(0, H * 0.76, 0, H);
      g.addColorStop(0, "#a8ae91");
      g.addColorStop(0.18, "#8e9a83");
      g.addColorStop(0.52, "#6d8072");
      g.addColorStop(1, "#2d4643");
      c.fillStyle = g;
      c.fill();
      c.clip();

      const sandLight = c.createRadialGradient(W * 0.51, H * 0.82, 0, W * 0.51, H * 0.82, W * 0.48);
      sandLight.addColorStop(0, "rgba(244, 233, 194, 0.24)");
      sandLight.addColorStop(0.5, "rgba(226, 223, 190, 0.08)");
      sandLight.addColorStop(1, "rgba(226, 223, 190, 0)");
      c.fillStyle = sandLight;
      c.fillRect(0, H * 0.72, W, H * 0.3);

      // Ripple lines in the sand
      for (let k = 0; k < 7; k++) {
        const off = H * (0.012 + k * 0.0135) + rng() * H * 0.008;
        c.beginPath();
        for (let x = -12; x <= W + 12; x += 16) {
          const y = sy(x) + off + Math.sin(x * 0.032 + k * 1.7) * H * 0.004;
          if (x <= -12) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.strokeStyle = "rgba(238, 239, 210, " + (0.035 + rng() * 0.04) + ")";
        c.lineWidth = Math.max(0.8, 1.1 * this.scale);
        c.stroke();
      }

      // Fine sediment grain
      const grains = Math.min(1900, Math.round((W * H) / 520));
      for (let i = 0; i < grains; i++) {
        const x = rng() * W;
        const y = sy(x) + rng() * Math.max(4, H - sy(x));
        const r = 0.35 + rng() * 1.25;
        c.beginPath();
        c.ellipse(x, y, r, r * 0.55, rng() * 3, 0, TAU);
        c.fillStyle = rng() < 0.53
          ? "rgba(15, 34, 34, " + (0.1 + rng() * 0.22) + ")"
          : "rgba(247, 238, 208, " + (0.08 + rng() * 0.22) + ")";
        c.fill();
      }

      // Pebbles
      const pebbles = Math.round(13 + W * 0.01);
      for (let i = 0; i < pebbles; i++) {
        const x = lerp(W * 0.27, W * 0.79, rng());
        const y = sy(x) + H * (0.015 + rng() * 0.1);
        const r = (1.5 + rng() * 4.2) * Math.max(0.8, this.scale);
        c.fillStyle = "rgba(0, 12, 17, 0.26)";
        c.beginPath();
        c.ellipse(x + r * 0.35, y + r * 0.38, r * 1.1, r * 0.45, 0, 0, TAU);
        c.fill();
        const pg = c.createRadialGradient(x - r * 0.3, y - r * 0.45, 0, x, y, r * 1.25);
        pg.addColorStop(0, "rgba(191, 190, 159, 0.7)");
        pg.addColorStop(0.55, "rgba(103, 119, 103, 0.85)");
        pg.addColorStop(1, "rgba(38, 58, 57, 0.9)");
        c.fillStyle = pg;
        c.beginPath();
        c.ellipse(x, y, r, r * (0.55 + rng() * 0.2), rng() * 3, 0, TAU);
        c.fill();
      }

      // Deepening shade toward the bottom edge
      g = c.createLinearGradient(0, H * 0.82, 0, H);
      g.addColorStop(0, "rgba(2, 16, 21, 0)");
      g.addColorStop(1, "rgba(2, 14, 20, 0.4)");
      c.fillStyle = g;
      c.fillRect(0, H * 0.8, W, H * 0.2);
      c.restore();

      c.beginPath();
      c.moveTo(-2, sy(-2));
      for (let x = 0; x <= W + stepX; x += stepX) c.lineTo(x, sy(x));
      c.strokeStyle = "rgba(226, 239, 207, 0.21)";
      c.lineWidth = 1.1;
      c.stroke();

      // --- Main reef rocks
      const leftPts = [
        [-0.05 * W, sy(-0.05 * W) + 18],
        [-0.045 * W, 0.62 * H],
        [-0.006 * W, 0.535 * H],
        [0.028 * W, 0.455 * H],
        [0.053 * W, 0.43 * H],
        [0.074 * W, 0.38 * H],
        [0.094 * W, 0.405 * H],
        [0.11 * W, 0.455 * H],
        [0.133 * W, 0.475 * H],
        [0.155 * W, 0.54 * H],
        [0.166 * W, 0.59 * H],
        [0.195 * W, 0.64 * H],
        [0.212 * W, 0.70 * H],
        [0.237 * W, 0.735 * H],
        [0.252 * W, 0.785 * H],
        [0.25 * W, sy(0.25 * W) + 13],
        [0.17 * W, sy(0.17 * W) + 20],
        [0.06 * W, sy(0.06 * W) + 18]
      ];
      paintRock(c, leftPts, { top: "#566b5b", mid: "#2f4b46", bottom: "#0a2630", light: "rgba(210, 224, 185, 0.22)" }, rng);

      const rightPts = [
        [0.79 * W, sy(0.79 * W) + 17],
        [0.792 * W, 0.78 * H],
        [0.812 * W, 0.70 * H],
        [0.829 * W, 0.63 * H],
        [0.852 * W, 0.605 * H],
        [0.874 * W, 0.64 * H],
        [0.891 * W, 0.575 * H],
        [0.915 * W, 0.55 * H],
        [0.938 * W, 0.59 * H],
        [0.959 * W, 0.54 * H],
        [0.984 * W, 0.565 * H],
        [1.006 * W, 0.53 * H],
        [1.06 * W, 0.56 * H],
        [1.06 * W, sy(1.06 * W) + 32],
        [0.96 * W, sy(0.96 * W) + 22],
        [0.85 * W, sy(0.85 * W) + 21]
      ];
      paintRock(c, rightPts, { top: "#4d655d", mid: "#294946", bottom: "#09252f", light: "rgba(194, 223, 196, 0.19)" }, rng);

      // Smaller boulders sitting on the sand
      const boulderDefs = [
        { cx: 0.302 * W, rx: 0.036 * W, ry: 0.043 * H },
        { cx: 0.68 * W, rx: 0.025 * W, ry: 0.031 * H },
        { cx: 0.752 * W, rx: 0.03 * W, ry: 0.052 * H },
        { cx: 0.462 * W, rx: 0.016 * W, ry: 0.018 * H }
      ];
      for (const b of boulderDefs) {
        const cy = sy(b.cx) - b.ry * 0.55;
        paintRock(
          c,
          blobPoints(b.cx, cy, b.rx, b.ry, rng, 10),
          { top: "#496157", mid: "#294642", bottom: "#0b2830", light: "rgba(204, 224, 194, 0.18)" },
          rng
        );
      }

      // --- Attached life
      const coralR = clamp(H * 0.055, 15, 34);
      paintBrainCoral(c, W * 0.267, H * 0.79, coralR, rng, { light: "#d9a48d", mid: "#b4766d", dark: "#713f4d" });
      paintBrainCoral(c, W * 0.765, sy(0.765 * W) + 4, coralR * 0.83, rng, { light: "#cb9987", mid: "#a16b67", dark: "#5b3a46" });

      // Tube sponges on the left shoulder of the reef
      const tubes = [
        { dx: -0.018 * W, h: 0.125 * H, w: 0.024 * H, lean: -0.02 * W, colors: { light: "#caa0d1", mid: "#8e649f", dark: "#4b3654" } },
        { dx: 0.0 * W, h: 0.155 * H, w: 0.026 * H, lean: 0.01 * W, colors: { light: "#e3a662", mid: "#b16e40", dark: "#5e342d" } },
        { dx: 0.018 * W, h: 0.10 * H, w: 0.029 * H, lean: 0.02 * W, colors: { light: "#d38a64", mid: "#9f533e", dark: "#553029" } },
        { dx: 0.004 * W, h: 0.075 * H, w: 0.032 * H, lean: 0.024 * W, colors: { light: "#e7aa70", mid: "#b17043", dark: "#63382c" } }
      ];
      for (const tube of tubes) {
        paintTubeSponge(c, W * 0.154 + tube.dx, H * 0.585, tube.h, tube.w, tube.lean, tube.colors, rng);
      }

      paintStarfish(c, W * 0.565, sy(0.565 * W) + H * 0.022, clamp(H * 0.031, 7, 20), rng);
      paintShell(c, W * 0.458, sy(0.458 * W) + H * 0.026, clamp(H * 0.024, 6, 15));
      paintShell(c, W * 0.845, sy(0.845 * W) + H * 0.024, clamp(H * 0.018, 4, 11));

      // Fine monochrome grain dithers the large gradients and gives the painted scene a
      // photographic softness at phone resolution.
      const grainCanvas = document.createElement("canvas");
      grainCanvas.width = 96;
      grainCanvas.height = 96;
      const grainCtx = grainCanvas.getContext("2d");
      const grainData = grainCtx.createImageData(96, 96);
      for (let i = 0; i < grainData.data.length; i += 4) {
        const light = rng() > 0.5;
        grainData.data[i] = light ? 255 : 0;
        grainData.data[i + 1] = light ? 255 : 0;
        grainData.data[i + 2] = light ? 245 : 4;
        grainData.data[i + 3] = Math.floor(rng() * (light ? 19 : 24));
      }
      grainCtx.putImageData(grainData, 0, 0);
      c.save();
      c.fillStyle = c.createPattern(grainCanvas, "repeat");
      c.globalAlpha = 0.62;
      c.fillRect(0, 0, W, H);
      c.restore();

      this.staticLayer = layer;
    }

    _buildPlants() {
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const sy = this.sandTop;
      const rng = mulberry32(0xb1a3e5);
      const blades = [];
      const palettes = [
        ["#123b2c", "#2e6a48", "#7d9b5e"],
        ["#173f31", "#3c7441", "#a5a857"],
        ["#163e3a", "#34674f", "#769570"],
        ["#27462c", "#707b3e", "#ccb565"],
        ["#12362d", "#2a5e4c", "#66927a"]
      ];

      function add(x, baseY, len, width, lean, layer, palette, sway) {
        blades.push({
          x: x,
          baseY: baseY,
          len: len,
          width: width,
          lean: lean,
          layer: layer,
          colors: palettes[palette % palettes.length],
          phase: rng() * TAU,
          speed: 0.55 + rng() * 0.35,
          sway: sway * (0.7 + rng() * 0.45)
        });
      }

      // Left back meadow
      for (let i = 0; i < 15; i++) {
        const x = lerp(-0.016 * W, 0.175 * W, rng());
        const len = H * (0.13 + rng() * 0.15);
        add(x, sy(x) + rng() * H * 0.018, len, (2.6 + rng() * 2.0) * scale, (rng() - 0.55) * W * 0.055, "back", Math.floor(rng() * 4), 8 + rng() * 9);
      }
      // Right back meadow
      for (let i = 0; i < 13; i++) {
        const x = lerp(0.835 * W, 1.02 * W, rng());
        const len = H * (0.12 + rng() * 0.16);
        add(x, sy(x) + rng() * H * 0.016, len, (2.5 + rng() * 1.9) * scale, (rng() - 0.38) * W * 0.04, "back", Math.floor(rng() * 4), 7 + rng() * 8);
      }
      // Small bright tufts near the left coral and right rock
      for (let i = 0; i < 7; i++) {
        const x = lerp(0.215 * W, 0.33 * W, rng());
        add(x, sy(x) + H * 0.01 + rng() * H * 0.018, H * (0.035 + rng() * 0.055), (1.7 + rng() * 1.2) * scale, (rng() - 0.5) * W * 0.014, "back", 1 + Math.floor(rng() * 2), 3.5 + rng() * 3);
      }
      for (let i = 0; i < 5; i++) {
        const x = lerp(0.685 * W, 0.79 * W, rng());
        add(x, sy(x) + H * 0.008 + rng() * H * 0.02, H * (0.035 + rng() * 0.06), (1.8 + rng() * 1.1) * scale, (rng() - 0.5) * W * 0.014, "back", Math.floor(rng() * 3), 3.5 + rng() * 3);
      }
      // Rear blades higher up against the rocks, like kelp behind the reef
      for (let i = 0; i < 8; i++) {
        const x = lerp(0.012 * W, 0.075 * W, rng());
        add(x, H * (0.74 + rng() * 0.06), H * (0.2 + rng() * 0.18), (3.0 + rng() * 2.4) * scale, (rng() - 0.42) * W * 0.06, "back", 2 + Math.floor(rng() * 2), 12 + rng() * 10);
      }

      // Foreground blades — these sit in front of the fish
      for (let i = 0; i < 8; i++) {
        const x = lerp(-0.022 * W, 0.085 * W, rng());
        const len = H * (0.22 + rng() * 0.24);
        add(x, H + rng() * H * 0.06, len, (3.6 + rng() * 2.8) * scale, (rng() - 0.35) * W * 0.07, "front", 2 + Math.floor(rng() * 3), 12 + rng() * 12);
      }
      for (let i = 0; i < 7; i++) {
        const x = lerp(0.925 * W, 1.022 * W, rng());
        const len = H * (0.21 + rng() * 0.22);
        add(x, H + rng() * H * 0.05, len, (3.5 + rng() * 2.6) * scale, (rng() - 0.6) * W * 0.055, "front", 1 + Math.floor(rng() * 3), 11 + rng() * 11);
      }

      blades.sort((a, b) => a.len - b.len);
      this.plants = blades;
    }

    _buildSeaFan() {
      const height = this.fanAnchor.height;
      const rng = mulberry32(0xfa17);
      const segs = [];
      const tips = [];
      const startLen = height * 0.285;

      const grow = (x, y, angle, length, width, depth) => {
        const nx = x + Math.cos(angle) * length;
        const ny = y + Math.sin(angle) * length;
        segs.push({ x1: x, y1: y, x2: nx, y2: ny, w: width, depth: depth });
        if (depth <= 0) {
          tips.push({ x: nx, y: ny });
          return;
        }
        const branches = depth >= 2 && rng() < 0.2 ? 3 : 2;
        const spread = 0.42 + rng() * 0.17;
        for (let k = 0; k < branches; k++) {
          const off = branches === 2 ? (k === 0 ? -1 : 1) : k - 1;
          const ang = angle + off * spread + (rng() - 0.5) * 0.2;
          grow(nx, ny, ang, length * (0.7 + rng() * 0.085), Math.max(0.8, width * 0.72), depth - 1);
        }
      };

      for (let i = 0; i < 3; i++) {
        const off = i - 1;
        grow(0, 0, -Math.PI / 2 + off * 0.36 + (rng() - 0.5) * 0.06, startLen * (i === 1 ? 1.03 : 0.9), Math.max(2, height * 0.024), 4);
      }
      this.fan = {
        anchorX: this.fanAnchor.x,
        anchorY: this.fanAnchor.y,
        height: height,
        segs: segs,
        tips: tips,
        sway: Math.min(17, height * 0.052)
      };
    }

    _buildAnemone() {
      const a = this.anemone;
      const r = a.radius;
      const rng = mulberry32(0xa4e40e);
      const tentacles = [];
      const palette = ["#c5849a", "#d396a9", "#b2738c", "#dda2b4"];
      for (let i = 0; i < 42; i++) {
        const ang = rng() * TAU;
        const rad = Math.pow(rng(), 0.65) * r * 0.68;
        const bx = a.x + Math.cos(ang) * rad;
        const by = a.y + Math.sin(ang) * rad * 0.34 + r * 0.06;
        const outward = (bx - a.x) / (r * 0.7);
        const dir = -Math.PI / 2 + outward * 1.03 + (rng() - 0.5) * 0.48;
        tentacles.push({
          bx: bx,
          by: by,
          dir: dir,
          len: r * (0.95 + rng() * 0.86),
          w: r * (0.085 + rng() * 0.06),
          phase: rng() * TAU,
          color: palette[Math.floor(rng() * palette.length)],
          bend: (rng() - 0.5) * 0.65
        });
      }
      tentacles.sort((u, v) => u.by - v.by);
      this.anemoneTentacles = tentacles;
    }

    _buildMotes() {
      const rng = mulberry32(0x30e5);
      this.motes = [];
      const count = Math.round(clamp((this.W * this.H) / 14000, 24, 64));
      for (let i = 0; i < count; i++) {
        this.motes.push({
          x: rng() * this.W,
          y: this.H * (0.06 + rng() * 0.82),
          r: (0.55 + rng() * 1.65) * Math.max(0.8, this.scale),
          phase: rng() * TAU,
          a: 0.11 + rng() * 0.25,
          drift: 7 + rng() * 13,
          rise: 3 + rng() * 7,
          twinkle: 0.4 + rng() * 0.7
        });
      }
    }

    _buildDistant() {
      const rng = mulberry32(0xd157a47);
      this.distant = [];
      for (let i = 0; i < 25; i++) {
        this.distant.push({
          ox: (rng() * 2 - 1) * 0.28,
          oy: (rng() * 2 - 1) * 0.11,
          size: 0.45 + rng() * 0.55,
          phase: rng() * TAU,
          alpha: 0.5 + rng() * 0.5,
          depth: 0.8 + rng() * 0.35
        });
      }
    }

    _setupEmitters() {
      const W = this.W;
      const H = this.H;
      const sy = this.sandTop;
      this.emitters = [
        { x: W * 0.175, y: H * 0.59, rate: 0.46, acc: 0, maxR: 4.6, drift: 8 },
        { x: W * 0.868, y: sy(W * 0.868) - H * 0.02, rate: 0.52, acc: 0.2, maxR: 4.2, drift: 10 },
        { x: W * 0.734, y: sy(W * 0.734) - H * 0.004, rate: 0.32, acc: 0.5, maxR: 3.2, drift: 6 }
      ];
    }

    _setupCaustics() {
      const c = document.createElement("canvas");
      c.width = 192;
      c.height = 112;
      this._causticCanvas = c;
      this._causticCtx = c.getContext("2d");
      this._causticTick = -1;
    }

    _updateCausticCanvas(time, force) {
      if (!this._causticCanvas || !this._causticCtx) return;
      const tick = Math.floor(time * 7.5);
      if (!force && tick === this._causticTick) return;
      this._causticTick = tick;
      const w = this._causticCanvas.width;
      const h = this._causticCanvas.height;
      const img = this._causticCtx.createImageData(w, h);
      const d = img.data;
      const T = time * 0.42;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          // A field of warped sine ridges: its zero-crossings form the bright network
          // of caustics. The x range compensates for the wide, shallow sand area.
          const px = (x / w) * 3.8;
          const py = y / h;
          const A = px * 8.7 + 1.7 * Math.sin(py * 8.4 + T * 1.1) + 0.65 * Math.sin(py * 14 - T * 0.65);
          const B = py * 9.2 + 1.65 * Math.sin(px * 7.6 - T * 1.25) + 0.55 * Math.sin(px * 16 + T * 0.5);
          const S = Math.sin(A * 1.12 + Math.cos(B * 0.7)) * Math.cos(B * 0.95 + Math.sin(A * 0.6));
          const col = clamp(Math.exp(-Math.abs(S) * 4.2) * 1.06, 0, 1);
          const idx = (y * w + x) * 4;
          d[idx] = 181;
          d[idx + 1] = 251;
          d[idx + 2] = 230;
          d[idx + 3] = Math.round(col * 255);
        }
      }
      this._causticCtx.putImageData(img, 0, 0);
    }

    /* ---------- fish ---------- */

    _createFish() {
      const species = window.Tidewater.SPECIES;
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const sy = this.sandTop;
      const rng = mulberry32(0x51a1);
      this.fish = [];
      this._fishId = 0;
      this.schoolCenter = { x: W * 0.63, y: H * 0.36, tx: W * 0.63, ty: H * 0.36, timer: 0 };

      const keys = Object.keys(species);
      for (const key of keys) {
        const spec = species[key];
        for (let i = 0; i < spec.count; i++) {
          const depth = spec.school ? 0.8 + rng() * 0.18 : 0.9 + rng() * 0.17;
          const f = {
            id: ++this._fishId,
            species: key,
            spec: spec,
            name: spec.names[i % spec.names.length],
            depth: depth,
            size: spec.size * scale * depth,
            x: W * 0.5,
            y: H * 0.45,
            vx: 0,
            vy: 0,
            angle: 0,
            phase: rng() * TAU,
            wagSpeed: spec.wagSpeed * (0.94 + rng() * 0.12),
            satiety: 0.42 + rng() * 0.23,
            curious: 0,
            curiousTarget: null,
            tx: W * 0.5,
            ty: H * 0.4,
            retarget: 0,
            tailVigor: 0.62,
            eatCount: 0,
            alpha: key === "chromis" ? 0.9 + rng() * 0.1 : 1
          };

          if (key === "clownfish") {
            const a = this.anemone;
            const side = i === 0 ? 1 : -1;
            f.x = a.x + side * a.radius * (0.9 + rng() * 0.5);
            f.y = a.y - a.radius * (1.45 + rng() * 0.8);
          } else if (spec.school) {
            const a = rng() * TAU;
            const rr = Math.sqrt(rng()) * Math.min(W * 0.09, H * 0.15);
            f.x = this.schoolCenter.x + Math.cos(a) * rr;
            f.y = this.schoolCenter.y + Math.sin(a) * rr * 0.7;
          } else {
            const positions = {
              blueTang: [[0.45, 0.28], [0.7, 0.57]],
              yellowTang: [[0.38, 0.5], [0.8, 0.35]],
              flameAngel: [[0.61, 0.42]],
              royalGramma: [[0.29, 0.65], [0.81, 0.68]]
            };
            const p = (positions[key] && positions[key][i]) || [0.55, 0.4];
            f.x = p[0] * W + (rng() - 0.5) * W * 0.06;
            f.y = p[1] * H + (rng() - 0.5) * H * 0.05;
          }
          f.x = clamp(f.x, 24, W - 24);
          f.y = clamp(f.y, H * 0.12, sy(f.x) - f.size * 0.4);
          f.angle = (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.4;
          f.vx = Math.cos(f.angle) * spec.speed * scale * 0.6;
          f.vy = Math.sin(f.angle) * spec.speed * scale * 0.1;
          this.fish.push(f);
        }
      }
      this.fishDrawOrder = this.fish.slice().sort((a, b) => a.depth - b.depth);
      for (const f of this.fish) {
        this._chooseWander(f);
        f.x = clamp(f.x, 22, W - 22);
        f.y = clamp(f.y, H * 0.12, sy(f.x) - f.size * 0.35);
      }
    }

    _rescaleFish(oldW, oldH) {
      const sx = oldW > 0 ? this.W / oldW : 1;
      const sy = oldH > 0 ? this.H / oldH : 1;
      this.schoolCenter.x *= sx;
      this.schoolCenter.y *= sy;
      this.schoolCenter.tx *= sx;
      this.schoolCenter.ty *= sy;
      for (const f of this.fish) {
        f.x *= sx;
        f.y *= sy;
        f.vx *= sx;
        f.vy *= sy;
        f.tx *= sx;
        f.ty *= sy;
        f.size = f.spec.size * this.scale * f.depth;
        f.x = clamp(f.x, 18, this.W - 18);
        f.y = clamp(f.y, this.H * 0.09, this.sandTop(f.x) - f.size * 0.2);
        f.retarget = 0;
        this._chooseWander(f);
      }
    }

    _chooseWander(f) {
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const clampWater = (x, y) => {
        x = clamp(x, 20 * scale + 7, W - 20 * scale - 7);
        const maxY = this.sandTop(x) - Math.max(f.size * 0.48, 10);
        y = clamp(y, H * 0.12, Math.max(H * 0.14, maxY));
        return [x, y];
      };
      let tx;
      let ty;
      if (f.spec.school && this.schoolCenter) {
        const a = Math.random() * TAU;
        const rr = Math.sqrt(Math.random()) * Math.min(W * 0.085, H * 0.15);
        tx = this.schoolCenter.x + Math.cos(a) * rr;
        ty = this.schoolCenter.y + Math.sin(a) * rr * 0.68;
      } else if (f.spec.home === "anemone" && this.anemone) {
        const a = Math.random() * TAU;
        const rr = Math.sqrt(Math.random()) * Math.min(W * 0.11, H * 0.25);
        tx = this.anemone.x + Math.cos(a) * rr;
        ty = this.anemone.y - this.anemone.radius * 0.7 + Math.sin(a) * rr * 0.55;
      } else {
        tx = lerp(W * 0.16, W * 0.95, Math.random());
        ty = lerp(H * 0.13, Math.max(H * 0.2, this.sandTop(tx) - f.size * 0.55), Math.random());
      }
      const p = clampWater(tx, ty);
      f.tx = p[0];
      f.ty = p[1];
      f.retarget = 2.2 + Math.random() * 4.4;
    }

    _nearestPellet(f) {
      let best = null;
      let bestD = Infinity;
      for (const p of this.pellets) {
        if (p.eaten || p.life <= 0) continue;
        // One fish per morsel per frame keeps a feeding frenzy from collapsing
        // into a single overlapping knot; extra morsels get picked next frame.
        if (p._claim && p._claim !== f.id) continue;
        const dx = p.x - f.x;
        const dy = p.y - f.y;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      if (best) best._claim = f.id;
      return best;
    }

    _updateSchool(dt) {
      const sc = this.schoolCenter;
      if (!sc) return;
      sc.timer -= dt;
      if (sc.timer <= 0) {
        sc.timer = 6 + Math.random() * 6;
        sc.tx = lerp(this.W * 0.42, this.W * 0.86, Math.random());
        sc.ty = lerp(this.H * 0.23, this.H * 0.52, Math.random());
      }
      const k = Math.min(1, dt * 0.25);
      sc.x += (sc.tx - sc.x) * k;
      sc.y += (sc.ty - sc.y) * k;
    }

    _updateFish(dt, t) {
      const fish = this.fish;
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const chasing = new Array(fish.length);
      const sy = this.sandTop;
      for (const p of this.pellets) p._claim = 0;

      for (let i = 0; i < fish.length; i++) {
        const f = fish[i];
        f.satiety = Math.max(0, f.satiety - dt * 0.0085);
        if (f.curious > 0) {
          f.curious -= dt;
          if (f.curious <= 0) f.curiousTarget = null;
        }
        f.retarget -= dt;
        let pellet = null;
        if (f.satiety < 0.955) pellet = this._nearestPellet(f);
        chasing[i] = pellet;

        let target;
        let mode;
        if (pellet) {
          target = { x: pellet.x, y: pellet.y - f.size * 0.06 };
          mode = "food";
        } else if (f.curious > 0 && f.curiousTarget) {
          target = f.curiousTarget;
          mode = "curious";
        } else {
          if (f.retarget <= 0) this._chooseWander(f);
          const ddx = f.tx - f.x;
          const ddy = f.ty - f.y;
          if (ddx * ddx + ddy * ddy < Math.pow(30 * scale, 2)) this._chooseWander(f);
          target = { x: f.tx, y: f.ty };
          mode = "wander";
        }

        let dx = target.x - f.x;
        let dy = target.y - f.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        let speed = f.spec.speed * scale * (0.8 + 0.16 * Math.sin(t * 0.4 + f.phase));
        if (mode === "food") speed *= 1.62;
        else if (mode === "curious") speed *= 0.6;
        if (d < f.size * 0.24) speed *= 0.35;
        let dvx = (dx / d) * speed;
        let dvy = (dy / d) * speed;

        const topMargin = H * 0.085;
        if (f.y < topMargin) dvy += (topMargin - f.y) * 3.6;
        const bottomLimit = sy(f.x) - f.size * 0.3;
        if (f.y > bottomLimit) dvy -= (f.y - bottomLimit) * 4.4;
        const leftLimit = 18 * scale + 5;
        const rightLimit = W - 18 * scale - 5;
        if (f.x < leftLimit) dvx += (leftLimit - f.x) * 4;
        if (f.x > rightLimit) dvx -= (f.x - rightLimit) * 4;
        const dvLen = Math.hypot(dvx, dvy);
        const maxSpeed = (mode === "food" ? 1.7 : 1.35) * f.spec.speed * scale + 12 * scale;
        if (dvLen > maxSpeed) {
          dvx *= maxSpeed / dvLen;
          dvy *= maxSpeed / dvLen;
        }

        const response = mode === "food" ? 3.0 : mode === "curious" ? 2.1 : 1.55;
        const k = 1 - Math.exp(-response * dt);
        f.vx += (dvx - f.vx) * k;
        f.vy += (dvy - f.vy) * k;
      }

      // Soft separation keeps the shoal from stacking on one another
      for (let i = 0; i < fish.length; i++) {
        const a = fish[i];
        for (let j = i + 1; j < fish.length; j++) {
          const b = fish[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          const minD = (a.size + b.size) * 0.3 + 2 * scale;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            if (d2 < 0.04) {
              dx = (Math.random() - 0.5) * 0.4;
              dy = (Math.random() - 0.5) * 0.4;
            }
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            const push = (1 - d / minD) * 150 * scale * dt;
            const nx = dx / d;
            const ny = dy / d;
            a.vx -= nx * push;
            a.vy -= ny * push;
            b.vx += nx * push;
            b.vy += ny * push;
          }
        }
      }

      for (let i = 0; i < fish.length; i++) {
        const f = fish[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        if (f.x < 9) {
          f.x = 9;
          if (f.vx < 0) f.vx *= -0.25;
        } else if (f.x > W - 9) {
          f.x = W - 9;
          if (f.vx > 0) f.vx *= -0.25;
        }
        const minY = H * 0.06;
        if (f.y < minY) {
          f.y = minY;
          if (f.vy < 0) f.vy *= -0.25;
        }
        const bottom = sy(f.x) - f.size * 0.16;
        if (f.y > bottom) {
          f.y = bottom;
          if (f.vy > 0) f.vy *= -0.25;
        }

        const sp = Math.hypot(f.vx, f.vy) / (f.spec.speed * scale);
        f.tailVigor += (clamp(sp, 0.2, 1.5) - f.tailVigor) * Math.min(1, dt * 4);
        if (sp * f.spec.speed * scale > 4) {
          const ta = Math.atan2(f.vy, f.vx);
          const da = ((ta - f.angle + Math.PI * 3) % TAU) - Math.PI;
          f.angle += da * Math.min(1, dt * 6.5);
        }

        const p = chasing[i];
        if (p && !p.eaten) {
          const rdx = p.x - f.x;
          const rdy = p.y - f.y;
          const reach = f.size * 0.28 + 4 * scale;
          if (rdx * rdx + rdy * rdy < reach * reach) this._eatFish(f, p);
        }
      }
    }

    _eatFish(f, p) {
      p.eaten = true;
      p.life = 0;
      f.satiety = Math.min(1.14, f.satiety + 0.3);
      f.eatCount++;
      f.curious = Math.max(f.curious, 0.25);
      f.curiousTarget = null;
      f.retarget = 0;
      this._spawnSparkles(p.x, p.y, 3, "#ffe4ae", 0.55);
    }

    _updatePellets(dt, t) {
      const scale = this.scale;
      const sy = this.sandTop;
      for (const p of this.pellets) {
        if (p.eaten) continue;
        p.life -= dt;
        if (!p.resting) {
          p.vy = Math.min(p.vy + 22 * scale * dt, p.sink);
          p.vx *= Math.exp(-dt * 1.35);
          p.vy *= Math.exp(-dt * 0.62);
          p.x += (p.vx + Math.sin(t * 1.1 + p.phase) * 2.7 * scale) * dt;
          p.y += p.vy * dt;
          p.rot += p.spin * dt;
          p.x = clamp(p.x, 8, this.W - 8);
          const floor = sy(p.x) - 1.4 * scale;
          if (p.y >= floor) {
            p.y = floor;
            p.resting = true;
            p.vx = 0;
            p.vy = 0;
            if (!p.landed) {
              p.landed = true;
              this._ripple(p.x, p.y + 1, 2 * scale, 10 * scale, 0.55, 0.26, 0.35);
            }
          }
        }
      }
      this.pellets = this.pellets.filter((p) => !p.eaten && p.life > 0 && p.y < this.H + 10);
    }

    _updateBubbles(dt, t) {
      const scale = this.scale;
      for (const e of this.emitters) {
        e.acc += dt * e.rate;
        while (e.acc >= 1) {
          e.acc -= 1;
          const r = (1.0 + Math.random() * e.maxR) * scale;
          this._pushBubble({
            x: e.x + (Math.random() - 0.5) * e.drift * scale,
            baseX: e.x + (Math.random() - 0.5) * e.drift * scale,
            y: e.y + Math.random() * 6 * scale,
            r: r,
            speed: (20 + r * 8 + Math.random() * 16) * scale,
            age: 0,
            life: 5.5 + Math.random() * 3.5,
            phase: Math.random() * TAU,
            amp: (3 + Math.random() * 7) * scale,
            wobble: 2.2 + Math.random() * 2
          });
        }
      }
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.age += dt;
        b.y -= b.speed * dt;
        b.x = b.baseX + Math.sin(b.age * b.wobble + b.phase) * b.amp * Math.min(1, b.age * 0.9);
        if (b.y < -12 || b.age >= b.life) this.bubbles.splice(i, 1);
      }
    }

    _pushBubble(b) {
      if (this.bubbles.length > 150) this.bubbles.shift();
      this.bubbles.push(b);
    }

    _seedBubbles() {
      this.bubbles = [];
      for (const e of this.emitters) {
        const count = e.maxR > 4 ? 7 : 4;
        for (let i = 0; i < count; i++) {
          const scale = this.scale;
          const x = e.x + (Math.random() - 0.5) * e.drift * scale;
          const r = (1.0 + Math.random() * e.maxR) * scale;
          this._pushBubble({
            x: x,
            baseX: x,
            y: e.y - Math.random() * this.H * 0.42,
            r: r,
            speed: (20 + r * 8 + Math.random() * 16) * scale,
            age: Math.random() * 3,
            life: 5.5 + Math.random() * 3.5,
            phase: Math.random() * TAU,
            amp: (3 + Math.random() * 7) * scale,
            wobble: 2.2 + Math.random() * 2
          });
        }
      }
    }

    _spawnSparkles(x, y, count, color, strength) {
      const scale = this.scale;
      const s = strength == null ? 1 : strength;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        const v = (18 + Math.random() * 52) * scale * s;
        this.sparkles.push({
          x: x,
          y: y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 14 * scale,
          age: 0,
          life: 0.42 + Math.random() * 0.5,
          size: (1.1 + Math.random() * 2.3) * scale * s,
          color: color || "#ffe4ae",
          rot: Math.random() * TAU,
          spin: (Math.random() - 0.5) * 3
        });
      }
      if (this.sparkles.length > 110) this.sparkles.splice(0, this.sparkles.length - 110);
    }

    _ripple(x, y, r0, r1, life, alpha, aspect) {
      this.ripples.push({
        x: x,
        y: y,
        r0: r0,
        r1: r1,
        age: 0,
        life: life,
        alpha: alpha == null ? 0.55 : alpha,
        aspect: aspect == null ? 0.44 : aspect
      });
      if (this.ripples.length > 18) this.ripples.shift();
    }

    _updateEffects(dt) {
      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const r = this.ripples[i];
        r.age += dt;
        if (r.age >= r.life) this.ripples.splice(i, 1);
      }
      for (let i = this.sparkles.length - 1; i >= 0; i--) {
        const s = this.sparkles[i];
        s.age += dt;
        if (s.age >= s.life) {
          this.sparkles.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= Math.exp(-dt * 2);
        s.vy = s.vy * Math.exp(-dt * 1.5) + 10 * this.scale * dt;
        s.rot += s.spin * dt;
      }
      for (let i = this.streaks.length - 1; i >= 0; i--) {
        const s = this.streaks[i];
        s.age += dt;
        if (s.age >= s.life) this.streaks.splice(i, 1);
      }
    }

    /* ---------- interaction ---------- */

    hitFish(x, y) {
      let best = null;
      let bestScore = Infinity;
      for (let i = this.fish.length - 1; i >= 0; i--) {
        const f = this.fish[i];
        const dx = x - f.x;
        const dy = y - f.y;
        const r = Math.max(f.size * 0.4, 15 * this.scale);
        const score = (dx * dx + dy * dy) / (r * r);
        if (score < 1 && score < bestScore) {
          bestScore = score;
          best = f;
        }
      }
      return best;
    }

    handleTap(x, y) {
      const fish = this.hitFish(x, y);
      if (fish) {
        this.pokeFish(fish, x, y);
        return { type: "fish", fish: fish };
      }
      const count = 4 + Math.floor(Math.random() * 3);
      this.feedAt(x, y, count, 19 * this.scale);
      return { type: "feed", fed: count };
    }

    pokeFish(f, x, y) {
      f.curious = 2.3;
      let dx = f.x - x;
      let dy = f.y - y;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      const tx = clamp(x + dx * f.size * 0.72, 26, this.W - 26);
      const ty = clamp(y + dy * f.size * 0.48, this.H * 0.13, this.sandTop(tx) - f.size * 0.55);
      f.curiousTarget = { x: tx, y: ty };
      f.retarget = 0;
      f.satiety = Math.max(0, f.satiety - 0.018);
      this._spawnSparkles(f.x, f.y - f.size * 0.14, 5, "#f7dfb3", 0.85);
      this._ripple(x, y, 4 * this.scale, 27 * this.scale, 0.55, 0.46, 0.5);
      this._pushBubble({
        x: f.x + dx * f.size * 0.26,
        baseX: f.x + dx * f.size * 0.26,
        y: f.y - f.size * 0.08,
        r: 2.3 * this.scale,
        speed: 26 * this.scale,
        age: 0,
        life: 2.4,
        phase: Math.random() * TAU,
        amp: 3 * this.scale,
        wobble: 3.4
      });
    }

    feedAt(x, y, count, spread) {
      const scale = this.scale;
      const n = count || 5;
      const sp = spread == null ? 20 * scale : spread;
      const x0 = clamp(x, 20, this.W - 20);
      const y0 = clamp(y, this.H * 0.16, this.sandTop(x0) - 8);
      const palette = ["#f1c479", "#e5a652", "#d8954e", "#f3d591", "#dda25c"];
      const pieces = Math.max(1, Math.floor(n));
      for (let i = 0; i < pieces; i++) {
        const px = clamp(x0 + (Math.random() * 2 - 1) * sp, 12, this.W - 12);
        const py = Math.min(this.sandTop(px) - 7, y0 + (Math.random() * 2 - 1) * sp * 0.36);
        this.pellets.push({
          x: px,
          y: Math.max(this.H * 0.12, py),
          vx: (Math.random() - 0.5) * 16 * scale,
          vy: Math.random() * 5 * scale,
          size: (1.8 + Math.random() * 1.7) * Math.max(0.86, scale),
          sink: (15 + Math.random() * 8) * scale,
          phase: Math.random() * TAU,
          rot: Math.random() * TAU,
          spin: (Math.random() - 0.5) * 1.6,
          color: palette[Math.floor(Math.random() * palette.length)],
          life: 27 + Math.random() * 8,
          resting: false,
          landed: false,
          eaten: false
        });
      }
      if (this.pellets.length > 60) this.pellets.splice(0, this.pellets.length - 60);
      this._ripple(x0, y0, 14 * scale, 56 * scale, 0.8, 0.42, 0.44);
      for (let i = 0; i < 3; i++) {
        const bx = x0 + (Math.random() * 2 - 1) * sp * 0.6;
        this._pushBubble({
          x: bx,
          baseX: bx,
          y: y0 + Math.random() * 5,
          r: (1.1 + Math.random() * 1.5) * scale,
          speed: (22 + Math.random() * 12) * scale,
          age: 0,
          life: 2.8 + Math.random() * 1.5,
          phase: Math.random() * TAU,
          amp: 3 * scale,
          wobble: 3
        });
      }
      return pieces;
    }

    feedBurst() {
      const x = this.W * (0.49 + Math.random() * 0.04);
      const y = this.H * 0.35;
      return this.feedAt(x, y, 9, 48 * this.scale);
    }

    disturb(x, y, dx, dy) {
      const scale = this.scale;
      const radius = 108 * scale;
      let mag = Math.hypot(dx, dy);
      let ux = mag > 0.01 ? dx / mag : 0;
      let uy = mag > 0.01 ? dy / mag : 0;
      if (mag > 16 * scale) {
        ux *= (16 * scale) / mag;
        uy *= (16 * scale) / mag;
      }
      for (const f of this.fish) {
        let fx = f.x - x;
        let fy = f.y - y;
        const d = Math.hypot(fx, fy) || 1;
        if (d < radius) {
          fx /= d;
          fy /= d;
          const k = (1 - d / radius) * 112 * scale;
          f.vx += (fx + ux * 0.68) * k;
          f.vy += (fy + uy * 0.68) * k;
          f.retarget = Math.min(f.retarget, 0.7);
          f.curious = 0;
          f.curiousTarget = null;
        }
      }
      for (const p of this.pellets) {
        if (p.resting) continue;
        const px = p.x - x;
        const py = p.y - y;
        const d = Math.hypot(px, py) || 1;
        if (d < radius) {
          const k = (1 - d / radius) * (80 * scale);
          p.vx += (px / d) * k + ux * k * 0.6;
          p.vy += (py / d) * k + uy * k * 0.4;
        }
      }
      for (const b of this.bubbles) {
        const bx = b.x - x;
        const by = b.y - y;
        const d = Math.hypot(bx, by) || 1;
        if (d < radius * 0.8) {
          b.baseX += (bx / d) * (1 - d / (radius * 0.8)) * 14 * scale;
        }
      }

      const now = performance.now();
      if (now - this._lastDisturbVisual < 72) return;
      this._lastDisturbVisual = now;
      const baseAngle = Math.atan2(dy, dx);
      this._ripple(x, y, 8 * scale, 42 * scale, 0.62, 0.34, 0.55);
      for (let i = 0; i < 2; i++) {
        this.streaks.push({
          x: x + (Math.random() - 0.5) * 12 * scale,
          y: y + (Math.random() - 0.5) * 12 * scale,
          angle: baseAngle + (Math.random() - 0.5) * 0.7,
          len: (16 + Math.random() * 28) * scale,
          age: 0,
          life: 0.38 + Math.random() * 0.3,
          bend: (Math.random() - 0.5) * 16 * scale
        });
      }
      if (this.streaks.length > 24) this.streaks.splice(0, this.streaks.length - 24);
      if (Math.random() < 0.75) {
        const bx = x + (Math.random() - 0.5) * 20 * scale;
        this._pushBubble({
          x: bx,
          baseX: bx,
          y: y + (Math.random() - 0.5) * 16 * scale,
          r: (1.1 + Math.random() * 2.4) * scale,
          speed: (24 + Math.random() * 22) * scale,
          age: 0,
          life: 2.3 + Math.random() * 1.4,
          phase: Math.random() * TAU,
          amp: 4 * scale,
          wobble: 3
        });
      }
    }

    setAtmosphere(mode, immediate) {
      this.atmosphere = mode === "day" || mode === "night" ? mode : "auto";
      this.nightTarget = computeNightTarget(this.atmosphere, new Date());
      if (immediate) this.night = this.nightTarget;
      if (this.onMood) this.onMood(this.nightTarget);
    }

    _updateMood(dt) {
      this.moodCheck -= dt;
      if (this.moodCheck <= 0) {
        this.moodCheck = 3;
        const target = computeNightTarget(this.atmosphere, new Date());
        if (Math.abs(target - this.nightTarget) > 0.002) {
          this.nightTarget = target;
          if (this.onMood) this.onMood(target);
        }
      }
      const k = 1 - Math.exp(-dt * 1.25);
      this.night += (this.nightTarget - this.night) * k;
      if (Math.abs(this.nightTarget - this.night) < 0.0004) this.night = this.nightTarget;
    }

    /* ---------- frame loop ---------- */

    start() {
      if (this.running) return;
      this.running = true;
      this.lastFrame = 0;
      this.raf = requestAnimationFrame(this._frame);
    }

    stop() {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }

    _frame(ts) {
      if (!this.running) return;
      if (!this.lastFrame) this.lastFrame = ts;
      let dt = (ts - this.lastFrame) / 1000;
      this.lastFrame = ts;
      if (!(dt > 0)) dt = 0.016;
      dt = Math.min(dt, 0.05) * this.motionScale;
      this.time += dt;
      const t = this.time;

      this._update(dt, t);
      this._render(t);
      if (this.onFrame) this.onFrame(t);

      if (!this._firstFrameDone) {
        this._firstFrameDone = true;
        if (this.options.onFirstFrame) this.options.onFirstFrame();
      }
      this.raf = requestAnimationFrame(this._frame);
    }

    _update(dt, t) {
      this._updateMood(dt);
      this._updateSchool(dt);
      this._updatePellets(dt, t);
      this._updateFish(dt, t);
      this.pellets = this.pellets.filter((p) => !p.eaten && p.life > 0 && p.y < this.H + 10);
      this._updateBubbles(dt, t);
      this._updateEffects(dt);
    }

    /* ---------- rendering ---------- */

    _render(t) {
      const c = this.ctx;
      const W = this.W;
      const H = this.H;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 1;
      c.clearRect(0, 0, W, H);

      if (this.staticLayer) c.drawImage(this.staticLayer, 0, 0, W, H);
      this._updateCausticCanvas(t, false);
      this._drawRays(c, t);
      this._drawDistant(c, t);
      this._drawPlants(c, t, "back");
      this._drawCaustics(c);
      this._drawSeaFan(c, t);
      this._drawAnemone(c, t);
      this._drawFishShadows(c);
      this._drawFish(c, t);
      this._drawPellets(c);
      this._drawRipples(c);
      this._drawStreaks(c);
      this._drawPlants(c, t, "front");
      this._drawBubbles(c);
      this._drawMotes(c, t);
      this._drawSparkles(c);
      this._drawMood(c);
      this._drawGlass(c, t);
    }

    _drawRays(c, t) {
      const W = this.W;
      const H = this.H;
      const strength = (1 - this.night * 0.62) * (this.reducedMotion ? 0.78 : 1);
      const beams = [
        { x: 0.26, w: 0.09, lean: 0.11, a: 0.07, ph: 0.1 },
        { x: 0.38, w: 0.125, lean: 0.15, a: 0.075, ph: 1.4 },
        { x: 0.5, w: 0.09, lean: 0.19, a: 0.055, ph: 2.5 },
        { x: 0.61, w: 0.07, lean: 0.12, a: 0.05, ph: 3.7 },
        { x: 0.72, w: 0.06, lean: 0.08, a: 0.036, ph: 4.4 }
      ];
      c.save();
      c.globalCompositeOperation = "screen";
      for (const b of beams) {
        const swayA = Math.sin(t * 0.1 + b.ph) * 0.03;
        const cx = (b.x + swayA) * W;
        const topW = b.w * W;
        const botW = topW * 2.4;
        const dx = (b.lean + swayA) * W;
        const alpha = b.a * strength * (0.74 + 0.26 * Math.sin(t * 0.17 + b.ph));
        const grad = c.createLinearGradient(0, 0, 0, H * 0.95);
        grad.addColorStop(0, "rgba(205, 255, 233, " + alpha + ")");
        grad.addColorStop(0.28, "rgba(164, 244, 214, " + (alpha * 0.62) + ")");
        grad.addColorStop(0.65, "rgba(112, 220, 201, " + (alpha * 0.22) + ")");
        grad.addColorStop(1, "rgba(94, 208, 195, 0)");
        c.fillStyle = grad;
        this._trapezoid(c, cx, topW, cx + dx, botW, H * 0.94);
        c.fill();
        c.globalAlpha = 0.55;
        this._trapezoid(c, cx, topW * 0.55, cx + dx, botW * 0.55, H * 0.94);
        c.fill();
        c.globalAlpha = 1;
      }
      c.restore();
    }

    _trapezoid(c, topCx, topW, botCx, botW, botY) {
      c.beginPath();
      c.moveTo(topCx - topW * 0.5, -4);
      c.lineTo(topCx + topW * 0.5, -4);
      c.lineTo(botCx + botW * 0.5, botY);
      c.lineTo(botCx - botW * 0.5, botY);
      c.closePath();
    }

    _drawDistant(c, t) {
      if (!this.distant.length) return;
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const period = W + 420 * scale;
      const baseX = ((t * 4.6 * scale + W * 0.16) % period + period) % period - 210 * scale;
      const centerY = H * 0.345 + Math.sin(t * 0.07) * H * 0.025;
      c.save();
      c.fillStyle = "#8bb7b0";
      for (const d of this.distant) {
        const x = baseX + d.ox * W + Math.sin(t * 0.24 + d.phase) * 15 * scale;
        if (x < -35 || x > W + 35) continue;
        const y = centerY + d.oy * H + Math.sin(t * 0.45 + d.phase) * 5 * scale;
        const s = d.size * scale * d.depth;
        c.save();
        c.translate(x, y);
        c.globalAlpha = 0.15 * d.alpha;
        c.scale(s, s);
        c.beginPath();
        c.ellipse(0, 0, 3.6, 1.05, 0, 0, TAU);
        c.fill();
        const wag = Math.sin(t * 5.5 + d.phase) * 0.7;
        c.beginPath();
        c.moveTo(-3.1, 0);
        c.lineTo(-6.2, -2.3 + wag);
        c.lineTo(-5.3, 0 + wag * 0.4);
        c.lineTo(-6.2, 2.3 + wag);
        c.closePath();
        c.fill();
        c.restore();
      }
      c.restore();
    }

    _drawPlants(c, t, layer) {
      const W = this.W;
      for (const p of this.plants) {
        if (p.layer !== layer) continue;
        const sway1 = Math.sin(t * p.speed + p.phase) * p.sway;
        const sway2 = Math.sin(t * p.speed * 0.43 + p.phase * 1.7) * p.sway * 0.35;
        const tipX = clamp(p.x + p.lean + sway1 + sway2, -0.1 * W, W * 1.1);
        const tipY = p.baseY - p.len;
        const dir = tipX - p.x;
        const mid1x = p.x + dir * 0.16 + Math.sin(t * p.speed * 0.7 + p.phase + 1.1) * p.sway * 0.2;
        const mid1y = p.baseY - p.len * 0.38;
        const mid2x = p.x + dir * 0.66;
        const mid2y = p.baseY - p.len * 0.73;
        const w = p.width;

        const g = c.createLinearGradient(p.x, p.baseY, tipX, tipY);
        g.addColorStop(0, p.colors[0]);
        g.addColorStop(0.55, p.colors[1]);
        g.addColorStop(1, p.colors[2]);
        c.beginPath();
        c.moveTo(p.x - w, p.baseY);
        c.bezierCurveTo(mid1x - w * 0.72, mid1y, mid2x - w * 0.24, mid2y, tipX, tipY);
        c.bezierCurveTo(mid2x + w * 0.2, mid2y, mid1x + w * 0.68, mid1y, p.x + w, p.baseY);
        c.closePath();
        c.fillStyle = g;
        c.globalAlpha = layer === "front" ? 0.95 : 0.88;
        c.fill();
        c.globalAlpha = layer === "front" ? 0.3 : 0.2;
        c.beginPath();
        c.moveTo(p.x, p.baseY);
        c.bezierCurveTo(mid1x, mid1y, mid2x, mid2y, tipX, tipY);
        c.strokeStyle = p.colors[2];
        c.lineWidth = Math.max(0.6, w * 0.12);
        c.stroke();
        c.globalAlpha = 1;
      }
    }

    _drawCaustics(c) {
      if (!this._causticCanvas) return;
      const W = this.W;
      const H = this.H;
      const tex = this._causticCanvas;
      const strength = 1 - this.night * 0.5;
      c.save();
      c.globalCompositeOperation = "screen";
      c.globalAlpha = 0.07 * strength;
      c.drawImage(tex, 0, H * 0.46, W, H * 0.56);
      c.save();
      c.beginPath();
      c.rect(0, H * 0.78, W, H * 0.23);
      c.clip();
      c.globalAlpha = 0.26 * strength;
      c.drawImage(tex, 0, H * 0.72, W, H * 0.3);
      c.restore();
      c.restore();
    }

    _drawSeaFan(c, t) {
      const f = this.fan;
      if (!f) return;
      const height = f.height;
      const swayAt = (x, y) => {
        const h = clamp(-y / height, 0, 1.25);
        return (
          Math.sin(t * 0.55 + h * 2.3) * f.sway * Math.pow(h, 1.45) +
          Math.sin(t * 0.31 + h * 4.1 + x * 0.009) * f.sway * 0.25 * Math.pow(h, 1.2)
        );
      };
      c.save();
      c.translate(f.anchorX, f.anchorY);
      c.lineCap = "round";
      const g = c.createLinearGradient(0, 0, 0, -height * 0.92);
      g.addColorStop(0, "rgba(76, 43, 60, 0.8)");
      g.addColorStop(0.5, "rgba(152, 92, 112, 0.92)");
      g.addColorStop(1, "rgba(220, 154, 173, 0.95)");
      c.strokeStyle = g;
      for (const s of f.segs) {
        c.beginPath();
        c.moveTo(s.x1 + swayAt(s.x1, s.y1), s.y1);
        c.lineTo(s.x2 + swayAt(s.x2, s.y2), s.y2);
        c.lineWidth = s.w;
        c.stroke();
      }
      c.strokeStyle = "rgba(255, 220, 224, 0.28)";
      for (let i = 0; i < f.segs.length; i++) {
        const s = f.segs[i];
        if (s.w < 0.7) continue;
        c.beginPath();
        c.moveTo(s.x1 + swayAt(s.x1, s.y1) - s.w * 0.16, s.y1 - 0.5);
        c.lineTo(s.x2 + swayAt(s.x2, s.y2) - s.w * 0.16, s.y2 - 0.5);
        c.lineWidth = Math.max(0.5, s.w * 0.3);
        c.stroke();
      }

      c.fillStyle = "rgba(247, 192, 204, 0.9)";
      for (const tip of f.tips) {
        c.beginPath();
        c.arc(tip.x + swayAt(tip.x, tip.y), tip.y, Math.max(1.2, height * 0.0085), 0, TAU);
        c.fill();
      }
      c.restore();
    }

    _drawAnemone(c, t) {
      const a = this.anemone;
      if (!a) return;
      const r = a.radius;

      // Foot / oral disc
      c.save();
      c.translate(a.x, a.y);
      c.scale(1, 0.42);
      const bg = c.createRadialGradient(-r * 0.25, -r * 0.3, 0, 0, 0, r * 1.05);
      bg.addColorStop(0, "rgba(116, 62, 86, 0.95)");
      bg.addColorStop(0.65, "rgba(91, 48, 72, 0.96)");
      bg.addColorStop(1, "rgba(45, 29, 45, 0.82)");
      c.fillStyle = bg;
      c.beginPath();
      c.arc(0, 0, r * 1.02, 0, TAU);
      c.fill();
      c.restore();

      c.save();
      c.lineCap = "round";
      for (const tn of this.anemoneTentacles) {
        const sway = Math.sin(t * 0.88 + tn.phase) * r * 0.17 + Math.sin(t * 0.37 + tn.phase * 1.7) * r * 0.07;
        const sway2 = Math.sin(t * 0.72 + tn.phase + 1.2) * r * 0.09;
        const len = tn.len * (1 + 0.035 * Math.sin(t * 0.55 + tn.phase));
        const dir = tn.dir + tn.bend * 0.1;
        const ex = tn.bx + Math.cos(dir) * len + sway;
        const ey = tn.by + Math.sin(dir) * len;
        const mx = tn.bx + Math.cos(dir) * len * 0.54 + sway2;
        const my = tn.by + Math.sin(dir) * len * 0.54 + sway * 0.14;
        c.beginPath();
        c.moveTo(tn.bx, tn.by);
        c.quadraticCurveTo(mx, my, ex, ey);
        c.strokeStyle = tn.color;
        c.lineWidth = tn.w;
        c.globalAlpha = 0.9;
        c.stroke();
        c.globalAlpha = 0.42;
        c.beginPath();
        c.moveTo(tn.bx - tn.w * 0.18, tn.by);
        c.quadraticCurveTo(mx - tn.w * 0.24, my, ex - tn.w * 0.16, ey);
        c.strokeStyle = "#ffe2e5";
        c.lineWidth = Math.max(0.7, tn.w * 0.22);
        c.stroke();
        c.globalAlpha = 0.95;
        c.beginPath();
        c.arc(ex, ey, tn.w * 0.88, 0, TAU);
        c.fillStyle = "#f1c1cf";
        c.fill();
        c.beginPath();
        c.arc(ex - tn.w * 0.26, ey - tn.w * 0.26, tn.w * 0.3, 0, TAU);
        c.fillStyle = "rgba(255, 244, 245, 0.8)";
        c.fill();
      }
      c.globalAlpha = 1;
      c.restore();
    }

    _drawFishShadows(c) {
      const H = this.H;
      const sy = this.sandTop;
      for (const f of this.fish) {
        const dy = sy(f.x) - f.y;
        const k = 1 - dy / (H * 0.46);
        if (k <= 0.02) continue;
        const strength = Math.pow(clamp(k, 0, 1), 1.3);
        const rx = f.size * (0.38 + 0.35 * (1 - k));
        const ry = Math.max(1.6, f.size * 0.075 * (0.7 + (1 - k) * 0.7));
        const px = f.x + f.size * 0.14;
        const py = sy(px) + 2;
        for (let i = 3; i >= 1; i--) {
          c.beginPath();
          c.ellipse(px, py, rx * (0.8 + i * 0.15), ry * (0.8 + i * 0.2), 0.02, 0, TAU);
          c.fillStyle = "rgba(0, 12, 17, " + (0.05 * strength * (1 - i * 0.16)) + ")";
          c.fill();
        }
      }
    }

    _drawFish(c, t) {
      const fish = this.fishDrawOrder || this.fish;
      for (const f of fish) {
        window.Tidewater.FishArt.draw(c, f, t);
      }
    }

    _drawPellets(c) {
      const scale = this.scale;
      for (const p of this.pellets) {
        if (p.eaten) continue;
        const fade = p.life < 1.6 ? Math.max(0, p.life / 1.6) : 1;
        c.save();
        c.globalAlpha = fade;
        if (!p.resting) {
          c.beginPath();
          c.ellipse(p.x + 0.8, p.y + 1.3, p.size * 0.9, p.size * 0.48, 0, 0, TAU);
          c.fillStyle = "rgba(0, 10, 14, 0.22)";
          c.fill();
        }
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.beginPath();
        c.ellipse(0, 0, p.size, p.size * 0.78, 0, 0, TAU);
        c.fillStyle = p.color;
        c.fill();
        c.strokeStyle = "rgba(78, 43, 16, 0.4)";
        c.lineWidth = Math.max(0.7, p.size * 0.17);
        c.stroke();
        c.beginPath();
        c.arc(-p.size * 0.28, -p.size * 0.3, p.size * 0.28, 0, TAU);
        c.fillStyle = "rgba(255, 244, 208, 0.66)";
        c.fill();
        c.restore();
      }
    }

    _drawRipples(c) {
      for (const r of this.ripples) {
        const p = clamp(r.age / r.life, 0, 1);
        const ei = 1 - Math.pow(1 - p, 2.2);
        const rad = lerp(r.r0, r.r1, ei);
        const alpha = Math.pow(1 - p, 2) * r.alpha;
        c.save();
        c.translate(r.x, r.y);
        c.scale(1, r.aspect);
        c.beginPath();
        c.arc(0, 0, rad, 0, TAU);
        c.strokeStyle = "rgba(225, 251, 243, " + alpha + ")";
        c.lineWidth = 1.25 + (1 - p) * 0.7;
        c.stroke();
        c.beginPath();
        c.arc(0, 0, Math.max(0.1, rad * 0.6), 0, TAU);
        c.strokeStyle = "rgba(225, 251, 243, " + (alpha * 0.42) + ")";
        c.lineWidth = 0.8;
        c.stroke();
        c.restore();
      }
    }

    _drawStreaks(c) {
      for (const s of this.streaks) {
        const p = clamp(s.age / s.life, 0, 1);
        const alpha = Math.sin(p * Math.PI) * 0.32;
        const x1 = s.x - Math.cos(s.angle) * s.len * (0.3 + p * 0.7);
        const y1 = s.y - Math.sin(s.angle) * s.len * (0.3 + p * 0.7);
        const x2 = s.x + Math.cos(s.angle) * s.len * (0.5 - p * 0.2);
        const y2 = s.y + Math.sin(s.angle) * s.len * (0.5 - p * 0.2);
        const mx = (x1 + x2) / 2 - Math.sin(s.angle) * s.bend;
        const my = (y1 + y2) / 2 + Math.cos(s.angle) * s.bend;
        c.beginPath();
        c.moveTo(x1, y1);
        c.quadraticCurveTo(mx, my, x2, y2);
        c.strokeStyle = "rgba(208, 250, 242, " + alpha + ")";
        c.lineWidth = 1.1;
        c.lineCap = "round";
        c.stroke();
      }
    }

    _drawBubbles(c) {
      for (const b of this.bubbles) {
        const lifeFade = Math.min(1, (b.life - b.age) / 1.2, b.age / 0.25 + 0.2);
        const a = Math.max(0, lifeFade) * 0.9;
        c.save();
        c.globalAlpha = a;
        const g = c.createRadialGradient(-b.r * 0.3, -b.r * 0.32, 0, 0, 0, b.r);
        g.addColorStop(0, "rgba(230, 255, 251, 0.14)");
        g.addColorStop(0.72, "rgba(198, 243, 241, 0.035)");
        g.addColorStop(1, "rgba(219, 255, 252, 0.14)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, TAU);
        c.fill();
        c.strokeStyle = "rgba(210, 250, 248, 0.52)";
        c.lineWidth = Math.max(0.75, b.r * 0.13);
        c.stroke();
        c.beginPath();
        c.arc(b.x - b.r * 0.34, b.y - b.r * 0.36, b.r * 0.26, 0.15, 1.75);
        c.strokeStyle = "rgba(255, 255, 255, 0.7)";
        c.lineWidth = Math.max(0.7, b.r * 0.11);
        c.stroke();
        c.restore();
      }
    }

    _drawMotes(c, t) {
      c.save();
      for (const m of this.motes) {
        const x = m.x + Math.sin(t * 0.068 + m.phase) * m.drift + Math.sin(t * 0.19 + m.phase * 2.2) * m.drift * 0.22;
        const y = ((m.y - t * m.rise + this.H * 3) % (this.H * 0.94)) + this.H * 0.02;
        const tw = 0.72 + 0.28 * Math.sin(t * m.twinkle + m.phase * 3.1);
        c.globalAlpha = m.a * tw;
        c.fillStyle = "#d5fff2";
        c.beginPath();
        c.arc(x, y, m.r, 0, TAU);
        c.fill();
      }
      c.restore();
    }

    _drawSparkles(c) {
      c.save();
      c.globalCompositeOperation = "screen";
      for (const s of this.sparkles) {
        const p = clamp(s.age / s.life, 0, 1);
        const alpha = Math.sin(p * Math.PI * 0.85 + 0.1) * (1 - p * 0.25);
        c.save();
        c.translate(s.x, s.y);
        c.rotate(s.rot);
        c.globalAlpha = alpha;
        c.fillStyle = s.color;
        const z = s.size * (1 - p * 0.35);
        c.beginPath();
        c.moveTo(0, -z);
        c.quadraticCurveTo(z * 0.16, -z * 0.16, z, 0);
        c.quadraticCurveTo(z * 0.16, z * 0.16, 0, z);
        c.quadraticCurveTo(-z * 0.16, z * 0.16, -z, 0);
        c.quadraticCurveTo(-z * 0.16, -z * 0.16, 0, -z);
        c.fill();
        c.restore();
      }
      c.restore();
    }

    _drawMood(c) {
      if (this.night <= 0.001) return;
      const W = this.W;
      const H = this.H;
      const n = this.night;
      c.save();
      c.globalCompositeOperation = "multiply";
      c.fillStyle = "rgb(" + Math.round(255 - 124 * n) + "," + Math.round(255 - 99 * n) + "," + Math.round(255 - 50 * n) + ")";
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "screen";
      const g = c.createRadialGradient(W * 0.42, -H * 0.24, 0, W * 0.42, -H * 0.24, W * 0.95);
      g.addColorStop(0, "rgba(105, 157, 232, " + 0.17 * n + ")");
      g.addColorStop(0.55, "rgba(35, 84, 156, " + 0.085 * n + ")");
      g.addColorStop(1, "rgba(8, 30, 74, 0)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      c.restore();
    }

    _drawGlass(c, t) {
      const W = this.W;
      const H = this.H;
      c.save();
      // Top water shimmer
      c.globalCompositeOperation = "screen";
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        for (let x = -20; x <= W + 20; x += 18) {
          const y = H * (0.006 + k * 0.004) + Math.sin(x * 0.014 + t * (0.42 + k * 0.1) + k * 1.4) * (1.2 + k * 0.4) + Math.sin(x * 0.037 - t * 0.3) * 0.7;
          if (x <= -20) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.strokeStyle = "rgba(204, 255, 240, " + (0.15 - k * 0.04) + ")";
        c.lineWidth = 1.2 - k * 0.25;
        c.stroke();
      }
      c.globalCompositeOperation = "source-over";

      // A long, soft reflection across the front glass
      const sheen = c.createLinearGradient(0, 0, W * 0.88, H);
      sheen.addColorStop(0.08, "rgba(255, 255, 255, 0)");
      sheen.addColorStop(0.17, "rgba(223, 255, 248, 0.036)");
      sheen.addColorStop(0.24, "rgba(223, 255, 248, 0.014)");
      sheen.addColorStop(0.34, "rgba(223, 255, 248, 0)");
      c.fillStyle = sheen;
      c.fillRect(0, 0, W, H);

      // Vignette
      const v = c.createRadialGradient(W * 0.48, H * 0.46, Math.min(W, H) * 0.22, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
      v.addColorStop(0, "rgba(0, 8, 14, 0)");
      v.addColorStop(0.62, "rgba(0, 8, 14, 0.12)");
      v.addColorStop(1, "rgba(0, 6, 12, 0.56)");
      c.fillStyle = v;
      c.fillRect(0, 0, W, H);

      const topShade = c.createLinearGradient(0, 0, 0, H * 0.11);
      topShade.addColorStop(0, "rgba(0, 14, 20, 0.22)");
      topShade.addColorStop(1, "rgba(0, 14, 20, 0)");
      c.fillStyle = topShade;
      c.fillRect(0, 0, W, H * 0.11);
      c.restore();
    }
  }

  window.Tidewater = window.Tidewater || {};
  window.Tidewater.Aquarium = Aquarium;
  window.Tidewater.computeNightTarget = computeNightTarget;
})();
