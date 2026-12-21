/* TIDEWATER — interface, clock, preferences and input. */
(function () {
  "use strict";

  const T = window.Tidewater;
  if (!T) return;

  const STORAGE_KEY = "tidewater.prefs.v1";
  const HINT_KEY = "tidewater.hint.v1";
  const DEFAULTS = {
    showClock: true,
    showDate: true,
    hour24: true,
    showSeconds: false,
    atmosphere: "auto",
    sound: false,
    keepAwake: true,
    showHints: true,
    clockScale: 100,
    photoMode: true
  };
  const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const SCRIPT_START = performance.now();

  function $(id) {
    return document.getElementById(id);
  }

  function loadPrefs() {
    const next = Object.assign({}, DEFAULTS);
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return next;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") return next;
      for (const key of Object.keys(DEFAULTS)) {
        if (typeof saved[key] === typeof DEFAULTS[key]) next[key] = saved[key];
      }
      if (![75, 80, 85, 90, 95, 100, 105, 110, 115, 120, 125].includes(next.clockScale)) next.clockScale = 100;
      if (!["auto", "day", "night"].includes(next.atmosphere)) next.atmosphere = "auto";
    } catch (err) {
      // Private browsing or locked storage should never stop the tank.
    }
    return next;
  }

  function loadHintSeen() {
    try {
      return window.localStorage.getItem(HINT_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  let prefs = loadPrefs();
  let hintSeen = loadHintSeen();

  const els = {
    canvas: $("tank"),
    gpuCanvas: $("tank-gpu"),
    panel: $("settingsPanel"),
    settingsBtn: $("settingsBtn"),
    closeSettings: $("closeSettings"),
    feedBtn: $("feedBtn"),
    clockCluster: $("clockCluster"),
    clockLine: document.querySelector(".clock-line"),
    clock: $("clock"),
    clockPeriod: $("clockPeriod"),
    clockSec: $("clockSec"),
    dateLine: $("dateLine"),
    dateText: $("dateText"),
    dateSep: $("dateSep"),
    lunarText: $("lunarText"),
    hint: $("hint"),
    hintText: $("hintText"),
    toast: $("toast"),
    fishTag: $("fishTag"),
    fishTagName: $("fishTagName"),
    fishTagSpecies: $("fishTagSpecies"),
    fishTagNote: $("fishTagNote"),
    clockScale: $("clockScale"),
    clockScaleOut: $("clockScaleOut"),
    marketBtn: $("marketBtn"),
    marketPanel: $("marketPanel"),
    closeMarket: $("closeMarket"),
    marketBody: $("marketBody"),
    marketTabs: document.querySelector(".market-tabs"),
    marketCoins: $("marketCoins"),
    marketCapacity: $("marketCapacity"),
    marketOwnedCount: $("marketOwnedCount"),
    economyBar: $("economyBar"),
    walletHud: $("walletHud"),
    capacityHud: $("capacityHud"),
    marketTabBuy: $("marketTabBuy"),
    marketTabSell: $("marketTabSell")
  };

  const audio = new T.AmbientAudio();
  const photo = T.PhotoRenderer ? new T.PhotoRenderer(els.gpuCanvas) : null;
  let aq = null;
  let settingsOpen = false;
  let activePointer = null;
  let swallowPointerId = null;
  let idleTimer = 0;
  let toastTimer = 0;
  let hintTimer = 0;
  let hintShown = false;
  let hintScheduled = false;
  let tagFish = null;
  let tagUntil = 0;
  let wakeLock = null;
  let wakeLockPending = false;
  let resizeTimer = 0;
  let lastClock = { main: "", period: "", sec: "", date: "", lunar: "" };
  let lastStrikeFeedback = 0;
  let economy = null;
  let marketOpen = false;
  let marketTab = "buy";
  let marketRefreshTimer = 0;
  let dailyGiftAmount = 0;

  let lunarFormatter = null;
  try {
    lunarFormatter = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", { month: "long", day: "numeric" });
    if (lunarFormatter.resolvedOptions().calendar !== "chinese") lunarFormatter = null;
  } catch (err) {
    lunarFormatter = null;
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function chineseDay(n) {
    const digits = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
    if (n <= 0) return "";
    if (n <= 10) return "初" + digits[n];
    if (n < 20) return "十" + digits[n - 10];
    if (n === 20) return "二十";
    if (n < 30) return "廿" + digits[n - 20];
    if (n === 30) return "三十";
    return digits[Math.min(10, n % 10)];
  }

  function getLunar(date) {
    if (!lunarFormatter) return "";
    try {
      const parts = lunarFormatter.formatToParts(date);
      let month = "";
      let day = 0;
      for (const part of parts) {
        if (part.type === "month") month = part.value;
        else if (part.type === "day") day = parseInt(part.value, 10) || 0;
      }
      if (!month || !day) return "";
      return month + chineseDay(day);
    } catch (err) {
      return "";
    }
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (err) {
      // Settings simply remain session-only if storage is unavailable.
    }
  }

  function saveHintSeen() {
    try {
      window.localStorage.setItem(HINT_KEY, hintSeen ? "1" : "0");
    } catch (err) {
      // no-op
    }
  }

  /* ---------- Clock ---------- */

  function updateClockScale() {
    const vw = window.innerWidth || document.documentElement.clientWidth || 390;
    const vh = window.innerHeight || document.documentElement.clientHeight || 844;
    const base = Math.min(vh * 0.235, vw * 0.16, 168);
    // Longer formats (12-hour label, seconds) and portrait screens get a small
    // proportional allowance so the clock never collides with the top buttons.
    let fit = 1;
    if (!prefs.hour24) fit *= 0.93;
    if (prefs.showSeconds) fit *= 0.84;
    if (vw < vh) fit *= prefs.showSeconds || !prefs.hour24 ? 0.58 : 0.85;
    const px = Math.max(32, base * (prefs.clockScale / 100) * fit);
    document.documentElement.style.setProperty("--clock-px", px.toFixed(1) + "px");
  }

  function updateClockVisibility() {
    els.clockLine.hidden = !prefs.showClock;
    els.dateLine.hidden = !prefs.showDate;
    els.clockCluster.hidden = !prefs.showClock && !prefs.showDate;
  }

  function tickClock(force) {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    const hourText = pad2(prefs.hour24 ? h : h % 12 || 12);
    const mainText = hourText + ":" + pad2(m);
    const periodText = h < 12 ? "上午" : "下午";
    const secText = ":" + pad2(s);
    const dateText = now.getMonth() + 1 + "月" + now.getDate() + "日 " + WEEKDAYS[now.getDay()];
    const lunarText = getLunar(now);

    if (force || lastClock.main !== mainText) {
      els.clock.textContent = mainText;
      lastClock.main = mainText;
    }
    if (force || lastClock.period !== periodText) {
      els.clockPeriod.textContent = periodText;
      lastClock.period = periodText;
    }
    if (force || lastClock.sec !== secText) {
      els.clockSec.textContent = secText;
      lastClock.sec = secText;
    }
    if (force || lastClock.date !== dateText) {
      els.dateText.textContent = dateText;
      lastClock.date = dateText;
    }
    if (force || lastClock.lunar !== lunarText) {
      els.lunarText.textContent = lunarText;
      lastClock.lunar = lunarText;
    }
    els.clockPeriod.hidden = !prefs.showClock || prefs.hour24;
    els.clockSec.hidden = !prefs.showClock || !prefs.showSeconds;
    els.lunarText.hidden = !lunarText;
    els.dateSep.hidden = !lunarText || !prefs.showDate;
  }

  /* ---------- Settings & preferences ---------- */

  function syncControls() {
    const controls = els.panel.querySelectorAll("[data-pref]");
    for (const el of controls) {
      const key = el.dataset.pref;
      if (el.type === "checkbox") el.checked = !!prefs[key];
      else if (el.type === "radio") el.checked = prefs[key] === el.value;
    }
    els.clockScale.value = String(prefs.clockScale);
    els.clockScaleOut.textContent = prefs.clockScale + "%";
    els.clockScale.style.setProperty("--range-progress", ((prefs.clockScale - 75) / (125 - 75)) * 100 + "%");
  }

  function applyChromePrefs() {
    updateClockScale();
    updateClockVisibility();
    tickClock(true);
    syncControls();
    savePrefs();
  }

  function applyRenderMode() {
    const useGpu = !!(prefs.photoMode && photo && photo.available && aq);
    if (useGpu) {
      photo.resize(window.innerWidth || 844, window.innerHeight || 390);
      photo.enabled = true;
      aq.postProcessor = photo;
      document.body.classList.add("use-gpu");
    } else {
      if (photo) photo.enabled = false;
      if (aq) aq.postProcessor = null;
      document.body.classList.remove("use-gpu");
    }
  }

  /* ---------- Toast, hint and UI idle ---------- */

  function showToast(text, duration) {
    els.toast.textContent = text;
    els.toast.classList.add("is-visible");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove("is-visible");
      toastTimer = 0;
    }, duration || 2200);
  }

  function defaultHintText() {
    return window.innerWidth < window.innerHeight
      ? "横置手机 · 展开完整的水族箱"
      : "轻触投一粒食 · 长按连续投喂 · 按住滑动引鱼跟随";
  }

  function showHint(duration, force) {
    if (!prefs.showHints) return;
    if (hintSeen && !force) return;
    els.hintText.textContent = defaultHintText();
    els.hint.classList.remove("is-dismissed");
    els.hint.classList.add("is-visible");
    hintShown = true;
    if (hintTimer) window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(function () {
      hideHint(true);
    }, duration || 9000);
  }

  function hideHint(remember) {
    if (hintTimer) {
      window.clearTimeout(hintTimer);
      hintTimer = 0;
    }
    els.hint.classList.remove("is-visible");
    els.hint.classList.add("is-dismissed");
    hintShown = false;
    if (remember && !hintSeen) {
      hintSeen = true;
      saveHintSeen();
    }
  }

  function wakeUI() {
    document.body.classList.remove("ui-idle");
    if (idleTimer) window.clearTimeout(idleTimer);
    idleTimer = 0;
    if (!settingsOpen) {
      idleTimer = window.setTimeout(function () {
        if (!settingsOpen) document.body.classList.add("ui-idle");
      }, 6000);
    }
  }

  function pauseIdle() {
    if (idleTimer) {
      window.clearTimeout(idleTimer);
      idleTimer = 0;
    }
    document.body.classList.remove("ui-idle");
  }

  function openSettings() {
    if (settingsOpen) return;
    if (marketOpen) closeMarket(false);
    settingsOpen = true;
    pauseIdle();
    hideFishTag();
    hideHint(true);
    els.panel.classList.add("is-open");
    els.panel.removeAttribute("inert");
    els.panel.setAttribute("aria-hidden", "false");
    els.settingsBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("has-panel");
    window.setTimeout(function () {
      if (settingsOpen) els.closeSettings.focus({ preventScroll: true });
    }, 60);
  }

  function closeSettings(returnFocus) {
    if (!settingsOpen) return;
    settingsOpen = false;
    els.panel.classList.remove("is-open");
    els.panel.setAttribute("inert", "");
    els.panel.setAttribute("aria-hidden", "true");
    els.settingsBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("has-panel");
    if (returnFocus !== false) els.settingsBtn.focus({ preventScroll: true });
    wakeUI();
  }

  function toggleSettings() {
    if (settingsOpen) closeSettings(true);
    else openSettings();
  }

  /* ---------- 清溪鱼市 & 溪光经济 ---------- */

  function fmtNum(n) {
    return Math.round(Number(n) || 0).toLocaleString("en-US");
  }

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }

  function updateEconomyChrome() {
    if (!economy) return;
    const s = economy.stats();
    const coins = fmtNum(s.coins);
    const cap = s.owned + " / " + s.capacity;
    if (els.walletHud) els.walletHud.textContent = coins;
    if (els.marketCoins) els.marketCoins.textContent = coins;
    if (els.capacityHud) els.capacityHud.textContent = cap;
    if (els.marketCapacity) els.marketCapacity.textContent = cap;
    if (els.marketOwnedCount) els.marketOwnedCount.textContent = String(s.owned);
    if (els.economyBar) els.economyBar.setAttribute("aria-label", "打开鱼市：溪光 " + s.coins + "，鱼缸 " + s.owned + "/" + s.capacity + " 尾");
  }

  function marketBuyCard(entry, owned, coins, full) {
    const eco = entry.economy;
    const short = coins < eco.buy;
    const disabled = full || short;
    const why = full ? "鱼缸已满，先卖一条" : short ? "溪光不足" : "买入后立即入缸";
    const label = full ? "鱼缸满" : short ? "溪光少" : "买入";
    return '<article class="market-card" data-num="' + entry.num + '">' +
      '<div class="market-thumb"><img src="assets/atlas/' + (entry.num < 10 ? "0" + entry.num : entry.num) + '.png" alt="" loading="lazy"></div>' +
      '<div class="market-card-title"><h3>' + escHtml(entry.zh) + '</h3><span class="market-tier">' + escHtml(entry.tier) + '</span></div>' +
      '<p class="market-meta">在缸 <b>' + owned + '</b> 条 · 成鱼卖 <b>' + eco.sellMax + '</b></p>' +
      '<div class="market-buy-row"><span class="market-price">' + eco.buy + ' 溪光</span>' +
      '<button class="market-buy" type="button" data-buy-num="' + entry.num + '"' + (disabled ? " disabled" : "") +
      ' title="' + escHtml(why) + '" aria-label="买入 ' + escHtml(entry.zh) + '，' + eco.buy + ' 溪光">' + label + '</button></div>' +
      '</article>';
  }

  function renderMarketBody() {
    if (!economy || !els.marketBody) return;
    updateEconomyChrome();
    const s = economy.stats();
    const recs = economy.records().slice().sort(function (a, b) { return a.num - b.num || a.uid - b.uid; });
    if (marketTab === "buy") {
      const byNum = {};
      for (const f of recs) byNum[f.num] = (byNum[f.num] || 0) + 1;
      const cards = (window.TIDEWATER_ATLAS || []).map(function (e) {
        return marketBuyCard(e, byNum[e.num] || 0, s.coins, s.owned >= s.capacity);
      });
      els.marketBody.innerHTML = '<div class="market-grid">' + cards.join("") + "</div>";
    } else if (!recs.length) {
      els.marketBody.innerHTML = '<p class="market-empty">鱼缸里没有鱼了。<br>去「选鱼入缸」用溪光请回新伙伴吧。</p>';
    } else {
      const rows = recs.map(function (rec) {
        const e = economy.entry(rec.num);
        const value = economy.sellValue(rec);
        return '<article class="sell-row" data-uid="' + rec.uid + '">' +
          '<img src="assets/atlas/' + (rec.num < 10 ? "0" + rec.num : rec.num) + '.png" alt="" loading="lazy">' +
          '<div class="sell-info">' + '<p class="sell-name"><b>' + escHtml(rec.name) + '</b> <span>' + escHtml(e.zh) + '</span></p>' +
          '<p class="sell-detail">' + economy.stage(rec.growth) + ' · 成长 ' + rec.growth + '% · 买价 ' + e.economy.buy + '</p>' +
          '<div class="growth-track" aria-hidden="true"><span class="growth-fill" style="width:' + rec.growth + '%"></span></div></div>' +
          '<button class="sell-btn" type="button" data-sell-uid="' + rec.uid + '" aria-label="卖出 ' + escHtml(rec.name) + '（' + escHtml(e.zh) + '），获得 ' + value + ' 溪光">卖出 +' + value + '</button>' +
          '</article>';
      });
      els.marketBody.innerHTML = '<div class="sell-list">' + rows.join("") + "</div>";
    }
    for (const b of els.marketTabs.querySelectorAll("[data-market-tab]")) {
      const on = b.dataset.marketTab === marketTab;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    }
  }

  function setMarketTab(tab) {
    marketTab = tab === "sell" ? "sell" : "buy";
    if (els.marketBody) els.marketBody.scrollTop = 0;
    if (marketOpen) renderMarketBody();
  }

  function openMarket(tab) {
    if (!economy) return;
    if (marketOpen) {
      if (tab) setMarketTab(tab);
      return;
    }
    if (settingsOpen) closeSettings(false);
    marketOpen = true;
    marketTab = tab === "sell" ? "sell" : "buy";
    pauseIdle();
    hideFishTag();
    hideHint(true);
    els.marketPanel.classList.add("is-open");
    els.marketPanel.removeAttribute("inert");
    els.marketPanel.setAttribute("aria-hidden", "false");
    els.marketBtn.setAttribute("aria-expanded", "true");
    if (els.economyBar) els.economyBar.setAttribute("aria-expanded", "true");
    document.body.classList.add("has-panel");
    renderMarketBody();
    window.setTimeout(function () {
      if (marketOpen) els.closeMarket.focus({ preventScroll: true });
    }, 60);
  }

  function closeMarket(returnFocus) {
    if (!marketOpen) return;
    marketOpen = false;
    els.marketPanel.classList.remove("is-open");
    els.marketPanel.setAttribute("inert", "");
    els.marketPanel.setAttribute("aria-hidden", "true");
    els.marketBtn.setAttribute("aria-expanded", "false");
    if (els.economyBar) els.economyBar.setAttribute("aria-expanded", "false");
    document.body.classList.remove("has-panel");
    if (returnFocus !== false) els.marketBtn.focus({ preventScroll: true });
    wakeUI();
  }

  function scheduleMarketRefresh() {
    clearTimeout(marketRefreshTimer);
    marketRefreshTimer = window.setTimeout(function () {
      marketRefreshTimer = 0;
      if (!marketOpen) return;
      updateEconomyChrome();
      renderMarketBody();
    }, 180);
  }

  function buyFish(num) {
    if (!economy || !aq) return;
    const e = economy.entry(num);
    const res = economy.buy(num);
    if (!res.ok) {
      if (res.reason === "full") showToast("鱼缸已满 " + economy.CAPACITY + "/" + economy.CAPACITY + "，先在「卖鱼换溪光」里卖一条", 2600);
      else if (res.reason === "coins") showToast("溪光还差 " + res.need + "，先投喂/卖鱼或明天再来", 2400);
      else showToast("这条鱼暂时买不到", 1800);
      return;
    }
    const f = aq.addFishFromRecord(res.record);
    updateEconomyChrome();
    if (marketOpen) renderMarketBody();
    if (f) {
      if (aq._spawnSparkles) aq._spawnSparkles(f.x, f.y, 16, "#ffe4a0", 1);
      if (aq._ripple) aq._ripple(f.x, f.y, 5 * aq.scale, 25 * aq.scale, 0.55, 0.55, 0.7);
    }
    showToast("已买下 " + res.record.name + " · " + e.zh + " · 溪光 -" + res.cost, 1900);
    wakeUI();
  }

  function sellFish(uid) {
    if (!economy || !aq) return;
    const rec = economy.record(uid);
    if (!rec) return;
    const e = economy.entry(rec.num);
    const res = economy.sell(uid);
    if (!res.ok) { showToast("这条鱼已经不在缸里了", 1800); return; }
    aq.removeFishByUid(uid);
    if (tagFish && tagFish.uid === uid) hideFishTag();
    updateEconomyChrome();
    if (marketOpen) renderMarketBody();
    showToast("已卖出 " + rec.name + " · " + e.zh + " · 溪光 +" + res.value, 1900);
    wakeUI();
  }

  /* ---------- Fish name tag ---------- */

  function showFishTag(fish, noteText, feedReward) {
    if (!fish) return;
    tagFish = fish;
    tagUntil = performance.now() + 2850;
    let note = noteText;
    if (!note) {
      const notes = fish.spec.strikeNotes || fish.spec.notes;
      note = notes[Math.floor(Math.random() * notes.length)];
    }
    if (feedReward && feedReward.ok) {
      note += (feedReward.growthGain > 0 ? " · 成长 +" + feedReward.growthGain : " · 已成鱼") + " · 溪光 +" + feedReward.coin;
    }
    els.fishTagName.textContent = fish.name;
    els.fishTagSpecies.textContent = fish.spec.name + (economy && fish.growth != null ? " · " + economy.stage(fish.growth) + " " + Math.round(fish.growth) + "%" : "");
    els.fishTagNote.textContent = note;
    els.fishTag.classList.add("is-visible");
    updateFishTag();
  }

  function hideFishTag() {
    tagFish = null;
    tagUntil = 0;
    els.fishTag.classList.remove("is-visible");
  }

  function updateFishTag() {
    if (!tagFish || !aq) return;
    const now = performance.now();
    if (now >= tagUntil) {
      hideFishTag();
      return;
    }
    const W = aq.W;
    const H = aq.H;
    const minX = Math.min(126, W * 0.34);
    const maxX = Math.max(minX, W - 126);
    const x = Math.max(minX, Math.min(maxX, tagFish.x));
    const y = Math.max(96, Math.min(H - 24, tagFish.y - tagFish.len * 0.58));
    els.fishTag.style.left = x.toFixed(1) + "px";
    els.fishTag.style.top = y.toFixed(1) + "px";
  }

  /* ---------- Sound & wake lock ---------- */

  function handleSoundToggle() {
    if (prefs.sound) {
      if (!(window.AudioContext || window.webkitAudioContext)) {
        prefs.sound = false;
        syncControls();
        savePrefs();
        showToast("当前浏览器不支持环境音");
        return;
      }
      audio.setEnabled(true).then(function () {
        if (prefs.sound && audio.ctx && audio.ctx.state !== "running") {
          showToast("轻触画面一次，开启环境音");
        }
      }).catch(function () {});
      showToast("环境音已开启 · 轻触水面也会发出水声");
    } else {
      audio.setEnabled(false);
      showToast("环境音已关闭");
    }
  }

  function ensureAudioFromGesture() {
    if (!prefs.sound || !audio.enabled) return;
    if (!audio.ctx || audio.ctx.state !== "running") {
      audio.setEnabled(true).catch(function () {});
    }
  }

  function requestWakeLock(showError) {
    if (!prefs.keepAwake) return Promise.resolve(false);
    if (!("wakeLock" in navigator)) {
      if (showError) showToast("屏幕常亮需要 HTTPS 或主屏幕模式", 3000);
      return Promise.resolve(false);
    }
    if (document.visibilityState !== "visible") return Promise.resolve(false);
    if (wakeLock) return Promise.resolve(true);
    if (wakeLockPending) return Promise.resolve(true);
    wakeLockPending = true;
    return navigator.wakeLock.request("screen").then(function (sentinel) {
      wakeLockPending = false;
      wakeLock = sentinel;
      sentinel.addEventListener("release", function () {
        if (wakeLock === sentinel) wakeLock = null;
      });
      return true;
    }).catch(function () {
      wakeLockPending = false;
      if (showError) showToast("暂时无法保持屏幕常亮，请稍后再试", 2600);
      return false;
    });
  }

  function releaseWakeLock() {
    if (wakeLock) {
      try {
        wakeLock.release();
      } catch (err) {
        // ignore
      }
      wakeLock = null;
    }
  }

  function handleKeepAwakeToggle() {
    if (prefs.keepAwake) {
      requestWakeLock(true).then(function (ok) {
        if (!ok && !("wakeLock" in navigator)) {
          prefs.keepAwake = false;
          syncControls();
          savePrefs();
        }
      });
    } else {
      releaseWakeLock();
      showToast("已关闭屏幕常亮");
    }
  }

  /* ---------- Feeding & tank input ---------- */

  function triggerFeed() {
    if (!aq) return;
    aq.dropCenterPellet();
    audio.plip(1);
    hideHint(true);
    wakeUI();
    showToast("投下一粒鱼食");
  }

  function localPoint(e) {
    const rect = els.canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function bindTankInput() {
    els.canvas.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (swallowPointerId === e.pointerId) {
        swallowPointerId = null;
        return;
      }
      if (activePointer) return;
      const p = localPoint(e);
      activePointer = { id: e.pointerId };
      try {
        els.canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        // ignore
      }
      if (tagFish) hideFishTag();
      aq.touchDown(p.x, p.y);
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    els.canvas.addEventListener("pointermove", function (e) {
      if (activePointer && e.pointerId === activePointer.id) {
        const p = localPoint(e);
        aq.touchMove(p.x, p.y);
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });

    function finishPointer(e, cancelled) {
      if (!activePointer || e.pointerId !== activePointer.id) return;
      activePointer = null;
      if (e.cancelable) e.preventDefault();
      if (cancelled) {
        aq.touchCancel();
        return;
      }
      const p = localPoint(e);
      const result = aq.touchUp(p.x, p.y);
      if (result && result.type === "pellet") {
        audio.plip(1);
      }
      if (result && (result.type === "pellet" || result.type === "lureEnd")) {
        hideHint(true);
        wakeUI();
      }
    }

    els.canvas.addEventListener("pointerup", function (e) {
      finishPointer(e, false);
    }, { passive: false });
    els.canvas.addEventListener("pointercancel", function (e) {
      finishPointer(e, true);
    });
    els.canvas.addEventListener("lostpointercapture", function (e) {
      if (activePointer && e.pointerId === activePointer.id) {
        activePointer = null;
        aq.touchCancel();
      }
    });
    els.canvas.addEventListener("contextmenu", function (e) {
      e.preventDefault();
    });
  }

  /* ---------- Event wiring ---------- */

  function bindUI() {
    els.feedBtn.addEventListener("click", triggerFeed);
    els.settingsBtn.addEventListener("click", toggleSettings);
    els.closeSettings.addEventListener("click", function () {
      closeSettings(true);
    });
    els.marketBtn.addEventListener("click", function () {
      if (marketOpen) closeMarket(true);
      else openMarket("buy");
    });
    els.closeMarket.addEventListener("click", function () {
      closeMarket(true);
    });
    els.economyBar.addEventListener("click", function () {
      openMarket(marketTab || "buy");
    });
    els.marketTabs.addEventListener("click", function (e) {
      const tab = e.target.closest ? e.target.closest("[data-market-tab]") : null;
      if (!tab || !marketOpen) return;
      setMarketTab(tab.dataset.marketTab);
    });
    els.marketBody.addEventListener("click", function (e) {
      const btn = e.target.closest ? e.target.closest("[data-buy-num], [data-sell-uid]") : null;
      if (!btn) return;
      if (btn.hasAttribute("data-buy-num")) {
        if (btn.disabled) return;
        buyFish(Number(btn.getAttribute("data-buy-num")));
      } else {
        sellFish(Number(btn.getAttribute("data-sell-uid")));
      }
    });

    els.panel.addEventListener("change", function (e) {
      const el = e.target;
      const key = el.dataset ? el.dataset.pref : "";
      if (!key) return;
      if (el.type === "checkbox") prefs[key] = el.checked;
      else if (el.type === "radio") {
        if (!el.checked) return;
        prefs[key] = el.value;
      }

      if (key === "atmosphere") {
        aq.setAtmosphere(prefs.atmosphere, false);
      } else if (key === "photoMode") {
        if (prefs.photoMode && !(photo && photo.available)) {
          prefs.photoMode = false;
          showToast("当前设备不支持 WebGL2，继续使用手绘渲染", 2600);
        } else {
          applyRenderMode();
          showToast(prefs.photoMode ? "WebGL 摄影渲染已开启 · 景深与胶片调色" : "已切回手绘渲染", 1900);
          wakeUI();
        }
      } else if (key === "sound") {
        handleSoundToggle();
      } else if (key === "keepAwake") {
        handleKeepAwakeToggle();
      } else if (key === "showHints") {
        if (prefs.showHints) {
          hintSeen = false;
          saveHintSeen();
          showHint(8500, true);
        } else {
          hideHint(true);
        }
      }
      applyChromePrefs();
      wakeUI();
    });

    els.clockScale.addEventListener("input", function () {
      prefs.clockScale = Number(els.clockScale.value);
      els.clockScaleOut.textContent = prefs.clockScale + "%";
      els.clockScale.style.setProperty("--range-progress", ((prefs.clockScale - 75) / (125 - 75)) * 100 + "%");
      updateClockScale();
      savePrefs();
    });

    // A pointer down outside the panel closes it without accidentally feeding.
    window.addEventListener("pointerdown", function (e) {
      if (settingsOpen && !els.panel.contains(e.target) && !els.settingsBtn.contains(e.target)) {
        if (e.target === els.canvas) swallowPointerId = e.pointerId;
        closeSettings(false);
      }
    }, true);
    window.addEventListener("pointerdown", function (e) {
      if (marketOpen && !els.marketPanel.contains(e.target) && !els.marketBtn.contains(e.target) && !els.economyBar.contains(e.target)) {
        if (e.target === els.canvas) swallowPointerId = e.pointerId;
        closeMarket(false);
      }
    }, true);

    // First and subsequent gestures: unlock audio and request the wake lock.
    window.addEventListener("pointerdown", function () {
      ensureAudioFromGesture();
      if (prefs.keepAwake && !wakeLock) requestWakeLock(false);
    }, { capture: true, passive: true });
    window.addEventListener("keydown", function () {
      ensureAudioFromGesture();
      if (prefs.keepAwake && !wakeLock) requestWakeLock(false);
    }, true);

    window.addEventListener("pointermove", wakeUI, { passive: true });
    window.addEventListener("pointerdown", wakeUI, { capture: true, passive: true });
    window.addEventListener("focusin", wakeUI, { passive: true });

    window.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (marketOpen) {
          e.preventDefault();
          closeMarket(true);
        } else if (settingsOpen) {
          e.preventDefault();
          closeSettings(true);
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "A" || tag === "LABEL") return;
      if (e.code === "Space" || e.code === "KeyF") {
        if (tag === "BUTTON") return;
        if (settingsOpen || marketOpen) return;
        e.preventDefault();
        if (!e.repeat) triggerFeed();
      } else if (e.code === "KeyS") {
        e.preventDefault();
        toggleSettings();
      }
    });

    document.addEventListener("visibilitychange", function () {
      const visible = document.visibilityState === "visible";
      audio.setPageVisible(visible);
      if (!visible) {
        activePointer = null;
        if (aq) aq.cancelInteraction();
      }
      if (visible) {
        tickClock(true);
        if (prefs.keepAwake) requestWakeLock(false);
      }
    });
    window.addEventListener("blur", function () {
      activePointer = null;
      if (aq) aq.cancelInteraction();
    });

    bindTankInput();
  }

  function handleViewportChange() {
    if (window.clearTimeout) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      resizeTimer = 0;
      if (!aq) return;
      aq.resize();
      updateClockScale();
      updateClockVisibility();
      tickClock(true);
      if (hintShown && !hintSeen) els.hintText.textContent = defaultHintText();
    }, 150);
  }

  /* ---------- Boot ---------- */

  function reveal() {
    if (document.body.dataset.revealed === "1") return;
    document.body.dataset.revealed = "1";
    const elapsed = performance.now() - SCRIPT_START;
    const wait = Math.max(0, 560 - elapsed);
    window.setTimeout(function () {
      document.body.classList.remove("is-loading");
      wakeUI();
      if (!hintSeen && prefs.showHints && !hintScheduled) {
        hintScheduled = true;
        window.setTimeout(function () {
          if (!hintSeen && prefs.showHints) showHint(9000, false);
        }, 1250);
      }
    }, wait);
  }

  function boot() {
    if (T.Economy) {
      T.Economy.init();
      economy = T.Economy;
      dailyGiftAmount = economy.claimDaily();
    }
    aq = new T.Aquarium(els.canvas, { onFirstFrame: reveal, roster: economy ? economy.roster() : null });
    if (T.PhotoFish && T.PhotoFish.ensureAll) T.PhotoFish.ensureAll();
    if (photo) {
      photo.onLost = function () {
        prefs.photoMode = false;
        applyRenderMode();
        syncControls();
        savePrefs();
        showToast("WebGL 渲染意外中断，已切回手绘渲染", 2600);
      };
      photo.resize(window.innerWidth || 844, window.innerHeight || 390);
    }
    if (!(photo && photo.available)) {
      prefs.photoMode = false;
      const photoInput = els.panel.querySelector('[data-pref="photoMode"]');
      if (photoInput) {
        photoInput.disabled = true;
        const photoRow = photoInput.closest(".setting-row");
        if (photoRow) {
          photoRow.classList.add("is-disabled");
          photoRow.title = "当前浏览器或设备不支持 WebGL2";
        }
      }
    }
    aq.onMood = function (target) {
      document.body.classList.toggle("is-night", target > 0.55);
    };
    aq.onStrike = function (fish) {
      let feedReward = null;
      if (economy && fish && fish.uid != null) {
        feedReward = economy.feed(fish.uid);
        if (feedReward.ok) {
          fish.growth = feedReward.record.growth;
          updateEconomyChrome();
          if (marketOpen && marketTab === "sell") scheduleMarketRefresh();
        }
      }
      const now = performance.now();
      const quiet = now - lastStrikeFeedback > 300;
      if (!aq.lure && (quiet || !tagFish)) showFishTag(fish, undefined, feedReward);
      if (quiet) audio.plip(0.5);
      lastStrikeFeedback = now;
    };
    aq.onLureStart = function () {
      hideHint(true);
      wakeUI();
      audio.plip(0.45);
    };
    aq.setAtmosphere(prefs.atmosphere, true);
    aq.onFrame = updateFishTag;
    applyRenderMode();

    bindUI();
    applyChromePrefs();
    syncControls();
    if (prefs.keepAwake && !("wakeLock" in navigator)) {
      // Be honest in the switch: on plain HTTP / older browsers the API is absent.
      prefs.keepAwake = false;
      savePrefs();
      syncControls();
    }
    els.canvas.style.cursor = "default";

    if (prefs.sound) {
      audio.setEnabled(true).catch(function () {});
    }

    window.setInterval(function () {
      tickClock(false);
    }, 250);
    tickClock(true);
    window.setInterval(function () {
      if (!economy) return;
      const gift = economy.claimDaily();
      if (gift) {
        updateEconomyChrome();
        if (marketOpen) renderMarketBody();
        showToast("今日来馆溪光 +" + gift, 2400);
      }
    }, 60000);
    updateEconomyChrome();
    if (dailyGiftAmount) {
      window.setTimeout(function () {
        showToast("今日来馆溪光 +" + dailyGiftAmount, 2400);
      }, 950);
    }

    window.addEventListener("resize", handleViewportChange, { passive: true });
    window.addEventListener("orientationchange", handleViewportChange, { passive: true });

    window.setTimeout(reveal, 3000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {});
    });
  }

  // Small read-only-ish debugging hook used for local verification; not shown in the UI.
  window.TidewaterApp = {
    get aquarium() { return aq; },
    get economy() { return economy; },
    get audio() { return audio; },
    get photoRenderer() { return photo; },
    get prefs() { return prefs; },
    feedBurst: triggerFeed,
    toggleSettings: toggleSettings,
    openMarket: openMarket,
    closeMarket: closeMarket,
    buyFish: buyFish,
    sellFish: sellFish
  };
})();
