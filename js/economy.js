/* TIDEWATER v7.0.0 — 清溪鱼市：溪光经济、成长与本地存档。
   Data lives in assets/atlas/catalog.json -> economy { buy, sellMin, sellMax }.
   All mutations are deliberate and synchronous: main.js mirrors them into the
   live Aquarium immediately (addFishFromRecord / removeFishByUid). */
(function () {
  "use strict";

  const T = window.Tidewater = window.Tidewater || {};
  const ATLAS = window.TIDEWATER_ATLAS || [];
  const BY_NUM = new Map(ATLAS.map(function (e) { return [e.num, e]; }));
  const KEY = "tidewater.economy.v1";
  const CAPACITY = 20;
  const START_COINS = 1200;
  const DAILY_GIFT = 200;
  const FEED_GROWTH = 4;
  const FEED_COIN = 2;
  const NEW_GROWTH = 12;
  const MAX_GROWTH = 100;

  const STARTER = [
    { num: 6, name: "青岚", growth: 62 },
    { num: 6, name: "流光", growth: 48 },
    { num: 14, name: "老马", growth: 78 },
    { num: 3, name: "桃桃", growth: 66 },
    { num: 3, name: "圆圆", growth: 54 },
    { num: 3, name: "小镜", growth: 71 },
    { num: 1, name: "金丝", growth: 58 },
    { num: 1, name: "小焰", growth: 43 },
    { num: 1, name: "豆丁", growth: 35 },
    { num: 1, name: "星河", growth: 72 },
    { num: 1, name: "露珠", growth: 61 },
    { num: 1, name: "火苗", growth: 49 },
    { num: 1, name: "青禾", growth: 79 },
    { num: 1, name: "米粒", growth: 38 },
    { num: 8, name: "石头", growth: 70 },
    { num: 8, name: "阿岩", growth: 52 }
  ];

  // Pet names for newly bought fish. If every name is in use we fall back to
  // a species-based name with the uid suffix.
  const NAME_POOL = [
    "小汐", "小满", "云朵", "团子", "听泉", "照水", "星屑", "豆包", "晚风", "浅川",
    "白露", "阿浪", "栗子", "松果", "月白", "青柠", "南星", "阿橘", "小卷", "飞飞",
    "山水", "小屿", "南风", "碎银", "晚霞", "小橙", "松针", "雪梨", "白石", "阿云",
    "溪月", "小雨", "小望", "初见", "夏汐", "冬青", "阿禾", "暖阳", "小铃", "莓莓",
    "照月", "秋川", "小舟", "银豆", "漱石", "小橘", "阿夏", "风铃"
  ];

  // Pixel lengths in the 844×390 viewport at scale 1. These are deliberately
  // capped so a 3 m sturgeon can share a desktop tank with 3 cm minnows.
  const TANK_LENGTH = {
    1: 30, 2: 30, 3: 55, 4: 40, 5: 34, 6: 82, 7: 68, 8: 45, 9: 34, 10: 32,
    11: 36, 12: 78, 13: 48, 14: 96, 15: 50, 16: 62, 17: 42, 18: 170, 19: 145,
    20: 140, 21: 140, 22: 165, 23: 115, 24: 110, 25: 125, 26: 98, 27: 105,
    28: 38, 29: 120, 30: 75, 31: 100, 32: 110, 33: 150, 34: 160, 35: 160, 36: 170
  };

  const LEGACY_KEY = { 1: "whitecloud", 3: "bitterling", 6: "zacco", 8: "goby", 14: "opsariichthys" };
  const LEGACY_WAVE = { 1: 3.7, 3: 2.1, 6: 2.15, 8: 1.85, 14: 1.75 };
  const WAVE_BY_SWIM = {
    school: 2.35, dart: 2.25, cruise: 1.3, long: 0.8, sturgeon: 0.85,
    perch: 0.65, hill: 0.9, loach: 1.0, shrimp: 1.4, cave: 0.75,
    arowana: 0.65, ambush: 1.05, catfish: 0.65, armored: 0.6
  };
  const BENTHIC_SWIM = { shrimp: true, perch: true, hill: true };

  let state = null;
  const specs = new Map();

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function round(v) { return Math.floor(v + 0.5); }
  function dayKey(d) {
    const x = d || new Date();
    return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  }

  function freshState(now) {
    return {
      version: 1,
      coins: START_COINS,
      lastGiftDay: dayKey(now),
      nextUid: STARTER.length + 1,
      fish: STARTER.map(function (f, i) {
        return { uid: i + 1, num: f.num, name: f.name, growth: f.growth };
      }),
      stats: { bought: 0, sold: 0, spent: 0, earned: 0, feeds: 0 },
      createdAt: Date.now()
    };
  }

  function sanitize(raw) {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.fish)) return null;
    const seen = new Set();
    const fish = [];
    let maxUid = 0;
    for (const r of raw.fish) {
      if (!r || !Number.isInteger(r.num) || !BY_NUM.has(r.num)) continue;
      const uid = Number.isInteger(r.uid) && r.uid > 0 ? r.uid : maxUid + 1;
      if (seen.has(uid)) continue;
      seen.add(uid);
      maxUid = Math.max(maxUid, uid);
      const entry = BY_NUM.get(r.num);
      fish.push({
        uid: uid,
        num: r.num,
        name: typeof r.name === "string" && r.name ? r.name : entry.zh,
        growth: clamp(Math.round(Number(r.growth) || 0), 0, MAX_GROWTH)
      });
    }
    const st = {
      version: 1,
      coins: Math.max(0, Math.floor(Number(raw.coins) || 0)),
      lastGiftDay: typeof raw.lastGiftDay === "string" ? raw.lastGiftDay : dayKey(),
      nextUid: Math.max(Number(raw.nextUid) || 1, maxUid + 1, freshNextUid(fish)),
      fish: fish.slice(0, CAPACITY),
      stats: Object.assign({ bought: 0, sold: 0, spent: 0, earned: 0, feeds: 0 }, raw.stats || {}),
      createdAt: raw.createdAt || Date.now()
    };
    return st;
  }

  function freshNextUid(fish) {
    let m = 0;
    for (const f of fish) m = Math.max(m, f.uid || 0);
    return m + 1;
  }

  function loadRaw() {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) { return null; }
  }

  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) { /* session only */ }
  }

  function init(now) {
    if (state) return state;
    const saved = sanitize(loadRaw());
    if (saved) state = saved;
    else { state = freshState(now ? new Date(now) : new Date()); save(); }
    return state;
  }

  function entries() { return state ? state.fish : []; }
  function roster() { return entries().map(function (f) { return Object.assign({}, f); }); }
  function record(uid) { return entries().find(function (f) { return f.uid === uid; }) || null; }
  function entry(num) { return BY_NUM.get(num) || null; }
  function buyPrice(num) { const e = entry(num); return e ? e.economy.buy : 0; }
  function stage(growth) {
    if (growth >= 70) return "成鱼";
    if (growth >= 30) return "幼鱼";
    return "鱼苗";
  }
  function stageIndex(growth) { return growth >= 70 ? 2 : growth >= 30 ? 1 : 0; }
  function sellValue(rec) {
    const e = rec && entry(rec.num);
    if (!e) return 0;
    const g = clamp(Number(rec.growth) || 0, 0, MAX_GROWTH) / MAX_GROWTH;
    return round(e.economy.sellMin + (e.economy.sellMax - e.economy.sellMin) * g);
  }
  function makeName(e) {
    const used = new Set(entries().map(function (f) { return f.name; }));
    for (const n of NAME_POOL) if (!used.has(n)) return n;
    let i = state.nextUid;
    while (used.has(e.zh + " " + i)) i++;
    return e.zh + " " + i;
  }

  function buy(num) {
    init();
    const e = entry(num);
    if (!e) return { ok: false, reason: "unknown" };
    if (state.fish.length >= CAPACITY) return { ok: false, reason: "full", capacity: CAPACITY };
    const price = e.economy.buy;
    if (state.coins < price) return { ok: false, reason: "coins", need: price - state.coins, price: price };
    const uid = state.nextUid++;
    const rec = { uid: uid, num: e.num, name: makeName(e), growth: NEW_GROWTH };
    state.fish.push(rec);
    state.coins -= price;
    state.stats.bought += 1;
    state.stats.spent += price;
    save();
    return { ok: true, record: Object.assign({}, rec), cost: price, coins: state.coins, count: state.fish.length };
  }

  function sell(uid) {
    init();
    const i = state.fish.findIndex(function (f) { return f.uid === uid; });
    if (i < 0) return { ok: false, reason: "missing" };
    const rec = state.fish[i];
    const value = sellValue(rec);
    state.fish.splice(i, 1);
    state.coins += value;
    state.stats.sold += 1;
    state.stats.earned += value;
    save();
    return { ok: true, record: Object.assign({}, rec), value: value, coins: state.coins, count: state.fish.length };
  }

  function feed(uid) {
    init();
    const rec = record(uid);
    if (!rec) return { ok: false, reason: "missing" };
    const before = rec.growth;
    rec.growth = Math.min(MAX_GROWTH, before + FEED_GROWTH);
    const gain = rec.growth - before;
    state.coins += FEED_COIN;
    state.stats.feeds += 1;
    save();
    return {
      ok: true, record: Object.assign({}, rec), growthGain: gain, coin: FEED_COIN,
      stageChanged: stage(before) !== stage(rec.growth), coins: state.coins,
      value: sellValue(rec), stage: stage(rec.growth)
    };
  }

  function claimDaily(now) {
    init();
    const key = dayKey(now ? new Date(now) : new Date());
    if (state.lastGiftDay === key) return 0;
    state.lastGiftDay = key;
    state.coins += DAILY_GIFT;
    state.stats.earned += DAILY_GIFT;
    save();
    return DAILY_GIFT;
  }

  function stats() {
    init();
    const owned = state.fish.length;
    let value = 0;
    for (const f of state.fish) value += sellValue(f);
    return { coins: state.coins, owned: owned, capacity: CAPACITY, sellValue: value };
  }

  function specFor(num) {
    if (specs.has(num)) return specs.get(num);
    const e = BY_NUM.get(num);
    if (!e) return null;
    const key = LEGACY_KEY[num] || ("n" + e.num);
    const spec = {
      id: key, num: e.num, entry: e, name: e.zh, latin: e.latin,
      names: [e.zh], length: TANK_LENGTH[e.num] || 60,
      group: e.num === 8 || BENTHIC_SWIM[e.swim] ? "benthic" : (e.num === 1 || e.swim === "school" ? "school" : "mid"),
      cruiseBLs: e.speed.cruise, burstBLs: e.speed.burst,
      speed: e.speed.cruise * (TANK_LENGTH[e.num] || 60),
      waveHz: LEGACY_WAVE[num] || WAVE_BY_SWIM[e.swim] || 1.4,
      tailWag: 0.5,
      notes: [e.profile],
      strikeNotes: [e.feedLabel + "，抢到鱼食了。"]
    };
    specs.set(num, spec);
    return spec;
  }

  T.Economy = {
    KEY: KEY,
    CAPACITY: CAPACITY,
    START_COINS: START_COINS,
    DAILY_GIFT: DAILY_GIFT,
    FEED_GROWTH: FEED_GROWTH,
    FEED_COIN: FEED_COIN,
    NEW_GROWTH: NEW_GROWTH,
    MAX_GROWTH: MAX_GROWTH,
    init: init,
    roster: roster,
    records: entries,
    record: record,
    entry: entry,
    buyPrice: buyPrice,
    sellValue: sellValue,
    stage: stage,
    stageIndex: stageIndex,
    buy: buy,
    sell: sell,
    feed: feed,
    claimDaily: claimDaily,
    stats: stats,
    specFor: specFor,
    // Test/helper hook only; normal UI never calls this.
    _clearSave: function () { try { window.localStorage.removeItem(KEY); } catch (err) {} state = null; specs.clear(); }
  };
})();
