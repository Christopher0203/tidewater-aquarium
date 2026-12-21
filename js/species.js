/* TIDEWATER — fish species and original procedural fish artwork.
   Every fish is drawn from scratch with Canvas 2D; no external art or assets. */
(function () {
  "use strict";

  const TAU = Math.PI * 2;

  const SPECIES = {
    blueTang: {
      id: "blueTang",
      name: "蓝倒吊",
      latin: "Paracanthurus hepatus",
      names: ["小蓝", "阿蓝"],
      size: 70,
      count: 2,
      speed: 42,
      wagSpeed: 5.4,
      notes: ["总爱在海扇旁转圈", "好奇心很重，又游回来看看你", "摆摆尾巴，好像听懂了"],
      bodyType: "blueTang"
    },
    yellowTang: {
      id: "yellowTang",
      name: "黄金吊",
      latin: "Zebrasoma flavescens",
      names: ["小金", "柠檬"],
      size: 61,
      count: 2,
      speed: 38,
      wagSpeed: 5.1,
      notes: ["像一小片会游动的阳光", "慢悠悠地巡视它的沙地", "吃得心满意足，尾鳍都亮了些"],
      bodyType: "yellowTang"
    },
    clownfish: {
      id: "clownfish",
      name: "公子小丑",
      latin: "Amphiprion ocellaris",
      names: ["橘子", "年糕"],
      size: 43,
      count: 2,
      speed: 31,
      wagSpeed: 6.2,
      home: "anemone",
      notes: ["守着自己的海葵，寸步不离", "在海葵触手间钻来钻去", "看见你，就摇摇摆摆游过来"],
      bodyType: "clown"
    },
    flameAngel: {
      id: "flameAngel",
      name: "火焰仙",
      latin: "Centropyge loricula",
      names: ["焰焰"],
      size: 55,
      count: 1,
      speed: 36,
      wagSpeed: 5.4,
      notes: ["一身橘红，是礁石边最亮的一抹颜色", "从礁石缝隙里探出头来", "优雅地转了个身"],
      bodyType: "flame"
    },
    royalGramma: {
      id: "royalGramma",
      name: "紫皇后",
      latin: "Gramma loreto",
      names: ["紫霞", "晚霞"],
      size: 38,
      count: 2,
      speed: 33,
      wagSpeed: 6,
      notes: ["前半身是暮色，后半身是晨光", "喜欢倒着游过礁石边缘", "安静地待在阴影与光之间"],
      bodyType: "gramma"
    },
    chromis: {
      id: "chromis",
      name: "青魔",
      latin: "Chromis viridis",
      names: ["点点", "小满", "薄荷", "汽水", "浪花", "豆豆", "星星", "青柠"],
      size: 25,
      count: 8,
      speed: 48,
      wagSpeed: 8.2,
      school: true,
      notes: ["鱼群里最小的那一只", "跟着伙伴们一起巡游", "一闪身，又追上了鱼群"],
      bodyType: "chromis"
    }
  };

  /* ------------------------------------------------------------------ */
  /* Shape paths                                                        */
  /* ------------------------------------------------------------------ */

  const body = {
    blueTang(c) {
      c.beginPath();
      c.moveTo(0.50, 0.015);
      c.bezierCurveTo(0.42, -0.08, 0.31, -0.26, 0.12, -0.31);
      c.bezierCurveTo(-0.05, -0.36, -0.24, -0.28, -0.35, -0.11);
      c.bezierCurveTo(-0.41, -0.03, -0.41, 0.06, -0.35, 0.14);
      c.bezierCurveTo(-0.25, 0.29, -0.05, 0.36, 0.12, 0.31);
      c.bezierCurveTo(0.30, 0.26, 0.43, 0.11, 0.50, 0.015);
      c.closePath();
    },
    yellowTang(c) {
      c.beginPath();
      c.moveTo(0.52, 0.02);
      c.bezierCurveTo(0.42, -0.10, 0.33, -0.32, 0.10, -0.40);
      c.bezierCurveTo(-0.08, -0.46, -0.26, -0.35, -0.33, -0.15);
      c.bezierCurveTo(-0.37, -0.05, -0.37, 0.07, -0.33, 0.16);
      c.bezierCurveTo(-0.24, 0.34, -0.02, 0.42, 0.16, 0.34);
      c.bezierCurveTo(0.33, 0.27, 0.44, 0.12, 0.52, 0.02);
      c.closePath();
    },
    clown(c) {
      c.beginPath();
      c.moveTo(0.50, 0);
      c.bezierCurveTo(0.42, -0.08, 0.33, -0.20, 0.12, -0.21);
      c.bezierCurveTo(-0.08, -0.23, -0.24, -0.17, -0.34, -0.06);
      c.bezierCurveTo(-0.38, -0.02, -0.38, 0.04, -0.34, 0.08);
      c.bezierCurveTo(-0.24, 0.18, -0.04, 0.23, 0.16, 0.18);
      c.bezierCurveTo(0.33, 0.14, 0.43, 0.07, 0.50, 0);
      c.closePath();
    },
    flame(c) {
      c.beginPath();
      c.moveTo(0.60, 0.035);
      c.bezierCurveTo(0.50, -0.055, 0.34, -0.26, 0.09, -0.36);
      c.bezierCurveTo(-0.10, -0.43, -0.26, -0.29, -0.33, -0.11);
      c.bezierCurveTo(-0.39, -0.02, -0.39, 0.05, -0.34, 0.14);
      c.bezierCurveTo(-0.25, 0.29, -0.05, 0.37, 0.15, 0.31);
      c.bezierCurveTo(0.36, 0.27, 0.51, 0.15, 0.60, 0.035);
      c.closePath();
    },
    gramma(c) {
      c.beginPath();
      c.moveTo(0.53, 0.015);
      c.bezierCurveTo(0.43, -0.06, 0.32, -0.17, 0.12, -0.19);
      c.bezierCurveTo(-0.08, -0.21, -0.24, -0.14, -0.34, -0.045);
      c.bezierCurveTo(-0.38, -0.01, -0.38, 0.035, -0.34, 0.07);
      c.bezierCurveTo(-0.23, 0.16, -0.04, 0.21, 0.16, 0.17);
      c.bezierCurveTo(0.34, 0.14, 0.44, 0.06, 0.53, 0.015);
      c.closePath();
    },
    chromis(c) {
      c.beginPath();
      c.moveTo(0.51, 0.01);
      c.bezierCurveTo(0.41, -0.07, 0.29, -0.18, 0.09, -0.19);
      c.bezierCurveTo(-0.08, -0.20, -0.23, -0.13, -0.33, -0.04);
      c.bezierCurveTo(-0.37, 0, -0.37, 0.035, -0.33, 0.07);
      c.bezierCurveTo(-0.22, 0.15, -0.03, 0.20, 0.16, 0.16);
      c.bezierCurveTo(0.32, 0.13, 0.43, 0.06, 0.51, 0.01);
      c.closePath();
    }
  };

  function dorsalBlueTang(c) {
    c.beginPath();
    c.moveTo(0.265, -0.242);
    c.bezierCurveTo(0.205, -0.34, 0.065, -0.39, -0.065, -0.355);
    c.bezierCurveTo(-0.185, -0.33, -0.275, -0.265, -0.352, -0.155);
    c.lineTo(-0.30, -0.12);
    c.bezierCurveTo(-0.21, -0.225, -0.06, -0.29, 0.085, -0.285);
    c.closePath();
  }

  function analBlueTang(c) {
    c.beginPath();
    c.moveTo(0.105, 0.265);
    c.bezierCurveTo(0.015, 0.34, -0.10, 0.37, -0.20, 0.30);
    c.bezierCurveTo(-0.27, 0.25, -0.33, 0.19, -0.35, 0.12);
    c.lineTo(-0.29, 0.09);
    c.bezierCurveTo(-0.21, 0.175, -0.08, 0.23, 0.04, 0.225);
    c.closePath();
  }

  function tailBlueTang(c) {
    c.beginPath();
    c.moveTo(0, -0.066);
    c.bezierCurveTo(-0.10, -0.11, -0.215, -0.22, -0.305, -0.285);
    c.bezierCurveTo(-0.25, -0.16, -0.225, -0.06, -0.225, 0);
    c.bezierCurveTo(-0.225, 0.06, -0.25, 0.16, -0.305, 0.285);
    c.bezierCurveTo(-0.215, 0.22, -0.10, 0.11, 0, 0.066);
    c.closePath();
  }

  function dorsalYellowTang(c) {
    c.beginPath();
    c.moveTo(0.33, -0.285);
    c.bezierCurveTo(0.26, -0.47, 0.10, -0.57, -0.075, -0.525);
    c.bezierCurveTo(-0.20, -0.49, -0.30, -0.37, -0.365, -0.18);
    c.lineTo(-0.30, -0.135);
    c.bezierCurveTo(-0.21, -0.28, -0.05, -0.35, 0.11, -0.35);
    c.closePath();
  }

  function analYellowTang(c) {
    c.beginPath();
    c.moveTo(0.16, 0.28);
    c.bezierCurveTo(0.08, 0.45, -0.075, 0.53, -0.185, 0.44);
    c.bezierCurveTo(-0.265, 0.37, -0.33, 0.27, -0.34, 0.155);
    c.lineTo(-0.26, 0.14);
    c.bezierCurveTo(-0.19, 0.26, -0.04, 0.32, 0.075, 0.31);
    c.closePath();
  }

  function tailYellowTang(c) {
    c.beginPath();
    c.moveTo(0, -0.058);
    c.lineTo(-0.205, -0.115);
    c.bezierCurveTo(-0.18, -0.055, -0.18, 0.055, -0.205, 0.115);
    c.lineTo(0, 0.058);
    c.closePath();
  }

  function dorsalClown(c) {
    c.beginPath();
    c.moveTo(0.235, -0.17);
    c.bezierCurveTo(0.18, -0.27, 0.10, -0.31, 0.015, -0.285);
    c.bezierCurveTo(-0.07, -0.265, -0.16, -0.21, -0.27, -0.145);
    c.lineTo(-0.25, -0.105);
    c.bezierCurveTo(-0.14, -0.155, -0.02, -0.19, 0.11, -0.18);
    c.closePath();
  }

  function analClown(c) {
    c.beginPath();
    c.moveTo(0.12, 0.16);
    c.bezierCurveTo(0.04, 0.24, -0.07, 0.275, -0.17, 0.215);
    c.bezierCurveTo(-0.235, 0.175, -0.28, 0.125, -0.29, 0.07);
    c.lineTo(-0.24, 0.045);
    c.bezierCurveTo(-0.16, 0.105, -0.05, 0.14, 0.05, 0.135);
    c.closePath();
  }

  function tailClown(c) {
    c.beginPath();
    c.moveTo(0, -0.07);
    c.bezierCurveTo(-0.08, -0.145, -0.185, -0.18, -0.235, -0.105);
    c.bezierCurveTo(-0.275, -0.035, -0.275, 0.035, -0.235, 0.105);
    c.bezierCurveTo(-0.185, 0.18, -0.08, 0.145, 0, 0.07);
    c.closePath();
  }

  function dorsalFlame(c) {
    c.beginPath();
    c.moveTo(0.30, -0.25);
    c.bezierCurveTo(0.23, -0.36, 0.15, -0.49, 0.02, -0.55);
    c.bezierCurveTo(-0.09, -0.60, -0.205, -0.59, -0.265, -0.50);
    c.bezierCurveTo(-0.29, -0.385, -0.33, -0.255, -0.342, -0.12);
    c.lineTo(-0.25, -0.16);
    c.bezierCurveTo(-0.19, -0.27, -0.06, -0.31, 0.11, -0.32);
    c.closePath();
  }

  function analFlame(c) {
    c.beginPath();
    c.moveTo(0.16, 0.28);
    c.bezierCurveTo(0.08, 0.40, -0.06, 0.495, -0.18, 0.46);
    c.bezierCurveTo(-0.26, 0.42, -0.31, 0.29, -0.34, 0.14);
    c.lineTo(-0.245, 0.155);
    c.bezierCurveTo(-0.19, 0.25, -0.07, 0.30, 0.06, 0.29);
    c.closePath();
  }

  function tailFlame(c) {
    c.beginPath();
    c.moveTo(0, -0.06);
    c.bezierCurveTo(-0.075, -0.125, -0.18, -0.17, -0.24, -0.115);
    c.bezierCurveTo(-0.27, -0.05, -0.27, 0.05, -0.24, 0.115);
    c.bezierCurveTo(-0.18, 0.17, -0.075, 0.125, 0, 0.06);
    c.closePath();
  }

  function dorsalGramma(c) {
    c.beginPath();
    c.moveTo(0.25, -0.15);
    c.bezierCurveTo(0.17, -0.25, 0.07, -0.315, -0.065, -0.30);
    c.bezierCurveTo(-0.18, -0.285, -0.29, -0.22, -0.37, -0.11);
    c.lineTo(-0.32, -0.08);
    c.bezierCurveTo(-0.22, -0.15, -0.09, -0.175, 0.05, -0.165);
    c.closePath();
  }

  function analGramma(c) {
    c.beginPath();
    c.moveTo(0.135, 0.155);
    c.bezierCurveTo(0.06, 0.225, -0.055, 0.275, -0.16, 0.235);
    c.bezierCurveTo(-0.24, 0.20, -0.31, 0.14, -0.32, 0.075);
    c.lineTo(-0.265, 0.05);
    c.bezierCurveTo(-0.18, 0.11, -0.05, 0.14, 0.055, 0.135);
    c.closePath();
  }

  function tailGramma(c) {
    c.beginPath();
    c.moveTo(0, -0.052);
    c.bezierCurveTo(-0.085, -0.115, -0.19, -0.145, -0.285, -0.10);
    c.bezierCurveTo(-0.235, -0.04, -0.22, 0.04, -0.285, 0.10);
    c.bezierCurveTo(-0.19, 0.145, -0.085, 0.115, 0, 0.052);
    c.closePath();
  }

  function dorsalChromis(c) {
    c.beginPath();
    c.moveTo(0.225, -0.15);
    c.bezierCurveTo(0.17, -0.235, 0.09, -0.255, -0.01, -0.225);
    c.bezierCurveTo(-0.09, -0.20, -0.16, -0.155, -0.22, -0.10);
    c.lineTo(-0.20, -0.075);
    c.bezierCurveTo(-0.12, -0.12, -0.02, -0.15, 0.07, -0.145);
    c.closePath();
  }

  function analChromis(c) {
    c.beginPath();
    c.moveTo(0.14, 0.16);
    c.bezierCurveTo(0.07, 0.22, -0.015, 0.245, -0.10, 0.21);
    c.bezierCurveTo(-0.165, 0.18, -0.22, 0.13, -0.24, 0.085);
    c.lineTo(-0.215, 0.06);
    c.bezierCurveTo(-0.13, 0.105, -0.03, 0.125, 0.055, 0.125);
    c.closePath();
  }

  function tailChromis(c) {
    c.beginPath();
    c.moveTo(0, -0.052);
    c.lineTo(-0.18, -0.195);
    c.bezierCurveTo(-0.155, -0.10, -0.14, -0.055, -0.128, 0);
    c.bezierCurveTo(-0.14, 0.055, -0.155, 0.10, -0.18, 0.195);
    c.lineTo(0, 0.052);
    c.closePath();
  }

  function vGrad(c, y0, y1, stops) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  }

  function hGrad(c, x0, x1, stops) {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  }

  function topLightBlueTang(c) {
    c.beginPath();
    c.moveTo(0.42, -0.07);
    c.bezierCurveTo(0.34, -0.23, 0.20, -0.30, 0.02, -0.31);
    c.bezierCurveTo(-0.13, -0.31, -0.25, -0.23, -0.31, -0.12);
  }

  function topLightYellowTang(c) {
    c.beginPath();
    c.moveTo(0.42, -0.11);
    c.bezierCurveTo(0.32, -0.32, 0.14, -0.40, -0.02, -0.41);
    c.bezierCurveTo(-0.14, -0.40, -0.24, -0.33, -0.30, -0.22);
  }

  function topLightClown(c) {
    c.beginPath();
    c.moveTo(0.42, -0.08);
    c.bezierCurveTo(0.30, -0.18, 0.14, -0.21, -0.04, -0.20);
    c.bezierCurveTo(-0.15, -0.19, -0.23, -0.15, -0.29, -0.09);
  }

  function topLightFlame(c) {
    c.beginPath();
    c.moveTo(0.42, -0.08);
    c.bezierCurveTo(0.31, -0.25, 0.16, -0.35, -0.02, -0.375);
    c.bezierCurveTo(-0.14, -0.36, -0.24, -0.27, -0.30, -0.15);
  }

  function topLightGramma(c) {
    c.beginPath();
    c.moveTo(0.44, -0.055);
    c.bezierCurveTo(0.33, -0.15, 0.14, -0.20, -0.03, -0.185);
    c.bezierCurveTo(-0.17, -0.17, -0.25, -0.11, -0.31, -0.05);
  }

  function topLightChromis(c) {
    c.beginPath();
    c.moveTo(0.43, -0.055);
    c.bezierCurveTo(0.32, -0.14, 0.15, -0.18, -0.02, -0.17);
    c.bezierCurveTo(-0.14, -0.16, -0.23, -0.11, -0.29, -0.05);
  }

  /* ------------------------------------------------------------------ */
  /* Species-specific painting                                          */
  /* ------------------------------------------------------------------ */

  const ART = {
    blueTang: {
      shape: body.blueTang,
      dorsal: dorsalBlueTang,
      anal: analBlueTang,
      tail: tailBlueTang,
      tailBase: -0.335,
      tailWag: 0.5,
      dorsalFill: (c) => vGrad(c, -0.39, -0.12, [[0, "#1b7aff"], [1, "#0a36b2"]]),
      dorsalEdge: "rgba(122, 224, 255, 0.46)",
      analFill: (c) => vGrad(c, 0.09, 0.37, [[0, "#0a2c9e"], [1, "#1256d8"]]),
      analEdge: "rgba(113, 213, 255, 0.36)",
      tailFill: (c) => vGrad(c, -0.285, 0.285, [[0, "#ffe45c"], [0.55, "#ffcf36"], [1, "#ffad1b"]]),
      tailEdge: "rgba(111, 62, 7, 0.3)",
      bodyFill: (c) => vGrad(c, -0.36, 0.36, [[0, "#1c7fff"], [0.34, "#1058e9"], [0.72, "#0c39be"], [1, "#08258b"]]),
      bodyLine: "rgba(1, 10, 36, 0.35)",
      topLight: topLightBlueTang,
      topLightColor: "rgba(172, 233, 255, 0.35)",
      gill: [0.245, -0.12, 0.16, 0.045],
      eye: [0.35, -0.06, 0.041],
      eyeOuter: "#edc667",
      iris: "#f1aa2f",
      mouth: [[0.5, 0.025], [0.463, 0.044], [0.438, 0.035]],
      pec: [0.115, 0.095],
      pecFill: "rgba(255, 210, 82, 0.74)",
      pecEdge: "rgba(255, 238, 174, 0.5)",
      pecAlpha: 0.78,
      scales: "rgba(160, 226, 255, 0.19)",
      highlight: 0.26
    },
    yellowTang: {
      shape: body.yellowTang,
      dorsal: dorsalYellowTang,
      anal: analYellowTang,
      tail: tailYellowTang,
      tailBase: -0.325,
      tailWag: 0.42,
      dorsalFill: (c) => vGrad(c, -0.55, -0.14, [[0, "#fff36b"], [0.55, "#ffe338"], [1, "#f4ad0a"]]),
      dorsalEdge: "rgba(255, 250, 173, 0.64)",
      analFill: (c) => vGrad(c, 0.15, 0.52, [[0, "#f4b20d"], [0.6, "#ffe238"], [1, "#fff16a"]]),
      analEdge: "rgba(255, 249, 180, 0.56)",
      tailFill: (c) => vGrad(c, -0.12, 0.12, [[0, "#fff16a"], [0.55, "#ffe238"], [1, "#f8bd12"]]),
      tailEdge: "rgba(128, 78, 2, 0.32)",
      bodyFill: (c) => vGrad(c, -0.42, 0.42, [[0, "#fff26b"], [0.34, "#ffe436"], [0.72, "#f7c015"], [1, "#df9907"]]),
      bodyLine: "rgba(76, 43, 0, 0.3)",
      topLight: topLightYellowTang,
      topLightColor: "rgba(255, 255, 223, 0.48)",
      gill: [0.255, -0.17, 0.18, 0.05],
      eye: [0.355, -0.075, 0.042],
      eyeOuter: "#efc462",
      iris: "#d39522",
      mouth: [[0.52, 0.035], [0.478, 0.056], [0.452, 0.047]],
      pec: [0.13, 0.12],
      pecFill: "rgba(255, 232, 88, 0.72)",
      pecEdge: "rgba(255, 247, 177, 0.42)",
      pecAlpha: 0.74,
      scales: "rgba(255, 252, 199, 0.27)",
      highlight: 0.34,
      tailDetail(c) {
        c.beginPath();
        c.moveTo(-0.006, -0.014);
        c.lineTo(-0.105, 0.002);
        c.lineTo(-0.006, 0.014);
        c.closePath();
        c.fillStyle = "rgba(255, 252, 233, 0.95)";
        c.fill();
      }
    },
    clown: {
      shape: body.clown,
      dorsal: dorsalClown,
      anal: analClown,
      tail: tailClown,
      tailBase: -0.34,
      tailWag: 0.46,
      dorsalFill: (c) => vGrad(c, -0.31, -0.11, [[0, "#ff952a"], [1, "#e1490f"]]),
      dorsalEdge: "rgba(58, 17, 7, 0.68)",
      analFill: (c) => vGrad(c, 0.04, 0.275, [[0, "#f15a13"], [1, "#ff952f"]]),
      analEdge: "rgba(53, 16, 7, 0.6)",
      tailFill: (c) => vGrad(c, -0.17, 0.17, [[0, "#ff9b2f"], [0.5, "#f36d18"], [1, "#df4810"]]),
      tailEdge: "rgba(42, 14, 7, 0.8)",
      bodyFill: (c) => vGrad(c, -0.23, 0.23, [[0, "#ffb13e"], [0.34, "#ff7e1c"], [0.72, "#f15212"], [1, "#c83708"]]),
      bodyLine: "rgba(43, 14, 6, 0.45)",
      topLight: topLightClown,
      topLightColor: "rgba(255, 235, 199, 0.33)",
      gill: [0.235, -0.095, 0.1, 0.035],
      eye: [0.34, -0.055, 0.04],
      eyeOuter: "#f0bf56",
      iris: "#df982a",
      mouth: [[0.5, 0.012], [0.47, 0.04], [0.44, 0.027]],
      pec: [0.11, 0.1],
      pecFill: "rgba(255, 161, 63, 0.78)",
      pecEdge: "rgba(77, 24, 7, 0.42)",
      pecAlpha: 0.8,
      scales: null,
      highlight: 0.28,
      tailDetail(c) {
        c.beginPath();
        c.moveTo(-0.198, -0.2);
        c.bezierCurveTo(-0.216, -0.08, -0.22, 0.08, -0.198, 0.2);
        c.lineTo(-0.247, 0.2);
        c.bezierCurveTo(-0.272, 0.08, -0.272, -0.08, -0.247, -0.2);
        c.closePath();
        c.fillStyle = "#fff8e8";
        c.fill();
        c.strokeStyle = "rgba(42, 14, 6, 0.82)";
        c.lineWidth = 0.014;
        c.stroke();
      }
    },
    flame: {
      shape: body.flame,
      dorsal: dorsalFlame,
      anal: analFlame,
      tail: tailFlame,
      tailBase: -0.33,
      tailWag: 0.48,
      dorsalFill: (c) => vGrad(c, -0.59, -0.12, [[0, "#ff8a2a"], [0.5, "#f04a17"], [1, "#bd270c"]]),
      dorsalEdge: "rgba(87, 195, 255, 0.82)",
      analFill: (c) => vGrad(c, 0.13, 0.49, [[0, "#c82a0d"], [0.55, "#f04e19"], [1, "#ff8126"]]),
      analEdge: "rgba(87, 195, 255, 0.78)",
      tailFill: (c) => vGrad(c, -0.16, 0.16, [[0, "#ff8727"], [0.5, "#ef4d16"], [1, "#ca300d"]]),
      tailEdge: "rgba(83, 190, 250, 0.84)",
      bodyFill: (c) => vGrad(c, -0.37, 0.37, [[0, "#ff952f"], [0.35, "#ff5c1b"], [0.7, "#d43110"], [1, "#9e1808"]]),
      bodyLine: "rgba(51, 10, 6, 0.46)",
      topLight: topLightFlame,
      topLightColor: "rgba(255, 222, 160, 0.33)",
      gill: [0.25, -0.15, 0.15, 0.045],
      eye: [0.343, -0.06, 0.039],
      eyeOuter: "#eec163",
      iris: "#c98e2d",
      mouth: [[0.60, 0.046], [0.555, 0.066], [0.52, 0.052]],
      pec: [0.11, 0.115],
      pecFill: "rgba(255, 163, 70, 0.72)",
      pecEdge: "rgba(91, 198, 255, 0.34)",
      pecAlpha: 0.76,
      scales: "rgba(255, 213, 168, 0.15)",
      highlight: 0.24
    },
    gramma: {
      shape: body.gramma,
      dorsal: dorsalGramma,
      anal: analGramma,
      tail: tailGramma,
      tailBase: -0.335,
      tailWag: 0.46,
      dorsalFill: (c) => hGrad(c, 0.27, -0.38, [[0, "#8e5af7"], [0.52, "#8550ef"], [0.7, "#ffd651"], [1, "#edac25"]]),
      dorsalEdge: "rgba(228, 196, 255, 0.4)",
      analFill: (c) => hGrad(c, 0.15, -0.33, [[0, "#8049e8"], [0.56, "#a36cf9"], [0.74, "#ffd750"], [1, "#e9a51e"]]),
      analEdge: "rgba(255, 230, 146, 0.38)",
      tailFill: (c) => vGrad(c, -0.15, 0.15, [[0, "#ffe66b"], [0.5, "#f9c83d"], [1, "#eeab20"]]),
      tailEdge: "rgba(112, 67, 2, 0.35)",
      bodyFill: (c) => vGrad(c, -0.22, 0.22, [[0, "#a56dff"], [0.35, "#7c3ee9"], [0.75, "#5120ad"], [1, "#361378"]]),
      bodyLine: "rgba(18, 6, 48, 0.42)",
      topLight: topLightGramma,
      topLightColor: "rgba(236, 220, 255, 0.4)",
      gill: [0.245, -0.085, 0.09, 0.035],
      eye: [0.34, -0.025, 0.039],
      eyeOuter: "#e8bc58",
      iris: "#d5a13c",
      mouth: [[0.53, 0.02], [0.492, 0.045], [0.462, 0.03]],
      pec: [0.12, 0.075],
      pecFill: "rgba(255, 216, 92, 0.75)",
      pecEdge: "rgba(255, 241, 180, 0.34)",
      pecAlpha: 0.76,
      scales: "rgba(228, 208, 255, 0.1)",
      highlight: 0.21
    },
    chromis: {
      shape: body.chromis,
      dorsal: dorsalChromis,
      anal: analChromis,
      tail: tailChromis,
      tailBase: -0.33,
      tailWag: 0.62,
      dorsalFill: (c) => vGrad(c, -0.26, -0.07, [[0, "rgba(40, 206, 184, 0.86)"], [1, "rgba(16, 111, 152, 0.7)"]]),
      dorsalEdge: "rgba(141, 238, 225, 0.42)",
      analFill: (c) => vGrad(c, 0.06, 0.25, [[0, "rgba(14, 107, 147, 0.7)"], [1, "rgba(52, 199, 192, 0.82)"]]),
      analEdge: "rgba(141, 238, 225, 0.36)",
      tailFill: (c) => vGrad(c, -0.195, 0.195, [[0, "rgba(37, 190, 186, 0.92)"], [0.55, "rgba(28, 154, 177, 0.84)"], [1, "rgba(139, 225, 221, 0.72)"]]),
      tailEdge: "rgba(158, 240, 232, 0.33)",
      bodyFill: (c) => vGrad(c, -0.2, 0.2, [[0, "#2ad5b3"], [0.34, "#18b3b4"], [0.67, "#108da8"], [0.88, "#56bcc7"], [1, "#c2e8dd"]]),
      bodyLine: "rgba(1, 30, 45, 0.32)",
      topLight: topLightChromis,
      topLightColor: "rgba(206, 255, 246, 0.44)",
      gill: [0.235, -0.08, 0.08, 0.03],
      eye: [0.34, -0.03, 0.057],
      eyeOuter: "#dce9e1",
      iris: "#35636b",
      mouth: [[0.51, 0.012], [0.475, 0.036], [0.45, 0.025]],
      pec: [0.105, 0.065],
      pecFill: "rgba(177, 247, 236, 0.28)",
      pecEdge: "rgba(199, 255, 249, 0.4)",
      pecAlpha: 0.82,
      scales: null,
      highlight: 0.34
    }
  };

  /* ------------------------------------------------------------------ */
  /* Shared drawing helpers                                             */
  /* ------------------------------------------------------------------ */

  function drawFin(c, shapeFn, fill, edge, edgeWidth) {
    c.save();
    shapeFn(c);
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = edgeWidth;
      c.lineJoin = "round";
      c.stroke();
    }
    c.restore();
  }

  function drawScales(c, color) {
    c.save();
    c.strokeStyle = color;
    c.lineWidth = 0.008;
    for (let row = -5; row <= 5; row += 2) {
      for (let col = -7; col <= 5; col += 2) {
        const x = col * 0.058 + (row & 1 ? 0.029 : 0);
        const y = row * 0.047 + 0.025;
        c.beginPath();
        c.arc(x, y, 0.04, -1.2, 0.85);
        c.stroke();
      }
    }
    c.restore();
  }

  function drawBand(c, band, fill, stroke, lineWidth) {
    c.beginPath();
    c.moveTo(band.x + band.tilt, -0.48);
    c.bezierCurveTo(band.x - band.w * 0.72 + band.bend, -0.2, band.x - band.w * 0.78 - band.bend, 0.16, band.x + band.tilt, 0.48);
    c.lineTo(band.x + band.tilt + band.w, 0.48);
    c.bezierCurveTo(band.x + band.w * 0.78 - band.bend, 0.16, band.x + band.w * 0.72 + band.bend, -0.2, band.x + band.tilt + band.w, -0.48);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lineWidth;
      c.lineJoin = "round";
      c.stroke();
    }
  }

  const PATTERN = {
    blueTang(c) {
      c.save();
      c.lineCap = "round";
      c.strokeStyle = "rgba(2, 11, 36, 0.93)";
      c.lineWidth = 0.108;
      c.beginPath();
      c.moveTo(0.255, -0.1);
      c.bezierCurveTo(0.17, -0.195, 0.025, -0.185, -0.165, -0.072);
      c.stroke();
      c.strokeStyle = "#1567ff";
      c.lineWidth = 0.052;
      c.beginPath();
      c.moveTo(0.21, -0.112);
      c.bezierCurveTo(0.135, -0.167, 0.025, -0.153, -0.115, -0.078);
      c.stroke();
      c.strokeStyle = "rgba(2, 10, 31, 0.68)";
      c.lineWidth = 0.022;
      c.beginPath();
      c.moveTo(0.28, -0.235);
      c.bezierCurveTo(0.15, -0.33, -0.07, -0.32, -0.26, -0.17);
      c.stroke();
      c.restore();
    },
    yellowTang() {},
    clown(c) {
      c.save();
      const bands = [
        { x: 0.25, w: 0.083, tilt: -0.012, bend: 0.03 },
        { x: -0.005, w: 0.094, tilt: -0.026, bend: 0.045 },
        { x: -0.24, w: 0.067, tilt: -0.018, bend: 0.022 }
      ];
      for (const band of bands) {
        drawBand(c, band, "#fffaf1", "rgba(36, 12, 6, 0.87)", 0.015);
      }
      c.restore();
    },
    flame(c) {
      c.save();
      const bars = [
        { x: 0.338, w: 0.027, tilt: -0.008, bend: 0.006 },
        { x: 0.17, w: 0.026, tilt: -0.012, bend: 0.01 },
        { x: -0.025, w: 0.029, tilt: -0.018, bend: 0.014 },
        { x: -0.21, w: 0.023, tilt: -0.014, bend: 0.008 }
      ];
      for (const band of bars) {
        drawBand(c, band, "rgba(23, 8, 7, 0.86)", null, 0);
      }
      c.restore();
    },
    gramma(c) {
      c.save();
      c.beginPath();
      c.moveTo(-0.45, -0.5);
      c.lineTo(-0.045, -0.5);
      c.bezierCurveTo(-0.018, -0.17, -0.085, 0.12, -0.04, 0.5);
      c.lineTo(-0.45, 0.5);
      c.closePath();
      c.fillStyle = vGrad(c, -0.24, 0.25, [[0, "#ffe66a"], [0.45, "#f9cd43"], [1, "#e9a620"]]);
      c.fill();
      c.restore();
      c.save();
      c.lineCap = "round";
      c.strokeStyle = "rgba(18, 7, 33, 0.72)";
      c.lineWidth = 0.039;
      c.beginPath();
      c.moveTo(0.5, 0.01);
      c.bezierCurveTo(0.41, -0.045, 0.31, -0.035, 0.235, -0.01);
      c.stroke();
      c.restore();
    },
    chromis() {}
  };

  function drawEye(c, art) {
    const [x, y, r] = art.eye;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.arc(0, 0, r * 1.08, 0, TAU);
    c.fillStyle = art.eyeOuter;
    c.fill();
    c.beginPath();
    c.arc(0, 0, r * 0.88, 0, TAU);
    c.fillStyle = art.iris;
    c.fill();
    c.beginPath();
    c.arc(r * 0.13, -r * 0.04, r * 0.6, 0, TAU);
    c.fillStyle = "#041117";
    c.fill();
    c.beginPath();
    c.arc(-r * 0.22, -r * 0.3, r * 0.24, 0, TAU);
    c.fillStyle = "rgba(255, 255, 255, 0.94)";
    c.fill();
    c.beginPath();
    c.arc(0, 0, r * 1.06, 0, TAU);
    c.strokeStyle = "rgba(0, 8, 15, 0.48)";
    c.lineWidth = 0.009;
    c.stroke();
    c.restore();
  }

  function drawBody(c, fish, art, t) {
    // Body fill
    c.save();
    art.shape(c);
    c.fillStyle = art.bodyFill(c);
    c.fill();

    // Inner shading, sheen, scales and pattern clipped to the silhouette
    c.save();
    art.shape(c);
    c.clip();

    const sheen = c.createRadialGradient(0.06, -0.17, 0.01, 0.06, -0.17, 0.38);
    sheen.addColorStop(0, "rgba(255, 255, 255, " + art.highlight + ")");
    sheen.addColorStop(0.55, "rgba(255, 255, 255, " + (art.highlight * 0.25) + ")");
    sheen.addColorStop(1, "rgba(255, 255, 255, 0)");
    c.fillStyle = sheen;
    c.fillRect(-0.55, -0.55, 1.1, 1.1);

    if (art.scales) drawScales(c, art.scales);
    PATTERN[art.key](c);

    const shade = c.createLinearGradient(0, 0.04, 0, 0.43);
    shade.addColorStop(0, "rgba(0, 5, 20, 0)");
    shade.addColorStop(1, "rgba(0, 5, 20, 0.23)");
    c.fillStyle = shade;
    c.fillRect(-0.55, 0.02, 1.1, 0.55);
    c.restore();

    // Clean edge and a soft top-light stroke
    c.save();
    art.shape(c);
    c.strokeStyle = art.bodyLine;
    c.lineWidth = 0.012;
    c.lineJoin = "round";
    c.stroke();
    art.topLight(c);
    c.strokeStyle = art.topLightColor;
    c.lineWidth = 0.012;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    // Gill cover
    const g = art.gill;
    c.save();
    c.beginPath();
    c.moveTo(g[0], g[1]);
    c.quadraticCurveTo(g[0] - g[3], (g[1] + g[2]) * 0.5, g[0], g[2]);
    c.strokeStyle = "rgba(0, 8, 16, 0.3)";
    c.lineWidth = 0.011;
    c.lineCap = "round";
    c.stroke();
    c.beginPath();
    c.moveTo(g[0] + 0.012, g[1] + 0.02);
    c.quadraticCurveTo(g[0] - g[3] + 0.016, (g[1] + g[2]) * 0.5, g[0] + 0.012, g[2] - 0.01);
    c.strokeStyle = "rgba(255, 255, 255, 0.1)";
    c.lineWidth = 0.007;
    c.stroke();
    c.restore();

    // Mouth
    c.save();
    c.beginPath();
    c.moveTo(art.mouth[0][0], art.mouth[0][1]);
    c.quadraticCurveTo(art.mouth[1][0], art.mouth[1][1], art.mouth[2][0], art.mouth[2][1]);
    c.strokeStyle = "rgba(0, 8, 14, 0.5)";
    c.lineWidth = 0.012;
    c.lineCap = "round";
    c.stroke();
    c.restore();

    drawEye(c, art);
    c.restore();
  }

  function drawPectoral(c, fish, art, t) {
    const flap = Math.sin(fish.phase + t * fish.wagSpeed * 0.82 + 0.8) * 0.34 - 0.08;
    c.save();
    c.translate(art.pec[0], art.pec[1]);
    c.rotate(flap);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-0.02, 0.07, -0.1, 0.125, -0.19, 0.105);
    c.bezierCurveTo(-0.135, 0.04, -0.06, -0.002, 0, -0.016);
    c.closePath();
    const previousAlpha = c.globalAlpha;
    c.globalAlpha = previousAlpha * art.pecAlpha;
    c.fillStyle = art.pecFill;
    c.fill();
    c.strokeStyle = art.pecEdge;
    c.lineWidth = 0.009;
    c.stroke();
    c.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Public draw                                                        */
  /* ------------------------------------------------------------------ */

  function draw(ctx, fish, time) {
    const artKey = fish.spec && fish.spec.bodyType ? fish.spec.bodyType : fish.species;
    const art = ART[artKey];
    if (!art) return;
    art.key = artKey;
    const speedBoost = Math.max(0, Math.min(1, fish.tailVigor || 0.65));
    const wag = Math.sin(fish.phase + time * fish.wagSpeed) * art.tailWag * (0.66 + 0.5 * speedBoost);

    ctx.save();
    ctx.translate(fish.x, fish.y);
    ctx.rotate(fish.angle);
    if (Math.cos(fish.angle) < 0) ctx.scale(1, -1);
    ctx.scale(fish.size, fish.size);
    if (fish.alpha != null) ctx.globalAlpha *= fish.alpha;

    // Fins behind the body
    drawFin(ctx, art.dorsal, art.dorsalFill(ctx), art.dorsalEdge, 0.013);
    drawFin(ctx, art.anal, art.analFill(ctx), art.analEdge, 0.013);

    // Tail — rotates around its peduncle
    ctx.save();
    ctx.translate(art.tailBase, 0);
    ctx.rotate(wag);
    ctx.save();
    art.tail(ctx);
    ctx.fillStyle = art.tailFill(ctx);
    ctx.fill();
    if (art.tailDetail) {
      ctx.save();
      art.tail(ctx);
      ctx.clip();
      art.tailDetail(ctx);
      ctx.restore();
    }
    ctx.restore();
    ctx.save();
    art.tail(ctx);
    ctx.strokeStyle = art.tailEdge;
    ctx.lineWidth = 0.012;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    drawBody(ctx, fish, art, time);
    drawPectoral(ctx, fish, art, time);
    ctx.restore();
  }

  window.Tidewater = window.Tidewater || {};
  window.Tidewater.SPECIES = SPECIES;
  window.Tidewater.FishArt = { draw: draw };
})();
