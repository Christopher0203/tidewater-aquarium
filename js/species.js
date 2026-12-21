/* TIDEWATER v6.0.0 — 清溪游速篇
   Stream-tank fish species and original high-resolution procedural artwork.

   Each fish is painted once into a 1024×512 offscreen sprite. At runtime the sprite is
   drawn in thin vertical strips with a travelling wave, so the body itself bends and
   undulates instead of moving as a stiff sticker. No external art or assets. */
(function () {
  "use strict";

  const TAU = Math.PI * 2;

  const SPECIES = {
    zacco: {
      id: "zacco",
      name: "宽鳍鱲",
      latin: "Zacco platypus",
      names: ["青岚", "流光"],
      count: 2,
      length: 82,
      size: 82,
      speed: 44,
      cruiseBLs: 1.04,
      burstBLs: 27,
      waveHz: 2.15,
      tailWag: 0.5,
      group: "mid",
      notes: ["一道银绿色的光，从溪心掠过", "鳞片在光里翻出蓝与桃红", "总爱迎着水流悬停片刻"],
      strikeNotes: ["一道银光，抢先叼走了这粒鱼食", "尾鳍一摆，鱼食已经到了嘴里"],
      bodyType: "zacco"
    },
    opsariichthys: {
      id: "opsariichthys",
      name: "马口鱼",
      latin: "Opsariichthys bidens",
      names: ["老马"],
      count: 1,
      length: 96,
      size: 96,
      speed: 38,
      cruiseBLs: 1.18,
      burstBLs: 9.6,
      waveHz: 1.75,
      tailWag: 0.5,
      group: "mid",
      notes: ["溪流里沉稳的巡游者", "宽大的口裂是它捕食的记号", "游得慢，却总能先发现鱼食"],
      strikeNotes: ["大口一张，稳稳接住了鱼食", "老马抢先一步，鱼食不见了"],
      bodyType: "opsariichthys"
    },
    bitterling: {
      id: "bitterling",
      name: "高体鳑鲏",
      latin: "Rhodeus ocellatus",
      names: ["桃桃", "圆圆", "小镜"],
      count: 3,
      length: 55,
      size: 55,
      speed: 30,
      cruiseBLs: 0.72,
      burstBLs: 8,
      waveHz: 2.1,
      tailWag: 0.42,
      group: "mid",
      notes: ["一片会游动的桃粉色鳞光", "肩上的墨点像一枚小印章", "喜欢在沉木与椒草之间慢慢转悠"],
      strikeNotes: ["圆圆的身子一扭，抢先含住了鱼食", "桃粉色的影子一闪，鱼食被叼走了"],
      bodyType: "bitterling"
    },
    whitecloud: {
      id: "whitecloud",
      name: "白云金丝",
      latin: "Tanichthys albonubes",
      names: ["金丝", "小焰", "豆丁", "星河", "露珠", "火苗", "青禾", "米粒"],
      count: 8,
      length: 30,
      size: 30,
      speed: 45,
      cruiseBLs: 1.12,
      burstBLs: 12,
      waveHz: 3.7,
      tailWag: 0.58,
      group: "school",
      notes: ["一小道霓虹，在鱼群里穿来穿去", "红尾鳍像被溪水点亮的小火苗", "永远跟着同伴，一起转向"],
      strikeNotes: ["金丝一闪，从鱼群缝隙里抢先叼走了鱼食", "小火苗似的一窜，鱼食进了嘴"],
      bodyType: "whitecloud"
    },
    goby: {
      id: "goby",
      name: "溪吻虾虎",
      latin: "Rhinogobius duospilus",
      names: ["石头", "阿岩"],
      count: 2,
      length: 45,
      size: 45,
      speed: 22,
      cruiseBLs: 0.34,
      burstBLs: 5.6,
      waveHz: 1.85,
      tailWag: 0.35,
      group: "benthic",
      notes: ["趴在卵石上，像一块会呼吸的石头", "鳃盖上的蓝点比眼睛还亮", "短促一窜，又稳稳落回石面"],
      strikeNotes: ["石头猛地一蹿，低低叼走了鱼食", "阿岩从卵石上弹起，抢到了鱼食"],
      bodyType: "goby"
    }
  };

  /* ------------------------------------------------------------------ */
  /* Sprite-space tools                                                 */
  /* ------------------------------------------------------------------ */

  const S = 300;
  const OX = 512;
  const OY = 256;
  const CW = 1024;
  const CH = 512;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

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

  function vGrad(c, y0, y1, stops) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }

  function hGrad(c, x0, x1, stops) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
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

  function fin(c, shape, fill, edge, edgeWidth, rayFn) {
    c.save();
    shape(c);
    c.fillStyle = fill;
    c.fill();
    c.save();
    shape(c);
    c.clip();
    if (rayFn) rayFn(c);
    c.restore();
    if (edge) {
      shape(c);
      c.strokeStyle = edge;
      c.lineWidth = edgeWidth;
      c.lineJoin = "round";
      c.stroke();
    }
    c.restore();
  }

  function quadRays(c, bA, bB, tA, tB, count, color, alpha, lw, bow) {
    c.save();
    c.strokeStyle = color;
    c.globalAlpha = alpha;
    c.lineWidth = lw;
    c.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const sx = lerp(bA[0], bB[0], t);
      const sy = lerp(bA[1], bB[1], t);
      const ex = lerp(tA[0], tB[0], t);
      const ey = lerp(tA[1], tB[1], t);
      const bend = bow || 0;
      c.beginPath();
      c.moveTo(sx, sy);
      c.quadraticCurveTo((sx + ex) * 0.5 + bend, (sy + ey) * 0.5, ex, ey);
      c.stroke();
    }
    c.restore();
  }

  function addScales(c, xmin, xmax, ymin, ymax, size, light, dark) {
    c.save();
    c.lineCap = "round";
    let row = 0;
    for (let y = ymin; y <= ymax; y += size * 0.63, row++) {
      for (let x = xmin + (row & 1 ? size * 0.58 : 0); x <= xmax; x += size * 1.16) {
        c.beginPath();
        c.arc(x, y, size, -1.25, 0.95);
        c.strokeStyle = dark;
        c.globalAlpha = 0.86;
        c.lineWidth = size * 0.12;
        c.stroke();
        c.beginPath();
        c.arc(x - size * 0.06, y - size * 0.05, size * 0.92, -1.05, 0.72);
        c.strokeStyle = light;
        c.globalAlpha = 0.72;
        c.lineWidth = size * 0.075;
        c.stroke();
      }
    }
    c.restore();
  }

  function speckle(c, rng, xmin, xmax, ymin, ymax, count, colors, size) {
    c.save();
    for (let i = 0; i < count; i++) {
      const x = lerp(xmin, xmax, rng());
      const y = lerp(ymin, ymax, rng());
      const s = size * (0.4 + rng() * 0.8);
      c.globalAlpha = 0.25 + rng() * 0.4;
      c.fillStyle = colors[Math.floor(rng() * colors.length)];
      c.beginPath();
      c.ellipse(x, y, s * 1.6, s * 0.55, -0.45 + rng() * 0.8, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function paintEye(c, x, y, r, o) {
    c.save();
    softSpot(c, x, y, r * 1.55, r * 1.55, "rgba(0, 8, 7, 0.22)", "rgba(0,0,0,0)");
    c.translate(x, y);
    c.beginPath();
    c.arc(0, 0, r * 1.04, 0, TAU);
    c.fillStyle = o.outer;
    c.fill();
    c.beginPath();
    c.arc(0, 0, r * 0.88, 0, TAU);
    const g = c.createRadialGradient(-r * 0.22, -r * 0.25, r * 0.04, 0, 0, r * 0.92);
    g.addColorStop(0, o.irisLight);
    g.addColorStop(0.55, o.iris);
    g.addColorStop(1, o.irisDark);
    c.fillStyle = g;
    c.fill();
    c.beginPath();
    c.arc(0, 0, r * 0.85, 0, TAU);
    c.strokeStyle = "rgba(15, 17, 11, 0.32)";
    c.lineWidth = r * 0.075;
    c.stroke();
    c.beginPath();
    c.arc(r * 0.1, -r * 0.02, r * 0.55, 0, TAU);
    c.fillStyle = "#041015";
    c.fill();
    c.beginPath();
    c.arc(-r * 0.21, -r * 0.28, r * 0.2, 0, TAU);
    c.fillStyle = "rgba(255, 255, 255, 0.94)";
    c.fill();
    c.beginPath();
    c.arc(r * 0.27, r * 0.23, r * 0.075, 0, TAU);
    c.fillStyle = "rgba(255, 255, 255, 0.4)";
    c.fill();
    c.beginPath();
    c.arc(0, 0, r * 1.02, 0, TAU);
    c.strokeStyle = "rgba(4, 12, 11, 0.55)";
    c.lineWidth = r * 0.1;
    c.stroke();
    c.restore();
  }

  /* ------------------------------------------------------------------ */
  /* 宽鳍鱲 — Zacco platypus                                            */
  /* ------------------------------------------------------------------ */

  function bodyZacco(c) {
    c.beginPath();
    c.moveTo(0.57, 0.02);
    c.bezierCurveTo(0.46, -0.09, 0.32, -0.22, 0.10, -0.255);
    c.bezierCurveTo(-0.08, -0.27, -0.27, -0.19, -0.41, -0.045);
    c.bezierCurveTo(-0.45, -0.01, -0.45, 0.025, -0.41, 0.06);
    c.bezierCurveTo(-0.27, 0.19, -0.06, 0.245, 0.13, 0.22);
    c.bezierCurveTo(0.32, 0.19, 0.46, 0.10, 0.57, 0.02);
    c.closePath();
  }

  function tailZacco(c) {
    c.beginPath();
    c.moveTo(0.02, -0.065);
    c.bezierCurveTo(-0.08, -0.09, -0.24, -0.24, -0.40, -0.285);
    c.bezierCurveTo(-0.34, -0.16, -0.28, -0.065, -0.25, -0.012);
    c.lineTo(-0.25, 0.012);
    c.bezierCurveTo(-0.28, 0.065, -0.34, 0.16, -0.40, 0.285);
    c.bezierCurveTo(-0.24, 0.24, -0.08, 0.09, 0.02, 0.065);
    c.closePath();
  }

  function dorsalZacco(c) {
    c.beginPath();
    c.moveTo(0.14, -0.235);
    c.bezierCurveTo(0.10, -0.33, 0.04, -0.43, -0.035, -0.445);
    c.bezierCurveTo(-0.09, -0.40, -0.19, -0.31, -0.265, -0.20);
    c.bezierCurveTo(-0.16, -0.22, -0.05, -0.24, 0.04, -0.246);
    c.closePath();
  }

  function analZacco(c) {
    c.beginPath();
    c.moveTo(-0.12, 0.205);
    c.bezierCurveTo(-0.18, 0.275, -0.26, 0.34, -0.325, 0.31);
    c.bezierCurveTo(-0.36, 0.25, -0.39, 0.18, -0.36, 0.12);
    c.bezierCurveTo(-0.28, 0.17, -0.20, 0.195, -0.13, 0.195);
    c.closePath();
  }

  function pelvicZacco(c) {
    c.beginPath();
    c.moveTo(0.105, 0.215);
    c.bezierCurveTo(0.09, 0.27, 0.035, 0.35, -0.02, 0.335);
    c.bezierCurveTo(-0.045, 0.285, 0.035, 0.235, 0.082, 0.21);
    c.closePath();
  }

  function paintZacco(c) {
    const rng = mulberry32(0x7ac60);
    c.save();
    c.translate(-0.385, 0);
    fin(
      c, tailZacco,
      vGrad(c, -0.285, 0.285, [[0, "#7b5a44"], [0.18, "#c6764e"], [0.5, "#dc8a54"], [0.82, "#c27350"], [1, "#70503e"]]),
      "rgba(43, 31, 24, 0.6)", 0.008,
      (c) => {
        quadRays(c, [0.005, -0.04], [0.005, 0.04], [-0.385, -0.26], [-0.385, 0.26], 12, "rgba(48, 31, 22, 0.46)", 0.55, 0.0065, -0.014);
        quadRays(c, [-0.13, -0.03], [-0.13, 0.03], [-0.25, -0.13], [-0.25, 0.13], 5, "rgba(255, 203, 146, 0.28)", 0.5, 0.004);
      }
    );
    c.restore();

    fin(
      c, dorsalZacco,
      vGrad(c, -0.445, -0.2, [[0, "#716552"], [0.25, "#a66b55"], [0.58, "#c87858"], [1, "#b65e47"]]),
      "rgba(42, 30, 23, 0.58)", 0.008,
      (c) => {
        quadRays(c, [0.115, -0.236], [-0.20, -0.21], [0.0, -0.43], [-0.275, -0.205], 9, "rgba(47, 30, 22, 0.46)", 0.55, 0.0065, -0.01);
      }
    );
    fin(
      c, analZacco,
      vGrad(c, 0.11, 0.34, [[0, "#bb5c45"], [0.5, "#d78053"], [1, "#e3a269"]]),
      "rgba(47, 30, 23, 0.55)", 0.008,
      (c) => quadRays(c, [-0.12, 0.203], [-0.345, 0.14], [-0.23, 0.31], [-0.365, 0.13], 7, "rgba(79, 42, 28, 0.4)", 0.5, 0.006)
    );
    fin(c, pelvicZacco, vGrad(c, 0.21, 0.34, [[0, "#cc7c58"], [1, "#e2ad7e"]]), "rgba(50, 31, 24, 0.46)", 0.007, null);

    c.save();
    bodyZacco(c);
    c.fillStyle = vGrad(c, -0.27, 0.25, [[0, "#243f34"], [0.24, "#345c4f"], [0.46, "#5f8d82"], [0.64, "#9db7a8"], [0.78, "#cdb18f"], [0.9, "#da875a"], [1, "#bd5637"]]);
    c.fill();
    c.save();
    bodyZacco(c);
    c.clip();

    softSpot(c, 0.04, -0.12, 0.4, 0.14, "rgba(203, 247, 228, 0.25)", "rgba(203, 247, 228, 0)");
    softSpot(c, 0.0, -0.02, 0.34, 0.12, "rgba(93, 192, 200, 0.28)", "rgba(93, 192, 200, 0)");
    // Warm nuptial belly and throat
    c.fillStyle = vGrad(c, 0.02, 0.24, [[0, "rgba(236, 121, 64, 0)"], [0.5, "rgba(236, 121, 64, 0.5)"], [1, "rgba(183, 67, 40, 0.8)"]]);
    c.fillRect(-0.46, 0.02, 1.06, 0.25);

    // Turquoise lateral ribbon, dotted with magenta and teal bars
    c.save();
    c.strokeStyle = hGrad(c, 0.4, -0.42, [[0, "rgba(95, 212, 199, 0.12)"], [0.33, "rgba(99, 224, 207, 0.58)"], [0.74, "rgba(67, 166, 172, 0.38)"], [1, "rgba(50, 125, 141, 0.1)"]]);
    c.lineWidth = 0.034;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.385, -0.025);
    c.bezierCurveTo(0.15, -0.072, -0.12, -0.03, -0.395, 0.008);
    c.stroke();
    c.restore();

    for (let i = 0; i < 11; i++) {
      const x = lerp(0.28, -0.36, i / 10);
      c.save();
      c.strokeStyle = i % 3 === 0 ? "rgba(104, 195, 201, 0.45)" : "rgba(232, 130, 151, 0.43)";
      c.lineWidth = 0.019;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x, -0.235 + Math.abs(x) * 0.12);
      c.quadraticCurveTo(x - 0.012, -0.07, x + 0.004, 0.055);
      c.stroke();
      c.restore();
    }

    addScales(c, -0.4, 0.42, -0.24, 0.21, 0.035, "rgba(234, 255, 240, 0.3)", "rgba(9, 32, 30, 0.28)");
    speckle(c, rng, -0.36, 0.3, -0.2, 0.12, 84, ["rgba(150, 244, 227, 0.62)", "rgba(244, 176, 190, 0.52)", "rgba(244, 224, 153, 0.44)"], 0.011);

    const sh = vGrad(c, 0.08, 0.25, [[0, "rgba(0, 10, 12, 0)"], [1, "rgba(0, 8, 12, 0.24)"]]);
    c.fillStyle = sh;
    c.fillRect(-0.47, 0.07, 1.06, 0.2);
    c.restore();

    // Soft top rim light
    c.save();
    c.beginPath();
    c.moveTo(0.46, -0.095);
    c.bezierCurveTo(0.35, -0.185, 0.2, -0.245, 0.04, -0.25);
    c.bezierCurveTo(-0.09, -0.25, -0.22, -0.195, -0.335, -0.095);
    c.strokeStyle = "rgba(236, 255, 232, 0.42)";
    c.lineWidth = 0.011;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    bodyZacco(c);
    c.strokeStyle = "rgba(6, 19, 17, 0.36)";
    c.lineWidth = 0.007;
    c.stroke();

    // Gill cover
    c.save();
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.33, -0.125);
    c.bezierCurveTo(0.27, -0.03, 0.27, 0.04, 0.32, 0.11);
    c.strokeStyle = "rgba(9, 26, 22, 0.38)";
    c.lineWidth = 0.012;
    c.stroke();
    c.beginPath();
    c.moveTo(0.338, -0.105);
    c.bezierCurveTo(0.29, -0.03, 0.29, 0.035, 0.33, 0.09);
    c.strokeStyle = "rgba(214, 252, 224, 0.22)";
    c.lineWidth = 0.008;
    c.stroke();
    c.restore();

    // Mouth and nostril
    c.save();
    c.strokeStyle = "rgba(27, 16, 12, 0.6)";
    c.lineWidth = 0.011;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.565, 0.025);
    c.quadraticCurveTo(0.52, 0.044, 0.49, 0.03);
    c.stroke();
    c.beginPath();
    c.moveTo(0.554, 0.046);
    c.quadraticCurveTo(0.52, 0.064, 0.487, 0.048);
    c.strokeStyle = "rgba(36, 20, 14, 0.44)";
    c.stroke();
    c.beginPath();
    c.arc(0.49, -0.04, 0.009, 0, TAU);
    c.fillStyle = "rgba(8, 21, 16, 0.58)";
    c.fill();
    c.restore();

    paintEye(c, 0.41, -0.055, 0.047, { outer: "#b7ad88", irisLight: "#ffedb6", iris: "#d6a24b", irisDark: "#835b26" });
    c.restore();
  }

  /* ------------------------------------------------------------------ */
  /* 马口鱼 — Opsariichthys bidens                                      */
  /* ------------------------------------------------------------------ */

  function bodyOps(c) {
    c.beginPath();
    c.moveTo(0.60, 0.015);
    c.bezierCurveTo(0.48, -0.075, 0.32, -0.195, 0.09, -0.225);
    c.bezierCurveTo(-0.10, -0.245, -0.27, -0.18, -0.42, -0.045);
    c.bezierCurveTo(-0.46, -0.012, -0.46, 0.02, -0.42, 0.052);
    c.bezierCurveTo(-0.28, 0.175, -0.08, 0.225, 0.11, 0.205);
    c.bezierCurveTo(0.32, 0.18, 0.48, 0.09, 0.60, 0.015);
    c.closePath();
  }

  function tailOps(c) {
    c.beginPath();
    c.moveTo(0.02, -0.055);
    c.bezierCurveTo(-0.10, -0.085, -0.25, -0.25, -0.425, -0.30);
    c.bezierCurveTo(-0.34, -0.16, -0.285, -0.06, -0.26, 0);
    c.bezierCurveTo(-0.285, 0.06, -0.34, 0.16, -0.425, 0.30);
    c.bezierCurveTo(-0.25, 0.26, -0.10, 0.09, 0.02, 0.055);
    c.closePath();
  }

  function dorsalOps(c) {
    c.beginPath();
    c.moveTo(0.16, -0.215);
    c.bezierCurveTo(0.10, -0.305, 0.02, -0.375, -0.06, -0.38);
    c.bezierCurveTo(-0.12, -0.33, -0.20, -0.26, -0.26, -0.17);
    c.bezierCurveTo(-0.16, -0.19, -0.04, -0.21, 0.08, -0.215);
    c.closePath();
  }

  function analOps(c) {
    c.beginPath();
    c.moveTo(-0.10, 0.19);
    c.bezierCurveTo(-0.16, 0.27, -0.25, 0.33, -0.32, 0.30);
    c.bezierCurveTo(-0.35, 0.26, -0.38, 0.19, -0.35, 0.11);
    c.bezierCurveTo(-0.27, 0.16, -0.19, 0.185, -0.12, 0.185);
    c.closePath();
  }

  function pelvicOps(c) {
    c.beginPath();
    c.moveTo(0.15, 0.198);
    c.bezierCurveTo(0.135, 0.255, 0.08, 0.33, 0.02, 0.315);
    c.bezierCurveTo(-0.005, 0.27, 0.075, 0.22, 0.125, 0.195);
    c.closePath();
  }

  function paintOps(c) {
    const rng = mulberry32(0x0b1de75);
    c.save();
    c.translate(-0.415, 0);
    fin(
      c, tailOps,
      vGrad(c, -0.3, 0.3, [[0, "#6d6757"], [0.2, "#a08769"], [0.5, "#b89770"], [0.8, "#947c62"], [1, "#5e5a4f"]]),
      "rgba(33, 31, 25, 0.62)", 0.008,
      (c) => {
        quadRays(c, [0.0, -0.04], [0.0, 0.04], [-0.41, -0.275], [-0.41, 0.275], 12, "rgba(42, 34, 25, 0.48)", 0.55, 0.0065, -0.014);
        quadRays(c, [-0.14, -0.025], [-0.14, 0.025], [-0.27, -0.13], [-0.27, 0.13], 5, "rgba(235, 207, 154, 0.2)", 0.5, 0.004);
      }
    );
    c.restore();

    fin(
      c, dorsalOps,
      vGrad(c, -0.38, -0.17, [[0, "#6a6558"], [0.32, "#8c7963"], [0.66, "#ad8a62"], [1, "#a27e5c"]]),
      "rgba(35, 32, 25, 0.6)", 0.008,
      (c) => quadRays(c, [0.13, -0.215], [-0.19, -0.185], [-0.05, -0.365], [-0.265, -0.17], 9, "rgba(42, 34, 25, 0.5)", 0.55, 0.0065)
    );
    fin(
      c, analOps,
      vGrad(c, 0.11, 0.32, [[0, "#7c6c55"], [0.45, "#9a8162"], [1, "#b28d64"]]),
      "rgba(36, 31, 24, 0.56)", 0.008,
      (c) => quadRays(c, [-0.11, 0.19], [-0.34, 0.125], [-0.24, 0.3], [-0.35, 0.12], 7, "rgba(42, 33, 24, 0.46)", 0.5, 0.006)
    );
    fin(c, pelvicOps, vGrad(c, 0.2, 0.315, [[0, "#927e61"], [1, "#b39168"]]), "rgba(37, 31, 25, 0.48)", 0.007, null);

    c.save();
    bodyOps(c);
    c.fillStyle = vGrad(c, -0.235, 0.225, [[0, "#2c3a2e"], [0.24, "#425746"], [0.48, "#6f8e83"], [0.68, "#a8bdb2"], [0.86, "#ddd8c1"], [1, "#cbb694"]]);
    c.fill();
    c.save();
    bodyOps(c);
    c.clip();

    softSpot(c, 0.06, -0.1, 0.42, 0.14, "rgba(183, 233, 222, 0.28)", "rgba(183, 233, 222, 0)");
    softSpot(c, 0.22, -0.08, 0.2, 0.13, "rgba(70, 168, 190, 0.25)", "rgba(70, 168, 190, 0)");
    softSpot(c, -0.1, -0.02, 0.26, 0.1, "rgba(225, 192, 148, 0.18)", "rgba(225, 192, 148, 0)");

    // Dark, irregular bars of the stream ambush predator
    const bars = [
      [0.30, 0.022, -0.195, 0.02], [0.21, 0.036, -0.20, 0.04], [0.11, 0.025, -0.19, 0.02],
      [0.02, 0.034, -0.185, 0.035], [-0.075, 0.027, -0.165, 0.025], [-0.155, 0.038, -0.135, 0.04],
      [-0.235, 0.029, -0.115, 0.025], [-0.31, 0.03, -0.09, 0.02]
    ];
    for (const b of bars) {
      c.save();
      c.strokeStyle = "rgba(22, 43, 43, 0.52)";
      c.lineWidth = b[1];
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(b[0], -0.23);
      c.bezierCurveTo(b[0] - 0.014, -0.12, b[0] + 0.012, -0.02, b[0] - 0.004, b[2] + b[3]);
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < 9; i++) {
      const x = lerp(0.25, -0.34, i / 8);
      const y = -0.1 + rng() * 0.13;
      softSpot(c, x, y, 0.035 + rng() * 0.025, 0.026 + rng() * 0.016, "rgba(23, 49, 49, 0.33)", "rgba(23, 49, 49, 0)");
    }

    // Lateral line
    c.save();
    c.strokeStyle = "rgba(30, 48, 43, 0.34)";
    c.lineWidth = 0.008;
    c.setLineDash([0.012, 0.012]);
    c.beginPath();
    c.moveTo(0.38, -0.035);
    c.bezierCurveTo(0.16, -0.06, -0.12, -0.03, -0.415, 0.005);
    c.stroke();
    c.restore();

    addScales(c, -0.41, 0.46, -0.215, 0.2, 0.034, "rgba(236, 252, 237, 0.27)", "rgba(8, 28, 27, 0.26)");
    speckle(c, rng, -0.37, 0.3, -0.17, 0.1, 62, ["rgba(150, 220, 216, 0.46)", "rgba(232, 224, 171, 0.34)", "rgba(208, 190, 221, 0.32)"], 0.01);

    c.fillStyle = vGrad(c, 0.08, 0.235, [[0, "rgba(0, 10, 12, 0)"], [1, "rgba(0, 8, 12, 0.22)"]]);
    c.fillRect(-0.47, 0.07, 1.09, 0.2);
    c.restore();

    c.save();
    c.beginPath();
    c.moveTo(0.47, -0.09);
    c.bezierCurveTo(0.35, -0.17, 0.2, -0.215, 0.04, -0.22);
    c.bezierCurveTo(-0.1, -0.22, -0.24, -0.17, -0.345, -0.09);
    c.strokeStyle = "rgba(227, 250, 225, 0.36)";
    c.lineWidth = 0.011;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    bodyOps(c);
    c.strokeStyle = "rgba(6, 18, 16, 0.4)";
    c.lineWidth = 0.007;
    c.stroke();

    // Gill cover
    c.save();
    c.beginPath();
    c.moveTo(0.345, -0.12);
    c.bezierCurveTo(0.285, -0.025, 0.285, 0.045, 0.335, 0.11);
    c.strokeStyle = "rgba(8, 24, 22, 0.4)";
    c.lineWidth = 0.012;
    c.lineCap = "round";
    c.stroke();
    c.beginPath();
    c.moveTo(0.353, -0.10);
    c.bezierCurveTo(0.3, -0.025, 0.3, 0.04, 0.343, 0.09);
    c.strokeStyle = "rgba(223, 250, 232, 0.2)";
    c.lineWidth = 0.008;
    c.stroke();
    c.restore();

    // Wide mouth with the characteristic hooked lower jaw
    c.save();
    c.beginPath();
    c.moveTo(0.6, 0.02);
    c.quadraticCurveTo(0.51, 0.061, 0.415, 0.038);
    c.quadraticCurveTo(0.5, 0.078, 0.59, 0.047);
    c.closePath();
    c.fillStyle = "rgba(17, 14, 12, 0.72)";
    c.fill();
    c.strokeStyle = "rgba(215, 191, 155, 0.42)";
    c.lineWidth = 0.009;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.598, 0.05);
    c.quadraticCurveTo(0.535, 0.083, 0.468, 0.068);
    c.stroke();
    c.strokeStyle = "rgba(34, 19, 14, 0.6)";
    c.beginPath();
    c.moveTo(0.60, 0.022);
    c.quadraticCurveTo(0.535, 0.055, 0.49, 0.036);
    c.stroke();
    c.beginPath();
    c.arc(0.51, -0.045, 0.009, 0, TAU);
    c.fillStyle = "rgba(8, 22, 17, 0.58)";
    c.fill();
    c.restore();

    paintEye(c, 0.425, -0.055, 0.052, { outer: "#b4b09a", irisLight: "#f8e9b2", iris: "#c89d4b", irisDark: "#745426" });
    c.restore();
  }

  /* ------------------------------------------------------------------ */
  /* 高体鳑鲏 — Rhodeus ocellatus                                       */
  /* ------------------------------------------------------------------ */

  function bodyBitterling(c) {
    c.beginPath();
    c.moveTo(0.50, 0.01);
    c.bezierCurveTo(0.43, -0.12, 0.33, -0.30, 0.12, -0.36);
    c.bezierCurveTo(-0.05, -0.40, -0.24, -0.28, -0.32, -0.10);
    c.bezierCurveTo(-0.38, -0.02, -0.38, 0.05, -0.33, 0.14);
    c.bezierCurveTo(-0.24, 0.28, -0.04, 0.36, 0.13, 0.31);
    c.bezierCurveTo(0.30, 0.26, 0.43, 0.12, 0.50, 0.01);
    c.closePath();
  }

  function tailBitterling(c) {
    c.beginPath();
    c.moveTo(0.02, -0.055);
    c.bezierCurveTo(-0.06, -0.13, -0.16, -0.21, -0.25, -0.17);
    c.bezierCurveTo(-0.31, -0.09, -0.32, 0.04, -0.27, 0.12);
    c.bezierCurveTo(-0.21, 0.20, -0.10, 0.16, 0.02, 0.055);
    c.closePath();
  }

  function dorsalBitterling(c) {
    c.beginPath();
    c.moveTo(0.14, -0.305);
    c.bezierCurveTo(0.12, -0.41, 0.07, -0.53, 0.0, -0.54);
    c.bezierCurveTo(-0.07, -0.50, -0.14, -0.40, -0.21, -0.30);
    c.bezierCurveTo(-0.11, -0.31, -0.01, -0.33, 0.07, -0.335);
    c.closePath();
  }

  function analBitterling(c) {
    c.beginPath();
    c.moveTo(-0.03, 0.265);
    c.bezierCurveTo(-0.08, 0.37, -0.15, 0.46, -0.23, 0.42);
    c.bezierCurveTo(-0.30, 0.36, -0.35, 0.25, -0.33, 0.14);
    c.bezierCurveTo(-0.26, 0.20, -0.16, 0.25, -0.08, 0.26);
    c.closePath();
  }

  function pelvicBitterling(c) {
    c.beginPath();
    c.moveTo(0.125, 0.24);
    c.bezierCurveTo(0.095, 0.30, 0.045, 0.375, -0.005, 0.355);
    c.bezierCurveTo(-0.02, 0.31, 0.05, 0.255, 0.095, 0.235);
    c.closePath();
  }

  function paintBitterling(c) {
    const rng = mulberry32(0xb177e4);
    c.save();
    c.translate(-0.31, 0);
    fin(
      c, tailBitterling,
      vGrad(c, -0.21, 0.21, [[0, "#a6847e"], [0.3, "#d09e92"], [0.53, "#e3a890"], [0.75, "#d19484"], [1, "#8e7573"]]),
      "rgba(56, 42, 42, 0.5)", 0.008,
      (c) => {
        quadRays(c, [0.0, -0.035], [0.0, 0.035], [-0.29, -0.15], [-0.29, 0.15], 11, "rgba(77, 47, 43, 0.4)", 0.5, 0.006, -0.012);
        quadRays(c, [-0.13, -0.02], [-0.13, 0.02], [-0.23, -0.09], [-0.23, 0.09], 5, "rgba(255, 228, 188, 0.3)", 0.5, 0.004);
      }
    );
    c.restore();

    fin(
      c, dorsalBitterling,
      vGrad(c, -0.54, -0.3, [[0, "#7e6961"], [0.3, "#b37f69"], [0.62, "#d79882"], [1, "#d18b79"]]),
      "rgba(52, 39, 36, 0.5)", 0.008,
      (c) => {
        quadRays(c, [0.11, -0.305], [-0.19, -0.30], [0.0, -0.525], [-0.205, -0.30], 10, "rgba(54, 39, 34, 0.46)", 0.55, 0.006, -0.012);
        c.save();
        c.fillStyle = "rgba(26, 22, 26, 0.7)";
        c.beginPath();
        c.ellipse(0.035, -0.405, 0.045, 0.084, 0.32, 0, TAU);
        c.fill();
        c.restore();
      }
    );
    fin(
      c, analBitterling,
      vGrad(c, 0.13, 0.46, [[0, "#bf827c"], [0.3, "#e1a189"], [0.65, "#e8b392"], [1, "#a58a7e"]]),
      "rgba(56, 40, 36, 0.47)", 0.008,
      (c) => quadRays(c, [-0.035, 0.262], [-0.33, 0.14], [-0.23, 0.42], [-0.34, 0.14], 9, "rgba(80, 48, 40, 0.42)", 0.5, 0.006)
    );
    fin(c, pelvicBitterling, vGrad(c, 0.235, 0.37, [[0, "#d39b86"], [1, "#edd0b1"]]), "rgba(59, 41, 36, 0.45)", 0.007, null);

    c.save();
    bodyBitterling(c);
    c.fillStyle = vGrad(c, -0.37, 0.35, [[0, "#2f4633"], [0.2, "#526b50"], [0.42, "#87a390"], [0.58, "#c1c9bc"], [0.75, "#d9afb0"], [0.9, "#cd8f9e"], [1, "#9e6b7d"]]);
    c.fill();
    c.save();
    bodyBitterling(c);
    c.clip();

    softSpot(c, 0.05, -0.10, 0.28, 0.27, "rgba(78, 172, 207, 0.41)", "rgba(78, 172, 207, 0)");
    softSpot(c, -0.08, -0.11, 0.34, 0.22, "rgba(230, 148, 190, 0.35)", "rgba(230, 148, 190, 0)");
    softSpot(c, 0.08, 0.22, 0.34, 0.17, "rgba(222, 132, 144, 0.34)", "rgba(222, 132, 144, 0)");

    // Metallic blue-green ribbon
    c.save();
    c.strokeStyle = hGrad(c, 0.32, -0.34, [[0, "rgba(93, 194, 217, 0.2)"], [0.3, "rgba(89, 199, 232, 0.57)"], [0.65, "rgba(116, 196, 194, 0.45)"], [1, "rgba(84, 148, 158, 0.16)"]]);
    c.lineWidth = 0.05;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.28, -0.045);
    c.bezierCurveTo(0.10, -0.085, -0.12, -0.05, -0.335, -0.04);
    c.stroke();
    c.restore();

    // Four or five rosy bars on the rear flank
    for (let i = 0; i < 6; i++) {
      const x = lerp(-0.08, -0.3, i / 5);
      c.save();
      c.strokeStyle = "rgba(188, 92, 121, 0.3)";
      c.lineWidth = 0.026;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x, -0.18);
      c.quadraticCurveTo(x - 0.012, -0.03, x + 0.004, 0.17);
      c.stroke();
      c.restore();
    }

    // The dark shoulder blotch is this species' signature
    softSpot(c, 0.135, -0.135, 0.083, 0.115, "rgba(22, 34, 33, 0.78)", "rgba(22, 34, 33, 0)");
    softSpot(c, 0.15, -0.13, 0.037, 0.068, "rgba(10, 24, 25, 0.7)", "rgba(10, 24, 25, 0)");

    // Small orange spot at the tail root
    softSpot(c, -0.285, -0.035, 0.05, 0.032, "rgba(236, 149, 92, 0.52)", "rgba(236, 149, 92, 0)");

    addScales(c, -0.32, 0.38, -0.32, 0.27, 0.04, "rgba(247, 255, 247, 0.32)", "rgba(12, 34, 38, 0.25)");
    speckle(c, rng, -0.31, 0.3, -0.27, 0.18, 95, ["rgba(159, 232, 245, 0.62)", "rgba(245, 189, 215, 0.5)", "rgba(251, 230, 173, 0.4)"], 0.012);

    c.fillStyle = vGrad(c, 0.1, 0.36, [[0, "rgba(0, 10, 13, 0)"], [1, "rgba(0, 8, 12, 0.22)"]]);
    c.fillRect(-0.42, 0.08, 0.94, 0.31);
    c.restore();

    c.save();
    c.beginPath();
    c.moveTo(0.38, -0.13);
    c.bezierCurveTo(0.28, -0.28, 0.12, -0.345, 0.0, -0.35);
    c.bezierCurveTo(-0.12, -0.34, -0.22, -0.27, -0.29, -0.17);
    c.strokeStyle = "rgba(233, 250, 236, 0.4)";
    c.lineWidth = 0.012;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    bodyBitterling(c);
    c.strokeStyle = "rgba(6, 19, 19, 0.37)";
    c.lineWidth = 0.007;
    c.stroke();

    // Gill cover
    c.save();
    c.beginPath();
    c.moveTo(0.25, -0.12);
    c.bezierCurveTo(0.215, -0.035, 0.215, 0.035, 0.25, 0.085);
    c.strokeStyle = "rgba(12, 29, 28, 0.34)";
    c.lineWidth = 0.011;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    c.save();
    c.strokeStyle = "rgba(35, 20, 20, 0.55)";
    c.lineWidth = 0.011;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.495, 0.025);
    c.quadraticCurveTo(0.463, 0.045, 0.435, 0.03);
    c.stroke();
    c.beginPath();
    c.arc(0.43, -0.048, 0.008, 0, TAU);
    c.fillStyle = "rgba(10, 20, 18, 0.5)";
    c.fill();
    c.restore();

    paintEye(c, 0.352, -0.05, 0.048, { outer: "#c2c3b6", irisLight: "#fff4c8", iris: "#d4ac61", irisDark: "#815e39" });
    c.restore();
  }

  /* ------------------------------------------------------------------ */
  /* 白云金丝 — Tanichthys albonubes                                    */
  /* ------------------------------------------------------------------ */

  function bodyWhitecloud(c) {
    c.beginPath();
    c.moveTo(0.54, 0.01);
    c.bezierCurveTo(0.43, -0.055, 0.30, -0.135, 0.09, -0.15);
    c.bezierCurveTo(-0.07, -0.16, -0.22, -0.105, -0.32, -0.035);
    c.bezierCurveTo(-0.36, -0.005, -0.36, 0.03, -0.32, 0.06);
    c.bezierCurveTo(-0.22, 0.13, -0.04, 0.16, 0.15, 0.125);
    c.bezierCurveTo(0.31, 0.10, 0.43, 0.045, 0.54, 0.01);
    c.closePath();
  }

  function tailWhitecloud(c) {
    c.beginPath();
    c.moveTo(0.02, -0.05);
    c.lineTo(-0.19, -0.185);
    c.bezierCurveTo(-0.16, -0.092, -0.145, -0.04, -0.13, 0);
    c.bezierCurveTo(-0.145, 0.04, -0.16, 0.092, -0.19, 0.185);
    c.lineTo(0.02, 0.05);
    c.closePath();
  }

  function dorsalWhitecloud(c) {
    c.beginPath();
    c.moveTo(0.09, -0.135);
    c.bezierCurveTo(0.06, -0.21, 0.0, -0.27, -0.06, -0.26);
    c.bezierCurveTo(-0.09, -0.23, -0.12, -0.18, -0.15, -0.13);
    c.bezierCurveTo(-0.08, -0.145, -0.02, -0.15, 0.04, -0.15);
    c.closePath();
  }

  function analWhitecloud(c) {
    c.beginPath();
    c.moveTo(-0.08, 0.12);
    c.bezierCurveTo(-0.11, 0.17, -0.16, 0.225, -0.205, 0.21);
    c.bezierCurveTo(-0.23, 0.18, -0.245, 0.13, -0.235, 0.075);
    c.bezierCurveTo(-0.18, 0.1, -0.125, 0.12, -0.09, 0.118);
    c.closePath();
  }

  function pelvicWhitecloud(c) {
    c.beginPath();
    c.moveTo(0.12, 0.12);
    c.bezierCurveTo(0.09, 0.16, 0.055, 0.2, 0.015, 0.19);
    c.bezierCurveTo(0.02, 0.16, 0.06, 0.13, 0.085, 0.115);
    c.closePath();
  }

  function paintWhitecloud(c) {
    const rng = mulberry32(0x4700c10d);
    c.save();
    c.translate(-0.305, 0);
    fin(
      c, tailWhitecloud,
      vGrad(c, -0.185, 0.185, [[0, "#f0ab73"], [0.2, "#e96439"], [0.5, "#ef662e"], [0.8, "#e45631"], [1, "#b84430"]]),
      "rgba(71, 30, 21, 0.42)", 0.007,
      (c) => {
        quadRays(c, [0.0, -0.03], [0.0, 0.03], [-0.175, -0.17], [-0.175, 0.17], 9, "rgba(94, 38, 22, 0.42)", 0.55, 0.006, -0.008);
        c.save();
        c.strokeStyle = "rgba(255, 245, 210, 0.82)";
        c.lineWidth = 0.012;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-0.175, -0.176);
        c.quadraticCurveTo(-0.205, -0.02, -0.175, 0.176);
        c.stroke();
        c.restore();
      }
    );
    c.restore();

    fin(
      c, dorsalWhitecloud,
      vGrad(c, -0.26, -0.13, [[0, "#d04e2d"], [0.4, "#ea7a3e"], [0.75, "#e6542d"], [1, "#c8452a"]]),
      "rgba(77, 30, 20, 0.42)", 0.007,
      (c) => {
        quadRays(c, [0.05, -0.137], [-0.125, -0.13], [-0.055, -0.252], [-0.15, -0.13], 6, "rgba(91, 34, 20, 0.44)", 0.55, 0.0055);
        c.save();
        c.strokeStyle = "rgba(255, 242, 208, 0.86)";
        c.lineWidth = 0.012;
        c.lineCap = "round";
        c.beginPath();
        c.moveTo(-0.145, -0.137);
        c.quadraticCurveTo(-0.08, -0.268, -0.035, -0.257);
        c.stroke();
        c.restore();
      }
    );
    fin(
      c, analWhitecloud,
      vGrad(c, 0.07, 0.225, [[0, "#cc4d2d"], [0.5, "#ed6e37"], [1, "#d9552f"]]),
      "rgba(78, 31, 20, 0.4)", 0.007,
      (c) => quadRays(c, [-0.085, 0.12], [-0.235, 0.075], [-0.19, 0.21], [-0.235, 0.075], 5, "rgba(89, 34, 20, 0.42)", 0.55, 0.005)
    );
    fin(c, pelvicWhitecloud, "rgba(233, 111, 58, 0.82)", "rgba(82, 33, 22, 0.35)", 0.006, null);

    c.save();
    bodyWhitecloud(c);
    c.fillStyle = vGrad(c, -0.16, 0.17, [[0, "#364b2e"], [0.25, "#5c784c"], [0.48, "#8ba88f"], [0.68, "#bcc9b8"], [0.86, "#d9d8c5"], [1, "#e4dbc7"]]);
    c.fill();
    c.save();
    bodyWhitecloud(c);
    c.clip();

    softSpot(c, 0.05, -0.06, 0.31, 0.08, "rgba(208, 243, 215, 0.28)", "rgba(208, 243, 215, 0)");

    // The famous neon lateral stripe, with a dark line underneath
    c.save();
    c.strokeStyle = hGrad(c, 0.4, -0.34, [[0, "rgba(113, 222, 179, 0.35)"], [0.28, "rgba(96, 238, 205, 0.95)"], [0.7, "rgba(65, 205, 211, 0.9)"], [1, "rgba(54, 156, 174, 0.45)"]]);
    c.lineWidth = 0.039;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.39, -0.01);
    c.bezierCurveTo(0.2, -0.04, -0.05, -0.02, -0.31, -0.018);
    c.stroke();
    c.strokeStyle = "rgba(223, 255, 234, 0.72)";
    c.lineWidth = 0.011;
    c.beginPath();
    c.moveTo(0.37, -0.024);
    c.bezierCurveTo(0.2, -0.048, -0.04, -0.031, -0.3, -0.028);
    c.stroke();
    c.strokeStyle = "rgba(13, 34, 31, 0.68)";
    c.lineWidth = 0.017;
    c.beginPath();
    c.moveTo(0.34, 0.042);
    c.bezierCurveTo(0.16, 0.026, -0.07, 0.042, -0.3, 0.035);
    c.stroke();
    c.restore();

    // Faint rosy shoulder wash
    softSpot(c, 0.22, 0.05, 0.14, 0.06, "rgba(225, 126, 116, 0.17)", "rgba(225, 126, 116, 0)");

    addScales(c, -0.32, 0.4, -0.145, 0.13, 0.023, "rgba(236, 255, 231, 0.22)", "rgba(8, 28, 25, 0.19)");
    speckle(c, rng, -0.3, 0.3, -0.11, 0.1, 44, ["rgba(130, 241, 212, 0.5)", "rgba(247, 218, 142, 0.34)", "rgba(246, 174, 157, 0.32)"], 0.007);
    c.restore();

    c.save();
    c.beginPath();
    c.moveTo(0.4, -0.065);
    c.bezierCurveTo(0.28, -0.13, 0.1, -0.146, -0.02, -0.14);
    c.bezierCurveTo(-0.13, -0.13, -0.22, -0.09, -0.29, -0.04);
    c.strokeStyle = "rgba(229, 250, 229, 0.4)";
    c.lineWidth = 0.008;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    bodyWhitecloud(c);
    c.strokeStyle = "rgba(6, 19, 15, 0.34)";
    c.lineWidth = 0.006;
    c.stroke();

    c.save();
    c.beginPath();
    c.moveTo(0.28, -0.09);
    c.bezierCurveTo(0.25, -0.03, 0.25, 0.03, 0.28, 0.075);
    c.strokeStyle = "rgba(10, 27, 23, 0.32)";
    c.lineWidth = 0.009;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    c.save();
    c.strokeStyle = "rgba(34, 20, 13, 0.6)";
    c.lineWidth = 0.009;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.532, 0.022);
    c.quadraticCurveTo(0.502, 0.039, 0.48, 0.028);
    c.stroke();
    c.beginPath();
    c.arc(0.47, -0.031, 0.0065, 0, TAU);
    c.fillStyle = "rgba(7, 20, 17, 0.56)";
    c.fill();
    c.restore();

    paintEye(c, 0.375, -0.03, 0.045, { outer: "#c6d2c7", irisLight: "#f2ffef", iris: "#a8cdbb", irisDark: "#3c6a66" });
    c.restore();
  }

  /* ------------------------------------------------------------------ */
  /* 溪吻虾虎 — Rhinogobius duospilus (two dorsal fins, benthic)         */
  /* ------------------------------------------------------------------ */

  function bodyGoby(c) {
    c.beginPath();
    c.moveTo(0.49, 0.0);
    c.bezierCurveTo(0.43, -0.09, 0.36, -0.20, 0.22, -0.215);
    c.bezierCurveTo(0.06, -0.225, -0.08, -0.16, -0.20, -0.095);
    c.bezierCurveTo(-0.27, -0.06, -0.31, -0.025, -0.33, 0.01);
    c.bezierCurveTo(-0.35, 0.04, -0.33, 0.085, -0.27, 0.11);
    c.bezierCurveTo(-0.15, 0.165, 0.0, 0.21, 0.17, 0.18);
    c.bezierCurveTo(0.34, 0.15, 0.43, 0.07, 0.49, 0.0);
    c.closePath();
  }

  function tailGoby(c) {
    c.beginPath();
    c.moveTo(0.02, -0.05);
    c.bezierCurveTo(-0.06, -0.12, -0.16, -0.18, -0.25, -0.17);
    c.bezierCurveTo(-0.32, -0.14, -0.34, -0.02, -0.32, 0.07);
    c.bezierCurveTo(-0.28, 0.15, -0.16, 0.19, -0.07, 0.11);
    c.bezierCurveTo(-0.02, 0.07, 0.0, 0.03, 0.02, 0.05);
    c.closePath();
  }

  function dorsal1Goby(c) {
    c.beginPath();
    c.moveTo(0.14, -0.20);
    c.bezierCurveTo(0.12, -0.27, 0.07, -0.34, 0.02, -0.32);
    c.bezierCurveTo(-0.03, -0.28, -0.075, -0.23, -0.12, -0.17);
    c.bezierCurveTo(-0.05, -0.19, 0.04, -0.20, 0.10, -0.21);
    c.closePath();
  }

  function dorsal2Goby(c) {
    c.beginPath();
    c.moveTo(-0.06, -0.16);
    c.bezierCurveTo(-0.08, -0.24, -0.12, -0.29, -0.17, -0.29);
    c.bezierCurveTo(-0.22, -0.27, -0.26, -0.21, -0.28, -0.13);
    c.bezierCurveTo(-0.20, -0.15, -0.12, -0.16, -0.07, -0.17);
    c.closePath();
  }

  function analGoby(c) {
    c.beginPath();
    c.moveTo(-0.04, 0.16);
    c.bezierCurveTo(-0.07, 0.21, -0.12, 0.265, -0.17, 0.255);
    c.bezierCurveTo(-0.21, 0.23, -0.24, 0.18, -0.245, 0.12);
    c.bezierCurveTo(-0.18, 0.155, -0.11, 0.165, -0.055, 0.16);
    c.closePath();
  }

  function pelvicGoby(c) {
    c.beginPath();
    c.moveTo(0.13, 0.16);
    c.bezierCurveTo(0.13, 0.215, 0.10, 0.265, 0.06, 0.255);
    c.bezierCurveTo(0.035, 0.23, 0.055, 0.19, 0.085, 0.155);
    c.closePath();
  }

  function freckleFin(c, rng, bounds, count, color) {
    c.save();
    for (let i = 0; i < count; i++) {
      c.beginPath();
      c.ellipse(lerp(bounds[0], bounds[2], rng()), lerp(bounds[1], bounds[3], rng()), 0.008 + rng() * 0.012, 0.005 + rng() * 0.006, rng() * 3, 0, TAU);
      c.fillStyle = color;
      c.globalAlpha = 0.35 + rng() * 0.35;
      c.fill();
    }
    c.restore();
  }

  function paintGoby(c) {
    const rng = mulberry32(0x90b7);
    c.save();
    c.translate(-0.32, 0);
    fin(
      c, tailGoby,
      vGrad(c, -0.19, 0.19, [[0, "#89765c"], [0.35, "#b29a76"], [0.62, "#cbb792"], [1, "#8e7a62"]]),
      "rgba(46, 35, 27, 0.5)", 0.007,
      (c) => {
        quadRays(c, [0.0, -0.03], [0.0, 0.03], [-0.315, -0.14], [-0.315, 0.14], 10, "rgba(52, 37, 26, 0.45)", 0.5, 0.006, -0.01);
        freckleFin(c, rng, [-0.27, -0.15, -0.02, 0.13], 18, "rgba(55, 39, 27, 0.8)");
      }
    );
    c.restore();

    fin(
      c, dorsal1Goby,
      vGrad(c, -0.34, -0.17, [[0, "#7a6650"], [0.5, "#b09570"], [1, "#cdb58c"]]),
      "rgba(44, 33, 26, 0.48)", 0.007,
      (c) => {
        quadRays(c, [0.105, -0.205], [-0.115, -0.17], [-0.01, -0.325], [-0.115, -0.17], 6, "rgba(51, 35, 25, 0.48)", 0.55, 0.0075);
        freckleFin(c, rng, [-0.1, -0.32, 0.1, -0.19], 13, "rgba(58, 40, 27, 0.8)");
      }
    );
    fin(
      c, dorsal2Goby,
      vGrad(c, -0.29, -0.13, [[0, "#816b52"], [0.5, "#b79a72"], [1, "#cdb690"]]),
      "rgba(45, 33, 26, 0.47)", 0.007,
      (c) => {
        quadRays(c, [-0.065, -0.16], [-0.275, -0.13], [-0.16, -0.285], [-0.275, -0.13], 7, "rgba(51, 35, 25, 0.46)", 0.5, 0.006);
        freckleFin(c, rng, [-0.275, -0.28, -0.06, -0.15], 16, "rgba(56, 39, 27, 0.75)");
      }
    );
    fin(
      c, analGoby,
      vGrad(c, 0.11, 0.265, [[0, "#917b60"], [0.55, "#baa079"], [1, "#c6af86"]]),
      "rgba(45, 33, 25, 0.46)", 0.007,
      (c) => {
        quadRays(c, [-0.045, 0.16], [-0.24, 0.12], [-0.17, 0.25], [-0.24, 0.12], 6, "rgba(51, 35, 25, 0.45)", 0.5, 0.006);
        freckleFin(c, rng, [-0.24, 0.11, -0.04, 0.25], 12, "rgba(58, 40, 27, 0.75)");
      }
    );
    fin(c, pelvicGoby, vGrad(c, 0.15, 0.26, [[0, "#b59b76"], [1, "#d6c29c"]]), "rgba(46, 34, 26, 0.45)", 0.006, null);

    c.save();
    bodyGoby(c);
    c.fillStyle = vGrad(c, -0.225, 0.215, [[0, "#5f4d3a"], [0.28, "#8d7659"], [0.52, "#b29a75"], [0.74, "#d0bea0"], [1, "#b7a387"]]);
    c.fill();
    c.save();
    bodyGoby(c);
    c.clip();

    softSpot(c, 0.06, -0.09, 0.34, 0.13, "rgba(238, 219, 177, 0.22)", "rgba(238, 219, 177, 0)");
    softSpot(c, 0.33, 0.035, 0.16, 0.09, "rgba(197, 117, 81, 0.3)", "rgba(197, 117, 81, 0)");

    // Dark saddles across the back
    for (const s of [[0.26, 0.055, 0.02], [0.07, 0.07, -0.012], [-0.12, 0.055, -0.02], [-0.27, 0.038, 0.005]]) {
      softSpot(c, s[0], -0.135 + s[2], s[1], 0.1, "rgba(45, 34, 27, 0.62)", "rgba(45, 34, 27, 0)");
    }
    for (let i = 0; i < 28; i++) {
      const x = lerp(-0.24, 0.38, rng());
      const y = lerp(-0.17, 0.16, rng());
      softSpot(c, x, y, 0.018 + rng() * 0.024, 0.013 + rng() * 0.02, "rgba(53, 38, 28, 0.42)", "rgba(53, 38, 28, 0)");
    }

    // Electric-blue cheek flecks
    for (let i = 0; i < 20; i++) {
      const x = lerp(0.25, 0.42, rng());
      const y = lerp(-0.09, 0.095, rng());
      c.save();
      c.globalAlpha = 0.35 + rng() * 0.45;
      c.fillStyle = rng() < 0.55 ? "rgba(98, 209, 236, 0.92)" : "rgba(244, 155, 100, 0.82)";
      c.beginPath();
      c.ellipse(x, y, 0.008 + rng() * 0.012, 0.004 + rng() * 0.005, rng() * 3, 0, TAU);
      c.fill();
      c.restore();
    }

    // Two lateral lines (gobies have both)
    c.save();
    c.strokeStyle = "rgba(47, 34, 25, 0.35)";
    c.lineWidth = 0.006;
    c.setLineDash([0.01, 0.012]);
    c.beginPath();
    c.moveTo(0.34, -0.075);
    c.quadraticCurveTo(0.08, -0.085, -0.32, 0.006);
    c.stroke();
    c.beginPath();
    c.moveTo(0.27, 0.1);
    c.quadraticCurveTo(0.02, 0.11, -0.3, 0.05);
    c.stroke();
    c.restore();

    addScales(c, -0.31, 0.42, -0.2, 0.17, 0.028, "rgba(245, 233, 197, 0.24)", "rgba(31, 25, 20, 0.25)");
    c.restore();

    c.save();
    c.beginPath();
    c.moveTo(0.4, -0.085);
    c.bezierCurveTo(0.32, -0.17, 0.2, -0.205, 0.08, -0.2);
    c.strokeStyle = "rgba(247, 232, 194, 0.36)";
    c.lineWidth = 0.011;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    bodyGoby(c);
    c.strokeStyle = "rgba(15, 12, 10, 0.36)";
    c.lineWidth = 0.007;
    c.stroke();

    // Operculum
    c.save();
    c.beginPath();
    c.moveTo(0.275, -0.14);
    c.bezierCurveTo(0.22, -0.06, 0.22, 0.035, 0.275, 0.12);
    c.strokeStyle = "rgba(35, 24, 18, 0.42)";
    c.lineWidth = 0.012;
    c.lineCap = "round";
    c.stroke();
    c.beginPath();
    c.moveTo(0.288, -0.115);
    c.bezierCurveTo(0.24, -0.045, 0.24, 0.03, 0.285, 0.09);
    c.strokeStyle = "rgba(247, 231, 196, 0.23)";
    c.lineWidth = 0.008;
    c.stroke();
    c.restore();

    // Wide goby mouth, slightly downturned
    c.save();
    c.beginPath();
    c.moveTo(0.49, 0.005);
    c.quadraticCurveTo(0.45, 0.062, 0.385, 0.07);
    c.quadraticCurveTo(0.42, 0.04, 0.46, 0.018);
    c.closePath();
    c.fillStyle = "rgba(19, 14, 11, 0.55)";
    c.fill();
    c.strokeStyle = "rgba(49, 28, 19, 0.68)";
    c.lineWidth = 0.012;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(0.49, 0.006);
    c.quadraticCurveTo(0.445, 0.06, 0.385, 0.072);
    c.stroke();
    c.strokeStyle = "rgba(233, 207, 164, 0.3)";
    c.lineWidth = 0.007;
    c.beginPath();
    c.moveTo(0.48, 0.03);
    c.quadraticCurveTo(0.44, 0.075, 0.395, 0.082);
    c.stroke();
    c.restore();

    paintEye(c, 0.345, -0.08, 0.06, { outer: "#b6ae97", irisLight: "#ffeec0", iris: "#c6923f", irisDark: "#59411f" });
    c.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Build sprites & runtime drawing                                    */
  /* ------------------------------------------------------------------ */

  const ART = {
    zacco: {
      paint: paintZacco,
      length: 82,
      slices: 26,
      waveHz: 2.15,
      pec: { x: 0.205, y: 0.105, len: 0.28, width: 0.115, angle: 0.1, alpha: 0.74, fillA: "rgba(218, 158, 107, 0.8)", fillB: "rgba(238, 204, 149, 0.3)", ray: "rgba(68, 43, 28, 0.5)" },
      gape: { x: 0.556, y: 0.036, rot: 0.14, size: 0.048 }
    },
    opsariichthys: {
      paint: paintOps,
      length: 96,
      slices: 28,
      waveHz: 1.75,
      pec: { x: 0.22, y: 0.095, len: 0.29, width: 0.12, angle: 0.12, alpha: 0.68, fillA: "rgba(187, 160, 117, 0.76)", fillB: "rgba(220, 202, 166, 0.26)", ray: "rgba(55, 42, 29, 0.5)" },
      gape: { x: 0.575, y: 0.045, rot: 0.18, size: 0.07 }
    },
    bitterling: {
      paint: paintBitterling,
      length: 55,
      slices: 22,
      waveHz: 2.1,
      pec: { x: 0.175, y: 0.12, len: 0.2, width: 0.13, angle: 0.16, alpha: 0.7, fillA: "rgba(232, 166, 155, 0.8)", fillB: "rgba(247, 213, 182, 0.3)", ray: "rgba(92, 58, 52, 0.42)" },
      gape: { x: 0.487, y: 0.036, rot: 0.17, size: 0.043 }
    },
    whitecloud: {
      paint: paintWhitecloud,
      length: 30,
      slices: 18,
      waveHz: 3.7,
      pec: { x: 0.16, y: 0.07, len: 0.16, width: 0.075, angle: 0.12, alpha: 0.68, fillA: "rgba(241, 154, 109, 0.72)", fillB: "rgba(247, 222, 188, 0.28)", ray: "rgba(91, 46, 29, 0.38)" },
      gape: { x: 0.52, y: 0.03, rot: 0.15, size: 0.035 }
    },
    goby: {
      paint: paintGoby,
      length: 45,
      slices: 22,
      waveHz: 1.85,
      pec: { x: 0.135, y: 0.115, len: 0.29, width: 0.195, angle: 0.14, alpha: 0.72, fillA: "rgba(196, 166, 122, 0.76)", fillB: "rgba(231, 215, 178, 0.3)", ray: "rgba(56, 38, 27, 0.46)", spots: true },
      gape: { x: 0.47, y: 0.04, rot: 0.22, size: 0.065 }
    }
  };

  const BUILT = {};

  function buildSprite(key) {
    if (BUILT[key]) return BUILT[key];
    const meta = ART[key];
    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    const c = canvas.getContext("2d");
    c.setTransform(S, 0, 0, S, OX, OY);
    meta.paint(c);
    // Measure the visible bounding box so runtime strips never sample blank space.
    const img = c.getImageData(0, 0, CW, CH).data;
    let x0 = CW, y0 = CH, x1 = -1, y1 = -1;
    for (let py = 0; py < CH; py += 2) {
      const row = py * CW * 4;
      for (let px = 0; px < CW; px += 2) {
        if (img[row + px * 4 + 3] > 6) {
          if (px < x0) x0 = px;
          if (px > x1) x1 = px;
          if (py < y0) y0 = py;
          if (py > y1) y1 = py;
        }
      }
    }
    x0 = Math.max(0, x0 - 4);
    y0 = Math.max(0, y0 - 4);
    x1 = Math.min(CW - 1, x1 + 4);
    y1 = Math.min(CH - 1, y1 + 4);
    const bbox = { x0: x0, y0: y0, x1: x1 + 1, y1: y1 + 1 };
    const lengthUnits = (bbox.x1 - bbox.x0) / S;
    const out = {
      key: key,
      sprite: canvas,
      bbox: bbox,
      lengthUnits: lengthUnits,
      slices: meta.slices,
      waveHz: meta.waveHz,
      pec: meta.pec,
      gape: meta.gape
    };
    BUILT[key] = out;
    return out;
  }

  function prewarm() {
    for (const key of Object.keys(ART)) buildSprite(key);
  }

  function pectoralPath(c, len, width) {
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-len * 0.22, width * 0.35, -len, width * 0.58);
    c.quadraticCurveTo(-len * 0.78, width * 0.16, -len * 0.52, -width * 0.14);
    c.quadraticCurveTo(-len * 0.2, -width * 0.18, 0, 0);
    c.closePath();
  }

  function drawPectoral(c, fish, art, wave, time) {
    const p = art.pec;
    if (!p) return;
    const flap = Math.sin(wave.phase * 0.92 + 0.8) * 0.16 - 0.05 + (fish.strikeT > 0 ? 0.18 : 0);
    c.save();
    c.translate(p.x, p.y + wave.offsetAt(p.x));
    c.rotate(p.angle + flap);
    const g = c.createLinearGradient(0, 0, -p.len, p.width);
    g.addColorStop(0, p.fillA);
    g.addColorStop(1, p.fillB);
    c.globalAlpha *= p.alpha;
    pectoralPath(c, p.len, p.width);
    c.fillStyle = g;
    c.fill();
    c.save();
    pectoralPath(c, p.len, p.width);
    c.clip();
    c.strokeStyle = p.ray;
    c.lineWidth = 0.006;
    c.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      c.beginPath();
      c.moveTo(-p.len * 0.04, 0);
      c.quadraticCurveTo(-p.len * 0.4, lerp(-p.width * 0.04, p.width * 0.15, t), -p.len * (0.88 - 0.2 * t), p.width * lerp(-0.08, 0.54, t));
      c.stroke();
    }
    if (p.spots) {
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.arc(-p.len * (0.2 + (i * 0.137) % 0.65), p.width * (-0.08 + (i * 0.271) % 0.55), 0.009, 0, TAU);
        c.fillStyle = "rgba(57, 38, 25, 0.6)";
        c.fill();
      }
    }
    c.restore();
    pectoralPath(c, p.len, p.width);
    c.strokeStyle = "rgba(60, 44, 33, 0.34)";
    c.lineWidth = 0.006;
    c.stroke();
    c.restore();
  }

  function drawGape(c, fish, art, progress) {
    const g = art.gape;
    if (!g) return;
    const open = Math.sin(clamp(progress, 0, 1) * Math.PI);
    if (open <= 0.01) return;
    c.save();
    c.translate(g.x, g.y);
    c.rotate(g.rot);
    c.beginPath();
    c.ellipse(-g.size * 0.28, 0, g.size * (0.28 + 0.42 * open), g.size * (0.12 + 0.62 * open), 0, 0, TAU);
    c.fillStyle = "rgba(20, 9, 8, " + (0.42 + 0.52 * open) + ")";
    c.fill();
    c.strokeStyle = "rgba(235, 210, 174, " + (0.42 * open) + ")";
    c.lineWidth = g.size * 0.12;
    c.stroke();
    c.restore();
  }

  /* Create the running-wave helper for one fish. */
  function waveFor(fish) {
    const art = BUILT[fish.species];
    const bbox = art.bbox;
    const inv = S;
    const localX0 = (bbox.x0 - OX) / inv;
    const localX1 = (bbox.x1 - OX) / inv;
    const len = art.lengthUnits;
    const amp = 0.035 + 0.08 * clamp(fish.tailVigor || 0.6, 0, 1.4) + (fish.strikeT > 0 ? 0.045 : 0);
    const phase = fish.wavePhase || 0;
    const bend = fish.bend || 0;
    return {
      phase: phase,
      amp: amp,
      bend: bend,
      offsetAt: function (x) {
        const s = clamp((localX1 - x) / len, 0, 1);
        return bend * Math.pow(s, 1.55) + amp * Math.pow(s, 1.72) * Math.sin(phase - s * 4.6 + 0.4);
      }
    };
  }

  function draw(ctx, fish, time) {
    const key = fish.spec && fish.spec.bodyType ? fish.spec.bodyType : fish.species;
    const art = BUILT[key] || buildSprite(key);
    if (!art) return;
    const bbox = art.bbox;
    const bw = bbox.x1 - bbox.x0;
    const bh = bbox.y1 - bbox.y0;
    const sw = bw / art.slices;
    const wave = waveFor(fish);

    ctx.save();
    ctx.translate(fish.x, fish.y);
    ctx.rotate(fish.angle);
    if (Math.cos(fish.angle) < 0) ctx.scale(1, -1);
    ctx.scale(fish.size, fish.size);
    if (fish.alpha != null) ctx.globalAlpha *= fish.alpha;

    // Travelling wave: 26 thin overlapping strips bend the whole body and tail.
    const overlap = Math.max(0.8, sw * 0.1);
    for (let i = 0; i < art.slices; i++) {
      const sx = bbox.x0 + i * sw - overlap * 0.5;
      const localX = (sx + sw * 0.5 - OX) / S;
      const shift = wave.offsetAt(localX);
      ctx.drawImage(
        art.sprite,
        sx, bbox.y0, sw + overlap, bh,
        (sx - OX) / S, (bbox.y0 - OY) / S + shift, (sw + overlap) / S, bh / S
      );
    }

    drawPectoral(ctx, fish, art, wave, time);
    if (fish.strikeT > 0 && fish.strikeDur) drawGape(ctx, fish, art, 1 - fish.strikeT / fish.strikeDur);
    ctx.restore();
  }

  prewarm();

  window.Tidewater = window.Tidewater || {};
  window.Tidewater.SPECIES = SPECIES;
  window.Tidewater.FishArt = {
    draw: draw,
    prewarm: prewarm,
    getMetrics: function (key) {
      const built = buildSprite(key);
      return {
        lengthUnits: built.lengthUnits,
        slices: built.slices,
        noseLocal: (built.bbox.x1 - OX) / S,
        tailLocal: (built.bbox.x0 - OX) / S
      };
    },
    ART: ART
  };
})();
