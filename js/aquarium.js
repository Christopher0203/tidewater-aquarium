/* TIDEWATER v7.0.0 — 清溪鱼市
   A stream-tank biotope: rounded river stones, leaf litter, driftwood, Vallisneria,
   Cryptocoryne and Anubias. Fish bend and undulate, hover upstream, dart for food,
   and follow a finger-held lure. All scene art is painted procedurally with Canvas 2D. */
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const HOLD_MS = 380;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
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
        p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
        p2[0], p2[1]
      );
    }
    c.closePath();
  }
  function traceOpen(c, pts) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
      const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
      c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const last = pts[pts.length - 1];
    c.lineTo(last[0], last[1]);
  }
  function sampleCurve(pts, steps) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(n - 1, i + 2)];
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push([
          0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
        ]);
      }
    }
    out.push([pts[n - 1][0], pts[n - 1][1]]);
    return out;
  }
  function blobPoints(cx, cy, rx, ry, rng, count) {
    const pts = [];
    const n = count || 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const j = 0.86 + rng() * 0.24;
      pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]);
    }
    return pts;
  }
  function softSpot(c, x, y, rx, ry, inner, outer) {
    c.save();
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, inner);
    g.addColorStop(0.6, inner);
    g.addColorStop(1, outer || "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, rx, 0, TAU);
    c.fill();
    c.restore();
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
  /* Stream-tank hardscape painting                                     */
  /* ------------------------------------------------------------------ */

  const STONES = [
    { light: "#b6ad8e", mid: "#7e806b", dark: "#394b45" },
    { light: "#c6ad7e", mid: "#927a5a", dark: "#463a2e" },
    { light: "#a7b3a2", mid: "#66776d", dark: "#2c4241" },
    { light: "#b69776", mid: "#7e614b", dark: "#3d2f2a" },
    { light: "#d0c7a4", mid: "#8d8c6c", dark: "#45564c" },
    { light: "#8e9584", mid: "#555e52", dark: "#1f3736" }
  ];

  function paintMossCluster(c, cx, cy, rx, ry, rng, amount) {
    c.save();
    for (let k = 0; k < 3; k++) {
      softSpot(c, cx + (rng() - 0.5) * rx * 0.7, cy + (rng() - 0.5) * ry * 0.7, rx * (0.62 + rng() * 0.36), ry * (0.6 + rng() * 0.36), "rgba(92, 111, 60, 0.36)", "rgba(92, 111, 60, 0)");
    }
    const cols = ["#7f9054", "#687c48", "#596f3d", "#92985d", "#6d824b"];
    const n = Math.round(amount * 18);
    for (let i = 0; i < n; i++) {
      const a = rng() * TAU;
      const rr = Math.sqrt(rng());
      c.globalAlpha = 0.25 + rng() * 0.4;
      c.fillStyle = cols[Math.floor(rng() * cols.length)];
      c.beginPath();
      c.ellipse(cx + Math.cos(a) * rr * rx, cy + Math.sin(a) * rr * ry, 1.0 + rng() * 2.4, 0.7 + rng() * 1.5, rng() * TAU, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function paintBoulder(c, pts, style, rng, mossAmount, scale) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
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
    const g = c.createLinearGradient(minX + w * 0.28, minY, minX + w * 0.62, maxY);
    g.addColorStop(0, style.top);
    g.addColorStop(0.36, style.mid);
    g.addColorStop(1, style.bottom);
    c.fillStyle = g;
    c.fillRect(minX - 10, minY - 10, w + 20, h + 20);

    const lit = c.createRadialGradient(minX + w * 0.32, minY + h * 0.1, 1, minX + w * 0.32, minY + h * 0.1, w * 0.75);
    lit.addColorStop(0, style.light);
    lit.addColorStop(0.55, "rgba(228, 228, 182, 0.04)");
    lit.addColorStop(1, "rgba(228, 228, 182, 0)");
    c.fillStyle = lit;
    c.fillRect(minX, minY, w, h);

    // Mineral facets and water-worn planes
    for (let i = 0; i < 11; i++) {
      const x = lerp(minX, maxX, rng());
      const y = lerp(minY, maxY, rng());
      const rx = Math.max(8, w * (0.07 + rng() * 0.14));
      const ry = Math.max(5, h * (0.035 + rng() * 0.08));
      c.beginPath();
      c.ellipse(x, y, rx, ry, rng() * 0.7 - 0.35, 0, TAU);
      c.fillStyle = rng() < 0.5 ? "rgba(5, 18, 19, 0.17)" : "rgba(225, 225, 183, 0.06)";
      c.fill();
    }

    // Eroded bands
    for (let i = 0; i < 4; i++) {
      const y0 = lerp(minY + h * 0.15, maxY - h * 0.2, rng());
      c.beginPath();
      c.moveTo(minX, y0 + rng() * 10);
      c.bezierCurveTo(minX + w * 0.28, y0 - 8, minX + w * 0.62, y0 + 12, maxX, y0 - 4);
      c.strokeStyle = rng() < 0.5 ? "rgba(246, 236, 198, 0.055)" : "rgba(4, 16, 18, 0.14)";
      c.lineWidth = 1 + rng() * 2.2;
      c.stroke();
    }

    // A couple of hairline cracks
    const cracks = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < cracks; i++) {
      let x = lerp(minX + w * 0.15, maxX - w * 0.12, rng());
      let y = lerp(minY + h * 0.08, minY + h * 0.45, rng());
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (rng() - 0.48) * w * 0.035;
        y += h * 0.055;
        c.lineTo(x, y);
      }
      c.strokeStyle = "rgba(3, 13, 15, 0.36)";
      c.lineWidth = 1.1;
      c.lineCap = "round";
      c.stroke();
    }

    // Fine grain and speckles
    const grains = Math.min(190, Math.round((w * h) / 400));
    for (let i = 0; i < grains; i++) {
      const x = lerp(minX, maxX, rng());
      const y = lerp(minY, maxY, rng());
      const s = 0.45 + rng() * 1.4;
      c.beginPath();
      c.ellipse(x, y, s, s * 0.5, rng() * 3, 0, TAU);
      c.fillStyle = rng() < 0.55 ? "rgba(3, 13, 17, 0.22)" : "rgba(242, 236, 197, 0.12)";
      c.fill();
    }

    // Moss gathers on the upper faces
    for (let i = 0; i < mossAmount; i++) {
      const mx = lerp(minX + w * 0.08, maxX - w * 0.08, rng());
      const my = lerp(minY + h * 0.04, minY + h * 0.38, rng());
      paintMossCluster(c, mx, my, (0.055 + rng() * 0.07) * w, (0.035 + rng() * 0.055) * h, rng, 3 + rng() * 3);
    }

    // Base shade
    const shade = c.createLinearGradient(0, maxY - h * 0.3, 0, maxY + 2);
    shade.addColorStop(0, "rgba(0, 9, 13, 0)");
    shade.addColorStop(1, "rgba(0, 8, 12, 0.38)");
    c.fillStyle = shade;
    c.fillRect(minX - 2, maxY - h * 0.36, w + 4, h * 0.42);
    c.restore();

    c.save();
    smoothClosedPath(c, pts);
    c.strokeStyle = "rgba(247, 236, 195, 0.16)";
    c.lineWidth = 1.15;
    c.stroke();
    c.restore();
  }

  function paintPebble(c, x, y, rx, ry, rot, pal, rng) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    // Soft contact shadow, slightly down-current
    c.beginPath();
    c.ellipse(rx * 0.26, ry * 0.38, rx * 1.12, ry * 0.62, 0, 0, TAU);
    c.fillStyle = "rgba(0, 10, 13, 0.26)";
    c.fill();
    const g = c.createLinearGradient(-rx * 0.45, -ry, rx * 0.6, ry);
    g.addColorStop(0, pal.light);
    g.addColorStop(0.5, pal.mid);
    g.addColorStop(1, pal.dark);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    c.fillStyle = g;
    c.fill();

    c.save();
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    c.clip();
    softSpot(c, -rx * 0.28, -ry * 0.45, rx * 0.62, ry * 0.48, "rgba(255, 245, 208, 0.28)", "rgba(255, 245, 208, 0)");
    for (let i = 0; i < 3; i++) {
      softSpot(c, (rng() * 2 - 1) * rx * 0.6, (rng() * 2 - 1) * ry * 0.5, rx * (0.15 + rng() * 0.22), ry * (0.1 + rng() * 0.15), rng() < 0.5 ? "rgba(5, 19, 20, 0.24)" : "rgba(255, 236, 192, 0.15)", "rgba(0,0,0,0)");
    }
    c.restore();

    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    c.strokeStyle = "rgba(6, 15, 15, 0.35)";
    c.lineWidth = Math.max(0.6, rx * 0.055);
    c.stroke();
    c.beginPath();
    c.ellipse(0, 0, rx * 0.82, ry * 0.8, 0, Math.PI * 1.05, Math.PI * 1.68);
    c.strokeStyle = "rgba(255, 247, 216, 0.3)";
    c.lineWidth = Math.max(0.55, rx * 0.06);
    c.lineCap = "round";
    c.stroke();
    c.restore();
  }

  function paintLeafLitter(c, x, y, size, rot, pal, rng) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.fillStyle = "rgba(0, 10, 12, 0.22)";
    c.beginPath();
    c.ellipse(1.5, size * 0.28, size * 0.9, size * 0.26, 0, 0, TAU);
    c.fill();
    const g = c.createLinearGradient(-size, 0, size, 0);
    g.addColorStop(0, pal[0]);
    g.addColorStop(0.5, pal[1]);
    g.addColorStop(1, pal[2]);
    c.beginPath();
    c.moveTo(-size, 0);
    c.bezierCurveTo(-size * 0.5, -size * 0.4, size * 0.5, -size * 0.4, size, 0);
    c.bezierCurveTo(size * 0.45, size * 0.36, -size * 0.5, size * 0.36, -size, 0);
    c.closePath();
    c.fillStyle = g;
    c.fill();
    c.save();
    c.clip();
    c.strokeStyle = "rgba(56, 34, 21, 0.42)";
    c.lineWidth = Math.max(0.7, size * 0.055);
    c.beginPath();
    c.moveTo(-size, 0);
    c.quadraticCurveTo(0, size * 0.08, size, 0);
    c.stroke();
    for (let i = -3; i <= 3; i++) {
      if (!i) continue;
      c.beginPath();
      c.moveTo(i * size * 0.22, 0);
      c.lineTo(i * size * 0.3 + size * 0.1, -size * 0.26);
      c.strokeStyle = "rgba(56, 34, 21, 0.26)";
      c.lineWidth = Math.max(0.5, size * 0.03);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = "rgba(45, 28, 19, 0.35)";
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(-size, 0);
    c.bezierCurveTo(-size * 0.5, -size * 0.4, size * 0.5, -size * 0.4, size, 0);
    c.bezierCurveTo(size * 0.45, size * 0.36, -size * 0.5, size * 0.36, -size, 0);
    c.stroke();
    c.restore();
  }

  function paintWoodBranch(c, pts, w0, w1, rng, tone) {
    const cl = sampleCurve(pts, 7);
    const n = cl.length;
    const left = [];
    const right = [];
    const widths = [];
    const seed = rng() * 10;
    for (let i = 0; i < n; i++) {
      const a = cl[Math.max(0, i - 1)];
      const b = cl[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0];
      let ty = b[1] - a[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      const t = i / (n - 1);
      const w = lerp(w0, w1, Math.pow(t, 0.88)) * (1 + 0.055 * Math.sin(t * 15 + seed) + 0.025 * Math.sin(t * 29 + seed * 2));
      widths.push(w);
      left.push([cl[i][0] - ty * w * 0.5, cl[i][1] + tx * w * 0.5]);
      right.push([cl[i][0] + ty * w * 0.5, cl[i][1] - tx * w * 0.5]);
    }
    const end = cl[n - 1];
    const prev = cl[n - 2];
    const et = Math.hypot(end[0] - prev[0], end[1] - prev[1]) || 1;
    const tip = [end[0] + (end[0] - prev[0]) * 0.35, end[1] + (end[1] - prev[1]) * 0.35];

    function limbPath() {
      c.beginPath();
      c.moveTo(left[0][0], left[0][1]);
      for (let i = 1; i < n; i++) c.lineTo(left[i][0], left[i][1]);
      c.lineTo(tip[0], tip[1]);
      for (let i = n - 1; i >= 0; i--) c.lineTo(right[i][0], right[i][1]);
      c.closePath();
    }

    c.save();
    // Soft cast shadow under the limb
    c.save();
    c.translate(w0 * 0.05, w0 * 0.15);
    limbPath();
    c.fillStyle = "rgba(3, 8, 7, 0.42)";
    c.fill();
    c.restore();

    const minY = Math.min(...cl.map((p) => p[1]));
    const maxY = Math.max(...cl.map((p) => p[1]));
    limbPath();
    c.fillStyle = vGradient(c, minY, maxY, tone === 0
      ? [[0, "#6d5338"], [0.3, "#523c2b"], [0.72, "#38291d"], [1, "#211710"]]
      : tone === 1
        ? [[0, "#614a34"], [0.4, "#473322"], [1, "#281c14"]]
        : [[0, "#5a442f"], [0.45, "#402e20"], [1, "#241912"]]);
    c.fill();

    c.save();
    limbPath();
    c.clip();
    // Warm lit edge, as if light fell across the upper grain
    for (let pass = 0; pass < 2; pass++) {
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const k = pass ? 0.26 : 0.4;
        const w = widths[i];
        const x = cl[i][0] - w * k * 0.7;
        const y = cl[i][1] - w * k;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = pass ? "rgba(228, 191, 132, 0.16)" : "rgba(12, 8, 6, 0.26)";
      c.lineWidth = pass ? Math.max(1.1, w0 * 0.11) : Math.max(1.2, w0 * 0.08);
      c.lineCap = "round";
      c.lineJoin = "round";
      c.stroke();
    }
    // Bark grooves follow the taper
    for (let k = -2; k <= 2; k++) {
      if (k === 0) continue;
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const a = cl[Math.max(0, i - 1)];
        const b = cl[Math.min(n - 1, i + 1)];
        const tx = b[0] - a[0];
        const ty = b[1] - a[1];
        const tl = Math.hypot(tx, ty) || 1;
        const off = widths[i] * k * 0.135;
        const x = cl[i][0] - (ty / tl) * off;
        const y = cl[i][1] + (tx / tl) * off;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = k % 2 ? "rgba(19, 12, 8, 0.3)" : "rgba(223, 184, 122, 0.12)";
      c.lineWidth = Math.max(0.6, w0 * (0.022 + rng() * 0.016));
      c.lineCap = "round";
      c.stroke();
    }
    // Fine pore flecks
    for (let i = 0; i < 55; i++) {
      const idx = Math.floor(rng() * n);
      const w = widths[idx];
      c.beginPath();
      c.ellipse(cl[idx][0] + (rng() - 0.5) * w * 0.8, cl[idx][1] + (rng() - 0.5) * w * 0.5, 0.7 + rng() * 1.3, 0.4 + rng() * 0.6, rng() * 3, 0, TAU);
      c.fillStyle = rng() < 0.55 ? "rgba(12, 8, 6, 0.34)" : "rgba(228, 190, 127, 0.14)";
      c.fill();
    }
    // One old knot on the main limb
    if (tone === 0) {
      const i = Math.floor(n * 0.48);
      const w = widths[i];
      c.save();
      c.translate(cl[i][0], cl[i][1]);
      c.rotate(-0.55);
      c.beginPath();
      c.ellipse(0, 0, w * 0.21, w * 0.125, 0, 0, TAU);
      c.fillStyle = "rgba(16, 10, 7, 0.82)";
      c.fill();
      c.strokeStyle = "rgba(202, 160, 102, 0.27)";
      c.lineWidth = 1.1;
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, w * 0.105, w * 0.055, 0, 0, TAU);
      c.strokeStyle = "rgba(181, 132, 82, 0.25)";
      c.lineWidth = 0.9;
      c.stroke();
      c.restore();
    }
    c.restore();

    // A little darker rim along the underside
    c.beginPath();
    for (let i = 0; i < n; i++) {
      if (i === 0) c.moveTo(right[i][0], right[i][1]);
      else c.lineTo(right[i][0], right[i][1]);
    }
    c.strokeStyle = "rgba(6, 6, 5, 0.32)";
    c.lineWidth = Math.max(1, w0 * 0.045);
    c.lineCap = "round";
    c.stroke();

    // Muted moss cushions on the upper side
    const cushions = Math.max(1, Math.round(w0 / 18));
    for (let i = 0; i < cushions; i++) {
      const t = 0.16 + rng() * 0.7;
      const idx = Math.min(n - 1, Math.floor(t * (n - 1)));
      const w = widths[idx];
      paintMossCluster(c, cl[idx][0] - w * 0.18, cl[idx][1] - w * 0.2, w * (0.24 + rng() * 0.16), w * (0.14 + rng() * 0.1), rng, 1.4 + rng() * 1.2);
    }
    c.restore();
    void et;
  }

  function vGradient(c, y0, y1, stops) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }

  /* ------------------------------------------------------------------ */
  /* Aquarium                                                           */
  /* ------------------------------------------------------------------ */

  class Aquarium {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.ctx.imageSmoothingEnabled = true;
      this.ctx.imageSmoothingQuality = "high";
      this.options = options || {};
      this.postProcessor = null;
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
      this.onStrike = null;
      this.onLureStart = null;
      this.onLureEnd = null;

      this.fish = [];
      this.pellets = [];
      this.bubbles = [];
      this.ripples = [];
      this.sparkles = [];
      this.ribbons = [];
      this.leaves = [];
      this.motes = [];
      this.distant = [];
      this.perches = [];
      this.schoolCenter = null;
      this.lure = null;
      this.press = null;
      this._fishSeeded = false;
      this._firstFrameDone = false;
      this._causticTick = -1;
      this._causticCanvas = null;
      this._causticCtx = null;
      this.photoBackdrop = null;
      this.photoBackdropReady = false;
      this._photoBackdropPending = false;
      this.photoPerchSpecs = [
        [0.185, 0.79, 0.03],
        [0.405, 0.815, -0.04],
        [0.63, 0.815, 0.025],
        [0.855, 0.785, -0.025]
      ];
      this._frame = this._frame.bind(this);

      this._loadPhotoBackdrop();
      this.resize(true);
      this.start();
    }

    _loadPhotoBackdrop() {
      if (this._photoBackdropPending || this.photoBackdropReady) return;
      this._photoBackdropPending = true;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        this.photoBackdrop = img;
        this.photoBackdropReady = true;
        this._photoBackdropPending = false;
        this._installPhotoPerches(true);
      };
      img.onerror = () => { this._photoBackdropPending = false; };
      img.src = "assets/background/stream-tank.jpg";
    }

    _installPhotoPerches(reposition) {
      this.perches = this.photoPerchSpecs.map((p) => ({
        x: p[0] * this.W,
        y: p[1] * this.H,
        angle: p[2]
      }));
      if (!reposition) return;
      let gi = 0;
      for (const f of this.fish) {
        if (!f.benthic) continue;
        const perch = this.perches[gi % this.perches.length];
        gi++;
        f.perch = perch;
        f.hopTarget = null;
        f.x = perch.x;
        f.y = perch.y;
        f.angle = perch.angle;
        f.vx = 0;
        f.vy = 0;
        f.rest = 1.5 + Math.random() * 3.5;
        f.strikeT = 0;
      }
      this.schoolCenter.tx = this.W * 0.64;
      this.schoolCenter.ty = this.H * 0.35;
    }

    /* ---------- layout & building ---------- */

    resize(initial) {
      const oldW = this.W;
      const oldH = this.H;
      const W = Math.max(280, Math.floor(window.innerWidth || document.documentElement.clientWidth || 1));
      const H = Math.max(240, Math.floor(window.innerHeight || document.documentElement.clientHeight || 1));
      this.W = W;
      this.H = H;
      this.scale = clamp(Math.min(W / 900, H / 430), 0.68, 1.35);
      this.dpr = Math.min(Math.min(window.devicePixelRatio || 1, 2), Math.max(1, Math.sqrt(3600000 / (W * H))));
      this.canvas.width = Math.round(W * this.dpr);
      this.canvas.height = Math.round(H * this.dpr);
      this.flowSpeed = 11 * this.scale;
      this.awareness = clamp(Math.min(W, H) * 0.62, 170, 310);
      this.cancelInteraction();
      this._computeLayout();
      this._buildEnvironment();
      if (this.photoBackdropReady) this._installPhotoPerches(false);
      if (initial || !this._fishSeeded) {
        this._createFish();
        this._fishSeeded = true;
      } else this._rescaleFish(oldW, oldH);
      this._updateCausticCanvas(0, true);
      if (this.postProcessor) this.postProcessor.resize(W, H);
    }

    _computeLayout() {
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      this.sandTop = function (x) {
        const u = x / W;
        return H * (0.805 + Math.sin(u * 4.1 + 0.6) * 0.021 + Math.sin(u * 10.3 + 1.9) * 0.011);
      };
      const sy = this.sandTop;
      this.boulders = [
        { key: "left", cx: 0.07 * W, rx: 0.178 * W, ry: 0.202 * H, baseY: sy(0.07 * W) + 0.052 * H, style: 0, moss: 9 },
        { key: "right", cx: 0.925 * W, rx: 0.152 * W, ry: 0.152 * H, baseY: sy(0.925 * W) + 0.042 * H, style: 1, moss: 8 },
        { key: "stoneA", cx: 0.65 * W, rx: 0.063 * W, ry: 0.051 * H, baseY: sy(0.65 * W) + 0.012 * H, style: 2, moss: 3 },
        { key: "stoneB", cx: 0.365 * W, rx: 0.052 * W, ry: 0.032 * H, baseY: sy(0.365 * W) + 0.01 * H, style: 2, moss: 2 },
        { key: "stoneC", cx: 0.815 * W, rx: 0.04 * W, ry: 0.044 * H, baseY: sy(0.815 * W) + 0.012 * H, style: 3, moss: 2 }
      ];
      for (const b of this.boulders) {
        b.cy = b.baseY - b.ry * 0.55;
        b.top = b.cy - b.ry;
      }
      this.driftwood = [
        { pts: [[0.04 * W, 0.855 * H], [0.085 * W, 0.775 * H], [0.135 * W, 0.70 * H], [0.18 * W, 0.635 * H], [0.235 * W, 0.575 * H], [0.29 * W, 0.53 * H], [0.34 * W, 0.49 * H], [0.402 * W, 0.465 * H]], w0: Math.max(18, 0.045 * W), w1: Math.max(6, 0.013 * W), tone: 0 },
        { pts: [[0.255 * W, 0.555 * H], [0.27 * W, 0.48 * H], [0.29 * W, 0.41 * H], [0.318 * W, 0.355 * H]], w0: Math.max(10, 0.023 * W), w1: Math.max(3, 0.005 * W), tone: 1 },
        { pts: [[0.30 * W, 0.52 * H], [0.35 * W, 0.545 * H], [0.405 * W, 0.59 * H], [0.46 * W, 0.607 * H]], w0: Math.max(8, 0.019 * W), w1: Math.max(3, 0.0045 * W), tone: 1 },
        { pts: [[0.365 * W, 0.47 * H], [0.405 * W, 0.43 * H], [0.452 * W, 0.404 * H]], w0: Math.max(5, 0.011 * W), w1: Math.max(2, 0.003 * W), tone: 2 },
        { pts: [[0.142 * W, 0.69 * H], [0.13 * W, 0.642 * H], [0.127 * W, 0.598 * H], [0.142 * W, 0.572 * H]], w0: Math.max(5, 0.011 * W), w1: Math.max(2, 0.0025 * W), tone: 2 }
      ];
      this.perches = [];
    }

    _buildEnvironment() {
      this._paintStatic();
      this._buildRibbons();
      this._buildLeaves();
      this._buildMotes();
      this._buildDistant();
      this._setupCaustics();
    }

    _paintStatic() {
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const dpr = this.dpr;
      const sy = this.sandTop;
      const layer = document.createElement("canvas");
      layer.width = Math.round(W * dpr);
      layer.height = Math.round(H * dpr);
      const c = layer.getContext("2d");
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const rng = mulberry32(0x571ea3);

      // --- Warm, leaf-tinted water
      let g = c.createLinearGradient(W * 0.12, 0, W * 0.86, H);
      g.addColorStop(0, "#335646");
      g.addColorStop(0.27, "#244940");
      g.addColorStop(0.62, "#143633");
      g.addColorStop(1, "#071f24");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);

      const bloom = c.createRadialGradient(W * 0.38, -H * 0.25, 0, W * 0.38, -H * 0.25, Math.max(W * 0.78, H * 1.2));
      bloom.addColorStop(0, "rgba(255, 243, 188, 0.36)");
      bloom.addColorStop(0.25, "rgba(190, 208, 140, 0.17)");
      bloom.addColorStop(0.58, "rgba(70, 119, 85, 0.055)");
      bloom.addColorStop(1, "rgba(10, 41, 44, 0)");
      c.fillStyle = bloom;
      c.fillRect(0, 0, W, H);

      g = c.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, "rgba(4, 19, 20, 0.2)");
      g.addColorStop(0.25, "rgba(4, 19, 20, 0)");
      g.addColorStop(0.78, "rgba(4, 16, 18, 0)");
      g.addColorStop(1, "rgba(4, 16, 18, 0.21)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);

      // --- Hazy far bank
      const farShapes = [
        { pts: [[-0.08 * W, 0.68 * H], [0.02 * W, 0.60 * H], [0.08 * W, 0.57 * H], [0.16 * W, 0.59 * H], [0.23 * W, 0.64 * H], [0.28 * W, 0.72 * H], [0.32 * W, 0.83 * H], [0.35 * W, 0.94 * H], [-0.08 * W, 0.96 * H]], top: "rgba(36, 63, 50, 0.88)", bottom: "rgba(10, 33, 36, 0.95)" },
        { pts: [[0.3 * W, 0.86 * H], [0.4 * W, 0.77 * H], [0.58 * W, 0.75 * H], [0.73 * W, 0.79 * H], [0.82 * W, 0.87 * H], [0.85 * W, 0.94 * H], [0.3 * W, 0.96 * H]], top: "rgba(31, 58, 48, 0.82)", bottom: "rgba(9, 31, 35, 0.94)" },
        { pts: [[0.72 * W, 0.86 * H], [0.8 * W, 0.71 * H], [0.86 * W, 0.64 * H], [0.93 * W, 0.60 * H], [1.04 * W, 0.55 * H], [1.08 * W, 0.56 * H], [1.08 * W, 0.95 * H], [0.72 * W, 0.95 * H]], top: "rgba(32, 59, 49, 0.9)", bottom: "rgba(8, 29, 35, 0.95)" }
      ];
      for (const far of farShapes) {
        const fg = c.createLinearGradient(0, 0.5 * H, 0, 0.95 * H);
        fg.addColorStop(0, far.top);
        fg.addColorStop(1, far.bottom);
        smoothClosedPath(c, far.pts);
        c.fillStyle = fg;
        c.fill();
      }
      g = c.createLinearGradient(0, H * 0.3, 0, H * 0.9);
      g.addColorStop(0, "rgba(72, 112, 84, 0)");
      g.addColorStop(1, "rgba(30, 72, 58, 0.2)");
      c.fillStyle = g;
      c.fillRect(0, H * 0.3, W, H * 0.62);

      // --- Big river-worn boulders (drawn before gravel so their feet settle into it)
      this.perches = [];
      const perchOrder = ["stoneA", "right", "stoneB", "left"];
      for (const b of this.boulders) {
        const bRng = mulberry32(0x1000 + b.key.length * 7919 + b.style * 13);
        const pts = blobPoints(b.cx, b.cy, b.rx, b.ry, bRng, 14);
        const style = b.style === 0
          ? { top: "#66715d", mid: "#394f45", bottom: "#0c2527", light: "rgba(232, 229, 181, 0.24)" }
          : b.style === 1
            ? { top: "#586952", mid: "#334d43", bottom: "#0a2225", light: "rgba(224, 223, 177, 0.22)" }
            : b.style === 2
              ? { top: "#777563", mid: "#415348", bottom: "#123031", light: "rgba(238, 226, 181, 0.22)" }
              : { top: "#5f5a4b", mid: "#3d4e43", bottom: "#0e292a", light: "rgba(224, 216, 174, 0.2)" };
        paintBoulder(c, pts, style, bRng, b.moss, scale);
        let topPt = pts[0];
        for (const p of pts) if (p[1] < topPt[1]) topPt = p;
        b.perch = { x: topPt[0], y: topPt[1] - 6.2 * scale, angle: b.key === "right" ? Math.PI + 0.04 : b.key === "stoneA" ? Math.PI - 0.04 : b.key === "stoneB" ? 0.05 : 0.02 };
      }
      for (const key of perchOrder) {
        const b = this.boulders.find((x) => x.key === key);
        if (b && b.perch) this.perches.push(b.perch);
      }

      // --- Driftwood, before the gravel burying its foot
      for (const branch of this.driftwood) {
        paintWoodBranch(c, branch.pts, branch.w0, branch.w1, mulberry32(0xabc000 + Math.round(branch.pts[0][0] * 13 + branch.w0 * 17)), branch.tone);
      }

      // --- Gravel bed and pebbles, painted on top of hardscape feet
      this._paintGravelBed(c, rng, scale, sy);

      // --- Monochrome grain for photographic softness
      const grainCanvas = document.createElement("canvas");
      grainCanvas.width = 96;
      grainCanvas.height = 96;
      const grainCtx = grainCanvas.getContext("2d");
      const grainData = grainCtx.createImageData(96, 96);
      for (let i = 0; i < grainData.data.length; i += 4) {
        const light = rng() > 0.5;
        grainData.data[i] = light ? 255 : 0;
        grainData.data[i + 1] = light ? 252 : 2;
        grainData.data[i + 2] = light ? 225 : 4;
        grainData.data[i + 3] = Math.floor(rng() * (light ? 18 : 23));
      }
      grainCtx.putImageData(grainData, 0, 0);
      c.save();
      c.fillStyle = c.createPattern(grainCanvas, "repeat");
      c.globalAlpha = 0.6;
      c.fillRect(0, 0, W, H);
      c.restore();

      this.staticLayer = layer;
    }

    _paintGravelBed(c, rng, scale, sy) {
      const W = this.W;
      const H = this.H;
      c.save();
      c.beginPath();
      c.moveTo(-2, sy(-2));
      const step = Math.max(8, W / 130);
      for (let x = 0; x <= W + step; x += step) c.lineTo(x, sy(x));
      c.lineTo(W + 2, H + 2);
      c.lineTo(-2, H + 2);
      c.closePath();
      let g = c.createLinearGradient(0, H * 0.76, 0, H);
      g.addColorStop(0, "#8b8160");
      g.addColorStop(0.2, "#776f55");
      g.addColorStop(0.55, "#575743");
      g.addColorStop(1, "#22332f");
      c.fillStyle = g;
      c.fill();
      c.clip();

      softSpot(c, W * 0.52, H * 0.83, W * 0.46, H * 0.16, "rgba(255, 236, 184, 0.23)", "rgba(255, 236, 184, 0)");

      // Fine sediment
      const grains = Math.min(2100, Math.round((W * H) / 500));
      for (let i = 0; i < grains; i++) {
        const x = rng() * W;
        const y = sy(x) + rng() * Math.max(4, H - sy(x));
        const r = 0.35 + rng() * 1.2;
        c.beginPath();
        c.ellipse(x, y, r, r * 0.55, rng() * 3, 0, TAU);
        c.fillStyle = rng() < 0.55
          ? "rgba(12, 26, 24, " + (0.1 + rng() * 0.2) + ")"
          : "rgba(250, 233, 190, " + (0.08 + rng() * 0.2) + ")";
        c.fill();
      }

      // Pebble field, small in the distance and large in the foreground
      const count = Math.round(clamp((W * H) / 2300, 85, 260));
      const pebbles = [];
      for (let i = 0; i < count; i++) {
        const x = rng() * W;
        const depth = Math.pow(rng(), 1.35);
        const y = sy(x) + H * 0.008 + depth * (H - sy(x) - H * 0.012);
        const r = (1.0 + 8.4 * Math.pow(depth, 1.35)) * (0.55 + rng() * 0.8) * Math.max(0.72, scale);
        pebbles.push({
          x, y,
          rx: r * (1.15 + rng() * 0.55),
          ry: r * (0.5 + rng() * 0.28),
          rot: (rng() - 0.5) * 0.5,
          pal: STONES[Math.floor(rng() * STONES.length)]
        });
      }
      pebbles.sort((a, b) => a.y - b.y);
      for (const p of pebbles) paintPebble(c, p.x, p.y, p.rx, p.ry, p.rot, p.pal, rng);

      // A handful of larger cobbles
      for (let i = 0; i < 8; i++) {
        const x = lerp(W * 0.1, W * 0.9, rng());
        const depth = 0.25 + rng() * 0.72;
        const y = sy(x) + depth * (H - sy(x)) * 0.88;
        const r = (5.5 + depth * 10) * scale;
        paintPebble(c, x, y, r * 1.25, r * 0.62, (rng() - 0.5) * 0.35, STONES[Math.floor(rng() * STONES.length)], rng);
      }

      // Fallen leaves and small twigs
      const leafPalettes = [
        ["#7b5b32", "#b58a4b", "#e0b66e"], ["#6c4c2e", "#9e6e3e", "#cc9a5a"],
        ["#805a37", "#b47d45", "#d8a761"], ["#5e4b31", "#8c6b43", "#b8945c"]
      ];
      for (let i = 0; i < 6; i++) {
        const x = lerp(W * 0.06, W * 0.94, rng());
        const y = sy(x) + H * (0.025 + rng() * 0.13);
        const size = (5 + rng() * 8) * scale;
        paintLeafLitter(c, x, y, size, rng() * 3.2 - 1.6, leafPalettes[Math.floor(rng() * leafPalettes.length)], rng);
      }
      c.save();
      c.strokeStyle = "rgba(47, 31, 19, 0.68)";
      c.lineWidth = 1.6 * scale;
      c.lineCap = "round";
      for (let i = 0; i < 4; i++) {
        const x = lerp(W * 0.15, W * 0.85, rng());
        const y = sy(x) + H * (0.03 + rng() * 0.1);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (10 + rng() * 22) * scale, y + (rng() - 0.5) * 4 * scale);
        c.stroke();
      }
      c.restore();

      g = c.createLinearGradient(0, H * 0.82, 0, H);
      g.addColorStop(0, "rgba(3, 15, 17, 0)");
      g.addColorStop(1, "rgba(3, 14, 17, 0.46)");
      c.fillStyle = g;
      c.fillRect(0, H * 0.8, W, H * 0.2);
      c.restore();

      c.beginPath();
      c.moveTo(-2, sy(-2));
      for (let x = 0; x <= W + step; x += step) c.lineTo(x, sy(x));
      c.strokeStyle = "rgba(242, 227, 182, 0.2)";
      c.lineWidth = 1.1;
      c.stroke();
    }

    _buildRibbons() {
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const sy = this.sandTop;
      const rng = mulberry32(0x71bb02);
      const palettes = [
        ["#163822", "#3e6538", "#8ca05a"],
        ["#1a3d29", "#426a45", "#99a86e"],
        ["#1e412f", "#4e6e49", "#839b78"],
        ["#304425", "#6d7d3e", "#c4b667"],
        ["#15362c", "#35614a", "#77977b"]
      ];
      const out = [];
      function add(x, baseY, len, width, lean, layer, pal, sway, phase) {
        out.push({
          x, baseY, len, width, lean, layer,
          colors: palettes[pal % palettes.length],
          phase: phase == null ? rng() * TAU : phase,
          speed: 0.36 + rng() * 0.28,
          sway: sway * (0.7 + rng() * 0.45)
        });
      }

      // Left back meadow behind and around the big boulder
      for (let i = 0; i < 21; i++) {
        const x = lerp(-0.03 * W, 0.16 * W, rng());
        add(x, sy(x) + rng() * H * 0.02, H * (0.22 + rng() * 0.27), (3.4 + rng() * 2.8) * scale, (rng() * -0.045 + 0.018) * W, "back", Math.floor(rng() * 4), 7 + rng() * 8);
      }
      // Right back vallisneria
      for (let i = 0; i < 19; i++) {
        const x = lerp(0.84 * W, 1.025 * W, rng());
        add(x, sy(x) + rng() * H * 0.02, H * (0.2 + rng() * 0.28), (3.2 + rng() * 2.7) * scale, (0.004 + rng() * 0.035) * W, "back", Math.floor(rng() * 4), 7 + rng() * 8);
      }
      // Taller clump behind the driftwood, near left third
      for (let i = 0; i < 10; i++) {
        const x = lerp(0.14 * W, 0.25 * W, rng());
        add(x, H * (0.78 + rng() * 0.06), H * (0.27 + rng() * 0.25), (3.2 + rng() * 2.5) * scale, (0.012 + rng() * 0.035) * W, "back", Math.floor(rng() * 3), 10 + rng() * 9);
      }
      // Short grass-like blades by the middle stones
      for (let i = 0; i < 13; i++) {
        const x = lerp(0.27 * W, 0.78 * W, rng());
        add(x, sy(x) + H * 0.008 + rng() * H * 0.025, H * (0.035 + rng() * 0.07), (1.7 + rng() * 1.4) * scale, (rng() * 0.018 + 0.005) * W, "back", 1 + Math.floor(rng() * 3), 3 + rng() * 4);
      }
      // Foreground ribbons in the bottom corners
      for (let i = 0; i < 6; i++) {
        const x = lerp(-0.025 * W, 0.046 * W, rng());
        add(x, H + rng() * H * 0.06, H * (0.24 + rng() * 0.2), (4.4 + rng() * 2.6) * scale, (rng() * 0.04 + 0.01) * W, "front", 1 + Math.floor(rng() * 3), 12 + rng() * 10);
      }
      for (let i = 0; i < 5; i++) {
        const x = lerp(0.952 * W, 1.025 * W, rng());
        add(x, H + rng() * H * 0.05, H * (0.23 + rng() * 0.2), (4.2 + rng() * 2.5) * scale, (0.004 + rng() * 0.03) * W, "front", 1 + Math.floor(rng() * 3), 11 + rng() * 10);
      }
      out.sort((a, b) => a.len - b.len);
      this.ribbons = out;
    }

    _buildLeaves() {
      const W = this.W;
      const H = this.H;
      const sy = this.sandTop;
      const scale = this.scale;
      const rng = mulberry32(0xc0ffee);
      const leaves = [];

      function leaf(x, y, len, width, angle, curve, pal, layer, phase, speed, sway) {
        leaves.push({ x, y, len, width, angle, curve, colors: pal, layer, phase: phase == null ? rng() * TAU : phase, speed: speed || 0.8, sway: sway == null ? 0.035 : sway });
      }

      const cryptPalettes = [
        ["#1e3b27", "#4e6d3e", "#8a995b"],
        ["#263d25", "#5c6d3e", "#b49b57"],
        ["#263329", "#4e6246", "#81936b"],
        ["#3a3525", "#705d37", "#ac8a52"]
      ];
      const cryptFront = [
        { bx: 0.078, by: 0.992, n: 8, spread: 1.5, len: [0.17, 0.245] },
        { bx: 0.928, by: 0.99, n: 8, spread: 1.56, len: [0.15, 0.235] }
      ];
      for (const ros of cryptFront) {
        const bx = ros.bx * W;
        const by = ros.by * H;
        for (let i = 0; i < ros.n; i++) {
          const t = ros.n === 1 ? 0.5 : i / (ros.n - 1);
          const angle = lerp(-ros.spread * 0.55, ros.spread * 0.55, t) + (ros.bx > 0.5 ? 0.12 : -0.08) + (rng() - 0.5) * 0.14;
          leaf(bx + (rng() - 0.5) * 14 * scale, by + (rng() - 0.5) * 6 * scale, H * lerp(ros.len[0], ros.len[1], rng()), (10 + rng() * 7) * scale, angle, (rng() - 0.5) * 0.065 * W, cryptPalettes[Math.floor(rng() * cryptPalettes.length)], "front", null, 0.7 + rng() * 0.25, 0.04);
        }
      }
      // A smaller cryptocoryne cluster behind the left mid stone
      for (let i = 0; i < 6; i++) {
        const bx = 0.295 * W + (rng() - 0.5) * 10 * scale;
        const by = sy(bx) + H * 0.012;
        const angle = lerp(-0.6, 0.2, rng());
        leaf(bx, by, H * (0.07 + rng() * 0.055), (7 + rng() * 5) * scale, angle, (rng() - 0.5) * 0.03 * W, cryptPalettes[Math.floor(rng() * 3)], "back", null, 0.75 + rng() * 0.2, 0.028);
      }
      // Anubias on the driftwood: small, dark, thick leaves
      const anubias = ["#1b3927", "#315838", "#638958"];
      for (let i = 0; i < 7; i++) {
        const px = (0.155 + rng() * 0.08) * W;
        const py = (0.59 + rng() * 0.055) * H;
        leaf(px, py, (20 + rng() * 17) * scale, (8 + rng() * 5) * scale, lerp(-0.85, -0.15, rng()), (rng() - 0.5) * 18 * scale, anubias, "back", null, 0.6 + rng() * 0.2, 0.025);
      }
      // Anubias tucked beside the right boulder
      for (let i = 0; i < 6; i++) {
        const px = (0.835 + rng() * 0.06) * W;
        const py = (0.735 + rng() * 0.035) * H;
        leaf(px, py, (19 + rng() * 16) * scale, (8 + rng() * 5) * scale, lerp(-0.75, -0.1, rng()), (rng() - 0.5) * 16 * scale, anubias, "back", null, 0.6 + rng() * 0.2, 0.025);
      }
      this.leaves = leaves;
    }

    _buildMotes() {
      const rng = mulberry32(0x30e5);
      this.motes = [];
      const count = Math.round(clamp((this.W * this.H) / 15000, 24, 58));
      for (let i = 0; i < count; i++) {
        this.motes.push({
          x: rng() * this.W,
          y: this.H * (0.07 + rng() * 0.82),
          r: (0.55 + rng() * 1.55) * Math.max(0.8, this.scale),
          phase: rng() * TAU,
          a: 0.1 + rng() * 0.22,
          speed: 5 + rng() * 13,
          bob: 0.25 + rng() * 0.5,
          amp: 2 + rng() * 5
        });
      }
    }

    _buildDistant() {
      const rng = mulberry32(0xd157a47);
      this.distant = [];
      for (let i = 0; i < 15; i++) {
        this.distant.push({
          x: rng() * this.W,
          oy: (rng() - 0.5) * 0.07,
          size: 0.36 + rng() * 0.5,
          phase: rng() * TAU,
          alpha: 0.5 + rng() * 0.5,
          speed: 3 + rng() * 4
        });
      }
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
      const tick = Math.floor(time * 6.8);
      if (!force && tick === this._causticTick) return;
      this._causticTick = tick;
      const w = this._causticCanvas.width;
      const h = this._causticCanvas.height;
      const img = this._causticCtx.createImageData(w, h);
      const d = img.data;
      const T = time * 0.4;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const px = (x / w) * 3.8;
          const py = y / h;
          const A = px * 8.7 + 1.7 * Math.sin(py * 8.4 + T * 1.1) + 0.65 * Math.sin(py * 14 - T * 0.65);
          const B = py * 9.2 + 1.65 * Math.sin(px * 7.6 - T * 1.25) + 0.55 * Math.sin(px * 16 + T * 0.5);
          const S = Math.sin(A * 1.12 + Math.cos(B * 0.7)) * Math.cos(B * 0.95 + Math.sin(A * 0.6));
          const col = clamp(Math.exp(-Math.abs(S) * 4.2) * 1.06, 0, 1);
          const idx = (y * w + x) * 4;
          d[idx] = 255;
          d[idx + 1] = 239;
          d[idx + 2] = 183;
          d[idx + 3] = Math.round(col * 255);
        }
      }
      this._causticCtx.putImageData(img, 0, 0);
    }

    /* ---------- fish ---------- */

    _makeRosterFish(rec, rng) {
      const E = window.Tidewater.Economy;
      const spec = E ? E.specFor(rec.num) : null;
      if (!spec) return null;
      const W = this.W, H = this.H, scale = this.scale;
      const depth = spec.group === "school" ? 0.82 + rng() * 0.17 : 0.9 + rng() * 0.14;
      const len = spec.length * scale * depth;
      // One metrics set for every photo sprite. lengthUnits controls the
      // slice-wave amplitude; noseLocal keeps pellet contact at the snout.
      const metrics = { lengthUnits: 1.6, noseLocal: 0.75 };
      return {
        id: ++this._fishId,
        uid: rec.uid,
        num: rec.num,
        species: spec.id,
        spec: spec,
        entry: spec.entry,
        name: rec.name,
        growth: rec.growth == null ? 100 : rec.growth,
        depth: depth,
        len: len,
        size: len / metrics.lengthUnits,
        metrics: metrics,
        x: W * 0.5,
        y: H * 0.45,
        vx: 0,
        vy: 0,
        angle: Math.PI,
        wavePhase: rng() * TAU,
        tailVigor: 0.55,
        bend: 0,
        alpha: clamp(0.86 + depth * 0.14, 0.86, 1),
        satiety: 0.48 + rng() * 0.18,
        strikeT: 0,
        strikeDur: 0.36,
        retarget: 0,
        holdT: 0,
        tx: W * 0.5,
        ty: H * 0.4,
        benthic: spec.group === "benthic",
        perch: null,
        hopTarget: null,
        rest: 1.5 + rng() * 4,
        eatCount: 0,
        phase: rng() * TAU
      };
    }

    _createFishFromRoster(roster) {
      const E = window.Tidewater.Economy;
      const W = this.W, H = this.H, scale = this.scale;
      const rng = mulberry32(0x51a1);
      this.fish = [];
      this._fishId = 0;
      this.schoolCenter = { x: W * 0.64, y: H * 0.35, tx: W * 0.64, ty: H * 0.35, timer: 0 };
      const initPos = {
        6: [[0.45, 0.32], [0.7, 0.54]],
        14: [[0.57, 0.46]],
        3: [[0.275, 0.565], [0.735, 0.63], [0.82, 0.41]]
      };
      const seen = {};
      let benthicIndex = 0;
      for (const rec of roster) {
        if (!rec || !E || !E.entry(rec.num)) continue;
        const f = this._makeRosterFish(rec, rng);
        if (!f) continue;
        const baseSpeed = this._speedBase(f);
        const n = (seen[rec.num] = (seen[rec.num] || 0) + 1) - 1;
        if (f.benthic) {
          if (this.perches.length) f.perch = this.perches[benthicIndex % this.perches.length];
          benthicIndex++;
          if (f.perch) {
            f.x = f.perch.x;
            f.y = f.perch.y;
            f.angle = f.perch.angle;
            f.tailVigor = 0.28;
          }
        } else if (f.spec.group === "school") {
          const a = rng() * TAU;
          const rr = Math.sqrt(rng()) * Math.min(W * 0.085, H * 0.14);
          f.x = this.schoolCenter.x + Math.cos(a) * rr;
          f.y = this.schoolCenter.y + Math.sin(a) * rr * 0.68;
          f.vx = -baseSpeed * 0.3;
          f.vy = (rng() - 0.5) * 6 * scale;
          f.angle = Math.atan2(f.vy, f.vx);
        } else {
          const arr = initPos[rec.num];
          const p = (arr && arr[n]) || [0.2 + rng() * 0.7, 0.16 + rng() * 0.48];
          f.x = p[0] * W + (rng() - 0.5) * W * 0.045;
          f.y = p[1] * H + (rng() - 0.5) * H * 0.035;
          f.vx = -baseSpeed * 0.25;
          f.vy = (rng() - 0.5) * 5 * scale;
          f.angle = Math.atan2(f.vy, f.vx);
        }
        this.fish.push(f);
      }
      this.fishDrawOrder = this.fish.slice().sort((a, b) => a.depth - b.depth);
      for (const f of this.fish) {
        if (f.benthic) continue;
        const side = Math.max(24, f.len * 0.38);
        f.x = clamp(f.x, side, W - side);
        f.y = clamp(f.y, Math.max(H * 0.15, f.len * 0.42), this.sandTop(f.x) - f.len * 0.5);
        this._chooseWander(f);
      }
    }

    addFishFromRecord(rec) {
      if (!rec || this.fish.some((f) => f.uid === rec.uid)) return null;
      const rng = mulberry32((0x9e3779b9 ^ (rec.uid >>> 0) ^ 0x51a1) >>> 0);
      const f = this._makeRosterFish(rec, rng);
      if (!f) return null;
      const W = this.W, H = this.H;
      const baseSpeed = this._speedBase(f);
      if (f.benthic) {
        const taken = new Set(this.fish.filter((o) => o.benthic && o.perch).map((o) => o.perch));
        const p = this.perches.find((q) => !taken.has(q)) || this.perches[0];
        if (p) {
          f.perch = p;
          f.x = p.x; f.y = p.y; f.angle = p.angle; f.vx = 0; f.vy = 0;
          f.tailVigor = 0.28;
        }
      } else if (f.spec.group === "school") {
        const a = rng() * TAU;
        const rr = Math.sqrt(rng()) * Math.min(W * 0.085, H * 0.14);
        f.x = this.schoolCenter.x + Math.cos(a) * rr;
        f.y = this.schoolCenter.y + Math.sin(a) * rr * 0.68;
        f.vx = -baseSpeed * 0.3;
        f.vy = (rng() - 0.5) * 6 * this.scale;
        f.angle = Math.atan2(f.vy, f.vx);
      } else {
        // New purchases arrive on the open left side so the addition stays
        // visible beside the market panel.
        const side = Math.max(24, f.len * 0.38);
        f.x = clamp(W * 0.29 + (rng() - 0.5) * W * 0.1, side, W - side);
        f.y = clamp(H * 0.34 + (rng() - 0.3) * H * 0.16, Math.max(H * 0.15, f.len * 0.42), this.sandTop(f.x) - f.len * 0.5);
        f.vx = -baseSpeed * 0.25;
        f.vy = (rng() - 0.5) * 5 * this.scale;
        f.angle = Math.atan2(f.vy, f.vx);
      }
      this.fish.push(f);
      this.fishDrawOrder = this.fish.slice().sort((a, b) => a.depth - b.depth);
      if (!f.benthic) this._chooseWander(f);
      return f;
    }

    removeFishByUid(uid) {
      const i = this.fish.findIndex((f) => f.uid === uid);
      if (i < 0) return null;
      const f = this.fish.splice(i, 1)[0];
      this.fishDrawOrder = this.fishDrawOrder.filter((o) => o.uid !== uid);
      return f;
    }

    _createFish() {
      if (Array.isArray(this.options.roster) && window.Tidewater.Economy) {
        this._createFishFromRoster(this.options.roster);
        return;
      }
      const T = window.Tidewater;
      const species = T.SPECIES;
      const art = T.FishArt;
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const sy = this.sandTop;
      const rng = mulberry32(0x51a1);
      this.fish = [];
      this._fishId = 0;
      this.schoolCenter = { x: W * 0.64, y: H * 0.35, tx: W * 0.64, ty: H * 0.35, timer: 0 };
      const initPos = {
        zacco: [[0.45, 0.32], [0.7, 0.54]],
        opsariichthys: [[0.57, 0.46]],
        bitterling: [[0.275, 0.565], [0.735, 0.63], [0.82, 0.41]],
        whitecloud: [],
        goby: []
      };
      const keys = Object.keys(species);
      let gobyIndex = 0;
      for (const key of keys) {
        const spec = species[key];
        const metrics = art.getMetrics(spec.bodyType);
        for (let i = 0; i < spec.count; i++) {
          const depth = spec.group === "school" ? 0.82 + rng() * 0.17 : 0.9 + rng() * 0.14;
          const len = spec.length * scale * depth;
          const f = {
            id: ++this._fishId,
            species: key,
            spec: spec,
            name: spec.names[i % spec.names.length],
            depth: depth,
            len: len,
            size: len / metrics.lengthUnits,
            metrics: metrics,
            x: W * 0.5,
            y: H * 0.45,
            vx: 0,
            vy: 0,
            angle: Math.PI,
            wavePhase: rng() * TAU,
            tailVigor: 0.55,
            bend: 0,
            alpha: clamp(0.86 + depth * 0.14, 0.86, 1),
            satiety: 0.48 + rng() * 0.18,
            strikeT: 0,
            strikeDur: 0.36,
            retarget: 0,
            holdT: 0,
            tx: W * 0.5,
            ty: H * 0.4,
            benthic: spec.group === "benthic",
            perch: null,
            hopTarget: null,
            rest: 1.5 + rng() * 4,
            eatCount: 0,
            phase: rng() * TAU
          };
          const baseSpeed = this._speedBase(f);
          if (f.benthic) {
            f.perch = this.perches[gobyIndex % this.perches.length];
            gobyIndex++;
            f.x = f.perch.x;
            f.y = f.perch.y;
            f.angle = f.perch.angle;
            f.vx = 0;
            f.vy = 0;
            f.tailVigor = 0.28;
          } else if (spec.group === "school") {
            const a = rng() * TAU;
            const rr = Math.sqrt(rng()) * Math.min(W * 0.085, H * 0.14);
            f.x = this.schoolCenter.x + Math.cos(a) * rr;
            f.y = this.schoolCenter.y + Math.sin(a) * rr * 0.68;
            f.vx = -baseSpeed * 0.3;
            f.vy = (rng() - 0.5) * 6 * scale;
            f.angle = Math.atan2(f.vy, f.vx);
          } else {
            const arr = initPos[key] || initPos.whitecloud;
            const p = arr[i % arr.length] || [0.5, 0.4];
            f.x = p[0] * W + (rng() - 0.5) * W * 0.045;
            f.y = p[1] * H + (rng() - 0.5) * H * 0.035;
            f.vx = -baseSpeed * 0.25;
            f.vy = (rng() - 0.5) * 5 * scale;
            f.angle = Math.atan2(f.vy, f.vx);
          }
          this.fish.push(f);
        }
      }
      this.fishDrawOrder = this.fish.slice().sort((a, b) => a.depth - b.depth);
      for (const f of this.fish) {
        if (f.benthic) continue;
        f.x = clamp(f.x, 24, W - 24);
        f.y = clamp(f.y, H * 0.15, sy(f.x) - f.len * 0.5);
        this._chooseWander(f);
      }
    }

    _rescaleFish(oldW, oldH) {
      const T = window.Tidewater;
      const sx = oldW > 0 ? this.W / oldW : 1;
      const sy = oldH > 0 ? this.H / oldH : 1;
      this.schoolCenter.x *= sx;
      this.schoolCenter.y *= sy;
      this.schoolCenter.tx *= sx;
      this.schoolCenter.ty *= sy;
      let gobyIndex = 0;
      for (const f of this.fish) {
        f.len = f.spec.length * this.scale * f.depth;
        f.size = f.len / f.metrics.lengthUnits;
        if (f.benthic) {
          f.perch = this.perches[gobyIndex % this.perches.length];
          gobyIndex++;
          f.x = f.perch.x;
          f.y = f.perch.y;
          f.angle = f.perch.angle;
          f.vx = 0;
          f.vy = 0;
          f.hopTarget = null;
          f.rest = 2 + Math.random() * 4;
          f.strikeT = 0;
          continue;
        }
        f.x = clamp(f.x * sx, 18, this.W - 18);
        f.y = clamp(f.y * sy, this.H * 0.1, Math.max(this.H * 0.15, this.sandTop(f.x) - f.len * 0.35));
        f.vx *= sx;
        f.vy *= sy;
        f.tx *= sx;
        f.ty *= sy;
        f.hopTarget = null;
        f.retarget = 0;
        f.holdT = 0;
        this._chooseWander(f);
      }
    }

    _chooseWander(f) {
      const W = this.W;
      const H = this.H;
      const scale = this.scale;
      const clampWater = (x, y) => {
        // Bigger bought fish need a wider top/side margin so their long bodies
        // do not get clipped by the tank edges.
        const side = Math.max(24 * scale + 6, f.len * 0.38);
        x = clamp(x, side, W - side);
        const top = Math.max(H * 0.13, f.len * 0.42);
        const maxY = this.sandTop(x) - Math.max(f.len * 0.65, 16 * scale);
        y = clamp(y, top, Math.max(top, maxY));
        return [x, y];
      };
      let tx, ty;
      if (f.spec.group === "school" && this.schoolCenter) {
        const a = Math.random() * TAU;
        const rr = Math.sqrt(Math.random()) * Math.min(W * 0.085, H * 0.14);
        tx = this.schoolCenter.x + Math.cos(a) * rr;
        ty = this.schoolCenter.y + Math.sin(a) * rr * 0.68;
      } else if (f.species === "bitterling") {
        if (Math.random() < 0.55) {
          tx = lerp(W * 0.21, W * 0.47, Math.random());
          ty = lerp(H * 0.43, H * 0.69, Math.random());
        } else {
          tx = lerp(W * 0.57, W * 0.88, Math.random());
          ty = lerp(H * 0.33, H * 0.66, Math.random());
        }
      } else {
        tx = lerp(W * 0.2, W * 0.92, Math.random());
        ty = lerp(H * 0.14, H * 0.68, Math.random());
      }
      const p = clampWater(tx, ty);
      f.tx = p[0];
      f.ty = p[1];
      f.retarget = 2.0 + Math.random() * 3.8;
      f.holdT = 0;
      if (this._lureActive()) {
        // A lure interrupts station-holding immediately.
        f.retarget = 0.5 + Math.random() * 0.5;
      }
    }

    _choosePerch(f) {
      if (!this.perches.length) return null;
      const taken = new Set();
      for (const o of this.fish) {
        if (o === f || !o.benthic) continue;
        if (o.perch) taken.add(o.perch);
        if (o.hopTarget && o.hopTarget.perch) taken.add(o.hopTarget.perch);
      }
      let best = null;
      let bestD = Infinity;
      for (const p of this.perches) {
        if (p === f.perch || taken.has(p)) continue;
        const d = Math.hypot(p.x - f.x, p.y - f.y);
        const score = d + (p.x < this.W * 0.22 ? 50 : 0);
        if (d > 24 && d < 250 * this.scale && score < bestD) {
          bestD = score;
          best = p;
        }
      }
      return best || this.perches[(this.fish.indexOf(f) + 1) % this.perches.length];
    }

    _lureActive() {
      return !!(this.lure && this.lure.life > 0);
    }

    _speedBase(f) {
      if (f.spec.cruiseBLs != null) return f.spec.cruiseBLs * f.len;
      return f.spec.speed * this.scale;
    }

    _burstFactor(f) {
      if (f.spec.burstBLs == null) return 1.85;
      return 1.55 + 0.95 * clamp(Math.sqrt(f.spec.burstBLs / 8), 0.6, 1.8);
    }

    _mouth(f) {
      const px = f.x + Math.cos(f.angle) * (f.metrics.noseLocal * f.size);
      const py = f.y + Math.sin(f.angle) * (f.metrics.noseLocal * f.size);
      return { x: px, y: py };
    }

    _findFood(f) {
      if (f.satiety >= 1.12) return null;
      const scale = this.scale;
      let range;
      if (this._lureActive()) {
        // While a finger lure is active the shoal keeps a loose ring around it;
        // only a rotating handful of fish dart inward to take morsels.
        if (Math.floor(this.time * 0.45 + f.id) % 3 !== 0) return null;
        range = 200 * scale;
      } else {
        range = this.awareness * (f.spec.group === "school" ? 1.12 : 1);
      }
      const r2 = range * range;
      let best = null;
      let bestD = Infinity;
      for (const p of this.pellets) {
        if (p.eaten || p.struck || p.life <= 0) continue;
        const dx = p.x - f.x;
        const dy = p.y - f.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 < bestD) {
          bestD = d2;
          best = p;
        }
      }
      return best;
    }

    _findGobyFood(f) {
      if (f.satiety >= 1.12) return null;
      const range = 120 * this.scale;
      const r2 = range * range;
      let best = null;
      let bestD = Infinity;
      for (const p of this.pellets) {
        if (p.eaten || p.struck || p.life <= 0) continue;
        const dx = p.x - f.x;
        const dy = p.y - f.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 < bestD) {
          bestD = d2;
          best = p;
        }
      }
      return best;
    }

    _startStrike(f, p) {
      if (p.struck || p.eaten) return;
      p.struck = true;
      p.strikeElapsed = 0;
      p.winner = f.id;
      p.vx = 0;
      p.vy = 0;
      f.strikeT = f.strikeDur || 0.36;
      f.strikeDur = f.strikeT;
      f.satiety = Math.min(1.18, f.satiety + (f.benthic ? 0.13 : 0.085));
      f.tailVigor = 1.25;
      f.retarget = 0;
      f.holdT = 0;
      f.eatCount = (f.eatCount || 0) + 1;
      const m = this._mouth(f);
      this._spawnSparkles(m.x, m.y, 5, "#ffe1a0", 0.9);
      this._ripple(m.x, m.y, 4 * this.scale, 26 * this.scale, 0.55, 0.45, 0.55);
      for (let i = 0; i < 2; i++) this._spawnBubble(m.x + (Math.random() - 0.5) * 8, m.y + (Math.random() - 0.5) * 6, (0.8 + Math.random() * 1.6) * this.scale);
      if (this.onStrike) this.onStrike(f, p);
    }

    _updateSchool(dt, t) {
      const sc = this.schoolCenter;
      if (!sc) return;
      sc.timer -= dt;
      if (sc.timer <= 0) {
        sc.timer = 5 + Math.random() * 5;
        sc.tx = lerp(this.W * 0.42, this.W * 0.84, Math.random());
        sc.ty = lerp(this.H * 0.23, this.H * 0.48, Math.random());
      }
      const k = Math.min(1, dt * 0.25);
      sc.x += (sc.tx - sc.x) * k;
      sc.y += (sc.ty - sc.y) * k;
    }

    _updateMidFish(dt, t, f, chasing, index) {
      const scale = this.scale;
      const W = this.W;
      const H = this.H;
      const sy = this.sandTop;

      if (f.strikeT > 0) {
        // The lunge: accelerate to this species' feeding burst speed for the
        // short strike window, then coast out. Base cruise speeds come from
        // spec.cruiseBLs, so every species differs here as it does at rest.
        const sp = Math.hypot(f.vx, f.vy);
        const burst = this._speedBase(f) * this._burstFactor(f);
        if (sp > 0.5) {
          const k = Math.min(1, dt * 12);
          f.vx += (f.vx / sp * burst - f.vx) * k;
          f.vy += (f.vy / sp * burst - f.vy) * k;
        } else {
          f.vx += Math.cos(f.angle) * burst * dt * 8;
          f.vy += Math.sin(f.angle) * burst * dt * 8;
        }
        f.vx *= Math.exp(-dt * 0.35);
        f.vy *= Math.exp(-dt * 0.35);
        return;
      }

      const pellet = this._findFood(f);
      chasing[index] = pellet;
      let target;
      let mode;
      let speedMul = 1;
      let response = 1.5;

      if (pellet) {
        target = { x: pellet.x - Math.cos(f.angle) * f.len * 0.02, y: pellet.y };
        mode = "food";
        speedMul = 1.55;
        response = 3.0;
      } else if (this._lureActive()) {
        const l = this.lure;
        const ringR = clamp(48 * scale + f.len * 0.95, 44 * scale, 168 * scale);
        const a = f.id * 2.399 + t * 0.38 + f.phase * 0.2;
        target = {
          x: l.x + Math.cos(a) * ringR + l.vx * 0.18,
          y: l.y + Math.sin(a) * ringR * 0.62 + l.vy * 0.18
        };
        mode = "lure";
        speedMul = 1.24;
        response = 2.2;
      } else if (f.holdT > 0) {
        f.holdT -= dt;
        target = { x: f.x - f.len * 1.5, y: f.y + Math.sin(t * 0.55 + f.phase) * f.len * 0.32 };
        mode = "hold";
        speedMul = 0.36;
        response = 1.25;
      } else {
        if (f.retarget <= 0) this._chooseWander(f);
        const ddx = f.tx - f.x;
        const ddy = f.ty - f.y;
        if (ddx * ddx + ddy * ddy < Math.pow(f.len * 0.6, 2)) {
          this._chooseWander(f);
          f.holdT = 0.7 + Math.random() * 1.9;
          target = { x: f.x - f.len * 1.5, y: f.y + Math.sin(t * 0.55 + f.phase) * f.len * 0.32 };
          mode = "hold";
          speedMul = 0.36;
          response = 1.25;
        } else {
          target = { x: f.tx, y: f.ty };
          mode = "wander";
          speedMul = 0.95;
          response = 1.45;
        }
      }
      f.mode = mode;
      if (mode === "lure") {
        // Sprint when the finger has just moved away, then ease off as the
        // shoal catches up and settles into its ring around the fingers.
        const lag = Math.hypot(target.x - f.x, target.y - f.y);
        speedMul = lerp(1.25, 2.05, clamp(lag / (Math.min(W, H) * 0.52), 0, 1));
        response = 2.55;
      }
      if (f.holdT > 0 && !pellet && !this._lureActive()) {
        // holdT decremented above; if it just expired, target was chosen already
      }

      let dx = target.x - f.x;
      let dy = target.y - f.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const baseSpeed = this._speedBase(f);
      let speed = baseSpeed * (0.8 + 0.17 * Math.sin(t * 0.42 + f.phase));
      speed *= speedMul;
      if (mode === "food") speed *= f.satiety > 0.95 ? 0.82 : 1;
      if (d < f.len * 0.22) speed *= 0.38;
      let dvx = (dx / d) * speed;
      let dvy = (dy / d) * speed;

      const topMargin = H * 0.085;
      if (f.y < topMargin) dvy += (topMargin - f.y) * 3.6;
      const bottomLimit = sy(f.x) - f.len * 0.42;
      if (f.y > bottomLimit) dvy -= (f.y - bottomLimit) * 4.2;
      const leftLimit = 18 * scale + 5;
      const rightLimit = W - 18 * scale - 5;
      if (f.x < leftLimit) dvx += (leftLimit - f.x) * 4;
      if (f.x > rightLimit) dvx -= (f.x - rightLimit) * 4;
      const dvLen = Math.hypot(dvx, dvy);
      const maxSpeed = speedMul * baseSpeed * 1.5 + 14 * scale;
      if (dvLen > maxSpeed) {
        dvx *= maxSpeed / dvLen;
        dvy *= maxSpeed / dvLen;
      }
      const k = 1 - Math.exp(-response * dt);
      f.vx += (dvx - f.vx) * k;
      f.vy += (dvy - f.vy) * k;
    }

    _updateFish(dt, t) {
      const fish = this.fish;
      const scale = this.scale;
      const W = this.W;
      const H = this.H;
      const sy = this.sandTop;
      const chasing = new Array(fish.length).fill(null);

      for (let i = 0; i < fish.length; i++) {
        const f = fish[i];
        f.strikeT = Math.max(0, f.strikeT - dt);
        f.satiety = Math.max(0, f.satiety - dt * 0.011);
        f.retarget -= dt;
      }

      for (let i = 0; i < fish.length; i++) {
        const f = fish[i];
        if (f.benthic) {
          this._updateGoby(dt, t, f, chasing, i);
        } else {
          this._updateMidFish(dt, t, f, chasing, i);
        }
      }

      // Soft separation for all free-swimming fish
      for (let i = 0; i < fish.length; i++) {
        const a = fish[i];
        if (a.benthic && a.rest > 0) continue;
        for (let j = i + 1; j < fish.length; j++) {
          const b = fish[j];
          if (b.benthic && b.rest > 0) continue;
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          const minD = (a.len + b.len) * 0.26 + 2 * scale;
          const d2 = dx * dx + dy * dy;
          if (d2 < minD * minD && d2 > 0.001) {
            const d = Math.sqrt(d2) || 1;
            const push = (1 - d / minD) * 160 * scale * dt;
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
        if (f.benthic && f.rest > 0 && f.strikeT <= 0) {
          // Resting on a river stone.
          f.x = f.perch.x;
          f.y = f.perch.y;
          f.vx = 0;
          f.vy = 0;
          f.angle = f.perch.angle;
          f.bend += (0 - f.bend) * Math.min(1, dt * 3);
          const vigTarget = 0.3;
          f.tailVigor += (vigTarget - f.tailVigor) * Math.min(1, dt * 3);
          f.wavePhase += dt * TAU * f.spec.waveHz * (0.3 + f.tailVigor * 0.85);
          continue;
        }

        f.x += f.vx * dt;
        f.y += f.vy * dt;

        if (f.x < 9) { f.x = 9; if (f.vx < 0) f.vx *= -0.25; }
        else if (f.x > W - 9) { f.x = W - 9; if (f.vx > 0) f.vx *= -0.25; }
        const minY = H * 0.065;
        if (f.y < minY) { f.y = minY; if (f.vy < 0) f.vy *= -0.25; }
        if (!f.benthic) {
          const bottom = sy(f.x) - f.len * 0.22;
          if (f.y > bottom) { f.y = bottom; if (f.vy > 0) f.vy *= -0.25; }
        }

        const sp = Math.hypot(f.vx, f.vy);
        const ratio = sp / this._speedBase(f);
        const vigTarget = clamp(f.strikeT > 0 ? 1.35 : ratio * 0.86 + 0.17, 0.26, 1.4);
        const prevVig = f.tailVigor;
        f.tailVigor += (vigTarget - f.tailVigor) * Math.min(1, dt * 4.2);
        f.wavePhase += dt * TAU * f.spec.waveHz * (0.27 + (prevVig + f.tailVigor) * 0.43);

        if (sp > 2.5) {
          const ta = Math.atan2(f.vy, f.vx);
          const da = ((ta - f.angle + Math.PI * 3) % TAU) - Math.PI;
          const applied = da * Math.min(1, dt * (f.benthic ? 4.6 : 6.0));
          f.angle += applied;
          const turnRate = dt > 0 ? applied / dt : 0;
          const bendTarget = clamp(turnRate * 0.032, -0.12, 0.12);
          f.bend += (bendTarget - f.bend) * Math.min(1, dt * 4.2);
        } else {
          f.bend *= Math.exp(-dt * 3);
        }

        // First mouth to reach an unstruck pellet wins the bite.
        if (f.strikeT <= 0) {
          const targetPellet = chasing[i];
          if (targetPellet && !targetPellet.struck && !targetPellet.eaten) {
            const m = this._mouth(f);
            const reach = f.len * 0.06 + 4.2 * scale;
            if (Math.hypot(m.x - targetPellet.x, m.y - targetPellet.y) < reach) {
              this._startStrike(f, targetPellet);
            }
          }
        }
      }
    }

    _updateGoby(dt, t, f, chasing, index) {
      const scale = this.scale;
      const W = this.W;
      const H = this.H;
      const sy = this.sandTop;
      if (f.strikeT > 0) {
        const sp = Math.hypot(f.vx, f.vy);
        const burst = this._speedBase(f) * (this._burstFactor(f) + 0.5);
        if (sp > 0.5) {
          const k = Math.min(1, dt * 12);
          f.vx += (f.vx / sp * burst - f.vx) * k;
          f.vy += (f.vy / sp * burst - f.vy) * k;
        } else {
          f.vx += Math.cos(f.angle) * burst * dt * 8;
          f.vy += Math.sin(f.angle) * burst * dt * 8;
        }
        f.vx *= Math.exp(-dt * 0.8);
        f.vy *= Math.exp(-dt * 0.8);
        chasing[index] = null;
        return;
      }

      const pellet = this._findGobyFood(f);
      chasing[index] = pellet;
      if (pellet) {
        f.hopTarget = { x: pellet.x, y: pellet.y, pellet: true, angle: 0 };
      } else if (f.hopTarget && f.hopTarget.pellet) {
        f.hopTarget = { x: f.perch.x, y: f.perch.y, angle: f.perch.angle, perch: f.perch };
      }

      if (pellet || f.hopTarget) {
        const target = f.hopTarget || { x: pellet.x, y: pellet.y };
        let dx = target.x - f.x;
        let dy = target.y - f.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const speed = this._speedBase(f) * 2.15 * (0.82 + 0.18 * Math.sin(t * 0.7 + f.phase));
        let dvx = (dx / d) * speed;
        let dvy = (dy / d) * speed;
        const k = 1 - Math.exp(-3.1 * dt);
        f.vx += (dvx - f.vx) * k;
        f.vy += (dvy - f.vy) * k;
        f.angle = Math.atan2(f.vy, f.vx);
        f.tailVigor += (0.8 - f.tailVigor) * Math.min(1, dt * 4);

        if (d < f.len * 0.24 && (!pellet || f.hopTarget.pellet)) {
          if (pellet) {
            // The generic contact check below handles the bite; keep pressing.
          } else {
            f.perch = f.hopTarget.perch || f.perch;
            f.x = f.perch.x;
            f.y = f.perch.y;
            f.vx = 0;
            f.vy = 0;
            f.angle = f.perch.angle;
            f.hopTarget = null;
            f.rest = 3.2 + Math.random() * 4.5;
          }
        }
        return;
      }

      if (f.rest > 0) {
        f.rest -= dt;
        f.vx *= Math.exp(-dt * 6);
        f.vy *= Math.exp(-dt * 6);
        return;
      }
      const next = this._choosePerch(f);
      if (next) {
        f.hopTarget = { x: next.x, y: next.y, angle: next.angle, perch: next };
        f.rest = 0;
      } else {
        f.rest = 2;
      }
    }

    _updatePellets(dt, t) {
      const scale = this.scale;
      const sy = this.sandTop;
      for (const p of this.pellets) {
        if (p.eaten) continue;
        p.life -= dt;
        if (p.struck) {
          p.strikeElapsed += dt;
          p.rot += dt * 2;
          if (p.strikeElapsed >= 0.12) p.eaten = true;
          continue;
        }
        if (!p.resting) {
          p.vy = Math.min(p.vy + 19 * scale * dt, p.sink);
          p.vx += (this.flowSpeed * 0.38 - p.vx) * Math.min(1, dt * 0.55);
          p.x += (p.vx + Math.sin(t * 1.2 + p.phase) * 2.2 * scale) * dt;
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
              this._ripple(p.x, p.y + 1, 2 * scale, 10 * scale, 0.55, 0.26, 0.3);
            }
          }
        }
      }
      this.pellets = this.pellets.filter((p) => !p.eaten && p.life > 0 && p.y < this.H + 10);
    }

    _updateBubbles(dt) {
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.age += dt;
        b.y -= b.speed * dt;
        b.x = b.baseX + Math.sin(b.age * b.wobble + b.phase) * b.amp * Math.min(1, b.age * 0.9);
        if (b.y < -12 || b.age >= b.life) this.bubbles.splice(i, 1);
      }
    }

    _spawnBubble(x, y, r) {
      this.bubbles.push({
        x, baseX: x, y, r,
        speed: (20 + r * 7 + Math.random() * 12) * this.scale / Math.max(0.75, this.scale),
        age: 0,
        life: 2.4 + Math.random() * 1.6,
        phase: Math.random() * TAU,
        amp: (2 + Math.random() * 4) * this.scale,
        wobble: 2.4 + Math.random() * 2
      });
      if (this.bubbles.length > 80) this.bubbles.splice(0, this.bubbles.length - 80);
    }

    _spawnSparkles(x, y, count, color, strength) {
      const scale = this.scale;
      const s = strength == null ? 1 : strength;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        const v = (16 + Math.random() * 44) * scale * s;
        this.sparkles.push({
          x, y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 12 * scale,
          age: 0,
          life: 0.42 + Math.random() * 0.48,
          size: (1.1 + Math.random() * 2.1) * scale * s,
          color: color || "#ffe4ae",
          rot: Math.random() * TAU,
          spin: (Math.random() - 0.5) * 3
        });
      }
      if (this.sparkles.length > 100) this.sparkles.splice(0, this.sparkles.length - 100);
    }

    _ripple(x, y, r0, r1, life, alpha, aspect) {
      this.ripples.push({ x, y, r0, r1, age: 0, life, alpha: alpha == null ? 0.55 : alpha, aspect: aspect == null ? 0.44 : aspect });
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
        s.vy = s.vy * Math.exp(-dt * 1.5) + 9 * this.scale * dt;
        s.rot += s.spin * dt;
      }
    }

    /* ---------- pellets and the feeding lure ---------- */

    _dropPellet(x, y, opts) {
      const o = opts || {};
      const scale = this.scale;
      const x0 = clamp(x, 14, this.W - 14);
      const y0 = clamp(y, this.H * 0.12, this.sandTop(x0) - 5 * scale);
      const palette = ["#f1c479", "#e5a652", "#d8954e", "#f3d591", "#dda25c"];
      const p = {
        x: x0, y: y0,
        vx: o.vx != null ? o.vx : (Math.random() * 5 - 2) * scale,
        vy: Math.random() * 3 * scale,
        size: (2.0 + Math.random() * 1.7) * Math.max(0.86, scale),
        sink: (12 + Math.random() * 7) * scale,
        phase: Math.random() * TAU,
        rot: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 1.4,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 24 + Math.random() * 8,
        resting: false,
        landed: false,
        struck: false,
        strikeElapsed: 0,
        winner: 0,
        eaten: false,
        lureFed: !!o.lure
      };
      this.pellets.push(p);
      this.feedCount = (this.feedCount || 0) + 1;
      if (this.pellets.length > 70) this.pellets.splice(0, this.pellets.length - 70);
      this._ripple(x0, y0, 7 * scale, 30 * scale, 0.62, 0.38, 0.5);
      this._spawnSparkles(x0, y0, 2, "#ffe5af", 0.55);
      return p;
    }

    dropCenterPellet() {
      const x = this.W * (0.5 + (Math.random() - 0.5) * 0.06);
      const y = this.H * 0.33;
      return this._dropPellet(x, y, {});
    }

    feedBurst() {
      // Legacy name used by older keyboard handlers: still a single morsel.
      return this.dropCenterPellet();
    }

    /* ---------- touch interaction ---------- */

    touchDown(x, y) {
      this.cancelInteraction();
      this.press = { x, y, startX: x, startY: y, downAt: performance.now(), activated: false };
    }

    touchMove(x, y) {
      if (!this.press) return;
      this.press.x = x;
      this.press.y = y;
      if (this.press.activated && this.lure) {
        this.lure.x = x;
        this.lure.y = y;
      }
    }

    touchUp(x, y) {
      const p = this.press;
      if (!p) return null;
      this.press = null;
      if (p.activated) {
        this._endLure();
        return { type: "lureEnd" };
      }
      const dist = Math.hypot(x - p.startX, y - p.startY);
      if (dist <= 28 * Math.max(0.8, this.scale)) {
        this._dropPellet(x, y, {});
        return { type: "pellet", x, y };
      }
      return { type: "cancel" };
    }

    touchCancel() {
      this.cancelInteraction();
    }

    cancelInteraction() {
      this.press = null;
      this._endLure();
    }

    _startLure() {
      if (!this.press) return;
      this.press.activated = true;
      this.lure = {
        x: this.press.x, y: this.press.y,
        prevX: this.press.x, prevY: this.press.y,
        vx: 0, vy: 0, age: 0, dropTimer: 0, trailTimer: 0, trail: [], life: 0
      };
      this._ripple(this.lure.x, this.lure.y, 10 * this.scale, 64 * this.scale, 0.9, 0.46, 0.5);
      if (this.onLureStart) this.onLureStart();
    }

    _endLure() {
      if (!this.lure) return;
      this.lure = null;
      if (this.onLureEnd) this.onLureEnd();
    }

    _updateLure(dt, t) {
      if (this.press && !this.press.activated && performance.now() - this.press.downAt >= HOLD_MS) {
        this._startLure();
      }
      const l = this.lure;
      if (!l) return;
      l.age += dt;
      l.life += dt;
      const vxNow = dt > 0 ? (l.x - l.prevX) / dt : 0;
      const vyNow = dt > 0 ? (l.y - l.prevY) / dt : 0;
      l.vx += (clamp(vxNow, -900, 900) - l.vx) * Math.min(1, dt * 12);
      l.vy += (clamp(vyNow, -900, 900) - l.vy) * Math.min(1, dt * 12);
      l.prevX = l.x;
      l.prevY = l.y;
      l.trailTimer -= dt;
      if (l.trailTimer <= 0) {
        l.trailTimer = 0.045;
        l.trail.push({ x: l.x, y: l.y, age: 0 });
        if (l.trail.length > 26) l.trail.shift();
      }
      for (const p of l.trail) p.age += dt;
      while (l.trail.length && l.trail[0].age > 0.8) l.trail.shift();

      l.dropTimer -= dt;
      let guard = 0;
      while (l.dropTimer <= 0 && guard < 3) {
        l.dropTimer += 0.44;
        guard++;
        if (this.pellets.length < 66) {
          const jitter = 12 * this.scale;
          this._dropPellet(
            l.x + (Math.random() - 0.5) * jitter,
            l.y + (Math.random() - 0.5) * jitter,
            { lure: true, vx: l.vx * 0.16 + (Math.random() - 0.5) * 8 * this.scale }
          );
        }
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
      this._updateLure(dt, t);
      this._updateSchool(dt, t);
      this._updatePellets(dt, t);
      this._updateFish(dt, t);
      this.pellets = this.pellets.filter((p) => !p.eaten && p.life > 0 && p.y < this.H + 10);
      this._updateBubbles(dt);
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

      if (this.photoBackdropReady) {
        this._drawPhotoBackdrop(c);
        this._drawMotes(c, t);
        this._drawFishShadows(c);
        this._drawFish(c, t);
        this._drawPellets(c);
        this._drawRipples(c);
        this._drawBubbles(c);
        this._drawSparkles(c);
        this._drawMood(c);
        this._drawGlass(c, t);
        this._drawInteraction(c, t);
        if (this.postProcessor) this.postProcessor.render(t, this.canvas, this.night);
        return;
      }

      if (this.staticLayer) c.drawImage(this.staticLayer, 0, 0, W, H);
      this._updateCausticCanvas(t, false);
      this._drawRays(c, t);
      this._drawDistant(c, t);
      this._drawRibbons(c, t, "back");
      this._drawCaustics(c);
      this._drawLeaves(c, t, "back");
      this._drawFishShadows(c);
      this._drawFish(c, t);
      this._drawPellets(c);
      this._drawRipples(c);
      this._drawRibbons(c, t, "front");
      this._drawLeaves(c, t, "front");
      this._drawBubbles(c);
      this._drawMotes(c, t);
      this._drawSparkles(c);
      this._drawMood(c);
      this._drawGlass(c, t);
      this._drawInteraction(c, t);
      if (this.postProcessor) this.postProcessor.render(t, this.canvas, this.night);
    }

    _drawPhotoBackdrop(c) {
      const img = this.photoBackdrop;
      if (!img) return;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      if (!iw || !ih) return;
      const ratio = this.W / this.H;
      const ir = iw / ih;
      let sx = 0, sy = 0, sw = iw, sh = ih;
      if (ir > ratio) {
        sw = ih * ratio;
        sx = (iw - sw) * 0.5;
      } else {
        sh = iw / ratio;
        sy = (ih - sh) * 0.5;
      }
      c.drawImage(img, sx, sy, sw, sh, 0, 0, this.W, this.H);
      // Grade it into the TIDEWATER palette: keeps the photographed detail but
      // takes the hottest greens down so the UI and the photo fish stay readable.
      c.save();
      let g = c.createLinearGradient(0, 0, this.W, this.H);
      g.addColorStop(0, "rgba(2, 19, 19, 0.30)");
      g.addColorStop(0.4, "rgba(2, 19, 19, 0.07)");
      g.addColorStop(0.72, "rgba(2, 16, 18, 0.09)");
      g.addColorStop(1, "rgba(2, 16, 18, 0.24)");
      c.fillStyle = g;
      c.fillRect(0, 0, this.W, this.H);
      g = c.createLinearGradient(0, 0, 0, this.H);
      g.addColorStop(0, "rgba(224, 241, 214, 0.055)");
      g.addColorStop(0.32, "rgba(0, 0, 0, 0)");
      c.fillStyle = g;
      c.fillRect(0, 0, this.W, this.H);
      c.restore();
    }

    _drawRays(c, t) {
      const W = this.W;
      const H = this.H;
      const strength = (1 - this.night * 0.64) * (this.reducedMotion ? 0.78 : 1);
      const beams = [
        { x: 0.25, w: 0.085, lean: 0.1, a: 0.065, ph: 0.2 },
        { x: 0.36, w: 0.12, lean: 0.15, a: 0.075, ph: 1.4 },
        { x: 0.48, w: 0.095, lean: 0.18, a: 0.058, ph: 2.5 },
        { x: 0.6, w: 0.075, lean: 0.12, a: 0.046, ph: 3.7 },
        { x: 0.71, w: 0.06, lean: 0.08, a: 0.035, ph: 4.4 }
      ];
      c.save();
      c.globalCompositeOperation = "screen";
      for (const b of beams) {
        const swayA = Math.sin(t * 0.1 + b.ph) * 0.028;
        const cx = (b.x + swayA) * W;
        const topW = b.w * W;
        const botW = topW * 2.35;
        const dx = (b.lean + swayA) * W;
        const alpha = b.a * strength * (0.74 + 0.26 * Math.sin(t * 0.17 + b.ph));
        const grad = c.createLinearGradient(0, 0, 0, H * 0.95);
        grad.addColorStop(0, "rgba(255, 242, 187, " + alpha + ")");
        grad.addColorStop(0.28, "rgba(236, 229, 165, " + (alpha * 0.62) + ")");
        grad.addColorStop(0.65, "rgba(184, 207, 143, " + (alpha * 0.24) + ")");
        grad.addColorStop(1, "rgba(136, 179, 124, 0)");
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
      c.save();
      c.fillStyle = "#e3e6c4";
      for (const d of this.distant) {
        const x = ((d.x + t * d.speed * scale) % (W + 70)) - 35;
        const y = H * 0.33 + d.oy * H + Math.sin(t * 0.3 + d.phase) * 3 * scale;
        const s = d.size * scale;
        c.save();
        c.translate(x, y);
        c.globalAlpha = 0.105 * d.alpha;
        c.scale(s, s);
        c.beginPath();
        c.ellipse(0, 0, 3.6, 0.95, 0, 0, TAU);
        c.fill();
        const wag = Math.sin(t * 5.4 + d.phase) * 0.65;
        c.beginPath();
        c.moveTo(-3.1, 0);
        c.lineTo(-6.1, -2.1 + wag);
        c.lineTo(-5.2, wag * 0.4);
        c.lineTo(-6.1, 2.1 + wag);
        c.closePath();
        c.fill();
        c.restore();
      }
      c.restore();
    }

    _drawRibbons(c, t, layer) {
      const W = this.W;
      const flow = this.flowSpeed / Math.max(0.7, this.scale);
      for (const p of this.ribbons) {
        if (p.layer !== layer) continue;
        const sway1 = Math.sin(t * p.speed + p.phase) * p.sway;
        const sway2 = Math.sin(t * p.speed * 0.43 + p.phase * 1.7) * p.sway * 0.35;
        const drift = Math.sin(t * 0.18 + p.phase * 0.6) * 0.016 * W;
        const tipX = clamp(p.x + p.lean + drift + sway1 + sway2, -0.1 * W, W * 1.12);
        const tipY = p.baseY - p.len;
        const dir = tipX - p.x;
        const mid1x = p.x + dir * 0.16 + Math.sin(t * p.speed * 0.7 + p.phase + 1.1) * p.sway * 0.2;
        const mid1y = p.baseY - p.len * 0.36;
        const mid2x = p.x + dir * 0.68;
        const mid2y = p.baseY - p.len * 0.75;
        const w = p.width;
        const g = c.createLinearGradient(p.x, p.baseY, tipX, tipY);
        g.addColorStop(0, p.colors[0]);
        g.addColorStop(0.58, p.colors[1]);
        g.addColorStop(1, p.colors[2]);
        c.beginPath();
        c.moveTo(p.x - w, p.baseY);
        c.bezierCurveTo(mid1x - w * 0.72, mid1y, mid2x - w * 0.24, mid2y, tipX, tipY);
        c.bezierCurveTo(mid2x + w * 0.2, mid2y, mid1x + w * 0.68, mid1y, p.x + w, p.baseY);
        c.closePath();
        c.fillStyle = g;
        c.globalAlpha = layer === "front" ? 0.94 : 0.86;
        c.fill();
        c.globalAlpha = 0.24;
        c.beginPath();
        c.moveTo(p.x, p.baseY);
        c.bezierCurveTo(mid1x, mid1y, mid2x, mid2y, tipX, tipY);
        c.strokeStyle = p.colors[2];
        c.lineWidth = Math.max(0.6, w * 0.12);
        c.stroke();
        c.globalAlpha = 1;
      }
      void flow;
    }

    _drawCaustics(c) {
      if (!this._causticCanvas) return;
      const W = this.W;
      const H = this.H;
      const tex = this._causticCanvas;
      const strength = 1 - this.night * 0.5;
      c.save();
      c.globalCompositeOperation = "screen";
      c.globalAlpha = 0.06 * strength;
      c.drawImage(tex, 0, H * 0.46, W, H * 0.56);
      c.save();
      c.beginPath();
      c.rect(0, H * 0.78, W, H * 0.23);
      c.clip();
      c.globalAlpha = 0.22 * strength;
      c.drawImage(tex, 0, H * 0.72, W, H * 0.3);
      c.restore();
      c.restore();
    }

    _drawLeaves(c, t, layer) {
      for (const lf of this.leaves) {
        if (lf.layer !== layer) continue;
        const swayA = Math.sin(t * lf.speed + lf.phase) * lf.sway + Math.sin(t * lf.speed * 0.43 + lf.phase * 1.3) * lf.sway * 0.35;
        c.save();
        c.translate(lf.x, lf.y);
        c.rotate(lf.angle + swayA);
        const g = c.createLinearGradient(0, 0, lf.curve, -lf.len);
        g.addColorStop(0, lf.colors[0]);
        g.addColorStop(0.55, lf.colors[1]);
        g.addColorStop(1, lf.colors[2]);
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(lf.width * 0.9, -lf.len * 0.2, lf.width * 0.9 + lf.curve, -lf.len * 0.6, lf.curve, -lf.len);
        c.bezierCurveTo(-lf.width * 0.3 + lf.curve, -lf.len * 0.62, -lf.width * 0.55, -lf.len * 0.22, 0, 0);
        c.closePath();
        c.fillStyle = g;
        c.fill();
        c.strokeStyle = "rgba(8, 22, 14, 0.34)";
        c.lineWidth = 0.8;
        c.stroke();
        c.beginPath();
        c.moveTo(0, -lf.len * 0.04);
        c.quadraticCurveTo(lf.curve * 0.5, -lf.len * 0.5, lf.curve, -lf.len * 0.96);
        c.strokeStyle = "rgba(210, 226, 175, 0.27)";
        c.lineWidth = Math.max(0.8, lf.width * 0.09);
        c.lineCap = "round";
        c.stroke();
        for (let i = 1; i <= 3; i++) {
          c.beginPath();
          c.moveTo(lf.curve * i * 0.2, -lf.len * (0.16 + i * 0.15));
          c.lineTo(lf.curve * i * 0.3 + lf.width * (i % 2 ? 0.48 : -0.28), -lf.len * (0.3 + i * 0.15));
          c.strokeStyle = "rgba(18, 41, 24, 0.2)";
          c.lineWidth = 0.8;
          c.stroke();
        }
        c.restore();
      }
    }

    _drawFishShadows(c) {
      const H = this.H;
      const sy = this.sandTop;
      for (const f of this.fish) {
        if (f.benthic) continue;
        const dy = sy(f.x) - f.y;
        const k = 1 - dy / (H * 0.5);
        if (k <= 0.02) continue;
        const strength = Math.pow(clamp(k, 0, 1), 1.3);
        const rx = f.len * (0.32 + 0.34 * (1 - k));
        const ry = Math.max(1.5, f.len * 0.07 * (0.7 + (1 - k) * 0.7));
        const px = f.x + f.len * 0.14;
        const py = sy(px) + 2;
        for (let i = 3; i >= 1; i--) {
          c.beginPath();
          c.ellipse(px, py, rx * (0.8 + i * 0.15), ry * (0.8 + i * 0.2), 0.02, 0, TAU);
          c.fillStyle = "rgba(0, 10, 12, " + (0.045 * strength * (1 - i * 0.16)) + ")";
          c.fill();
        }
      }
    }

    _drawFish(c, t) {
      const fish = this.fishDrawOrder || this.fish;
      for (const f of fish) {
        // A whisper of shadow behind each fish separates it from the leaf-tinted water
        c.save();
        c.translate(f.x, f.y);
        c.rotate(f.angle);
        c.scale(f.size, f.size * 0.66);
        const halo = c.createRadialGradient(-0.04, 0, 0.12, -0.04, 0, 0.84);
        halo.addColorStop(0, "rgba(1, 12, 11, 0.17)");
        halo.addColorStop(0.66, "rgba(1, 12, 11, 0.09)");
        halo.addColorStop(1, "rgba(1, 12, 11, 0)");
        c.fillStyle = halo;
        c.beginPath();
        c.arc(-0.04, 0, 0.84, 0, TAU);
        c.fill();
        c.restore();
        const usedPhoto = window.Tidewater.PhotoFish && window.Tidewater.PhotoFish.draw(c, f, t);
        if (!usedPhoto && f.spec.bodyType) window.Tidewater.FishArt.draw(c, f, t);
      }
    }

    _drawPellets(c) {
      for (const p of this.pellets) {
        if (p.eaten) continue;
        const fade = p.life < 1.6 ? Math.max(0, p.life / 1.6) : 1;
        c.save();
        c.globalAlpha = fade;
        if (!p.resting && !p.struck) {
          c.beginPath();
          c.ellipse(p.x + 0.8, p.y + 1.3, p.size * 0.9, p.size * 0.48, 0, 0, TAU);
          c.fillStyle = "rgba(0, 10, 12, 0.22)";
          c.fill();
        }
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.beginPath();
        c.ellipse(0, 0, p.size, p.size * 0.78, 0, 0, TAU);
        c.fillStyle = p.color;
        c.fill();
        c.strokeStyle = "rgba(78, 43, 16, 0.42)";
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
        c.strokeStyle = "rgba(255, 241, 202, " + alpha + ")";
        c.lineWidth = 1.25 + (1 - p) * 0.7;
        c.stroke();
        c.beginPath();
        c.arc(0, 0, Math.max(0.1, rad * 0.6), 0, TAU);
        c.strokeStyle = "rgba(255, 241, 202, " + alpha * 0.42 + ")";
        c.lineWidth = 0.8;
        c.stroke();
        c.restore();
      }
    }

    _drawBubbles(c) {
      for (const b of this.bubbles) {
        const lifeFade = Math.min(1, (b.life - b.age) / 1.2, b.age / 0.25 + 0.2);
        const a = Math.max(0, lifeFade) * 0.9;
        c.save();
        c.globalAlpha = a;
        const g = c.createRadialGradient(-b.r * 0.3, -b.r * 0.32, 0, 0, 0, b.r);
        g.addColorStop(0, "rgba(250, 255, 232, 0.18)");
        g.addColorStop(0.72, "rgba(231, 245, 212, 0.04)");
        g.addColorStop(1, "rgba(255, 249, 218, 0.16)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, TAU);
        c.fill();
        c.strokeStyle = "rgba(255, 244, 206, 0.55)";
        c.lineWidth = Math.max(0.75, b.r * 0.13);
        c.stroke();
        c.beginPath();
        c.arc(b.x - b.r * 0.34, b.y - b.r * 0.36, b.r * 0.26, 0.15, 1.75);
        c.strokeStyle = "rgba(255, 255, 255, 0.72)";
        c.lineWidth = Math.max(0.7, b.r * 0.11);
        c.stroke();
        c.restore();
      }
    }

    _drawMotes(c, t) {
      c.save();
      for (const m of this.motes) {
        const x = ((m.x + t * m.speed * Math.max(0.7, this.scale)) % (this.W + 50)) - 25;
        const y = m.y + Math.sin(t * m.bob + m.phase) * m.amp + Math.sin(t * 0.19 + m.phase * 2.2) * m.amp * 0.3;
        const tw = 0.72 + 0.28 * Math.sin(t * 0.9 + m.phase * 3.1);
        c.globalAlpha = m.a * tw;
        c.fillStyle = "#f1e9c2";
        c.beginPath();
        c.ellipse(x, y, m.r * (1.3 + m.speed * 0.035), m.r * 0.75, 0, 0, TAU);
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

    _drawInteraction(c, t) {
      const scale = this.scale;
      c.save();
      if (this.press && !this.press.activated) {
        const progress = clamp((performance.now() - this.press.downAt) / HOLD_MS, 0, 1);
        const x = this.press.x;
        const y = this.press.y;
        const r = 20 + progress * 4;
        c.save();
        c.translate(x, y);
        // faint outer bubble while charging
        const gr = c.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.2);
        gr.addColorStop(0, "rgba(255, 232, 174, " + 0.09 * progress + ")");
        gr.addColorStop(1, "rgba(255, 232, 174, 0)");
        c.fillStyle = gr;
        c.beginPath();
        c.arc(0, 0, r * 2.2, 0, TAU);
        c.fill();
        c.lineWidth = 2.4;
        c.lineCap = "round";
        c.strokeStyle = "rgba(255, 240, 204, 0.22)";
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
        c.strokeStyle = "rgba(255, 224, 157, 0.95)";
        c.beginPath();
        c.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + TAU * progress);
        c.stroke();
        c.fillStyle = "rgba(255, 240, 203, 0.95)";
        c.beginPath();
        c.arc(0, 0, 3 + progress * 1.5, 0, TAU);
        c.fill();
        if (progress > 0.55) {
          c.strokeStyle = "rgba(255, 235, 185, " + ((progress - 0.55) / 0.45) * 0.4 + ")";
          c.lineWidth = 1;
          c.beginPath();
          c.arc(0, 0, r + 8 + progress * 4, 0, TAU);
          c.stroke();
        }
        c.restore();
      }

      const l = this.lure;
      if (l) {
        // Crumbs trailing from the moving finger
        for (const p of l.trail) {
          const a = Math.max(0, 1 - p.age / 0.8);
          c.globalAlpha = a * 0.65;
          c.fillStyle = "#f1c981";
          c.beginPath();
          c.arc(p.x + Math.sin(p.age * 24 + p.x) * 3, p.y - p.age * 12 * scale, (0.9 + a * 2.2) * scale, 0, TAU);
          c.fill();
        }
        c.globalAlpha = 1;
        const x = l.x;
        const y = l.y;
        c.save();
        c.translate(x, y);
        const pulse = 1 + Math.sin(t * 5.2) * 0.08;
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 34 * scale * pulse);
        g.addColorStop(0, "rgba(255, 232, 168, 0.34)");
        g.addColorStop(0.55, "rgba(255, 224, 146, 0.12)");
        g.addColorStop(1, "rgba(255, 224, 146, 0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 34 * scale * pulse, 0, TAU);
        c.fill();
        c.strokeStyle = "rgba(255, 235, 184, 0.62)";
        c.lineWidth = 1.3;
        c.beginPath();
        c.arc(0, 0, (13 + Math.sin(t * 3.2) * 1.6) * scale, 0, TAU);
        c.stroke();
        // A little cluster of drifting flakes at the fingertip
        for (let i = 0; i < 5; i++) {
          const a = t * 1.6 + i * 1.257;
          const rr = (4 + (i % 3) * 2.4) * scale;
          c.fillStyle = i % 2 ? "#ffe6b1" : "#e7ad62";
          c.beginPath();
          c.ellipse(Math.cos(a) * rr, Math.sin(a * 1.3) * rr * 0.7, (1.5 + (i % 2) * 0.8) * scale, (1.0 + (i % 2) * 0.5) * scale, a, 0, TAU);
          c.fill();
        }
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
      c.fillStyle = "rgb(" + Math.round(255 - 120 * n) + "," + Math.round(255 - 97 * n) + "," + Math.round(255 - 48 * n) + ")";
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "screen";
      const g = c.createRadialGradient(W * 0.42, -H * 0.24, 0, W * 0.42, -H * 0.24, W * 0.95);
      g.addColorStop(0, "rgba(110, 151, 222, " + 0.16 * n + ")");
      g.addColorStop(0.55, "rgba(38, 82, 152, " + 0.08 * n + ")");
      g.addColorStop(1, "rgba(8, 30, 74, 0)");
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      c.restore();
    }

    _drawGlass(c, t) {
      const W = this.W;
      const H = this.H;
      c.save();
      // Shimmering waterline at the top
      c.globalCompositeOperation = "screen";
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        for (let x = -20; x <= W + 20; x += 18) {
          const y = H * (0.006 + k * 0.004) + Math.sin(x * 0.014 + t * (0.46 + k * 0.11) + k * 1.4) * (1.2 + k * 0.4) + Math.sin(x * 0.037 - t * 0.3) * 0.7;
          if (x <= -20) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.strokeStyle = "rgba(255, 245, 205, " + (0.16 - k * 0.04) + ")";
        c.lineWidth = 1.2 - k * 0.25;
        c.stroke();
      }
      c.globalCompositeOperation = "source-over";

      const sheen = c.createLinearGradient(0, 0, W * 0.88, H);
      sheen.addColorStop(0.08, "rgba(255, 255, 255, 0)");
      sheen.addColorStop(0.17, "rgba(255, 246, 219, 0.04)");
      sheen.addColorStop(0.24, "rgba(255, 246, 219, 0.015)");
      sheen.addColorStop(0.34, "rgba(255, 246, 219, 0)");
      c.fillStyle = sheen;
      c.fillRect(0, 0, W, H);

      const v = c.createRadialGradient(W * 0.48, H * 0.46, Math.min(W, H) * 0.22, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
      v.addColorStop(0, "rgba(0, 8, 12, 0)");
      v.addColorStop(0.62, "rgba(0, 8, 12, 0.14)");
      v.addColorStop(1, "rgba(0, 6, 10, 0.63)");
      c.fillStyle = v;
      c.fillRect(0, 0, W, H);

      const topShade = c.createLinearGradient(0, 0, 0, H * 0.11);
      topShade.addColorStop(0, "rgba(0, 14, 16, 0.22)");
      topShade.addColorStop(1, "rgba(0, 14, 16, 0)");
      c.fillStyle = topShade;
      c.fillRect(0, 0, W, H * 0.11);
      c.restore();
    }
  }

  window.Tidewater = window.Tidewater || {};
  window.Tidewater.Aquarium = Aquarium;
  window.Tidewater.computeNightTarget = computeNightTarget;
})();
