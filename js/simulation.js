// 《汐光浮界 · Aetheris》核心生态、文明与物理模拟引擎

class SeededRandom {
  constructor(seed) {
    this.state = (seed >>> 0) || 1337;
  }
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(min, max) {
    return min + this.next() * (max - min);
  }
  pick(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }
}

class ValueNoise2D {
  constructor(seed) {
    this.rng = new SeededRandom(seed);
    this.perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(this.rng.next() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }
  fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  lerp(a, b, t) { return a + t * (b - a); }
  hash(x, y) { return this.perm[(this.perm[x & 255] + (y & 255)) & 255] / 255; }
  noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = this.fade(xf), v = this.fade(yf);
    const aa = this.hash(xi, yi), ba = this.hash(xi + 1, yi);
    const ab = this.hash(xi, yi + 1), bb = this.hash(xi + 1, yi + 1);
    return this.lerp(this.lerp(aa, ba, u), this.lerp(ab, bb, u), v);
  }
  fbm(x, y, octaves = 4) {
    let total = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      total += this.noise(x * freq, y * freq) * amp;
      norm += amp; amp *= 0.5; freq *= 2.05;
    }
    return total / norm;
  }
}

const NAME_SYLLABLES_A = ["汐", "璃", "星", "岚", "微", "青", "澄", "霜", "曜", "穹", "灵", "浮", "霁", "昭"];
const NAME_SYLLABLES_B = ["羽", "光", "澜", "影", "歌", "芽", "露", "尘", "舟", "心", "辉", "音", "汐", "铃"];
const SETTLEMENT_PREFIX = ["明汐", "青冥", "星港", "浮光", "琥珀", "霁云", "晶湾", "流萤", "苍穹", "织光"];
const SETTLEMENT_SUFFIX = ["营地", "村落", "晶塔城"];
const SETTLEMENT_EMBLEMS = [
  { label: "琥珀航徽", color: "#ffbe6b", rgb: "255, 190, 107" },
  { label: "青冥星徽", color: "#5ce1e6", rgb: "92, 225, 230" },
  { label: "绯羽林徽", color: "#ff8cb8", rgb: "255, 140, 184" },
  { label: "翠汐光徽", color: "#5ee6a8", rgb: "94, 230, 168" },
  { label: "紫岚穹徽", color: "#b68cff", rgb: "182, 140, 255" }
];
const SKYSHIP_NAMES = ["逐光号", "青冥羽", "星潮梭", "霁云帆", "琥珀舟", "浮岚槎", "溯风号", "瑶光舰", "沧溟渡", "折星艚"];
const TRADE_GOODS = [
  { name: "星陨光晶", value: 18 },
  { name: "灵藻露酿", value: 13 },
  { name: "绯羽木匣", value: 14 },
  { name: "穹顶星图", value: 16 },
  { name: "潮汐晶珀", value: 15 },
  { name: "浮光丝帛", value: 14 }
];
const SEASONS = ["萌芽季", "炽光季", "霜晶季", "星寂季"];
const OBELISK_NAMES = ["折星碑", "沧溟祭坛", "曜辉尖塔", "霁云圣柱", "青冥铭石", "溯光古碣"];
const OBELISK_BLESSINGS = [
  { id: "flora", label: "灵华滋长", desc: "附近光孢藻加速生长并绽放星辉", color: "#5ee6a8", rgb: "94, 230, 168", hue: 158 },
  { id: "wisp", label: "潮灵庇佑", desc: "持续抚育汐灵灵能并牵引浮游群落", color: "#5ce1e6", rgb: "92, 225, 230", hue: 185 },
  { id: "kin", label: "启明圣火", desc: "增幅聚落光晶储备并引导微民朝圣", color: "#ffbe6b", rgb: "255, 190, 107", hue: 36 },
  { id: "harmony", label: "苍穹共鸣", desc: "呼应沧溟鲸灵并加速周遭生机流转", color: "#b68cff", rgb: "182, 140, 255", hue: 262 }
];
const OBELISK_POEMS = [
  "当琥珀阳与青冥月重叠，沉睡的石纹便会记起大海的呼吸。",
  "第一缕星尘落入浅海时，尚无名字的风为它刻下了航标。",
  "微光不问潮汐来去，只在灰烬山巅替迷航者守望黎明。",
  "鲸歌穿过七重云渊，古老方尖碑在寂静中续写未完的诗。",
  "每一颗坠落的星陨，都是双星寄往浮屿的一封炽热信笺。",
  "若你听见石柱低鸣，那是旧纪元正为新生的灯塔加冕。"
];

const CULTURE_FACTIONS = [
  { id: "stargazer", name: "观星派", icon: "✦", color: "#9cc8ff", rgb: "156, 200, 255", desc: "仰望双星轨迹，加速邻近远古遗迹共鸣" },
  { id: "cultivator", name: "耕光派", icon: "✿", color: "#5ee6a8", rgb: "94, 230, 168", desc: "悉心培育光孢，提升周边灵华生长与采掘收益" },
  { id: "voyager", name: "航行派", icon: "⛵", color: "#ffbe6b", rgb: "255, 190, 107", desc: "擅驭云海季风，赋予本港光帆飞艇航速与贸易红利" }
];

const CONSTELLATION_STARS = [
  { starName: "天枢 · 折星", title: "折星之座", symbol: "✧" },
  { starName: "渊歌 · 沧溟", title: "沧溟之座", symbol: "◈" },
  { starName: "赤冕 · 曜辉", title: "曜辉之座", symbol: "☼" },
  { starName: "青羽 · 霁云", title: "霁云之座", symbol: "☽" },
  { starName: "守夜 · 青冥", title: "青冥之座", symbol: "✦" }
];

const FESTIVAL_THEMES = [
  { name: "万灯渡海节", primary: "#ffcf7c", secondary: "#5ce1e6", rgb: "255, 207, 124" },
  { name: "星潮归帆祭", primary: "#8ce8ff", secondary: "#ffe59c", rgb: "140, 232, 255" },
  { name: "灵华祈夜会", primary: "#7ef0ba", secondary: "#ff8cb8", rgb: "126, 240, 186" },
  { name: "穹音共鸣祭", primary: "#c8a4ff", secondary: "#ffd88a", rgb: "200, 164, 255" }
];

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "远古方尖碑的低鸣，仿佛在指引我们追寻星辰。", "今夜万灯渡海，愿彼此的城邦常照长明。"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。", "港口的光帆灯塔已点亮，迎候远航归来的商艇。", "灯节将至，城中彩灯正沿航道寄往友邦。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。"],
  obelisk: ["冰冷的碑身深处，沉睡着微弱的星辰回响……", "若以星潮脉动叩击，或许能听见旧纪元的吟唱。", "风蚀的符文等待着双星交汇或微民的脚步。", "抬头看，高空的金线正把五座孤碑重新连成星图。"],
  starCrystal: ["从苍穹坠落的炽热碎片，仍在散发清越的星辉。", "微民将其采回城邦，可凝炼为双倍的光晶能量。"],
  skyship: [
    "光帆已捕捉到双星潮汐的顺风，正驶向彼岸的灯塔。",
    "船舱里封存着温暖的光晶，它们将在另一座岛屿点亮炉火。",
    "从云海俯瞰，浮屿与方尖碑连成了一张发光的星图。",
    "若在日食中穿越极光，船首的风铃便会奏出五声和弦。",
    "我们顺着沧溟鲸灵的歌声校对航向，从未迷途。",
    "船舷挂满了庆典灯笼，海面仿佛漂浮着另一片星河。"
  ]
};

class AetherisWorld {
  constructor(width, height, seed = 20261221) {
    this.width = width; this.height = height; this.seed = seed;
    this.rng = new SeededRandom(seed);
    this.noise = new ValueNoise2D(seed);
    this.moistureNoise = new ValueNoise2D(seed + 7919);

    this.dayCount = 1;
    this.timeOfDay = 0.24;
    this.elapsed = 0;
    this.timeScale = 1;
    this.paused = false;

    this.season = 0; // 0-3
    this.seasonProgress = 0;

    this.gridW = 160; this.gridH = 96;
    this.elevation = new Float32Array(this.gridW * this.gridH);
    this.moisture = new Float32Array(this.gridW * this.gridH);
    this.landPoints = [];

    this.flora = []; this.wisps = []; this.shardwings = [];
    this.kin = []; this.settlements = []; this.whales = [];
    this.obelisks = []; this.starCrystals = [];
    this.tradeRoutes = []; this.skyships = [];
    this.meteors = []; this.meteorImpacts = [];
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.chronicles = []; this.history = [];
    this.pendingEvents = [];
    this.historyTimer = 0; this.entityIdCounter = 1;
    this.selectedEntity = null;

    this.phenomenon = null;
    this.phenomenonCooldown = 46;
    this.lastPhenomenonType = "eclipse";
    this.eclipseFactor = 0;
    this.ambientMeteorTimer = 9;
    this.lanternTimer = 0;
    this.colonizeCooldown = 40;
    this.skyshipNameIndex = 0;

    this.diplomacy = new Map();
    this.festival = null;
    this.festivalCooldown = 28;
    this.festivalCount = 0;
    this.festivalFactor = 0;
    this.constellationLinks = 0;
    this.constellationCompleted = false;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.generateObelisks();
    this.seedInitialLife();
    this.spawnWhale();
    this.addChronicle("星轨灯祭启幕：先导方尖碑牵起初轨，各城邦文化派系与跨岛光灯节苏醒。", true);
    this.addChronicle("星帆云航启幕：光帆飞艇升空，跨岛商路连通群岛灯塔。", true);
    this.addChronicle("星陨神谕降世：远古星辰方尖碑在群岛深处静候唤醒。", true);
    this.addChronicle("创世纪开启：双星「琥珀阳」与「青冥月」照亮浮空群岛。", true);
  }

  resize(width, height) {
    const sx = width / Math.max(1, this.width), sy = height / Math.max(1, this.height);
    this.width = width; this.height = height;
    const scalePos = (arr) => { for (const item of arr) { item.x *= sx; item.y *= sy; } };
    scalePos(this.flora); scalePos(this.wisps); scalePos(this.shardwings); scalePos(this.kin);
    scalePos(this.settlements); scalePos(this.obelisks); scalePos(this.starCrystals);
    scalePos(this.rainZones); scalePos(this.lanterns); scalePos(this.whales);
    scalePos(this.meteorImpacts);
    for (const sh of this.skyships) {
      sh.x *= sx; sh.y *= sy;
      if (typeof sh.targetX === "number") sh.targetX *= sx;
      if (typeof sh.targetY === "number") sh.targetY *= sy;
      if (sh.trail) { for (const pt of sh.trail) { pt.x *= sx; pt.y *= sy; } }
    }
    for (const m of this.meteors) {
      m.sx *= sx; m.sy *= sy; m.tx *= sx; m.ty *= sy; m.x *= sx; m.y *= sy;
      if (m.trail) { for (const pt of m.trail) { pt.x *= sx; pt.y *= sy; } }
    }
    this.generateStars(); this.rebuildLandPoints();
  }

  generateName() { return this.rng.pick(NAME_SYLLABLES_A) + this.rng.pick(NAME_SYLLABLES_B); }

  generateStars() {
    this.stars = []; const rng = new SeededRandom(this.seed + 303);
    for (let i = 0; i < 110; i++) {
      this.stars.push({ x: rng.next() * this.width, y: rng.next() * this.height, r: rng.range(0.6, 2.0), phase: rng.range(0, Math.PI * 2), speed: rng.range(0.8, 2.4) });
    }
  }

  generateClouds() {
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      this.clouds.push({ x: this.rng.range(0, this.width), y: this.rng.range(this.height * 0.08, this.height * 0.88), rx: this.rng.range(90, 190), ry: this.rng.range(28, 56), speed: this.rng.range(4, 11), alpha: this.rng.range(0.04, 0.1) });
    }
  }

  generateTerrain() {
    const anchors = [{ x: 0.28, y: 0.48, r: 0.24, w: 0.96 }, { x: 0.56, y: 0.42, r: 0.26, w: 1.0 }, { x: 0.72, y: 0.65, r: 0.21, w: 0.9 }, { x: 0.40, y: 0.72, r: 0.17, w: 0.82 }, { x: 0.18, y: 0.28, r: 0.14, w: 0.72 }];
    for (let gy = 0; gy < this.gridH; gy++) {
      const ny = gy / (this.gridH - 1);
      for (let gx = 0; gx < this.gridW; gx++) {
        const nx = gx / (this.gridW - 1);
        let mask = 0;
        for (const a of anchors) {
          const dx = (nx - a.x) * 1.15, dy = ny - a.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const falloff = Math.max(0, 1 - dist / a.r);
          mask = Math.max(mask, falloff * falloff * (3 - 2 * falloff) * a.w);
        }
        const n = this.noise.fbm(nx * 5.2 + 1.3, ny * 3.8 + 2.7, 5);
        const detail = this.noise.fbm(nx * 12.0 + 7.1, ny * 9.5 + 4.2, 3);
        let e = mask * 0.68 + n * 0.46 + detail * 0.12 - 0.22;
        e = Math.max(0, Math.min(1, e));
        const idx = gy * this.gridW + gx;
        this.elevation[idx] = e;
        this.moisture[idx] = this.moistureNoise.fbm(nx * 4.5 + 3.1, ny * 4.5 + 6.4, 4);
      }
    }
    this.rebuildLandPoints();
  }

  rebuildLandPoints() {
    this.landPoints = [];
    for (let gy = 2; gy < this.gridH - 2; gy += 2) {
      for (let gx = 2; gx < this.gridW - 2; gx += 2) {
        const e = this.elevation[gy * this.gridW + gx];
        if (e >= 0.44 && e <= 0.76) this.landPoints.push({ x: ((gx + 0.5) / this.gridW) * this.width, y: ((gy + 0.5) / this.gridH) * this.height, e });
      }
    }
  }

  sampleElevation(x, y) {
    const gx = Math.max(0, Math.min(this.gridW - 1, Math.floor((x / this.width) * this.gridW)));
    const gy = Math.max(0, Math.min(this.gridH - 1, Math.floor((y / this.height) * this.gridH)));
    return this.elevation[gy * this.gridW + gx];
  }

  sampleBiome(x, y) {
    const e = this.sampleElevation(x, y);
    if (e < 0.28) return "深空灵海"; if (e < 0.39) return "晶簇浅海"; if (e < 0.44) return "星尘浅滩";
    if (e < 0.61) return "浮光苔原"; if (e < 0.77) return "绯红林冠"; return "灰烬玄武峰";
  }

  seedInitialLife() {
    for (let i = 0; i < 85; i++) {
      const pt = this.rng.pick(this.landPoints);
      if (pt) this.spawnFlora(pt.x + this.rng.range(-12, 12), pt.y + this.rng.range(-12, 12));
    }
    for (let i = 0; i < 24; i++) this.spawnWisp(this.rng.range(this.width * 0.15, this.width * 0.85), this.rng.range(this.height * 0.18, this.height * 0.82));
    for (let i = 0; i < 6; i++) this.spawnShardwing(this.rng.range(this.width * 0.1, this.width * 0.9), this.rng.range(this.height * 0.1, this.height * 0.9));
    const candidates = this.landPoints.filter((p) => p.e >= 0.48 && p.e <= 0.66);
    if (candidates.length > 0) {
      const first = this.rng.pick(candidates);
      const s1 = this.foundSettlement(first.x, first.y, 2, 48);
      const far = candidates.filter((p) => Math.hypot(p.x - first.x, p.y - first.y) > Math.min(this.width, this.height) * 0.28);
      if (far.length > 0) {
        const second = this.rng.pick(far);
        this.foundSettlement(second.x, second.y, 2, 28);
      } else if (s1) {
        s1.lightStored = 60;
      }
      this.ensureTradeNetwork(true);
    }
  }

  spawnFlora(x, y) {
    if (this.flora.length >= 240) return null;
    const e = this.sampleElevation(x, y); if (e < 0.41 || e > 0.8) return null;
    const item = { id: this.entityIdCounter++, type: "flora", x, y, energy: this.rng.range(28, 55), maxEnergy: 100, hue: e > 0.61 ? this.rng.range(315, 355) : this.rng.range(145, 185), phase: this.rng.range(0, Math.PI * 2), age: 0 };
    this.flora.push(item); return item;
  }

  spawnWisp(x, y) {
    if (this.wisps.length >= 90) return null;
    const angle = this.rng.range(0, Math.PI * 2);
    const wisp = { id: this.entityIdCounter++, type: "wisp", name: this.generateName(), x, y, vx: Math.cos(angle) * 26, vy: Math.sin(angle) * 26, energy: this.rng.range(72, 105), maxEnergy: 150, age: 0, phase: this.rng.range(0, Math.PI * 2), hue: this.rng.range(172, 215), state: "巡游觅光", whisper: this.rng.pick(WHISPERS.wisp), trail: [] };
    this.wisps.push(wisp); return wisp;
  }

  spawnShardwing(x, y) {
    if (this.shardwings.length >= 26) return null;
    const sw = { id: this.entityIdCounter++, type: "shardwing", name: this.generateName(), x, y, vx: this.rng.range(-44, 44), vy: this.rng.range(-44, 44), energy: this.rng.range(95, 130), maxEnergy: 190, age: 0, phase: this.rng.range(0, Math.PI * 2), state: "高空巡弋", whisper: this.rng.pick(WHISPERS.shardwing) };
    this.shardwings.push(sw); return sw;
  }

  spawnWhale() {
    const w = { id: this.entityIdCounter++, type: "whale", name: "沧溟鲸灵", x: this.width * 0.5, y: this.height * 0.7, vx: 5, vy: 0, energy: 1000, maxEnergy: 1000, age: 0, angle: 0, phase: 0, state: "深海巡游", whisper: this.rng.pick(WHISPERS.whale) };
    this.whales.push(w);
    return w;
  }

  foundSettlement(x, y, initialTier = 1, initialLight = 25) {
    if (this.settlements.length >= 8) return null;
    const used = new Set(this.settlements.map((s) => s.baseName));
    const pool = SETTLEMENT_PREFIX.filter((p) => !used.has(p));
    const prefix = this.rng.pick(pool.length > 0 ? pool : SETTLEMENT_PREFIX);
    const emblem = SETTLEMENT_EMBLEMS[this.settlements.length % SETTLEMENT_EMBLEMS.length];
    const usedFactions = new Set(this.settlements.map((s) => s.faction && s.faction.id).filter(Boolean));
    const unusedFactions = CULTURE_FACTIONS.filter((f) => !usedFactions.has(f.id));
    let faction;
    if (unusedFactions.length > 0) {
      const e = this.sampleElevation(x, y);
      if (e >= 0.58 && unusedFactions.some((f) => f.id === "stargazer")) {
        faction = unusedFactions.find((f) => f.id === "stargazer");
      } else if (e <= 0.52 && unusedFactions.some((f) => f.id === "voyager")) {
        faction = unusedFactions.find((f) => f.id === "voyager");
      } else {
        faction = unusedFactions[this.settlements.length % unusedFactions.length];
      }
    } else {
      faction = CULTURE_FACTIONS[this.settlements.length % CULTURE_FACTIONS.length];
    }
    const settlement = {
      id: this.entityIdCounter++,
      type: "settlement",
      baseName: prefix,
      name: `${prefix}${SETTLEMENT_SUFFIX[initialTier - 1]}`,
      x,
      y,
      tier: initialTier,
      lightStored: initialLight,
      age: 0,
      pulse: this.rng.range(0, Math.PI * 2),
      emblemLabel: emblem.label,
      emblemColor: emblem.color,
      emblemRgb: emblem.rgb,
      faction,
      tradeCount: 0,
      tradeProfit: 0,
      festivalCount: 0,
      whisper: this.rng.pick(WHISPERS.settlement)
    };
    this.settlements.push(settlement);
    const kinCount = initialTier >= 2 ? 5 : 4;
    for (let i = 0; i < kinCount; i++) this.spawnKin(x + this.rng.range(-18, 18), y + this.rng.range(-18, 18), settlement.id);
    this.addChronicle(`筑光微民在${this.sampleBiome(x, y)}点亮了新聚落「${settlement.name}」（${emblem.label} · ${faction.icon}${faction.name}）。`, true);
    return settlement;
  }

  spawnKin(x, y, homeId) {
    if (this.kin.length >= 64) return null;
    const k = { id: this.entityIdCounter++, type: "kin", name: this.generateName(), homeId, x, y, vx: 0, vy: 0, carrying: 0, energy: 100, maxEnergy: 120, age: 0, phase: this.rng.range(0, Math.PI * 2), state: "采集光晶", whisper: this.rng.pick(WHISPERS.kin) };
    this.kin.push(k); return k;
  }

  summonRain(x, y, radius = 115, duration = 12) {
    this.rainZones.push({ x, y, radius, life: duration, maxLife: duration, vx: this.rng.range(4, 12), vy: this.rng.range(-2, 3) });
    this.addChronicle(`灵雨降临在${this.sampleBiome(x, y)}上空，唤醒沉睡的光孢。`);
  }

  generateObelisks() {
    this.obelisks = [];
    const marginX = Math.max(70, this.width * 0.08);
    const marginY = Math.max(85, this.height * 0.14);
    const minSpacing = Math.min(this.width, this.height) * 0.22;
    const candidates = [];

    for (let gy = 4; gy < this.gridH - 4; gy += 2) {
      for (let gx = 4; gx < this.gridW - 4; gx += 2) {
        const x = ((gx + 0.5) / this.gridW) * this.width;
        const y = ((gy + 0.5) / this.gridH) * this.height;
        if (x < marginX || x > this.width - marginX || y < marginY || y > this.height - marginY) continue;
        const e = this.elevation[gy * this.gridW + gx];
        if (e >= 0.66 || (e >= 0.29 && e <= 0.42)) {
          candidates.push({ x, y, e, score: e >= 0.75 ? 3 : e >= 0.66 ? 2 : 1 });
        }
      }
    }

    // Prefer peaks and scenic shallows evenly spread out
    const targetCount = 5;
    for (let pass = 0; pass < 3 && this.obelisks.length < targetCount; pass++) {
      const pool = pass === 0 ? candidates.filter((c) => c.e >= 0.66) : candidates;
      for (let tries = 0; tries < 90 && this.obelisks.length < targetCount; tries++) {
        if (pool.length === 0) break;
        const pt = this.rng.pick(pool);
        const spacing = pass === 2 ? minSpacing * 0.65 : minSpacing;
        const tooClose = this.obelisks.some((o) => Math.hypot(o.x - pt.x, o.y - pt.y) < spacing);
        if (tooClose) continue;
        const idx = this.obelisks.length;
        const blessing = OBELISK_BLESSINGS[idx % OBELISK_BLESSINGS.length];
        const poem = OBELISK_POEMS[idx % OBELISK_POEMS.length];
        const name = OBELISK_NAMES[idx % OBELISK_NAMES.length];
        const initialResonance = idx === 0 ? 36 : this.rng.range(0, 14);
        this.obelisks.push({
          id: this.entityIdCounter++,
          type: "obelisk",
          name,
          x: pt.x,
          y: pt.y,
          resonance: initialResonance,
          glow: initialResonance / 100,
          awake: false,
          awakenedAt: 0,
          blessing,
          poem,
          starInfo: CONSTELLATION_STARS[idx % CONSTELLATION_STARS.length],
          starOrder: idx,
          runePhase: this.rng.range(0, Math.PI * 2),
          pulseCooldown: 2 + idx * 1.4,
          age: 0,
          state: initialResonance > 25 ? "微光共鸣" : "沉睡守望",
          whisper: this.rng.pick(WHISPERS.obelisk)
        });
      }
    }

    // 围绕群岛遗迹质心按极角排序，确保星座连线构成规整不交叉的五曜星环
    if (this.obelisks.length >= 2) {
      const cx = this.obelisks.reduce((acc, o) => acc + o.x, 0) / this.obelisks.length;
      const cy = this.obelisks.reduce((acc, o) => acc + o.y, 0) / this.obelisks.length;
      this.obelisks.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
      this.obelisks.forEach((ob, idx) => {
        ob.starOrder = idx;
        ob.starInfo = CONSTELLATION_STARS[idx % CONSTELLATION_STARS.length];
      });
      // 第 4 纪元传承：两座相邻先导方尖碑已苏醒并牵起首道星轨金线，第 3 座处于高度共鸣态
      for (let i = 0; i < Math.min(2, this.obelisks.length); i++) {
        const ob = this.obelisks[i];
        ob.awake = true;
        ob.resonance = 100;
        ob.glow = 1;
        ob.state = "星穹已醒";
        ob.whisper = ob.poem;
      }
      if (this.obelisks[2]) {
        this.obelisks[2].resonance = 62;
        this.obelisks[2].glow = 0.62;
        this.obelisks[2].state = "星轨引动中";
      }
    }
    this.updateConstellationProgress(true);
  }

  awakenObelisk(ob, source = "星潮脉动") {
    if (!ob || ob.awake) return;
    ob.awake = true;
    ob.resonance = 100;
    ob.glow = 1;
    ob.awakenedAt = this.elapsed;
    ob.state = "星穹已醒";
    ob.whisper = ob.poem;
    this.pulses.push({ x: ob.x, y: ob.y, radius: 12, maxRadius: 290, alpha: 1, color: ob.blessing.rgb });
    for (let i = 0; i < 6; i++) {
      this.spawnLantern(ob.x + this.rng.range(-24, 24), ob.y + this.rng.range(-12, 12), ob.blessing.color, { isFestival: true, size: 1.15 });
    }
    for (const f of this.flora) {
      if (Math.hypot(f.x - ob.x, f.y - ob.y) < 210) f.energy = Math.min(f.maxEnergy, f.energy + 38);
    }
    for (const w of this.wisps) {
      if (Math.hypot(w.x - ob.x, w.y - ob.y) < 220) w.energy = Math.min(w.maxEnergy, w.energy + 35);
    }
    for (const st of this.settlements) {
      if (Math.hypot(st.x - ob.x, st.y - ob.y) < 320) st.lightStored += 24;
    }
    this.addChronicle(`「${ob.name}」因${source}而觉醒，赐福【${ob.blessing.label}】：「${ob.poem}」`, true);
    this.pendingEvents.push({
      type: "obelisk_awaken",
      title: `✦ 遗迹觉醒 · ${ob.name}`,
      subtitle: `赐福【${ob.blessing.label}】— ${ob.poem}`
    });
    this.updateConstellationProgress(false);
  }

  spawnStarCrystal(x, y) {
    if (this.starCrystals.length >= 24) {
      this.starCrystals.shift();
    }
    const e = this.sampleElevation(x, y);
    const hue = e >= 0.44 ? this.rng.range(38, 56) : this.rng.range(182, 212);
    const c = {
      id: this.entityIdCounter++,
      type: "starCrystal",
      name: e >= 0.44 ? "曜金星陨" : "沧澜星晶",
      x,
      y,
      energy: 100,
      maxEnergy: 100,
      hue,
      phase: this.rng.range(0, Math.PI * 2),
      age: 0,
      state: "星辉逸散",
      whisper: this.rng.pick(WHISPERS.starCrystal)
    };
    this.starCrystals.push(c);
    return c;
  }

  spawnLantern(x, y, color = "#ffcf7c", opts = {}) {
    if (this.lanterns.length >= 96) return null;
    const isFestival = Boolean(opts.isFestival);
    const maxLife = isFestival ? this.rng.range(10, 17) : this.rng.range(7, 13);
    const l = {
      x,
      y,
      speed: isFestival ? this.rng.range(14, 28) : this.rng.range(12, 24),
      driftX: typeof opts.driftX === "number" ? opts.driftX : (isFestival ? this.rng.range(-14, 14) : 0),
      swayAmp: isFestival ? this.rng.range(10, 18) : 9,
      size: opts.size || (isFestival ? this.rng.range(1.05, 1.4) : 1),
      isFestival,
      phase: this.rng.range(0, Math.PI * 2),
      life: maxLife,
      maxLife,
      color,
      secondaryColor: opts.secondaryColor || color
    };
    this.lanterns.push(l);
    return l;
  }

  spawnMeteor(isAmbient = false) {
    const pickLand = !isAmbient && this.landPoints.length > 0 && Math.random() < 0.72;
    let tx, ty;
    if (pickLand) {
      const pt = this.rng.pick(this.landPoints);
      tx = pt.x + this.rng.range(-26, 26);
      ty = pt.y + this.rng.range(-26, 26);
    } else {
      tx = this.rng.range(this.width * 0.08, this.width * 0.92);
      ty = this.rng.range(this.height * 0.16, this.height * 0.88);
    }
    const sx = tx - this.rng.range(160, 320);
    const sy = Math.max(-40, ty - this.rng.range(240, 420));
    this.meteors.push({
      sx, sy, tx, ty,
      x: sx, y: sy,
      progress: 0,
      duration: this.rng.range(0.75, 1.25),
      hue: Math.random() < 0.5 ? 190 : 42,
      isAmbient,
      trail: []
    });
  }

  triggerPhenomenon(preferredType = null) {
    const type = preferredType || (this.lastPhenomenonType === "meteor_shower" ? "eclipse" : "meteor_shower");
    this.lastPhenomenonType = type;
    if (type === "meteor_shower") {
      this.phenomenon = { type: "meteor_shower", timer: 0, duration: 15, spawnAccum: 0.4 };
      this.phenomenonCooldown = 95;
      this.spawnMeteor(false);
      this.addChronicle("天象奇观「流星雨」划破灵海天穹，星陨晶簇坠落群岛！", true);
      this.pendingEvents.push({
        type: "meteor_shower",
        title: "🌠 天象奇观 · 流星雨降临",
        subtitle: "星陨坠落群岛化作稀有矿脉，筑光微民可采得双倍光晶"
      });
    } else {
      this.phenomenon = { type: "eclipse", timer: 0, duration: 22, spawnAccum: 0 };
      this.phenomenonCooldown = 115;
      this.addChronicle("天象奇观「双星日食」开启！琥珀阳与青冥月交汇，极光盛放、遗迹共鸣！", true);
      for (const st of this.settlements) {
        for (let i = 0; i < 3; i++) this.spawnLantern(st.x + this.rng.range(-18, 18), st.y, "#ffcf7c");
      }
      this.pendingEvents.push({
        type: "eclipse_start",
        title: "🌘 天象奇观 · 双星日食",
        subtitle: "极光满天、光孢同步暴绽，所有沉睡遗迹加速共鸣觉醒"
      });
    }
  }

  triggerTidePulse(x, y) {
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1, color: "92, 225, 230" });
    for (const f of this.flora) { if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30); }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y); if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22); w.vx += ((w.x - x) / d) * 38; w.vy += ((w.y - y) / d) * 38;
      }
    }
    let resonated = 0;
    for (const ob of this.obelisks) {
      if (Math.hypot(ob.x - x, ob.y - y) < 230) {
        resonated++;
        if (!ob.awake) {
          ob.resonance = Math.min(100, ob.resonance + 40);
          ob.state = "星潮共鸣中";
          if (ob.resonance >= 100) this.awakenObelisk(ob, "造物主星潮脉动");
        } else {
          ob.pulseCooldown = 0.1;
        }
      }
    }
    let boostedShips = 0;
    for (const sh of this.skyships) {
      if (Math.hypot(sh.x - x, sh.y - y) < 230) {
        boostedShips++;
        sh.boostTimer = 6.5;
        sh.state = "顺风疾驰";
        sh.whisper = "星潮脉动拂过光帆，船速骤升！前方灯塔就在眼前。";
      }
    }
    if (resonated > 0) {
      this.addChronicle(`星潮脉动叩响了${this.sampleBiome(x, y)}附近的远古方尖碑。`);
    } else if (boostedShips > 0) {
      this.addChronicle(`星潮脉动化作顺风灵潮，推动 ${boostedShips} 艘光帆飞艇破云疾驰！`);
    } else {
      this.addChronicle(`星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`);
    }
  }

  addChronicle(text, highlight = false) {
    const timeLabel = `第${this.dayCount}昼夜 · ${this.getPhaseName()}`;
    this.chronicles.unshift({ text, timeLabel, highlight });
    if (this.chronicles.length > 36) this.chronicles.pop();
  }

  getDaylight() { const raw = Math.sin((this.timeOfDay - 0.25) * Math.PI * 2); return Math.max(0, Math.min(1, raw * 0.5 + 0.5)); }
  getAuroraStrength() {
    const night = 1 - this.getDaylight();
    const base = Math.max(0, (night - 0.42) / 0.58);
    return Math.min(1, Math.max(base, this.eclipseFactor * 1.1));
  }
  getRainIntensity() { return Math.min(1, this.rainZones.length * 0.45); }
  getPhaseName() {
    if (this.eclipseFactor > 0.55) return "双星日食";
    const t = this.timeOfDay;
    if (t >= 0.18 && t < 0.32) return "琥珀晨曦"; if (t >= 0.32 && t < 0.68) return "金阳正午";
    if (t >= 0.68 && t < 0.82) return "绯红暮色"; return "青冥灵夜";
  }

  getSeasonName() { return SEASONS[this.season]; }

  findEntityAt(x, y, maxDist = 36) {
    let best = null, bestDist = maxDist;
    const scan = (arr, bonus = 0) => {
      for (const e of arr) {
        const d = Math.hypot(e.x - x, e.y - y) - bonus;
        if (d < bestDist) { bestDist = d; best = e; }
      }
    };
    scan(this.whales, 28); scan(this.skyships, 16); scan(this.obelisks, 14);
    scan(this.settlements, 10); scan(this.starCrystals, 8); scan(this.kin);
    scan(this.shardwings); scan(this.wisps);
    return best;
  }

  step(rawDt) {
    if (this.paused) return;
    const dt = Math.min(0.05, rawDt) * this.timeScale; this.elapsed += dt;
    this.timeOfDay += dt / 92;
    if (this.timeOfDay >= 1) { this.timeOfDay -= 1; this.dayCount += 1; }

    this.seasonProgress += dt / 300; // 每300秒一个季节
    if (this.seasonProgress >= 1) { this.seasonProgress = 0; this.season = (this.season + 1) % 4; this.addChronicle(`群岛进入「${this.getSeasonName()}」，法则气息悄然改变。`, true); }

    const daylight = this.getDaylight();
    for (const c of this.clouds) { c.x += c.speed * dt; if (c.x - c.rx > this.width) c.x = -c.rx; }

    // 更新巨兽
    for (const w of this.whales) {
      w.age = (w.age || 0) + dt;
      w.phase += dt;
      w.angle += dt * 0.08;
      let vx = Math.cos(w.angle) * 16;
      let vy = Math.sin(w.angle * 0.6) * 9;
      if (w.x < 90) vx += 14;
      else if (w.x > this.width - 90) vx -= 14;
      if (w.y < 90) vy += 14;
      else if (w.y > this.height - 90) vy -= 14;
      w.vx = vx;
      w.vy = vy;
      w.x = Math.max(40, Math.min(this.width - 40, w.x + vx * dt));
      w.y = Math.max(40, Math.min(this.height - 40, w.y + vy * dt));
      w.state = "滋养群岛";
      // 巨兽滋养周围
      for (const f of this.flora) { if (Math.hypot(f.x - w.x, f.y - w.y) < 160) f.energy = Math.min(f.maxEnergy, f.energy + 15 * dt); }
    }

    // 更新降雨区与粒子
    for (let i = this.rainZones.length - 1; i >= 0; i--) {
      const z = this.rainZones[i]; z.x += z.vx * dt; z.y += z.vy * dt; z.life -= dt;
      if (Math.random() < dt * 45) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * z.radius;
        this.raindrops.push({ x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, life: 0.55, maxLife: 0.55 });
      }
      if (z.life <= 0) this.rainZones.splice(i, 1);
    }
    for (let i = this.raindrops.length - 1; i >= 0; i--) { const d = this.raindrops[i]; d.life -= dt; if (d.life <= 0) this.raindrops.splice(i, 1); }
    for (let i = this.pulses.length - 1; i >= 0; i--) { const p = this.pulses[i]; p.radius += 145 * dt; p.alpha = Math.max(0, 1 - p.radius / p.maxRadius); if (p.radius >= p.maxRadius) this.pulses.splice(i, 1); }
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.y -= l.speed * dt;
      l.x += (Math.sin(this.elapsed * 1.4 + l.phase) * (l.swayAmp || 9) + (l.driftX || 0)) * dt;
      l.life -= dt;
      if (l.life <= 0) this.lanterns.splice(i, 1);
    }

    this.updatePhenomenon(dt);
    this.updateMeteors(dt);
    this.updateObelisks(dt);
    this.updateFestival(dt, daylight);
    this.updateLanterns(dt, daylight);
    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);
    this.updateSkyships(dt, daylight);

    if (this.historyTimer += dt, this.historyTimer >= 1.2) {
      this.historyTimer = 0; this.history.push({ flora: this.flora.length, wisps: this.wisps.length, shardwings: this.shardwings.length, kin: this.kin.length, ships: this.skyships.length });
      if (this.history.length > 60) this.history.shift();
    }
  }

  updatePhenomenon(dt) {
    if (this.phenomenon) {
      this.phenomenon.timer += dt;
      if (this.phenomenon.type === "meteor_shower") {
        this.phenomenon.spawnAccum += dt;
        if (this.phenomenon.spawnAccum >= 0.72) {
          this.phenomenon.spawnAccum = 0;
          this.spawnMeteor(false);
        }
      }
      if (this.phenomenon.timer >= this.phenomenon.duration) {
        const finished = this.phenomenon.type;
        this.phenomenon = null;
        if (finished === "eclipse") {
          this.addChronicle("双星缓缓分离，晨曦重新洒满汐光浮界。");
        } else {
          this.addChronicle("流星雨渐歇，星陨晶簇在岛屿与浅海中静静闪烁。");
        }
      }
    } else {
      this.phenomenonCooldown -= dt;
      if (this.phenomenonCooldown <= 0) {
        this.triggerPhenomenon();
      }
    }

    const eclipseTarget = this.phenomenon && this.phenomenon.type === "eclipse" ? 1 : 0;
    this.eclipseFactor += (eclipseTarget - this.eclipseFactor) * Math.min(1, dt * 1.4);

    // Occasional ambient shooting star even outside meteor shower
    this.ambientMeteorTimer -= dt;
    if (this.ambientMeteorTimer <= 0) {
      this.ambientMeteorTimer = this.rng.range(10, 20);
      if (!this.phenomenon || this.phenomenon.type !== "meteor_shower") {
        this.spawnMeteor(true);
      }
    }
  }

  updateMeteors(dt) {
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.progress += dt / m.duration;
      const t = Math.min(1, m.progress);
      m.x = m.sx + (m.tx - m.sx) * t;
      m.y = m.sy + (m.ty - m.sy) * t;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();
      if (m.progress >= 1) {
        if (!m.isAmbient) {
          this.meteorImpacts.push({ x: m.tx, y: m.ty, radius: 4, maxRadius: 56, alpha: 1, hue: m.hue });
          this.spawnStarCrystal(m.tx, m.ty);
          this.pendingEvents.push({ type: "meteor_impact", x: m.tx, y: m.ty });
        }
        this.meteors.splice(i, 1);
      }
    }
    for (let i = this.meteorImpacts.length - 1; i >= 0; i--) {
      const imp = this.meteorImpacts[i];
      imp.radius += 90 * dt;
      imp.alpha = Math.max(0, 1 - imp.radius / imp.maxRadius);
      if (imp.radius >= imp.maxRadius) this.meteorImpacts.splice(i, 1);
    }
    for (let i = this.starCrystals.length - 1; i >= 0; i--) {
      const sc = this.starCrystals[i];
      sc.age += dt;
      if (sc.energy <= 0 || sc.age > 240) {
        if (this.selectedEntity === sc) this.selectedEntity = null;
        this.starCrystals.splice(i, 1);
      }
    }
  }

  updateObelisks(dt) {
    for (const ob of this.obelisks) {
      ob.age += dt;
      ob.glow += (ob.resonance / 100 - ob.glow) * Math.min(1, dt * 3.0);

      if (!ob.awake) {
        if (this.eclipseFactor > 0.3) {
          ob.resonance = Math.min(100, ob.resonance + 3.4 * dt * this.eclipseFactor);
          ob.state = "日食共鸣中";
        }
        if (this.festivalFactor > 0.35) {
          ob.resonance = Math.min(100, ob.resonance + 1.2 * dt * this.festivalFactor);
          ob.state = "灯愿共鸣中";
        }
        for (const st of this.settlements) {
          if (st.faction && st.faction.id === "stargazer" && Math.hypot(st.x - ob.x, st.y - ob.y) < 340) {
            ob.resonance = Math.min(100, ob.resonance + 1.6 * dt);
            ob.state = "观星测绘中";
          }
        }
        for (const w of this.whales) {
          if (Math.hypot(w.x - ob.x, w.y - ob.y) < 180) {
            ob.resonance = Math.min(100, ob.resonance + 4.8 * dt);
            ob.state = "鲸歌共鸣中";
          }
        }
        if (ob.resonance >= 100) {
          const src = this.festivalFactor > 0.35 ? "万灯祈愿" : (this.eclipseFactor > 0.3 ? "双星日食" : "星穹共鸣");
          this.awakenObelisk(ob, src);
        }
      } else {
        ob.pulseCooldown -= dt;
        if (ob.pulseCooldown <= 0) {
          ob.pulseCooldown = this.constellationCompleted ? 7.8 : 9.5;
          this.pulses.push({ x: ob.x, y: ob.y, radius: 10, maxRadius: 155, alpha: 0.72, color: ob.blessing.rgb });
        }
        if (ob.blessing.id === "flora") {
          for (const f of this.flora) {
            if (Math.hypot(f.x - ob.x, f.y - ob.y) < 180) f.energy = Math.min(f.maxEnergy, f.energy + 12 * dt);
          }
        } else if (ob.blessing.id === "wisp") {
          for (const w of this.wisps) {
            const d = Math.hypot(w.x - ob.x, w.y - ob.y);
            if (d < 190 && d > 24) {
              w.energy = Math.min(w.maxEnergy, w.energy + 6.5 * dt);
              w.vx += ((ob.x - w.x) / d) * 14 * dt;
              w.vy += ((ob.y - w.y) / d) * 14 * dt;
            }
          }
        } else if (ob.blessing.id === "kin") {
          for (const st of this.settlements) {
            if (Math.hypot(st.x - ob.x, st.y - ob.y) < 280) st.lightStored += 0.9 * dt;
          }
        } else {
          for (const f of this.flora) {
            if (Math.hypot(f.x - ob.x, f.y - ob.y) < 150) f.energy = Math.min(f.maxEnergy, f.energy + 7 * dt);
          }
          for (const w of this.wisps) {
            if (Math.hypot(w.x - ob.x, w.y - ob.y) < 150) w.energy = Math.min(w.maxEnergy, w.energy + 4 * dt);
          }
        }
      }
    }
  }

  // 计算苍穹五曜星图拓扑（外环星轨 + 全部觉醒后的五芒星弦）
  getConstellationData() {
    const obs = this.obelisks || [];
    const n = obs.length;
    if (n === 0) {
      return { centroid: { x: this.width * 0.5, y: this.height * 0.5 }, outerEdges: [], innerEdges: [], activeOuterCount: 0, totalOuter: 0, complete: false };
    }
    const cx = obs.reduce((acc, o) => acc + o.x, 0) / n;
    const cy = obs.reduce((acc, o) => acc + o.y, 0) / n;
    const outerEdges = [];
    let activeOuterCount = 0;
    const edgeCount = n >= 3 ? n : (n === 2 ? 1 : 0);
    for (let i = 0; i < edgeCount; i++) {
      const a = obs[i];
      const b = obs[(i + 1) % n];
      const active = Boolean(a.awake && b.awake);
      if (active) activeOuterCount++;
      outerEdges.push({ a, b, active, partial: Boolean(a.awake || b.awake) });
    }
    const complete = n >= 2 && obs.every((o) => o.awake);
    const innerEdges = [];
    if (complete && n >= 5) {
      for (let i = 0; i < n; i++) {
        innerEdges.push({ a: obs[i], b: obs[(i + 2) % n], active: true });
      }
    }
    return {
      centroid: { x: cx, y: cy },
      outerEdges,
      innerEdges,
      activeOuterCount,
      totalOuter: edgeCount,
      complete
    };
  }

  updateConstellationProgress(silent = false) {
    const data = this.getConstellationData();
    const prevLinks = this.constellationLinks;
    this.constellationLinks = data.activeOuterCount;
    if (data.complete && !this.constellationCompleted) {
      this.constellationCompleted = true;
      if (!silent) {
        for (const st of this.settlements) {
          st.lightStored += 38;
          this.spawnLantern(st.x, st.y - 6, "#ffe59c", { isFestival: true, size: 1.35 });
        }
        this.addChronicle("五曜星图圆满！五座远古方尖碑化作「汐光五曜·苍穹全图」，星穹赐福洒满浮界！", true);
        this.pendingEvents.push({
          type: "constellation_complete",
          title: "✧ 苍穹圆满 · 汐光五曜星图",
          subtitle: "五座方尖碑全数觉醒，金线五芒星辉庇佑光帆与万灵"
        });
      }
    } else if (!silent && data.activeOuterCount > prevLinks) {
      this.addChronicle(`苍穹星轨新添金线（${data.activeOuterCount}/${data.totalOuter}），远古星座轮廓愈发清晰。`, true);
      this.pendingEvents.push({
        type: "constellation_link",
        title: `✦ 星轨连结 · ${data.activeOuterCount}/${data.totalOuter}`,
        subtitle: "两座觉醒方尖碑在高空牵起金色星线，守护星座渐次显现"
      });
    }
  }

  getAffinityLabel(score) {
    if (score >= 90) return "双星同辉";
    if (score >= 65) return "星盟挚交";
    if (score >= 30) return "通商友邦";
    return "初识邦交";
  }

  ensureDiplomacyRecord(a, b) {
    if (!a || !b || a.id === b.id) return null;
    const key = this.getRouteKey(a.id, b.id);
    let rec = this.diplomacy.get(key);
    if (!rec) {
      rec = {
        key,
        aId: Math.min(a.id, b.id),
        bId: Math.max(a.id, b.id),
        affinity: 24,
        tier: "初识邦交",
        trades: 0,
        sharedFestivals: 0
      };
      this.diplomacy.set(key, rec);
    }
    return rec;
  }

  recordTradeDiplomacy(origin, dest, isSpecial = false) {
    const rec = this.ensureDiplomacyRecord(origin, dest);
    if (!rec) return;
    const prevTier = rec.tier;
    rec.trades += 1;
    rec.affinity = Math.min(100, rec.affinity + (isSpecial ? 10 : 6));
    rec.tier = this.getAffinityLabel(rec.affinity);
    if (rec.tier !== prevTier) {
      this.addChronicle(`邦交升阶：「${origin.name}」与「${dest.name}」结为【${rec.tier}】（好感 ${rec.affinity}）。`, true);
      this.pendingEvents.push({
        type: "diplomacy_up",
        title: `⚑ 邦交升阶 · ${rec.tier}`,
        subtitle: `「${origin.baseName}」与「${dest.baseName}」因跨海往来情谊愈深`
      });
    }
  }

  getSettlementDiplomacy(st) {
    if (!st) return [];
    const list = [];
    for (const rec of this.diplomacy.values()) {
      if (rec.aId === st.id || rec.bId === st.id) {
        const otherId = rec.aId === st.id ? rec.bId : rec.aId;
        const other = this.settlements.find((s) => s.id === otherId);
        if (other) {
          list.push({
            partner: other,
            affinity: rec.affinity,
            tier: rec.tier,
            trades: rec.trades,
            sharedFestivals: rec.sharedFestivals
          });
        }
      }
    }
    return list.sort((a, b) => b.affinity - a.affinity);
  }

  triggerLanternFestival(manual = false) {
    const theme = FESTIVAL_THEMES[this.festivalCount % FESTIVAL_THEMES.length];
    this.festivalCount += 1;
    this.festival = {
      timer: 0,
      duration: 22,
      spawnAccum: 0.25,
      theme
    };
    this.festivalCooldown = this.constellationCompleted ? 92 : 128;

    // 聚落同步放飞庆典灯笼与祈愿脉冲
    for (const st of this.settlements) {
      st.festivalCount = (st.festivalCount || 0) + 1;
      const baseColor = st.emblemColor || theme.primary;
      this.pulses.push({ x: st.x, y: st.y, radius: 10, maxRadius: 120, alpha: 0.72, color: theme.rgb });
      for (let i = 0; i < 4; i++) {
        this.spawnLantern(
          st.x + this.rng.range(-22, 22),
          st.y + this.rng.range(-8, 10),
          i % 2 === 0 ? baseColor : theme.primary,
          { isFestival: true, secondaryColor: theme.secondary, size: this.rng.range(1.1, 1.45) }
        );
      }
    }

    // 航道沿线也升起浮光灯河，并增进通航城邦邦交
    for (const route of this.tradeRoutes) {
      const a = this.settlements.find((s) => s.id === route.fromId);
      const b = this.settlements.find((s) => s.id === route.toId);
      if (!a || !b) continue;
      const ctrl = this.getRouteControlPoint(a.x, a.y, b.x, b.y, route.curveRatio);
      for (let i = 1; i <= 3; i++) {
        const pt = this.sampleQuadratic(a, ctrl, b, i / 4);
        this.spawnLantern(pt.x, pt.y, i % 2 === 0 ? theme.secondary : theme.primary, { isFestival: true, secondaryColor: theme.primary, driftX: this.rng.range(-10, 10) });
      }
      const rec = this.ensureDiplomacyRecord(a, b);
      if (rec) {
        const prevTier = rec.tier;
        rec.sharedFestivals += 1;
        rec.affinity = Math.min(100, rec.affinity + 12);
        rec.tier = this.getAffinityLabel(rec.affinity);
        if (rec.tier !== prevTier) {
          this.pendingEvents.push({
            type: "diplomacy_up",
            title: `⚑ 邦交升阶 · ${rec.tier}`,
            subtitle: `「${a.baseName}」与「${b.baseName}」于${theme.name}缔结深厚盟约`
          });
        }
      }
    }

    // 飞艇挂灯巡航
    for (const sh of this.skyships) {
      sh.festiveTimer = 22;
      sh.whisper = `「${theme.name}」启幕！船舷挂满彩灯，正驶向灯火通明的彼岸港。`;
    }

    // 沉睡方尖碑受到万灯祈愿微微共鸣
    for (const ob of this.obelisks) {
      if (!ob.awake) {
        const nearCity = this.settlements.some((st) => Math.hypot(st.x - ob.x, st.y - ob.y) < 300);
        if (nearCity) {
          ob.resonance = Math.min(100, ob.resonance + 10);
          ob.state = "灯愿共鸣中";
          if (ob.resonance >= 100) this.awakenObelisk(ob, `${theme.name}万灯祈愿`);
        }
      }
    }

    this.addChronicle(`${manual ? "造物主启幕" : "群城共举"}「${theme.name}」：万灯渡海，各派微民踏歌巡游，城邦邦交愈加亲厚！`, true);
    this.pendingEvents.push({
      type: "festival_start",
      title: `🏮 跨岛庆典 · ${theme.name}`,
      subtitle: "各城邦放飞万灯并举行巡游，通航邦交好感与飞艇收益同步提升"
    });
  }

  updateFestival(dt, daylight) {
    if (this.festival) {
      this.festival.timer += dt;
      this.festival.spawnAccum += dt;
      if (this.festival.spawnAccum >= 0.48) {
        this.festival.spawnAccum = 0;
        const theme = this.festival.theme;
        const st = this.rng.pick(this.settlements);
        if (st) {
          this.spawnLantern(
            st.x + this.rng.range(-26, 26),
            st.y + this.rng.range(-6, 8),
            this.rng.next() < 0.55 ? theme.primary : (st.emblemColor || theme.secondary),
            { isFestival: true, secondaryColor: theme.secondary }
          );
        }
        if (this.tradeRoutes.length > 0 && this.rng.next() < 0.65) {
          const route = this.rng.pick(this.tradeRoutes);
          const a = this.settlements.find((s) => s.id === route.fromId);
          const b = this.settlements.find((s) => s.id === route.toId);
          if (a && b) {
            const ctrl = this.getRouteControlPoint(a.x, a.y, b.x, b.y, route.curveRatio);
            const pt = this.sampleQuadratic(a, ctrl, b, this.rng.range(0.18, 0.82));
            this.spawnLantern(pt.x, pt.y, this.rng.next() < 0.5 ? theme.primary : theme.secondary, { isFestival: true, secondaryColor: theme.primary });
          }
        }
      }
      if (this.festival.timer >= this.festival.duration) {
        const doneName = this.festival.theme.name;
        this.festival = null;
        this.addChronicle(`「${doneName}」余晖渐散，满天灯火汇入苍穹星河。`);
      }
    } else if (this.settlements.length >= 2) {
      this.festivalCooldown -= dt;
      const goodTime = daylight < 0.36 || this.eclipseFactor > 0.3 || this.festivalCooldown <= -18;
      if (this.festivalCooldown <= 0 && goodTime) {
        this.triggerLanternFestival(false);
      }
    }

    const target = this.festival ? 1 : 0;
    this.festivalFactor += (target - this.festivalFactor) * Math.min(1, dt * 1.5);
  }

  updateLanterns(dt, daylight) {
    if (this.settlements.length === 0 || this.festival) return;
    const isNightOrEclipse = daylight < 0.28 || this.eclipseFactor > 0.35;
    if (!isNightOrEclipse) return;
    this.lanternTimer -= dt;
    if (this.lanternTimer <= 0) {
      this.lanternTimer = this.eclipseFactor > 0.35 ? 1.4 : 2.8;
      const st = this.rng.pick(this.settlements);
      if (st) this.spawnLantern(st.x + this.rng.range(-14, 14), st.y - 6, st.emblemColor || "#ffcf7c");
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : (this.season === 1 ? 1.2 : (this.season === 2 ? 0.6 : 0.8));
    const starBuff = this.constellationCompleted ? 1.12 : 1;
    const eclipseBloom = this.eclipseFactor > 0.25 ? 12 * this.eclipseFactor : 0;
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i]; f.age += dt;
      let rainBoost = 0;
      for (const z of this.rainZones) {
        if (Math.hypot(f.x - z.x, f.y - z.y) < z.radius) { rainBoost = 16; break; }
      }
      let factionBoost = 0;
      for (const st of this.settlements) {
        if (st.faction && st.faction.id === "cultivator" && Math.hypot(f.x - st.x, f.y - st.y) < 220) {
          factionBoost = 5.5;
          break;
        }
      }
      f.energy = Math.min(f.maxEnergy, f.energy + (2.4 + daylight * 4.5 + rainBoost + factionBoost + eclipseBloom) * dt * seasonBuff * starBuff);
      if (f.energy > 86 && this.flora.length < 220 && Math.random() < dt * 0.05) {
        const a = Math.random() * Math.PI * 2, r = this.rng.range(14, 34);
        if (this.spawnFlora(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r)) f.energy -= 32;
      }
      if (f.energy <= 0) this.flora.splice(i, 1);
    }
  }

  updateWisps(dt) {
    for (let i = this.wisps.length - 1; i >= 0; i--) {
      const w = this.wisps[i]; w.age += dt; w.energy -= 2.0 * dt;
      let ax = Math.cos(this.elapsed * 0.7 + w.phase) * 10, ay = Math.sin(this.elapsed * 0.8 + w.phase) * 10;
      w.state = "随潮漂游";
      let nearestFlora = null, floraDist = 175;
      for (const f of this.flora) { const d = Math.hypot(f.x - w.x, f.y - w.y); if (d < floraDist) { floraDist = d; nearestFlora = f; } }
      if (nearestFlora) {
        const d = Math.max(1, floraDist); ax += ((nearestFlora.x - w.x) / d) * 58; ay += ((nearestFlora.y - w.y) / d) * 58; w.state = "采撷光孢";
        if (d < 14) { const bite = Math.min(nearestFlora.energy, 38 * dt); nearestFlora.energy -= bite; w.energy = Math.min(w.maxEnergy, w.energy + bite * 1.35); }
      }
      if (w.x < 40) ax += 45; else if (w.x > this.width - 40) ax -= 45;
      if (w.y < 40) ay += 45; else if (w.y > this.height - 40) ay -= 45;
      w.vx = (w.vx + ax * dt) * 0.98; w.vy = (w.vy + ay * dt) * 0.98;
      w.x = Math.max(10, Math.min(this.width - 10, w.x + w.vx * dt));
      w.y = Math.max(10, Math.min(this.height - 10, w.y + w.vy * dt));
      w.trail.push({ x: w.x, y: w.y }); if (w.trail.length > 8) w.trail.shift();
      if (w.energy > 134 && this.wisps.length < 72) { w.energy -= 56; this.spawnWisp(w.x, w.y); }
      if (w.energy <= 0 || w.age > 260) {
        if (this.selectedEntity === w) this.selectedEntity = null;
        this.wisps.splice(i, 1);
      }
    }
  }

  updateShardwings(dt) {
    for (let i = this.shardwings.length - 1; i >= 0; i--) {
      const s = this.shardwings[i]; s.age += dt; s.energy -= 3.1 * dt;
      s.state = "高空巡弋";
      let ax = Math.cos(this.elapsed * 0.55 + s.phase) * 28, ay = Math.sin(this.elapsed * 0.65 + s.phase) * 28;
      if (s.energy < 145) {
        let prey = null, preyDist = 230;
        for (const w of this.wisps) { const d = Math.hypot(w.x - s.x, w.y - s.y); if (d < preyDist) { preyDist = d; prey = w; } }
        if (prey) {
          const d = Math.max(1, preyDist); ax += ((prey.x - s.x) / d) * 125; ay += ((prey.y - s.y) / d) * 125; s.state = "俯冲狩猎";
          if (d < 13) {
            if (this.selectedEntity === prey) this.selectedEntity = null;
            this.wisps.splice(this.wisps.indexOf(prey), 1);
            s.energy = Math.min(s.maxEnergy, s.energy + 62);
          }
        }
      }
      if (s.x < 45) ax += 60; else if (s.x > this.width - 45) ax -= 60;
      if (s.y < 45) ay += 60; else if (s.y > this.height - 45) ay -= 60;
      s.vx = (s.vx + ax * dt) * 0.985; s.vy = (s.vy + ay * dt) * 0.985;
      s.x = Math.max(12, Math.min(this.width - 12, s.x + s.vx * dt));
      s.y = Math.max(12, Math.min(this.height - 12, s.y + s.vy * dt));
      if (s.energy <= 0 || s.age > 320) {
        if (this.selectedEntity === s) this.selectedEntity = null;
        this.shardwings.splice(i, 1);
      }
    }
  }

  updateSettlementsAndKin(dt, daylight) {
    for (const st of this.settlements) {
      st.age += dt; st.pulse += dt * 2.2; st.lightStored += dt * (0.65 + (1 - daylight) * 0.5);
      if (st.tier >= 2 && (daylight < 0.35 || this.eclipseFactor > 0.3)) {
        const allies = this.getSettlementDiplomacy(st).filter((d) => d.affinity >= 65).length;
        if (allies > 0) st.lightStored += allies * 0.28 * dt;
      }
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++; st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        this.pulses.push({ x: st.x, y: st.y, radius: 10, maxRadius: 150, alpha: 0.9, color: st.emblemRgb || "255, 206, 118" });
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
        this.ensureTradeNetwork(false);
      }
    }
    const festivalActive = this.festivalFactor > 0.25;
    for (let idx = 0; idx < this.kin.length; idx++) {
      const k = this.kin[idx];
      k.age += dt; const home = this.settlements.find(s => s.id === k.homeId) || this.settlements[0]; if (!home) continue;
      let tx = home.x, ty = home.y;
      const gatherMul = home.faction && home.faction.id === "cultivator" ? 1.22 : 1;
      const isPilgrim = idx % 3 === 0;
      let targetObelisk = null;
      if (isPilgrim && k.carrying < 6 && this.obelisks.length > 0) {
        let bestObDist = 260;
        for (const ob of this.obelisks) {
          const d = Math.hypot(ob.x - k.x, ob.y - k.y);
          const priority = ob.awake ? d + 90 : d;
          if (priority < bestObDist) { bestObDist = priority; targetObelisk = ob; }
        }
      }
      if (festivalActive && idx % 2 === 0 && k.carrying < 14) {
        const orbitR = 23 + (idx % 3) * 8;
        const ang = this.elapsed * (0.9 + (idx % 2) * 0.25) + k.phase + idx * 0.85;
        tx = home.x + Math.cos(ang) * orbitR;
        ty = home.y + Math.sin(ang) * orbitR;
        k.state = "灯节巡游";
      } else if (this.season === 3 && k.carrying < 6 && !targetObelisk) {
        k.state = "晶塔祈祷";
      } else if (k.carrying >= 18) {
        k.state = "归还光晶"; const d = Math.hypot(home.x - k.x, home.y - k.y); if (d < 16) { home.lightStored += k.carrying; k.carrying = 0; k.energy = Math.min(k.maxEnergy, k.energy + 18); }
      } else if (targetObelisk && (!targetObelisk.awake || this.season === 3)) {
        tx = targetObelisk.x; ty = targetObelisk.y;
        const d = Math.hypot(tx - k.x, ty - k.y);
        k.state = targetObelisk.awake ? "碑前祝祷" : "遗迹朝圣";
        if (d < 28 && !targetObelisk.awake) {
          targetObelisk.resonance = Math.min(100, targetObelisk.resonance + 2.4 * dt);
          targetObelisk.state = "微民唤醒中";
          if (targetObelisk.resonance >= 100) this.awakenObelisk(targetObelisk, `微民「${k.name}」的朝圣祈愿`);
        }
      } else {
        let bestCrystal = null, bestCrystalDist = 195;
        for (const sc of this.starCrystals) {
          const d = Math.hypot(sc.x - k.x, sc.y - k.y);
          if (d < bestCrystalDist) { bestCrystalDist = d; bestCrystal = sc; }
        }
        if (bestCrystal) {
          tx = bestCrystal.x; ty = bestCrystal.y; k.state = "采掘星陨";
          if (bestCrystalDist < 15) {
            const take = Math.min(20 * dt, bestCrystal.energy);
            if (take > 0) { bestCrystal.energy -= take; k.carrying += take * 1.8 * gatherMul; }
          }
        } else {
          let bestFlora = null, bestDist = 145;
          for (const f of this.flora) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < bestDist) { bestDist = d; bestFlora = f; } }
          if (bestFlora) { tx = bestFlora.x; ty = bestFlora.y; k.state = "采集光晶"; if (bestDist < 13) { const take = Math.min(16 * dt, bestFlora.energy - 8); if (take > 0) { bestFlora.energy -= take; k.carrying += take * gatherMul; } } }
          else { k.state = "巡守聚落"; }
        }
      }
      const dx = tx - k.x, dy = ty - k.y, dist = Math.hypot(dx, dy);
      if (dist > 2) { k.x += (dx / dist) * (k.state === "灯节巡游" ? 30 : 24) * dt; k.y += (dy / dist) * (k.state === "灯节巡游" ? 30 : 24) * dt; }
    }
  }

  // 计算航线二次贝塞尔控制点（保证渲染航线与飞艇航迹完全重合）
  getRouteControlPoint(ax, ay, bx, by, curveRatio = 0.2) {
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.max(1, Math.hypot(dx, dy));
    const offset = Math.min(110, Math.max(26, len * Math.abs(curveRatio))) * (curveRatio >= 0 ? 1 : -1);
    return { x: mx - (dy / len) * offset, y: my + (dx / len) * offset };
  }

  sampleQuadratic(p0, p1, p2, t) {
    const mt = 1 - t;
    return {
      x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
      dx: 2 * mt * (p1.x - p0.x) + 2 * t * (p2.x - p1.x),
      dy: 2 * mt * (p1.y - p0.y) + 2 * t * (p2.y - p1.y)
    };
  }

  getRouteKey(aId, bId) {
    return aId < bId ? `${aId}-${bId}` : `${bId}-${aId}`;
  }

  ensureTradeNetwork(silent = false) {
    const tier2Cities = this.settlements.filter((s) => s.tier >= 2);
    if (tier2Cities.length < 2) return;

    const existingKeys = new Set(this.tradeRoutes.map((r) => r.key));
    for (let i = 0; i < tier2Cities.length; i++) {
      for (let j = i + 1; j < tier2Cities.length; j++) {
        const a = tier2Cities[i];
        const b = tier2Cities[j];
        const key = this.getRouteKey(a.id, b.id);
        this.ensureDiplomacyRecord(a, b);
        if (!existingKeys.has(key)) {
          const curveRatio = (this.tradeRoutes.length % 2 === 0 ? 1 : -1) * (0.17 + (this.tradeRoutes.length % 3) * 0.04);
          const route = { id: this.entityIdCounter++, key, fromId: a.id, toId: b.id, curveRatio, trips: 0 };
          this.tradeRoutes.push(route);
          existingKeys.add(key);
          this.spawnSkyship(route, "merchant", silent ? 0.32 : 0.02);
          if (!silent) {
            this.addChronicle(`跨岛航线开辟：「${a.name}」⇄「${b.name}」升起金色光帆！`, true);
            this.pendingEvents.push({
              type: "route_opened",
              title: `⛵ 新航线开辟 · ${a.baseName} ⇄ ${b.baseName}`,
              subtitle: "微型光帆飞艇已启航，运送光晶并连接浮空城邦"
            });
          }
        }
      }
    }

    // 若航线任一端达到 3 阶晶塔城，自动增派一艘旗舰型星帆飞艇
    for (const route of this.tradeRoutes) {
      if (this.skyships.length >= 10) break;
      const a = this.settlements.find((s) => s.id === route.fromId);
      const b = this.settlements.find((s) => s.id === route.toId);
      if (!a || !b) continue;
      const onRoute = this.skyships.filter((sh) => sh.routeId === route.id && sh.kind !== "colonizer");
      if ((a.tier >= 3 || b.tier >= 3) && onRoute.length < 2) {
        const flag = this.spawnSkyship(route, "flagship", 0.52);
        if (flag && !silent) {
          this.addChronicle(`晶塔城邦「${a.tier >= 3 ? a.name : b.name}」增派星帆旗舰「${flag.name}」加入航线！`, true);
          this.pendingEvents.push({
            type: "ship_launch",
            title: `⛵ 星帆旗舰启航 · ${flag.name}`,
            subtitle: `往返于「${a.name}」与「${b.name}」之间`
          });
        }
      }
    }
  }

  pickNextShipName() {
    const used = new Set(this.skyships.map((s) => s.name));
    for (let i = 0; i < SKYSHIP_NAMES.length; i++) {
      const candidate = SKYSHIP_NAMES[(this.skyshipNameIndex + i) % SKYSHIP_NAMES.length];
      if (!used.has(candidate)) {
        this.skyshipNameIndex = (this.skyshipNameIndex + i + 1) % SKYSHIP_NAMES.length;
        return candidate;
      }
    }
    this.skyshipNameIndex++;
    return `${this.generateName()}帆`;
  }

  spawnSkyship(route, kind = "merchant", startProgress = 0.02) {
    if (this.skyships.length >= 10) return null;
    const a = this.settlements.find((s) => s.id === route.fromId);
    const b = this.settlements.find((s) => s.id === route.toId);
    if (!a || !b) return null;
    const dir = startProgress > 0.5 ? -1 : 1;
    const ctrl = this.getRouteControlPoint(a.x, a.y, b.x, b.y, route.curveRatio);
    const pt = this.sampleQuadratic(a, ctrl, b, startProgress);
    const cargo = this.rng.pick(TRADE_GOODS);
    const originCity = dir === 1 ? a : b;
    const voyagerBonus = originCity.faction && originCity.faction.id === "voyager" ? 1.2 : 1;
    const ship = {
      id: this.entityIdCounter++,
      type: "skyship",
      kind,
      name: this.pickNextShipName(),
      routeId: route.id,
      fromId: originCity.id,
      toId: dir === 1 ? b.id : a.id,
      direction: dir,
      t: startProgress,
      speed: kind === "flagship" ? 0.072 : 0.058,
      x: pt.x,
      y: pt.y,
      angle: Math.atan2(pt.dy * dir, pt.dx * dir),
      dockTimer: 0,
      boostTimer: 0,
      festiveTimer: 0,
      festive: this.festivalFactor > 0.25,
      starBonus: false,
      cargoName: cargo.name,
      cargoValue: Math.round((kind === "flagship" ? cargo.value * 1.45 : cargo.value) * voyagerBonus),
      trips: 0,
      color: originCity.emblemColor || "#ffcf7c",
      rgb: originCity.emblemRgb || "255, 207, 124",
      phase: this.rng.range(0, Math.PI * 2),
      trail: [],
      state: "跨海巡航",
      whisper: this.rng.pick(WHISPERS.skyship)
    };
    this.skyships.push(ship);
    return ship;
  }

  findColonizeTarget() {
    const minDist = Math.min(this.width, this.height) * 0.25;
    const marginX = Math.max(70, this.width * 0.1);
    const marginY = Math.max(90, this.height * 0.16);
    const pool = this.landPoints.filter((p) => {
      if (p.e < 0.46 || p.e > 0.68) return false;
      if (p.x < marginX || p.x > this.width - marginX || p.y < marginY || p.y > this.height - marginY) return false;
      if (this.settlements.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < minDist)) return false;
      if (this.skyships.some((sh) => sh.kind === "colonizer" && Math.hypot(sh.targetX - p.x, sh.targetY - p.y) < minDist * 0.6)) return false;
      return true;
    });
    return pool.length > 0 ? this.rng.pick(pool) : null;
  }

  launchColonizer(origin, silent = false) {
    if (!origin || this.settlements.length >= 5 || this.skyships.length >= 10) return null;
    if (this.skyships.some((sh) => sh.kind === "colonizer")) return null;
    const target = this.findColonizeTarget();
    if (!target) return null;
    const curveRatio = this.rng.next() < 0.5 ? 0.22 : -0.22;
    const ship = {
      id: this.entityIdCounter++,
      type: "skyship",
      kind: "colonizer",
      name: this.pickNextShipName(),
      routeId: null,
      fromId: origin.id,
      toId: null,
      targetX: target.x,
      targetY: target.y,
      curveRatio,
      direction: 1,
      t: 0,
      speed: 0.052,
      x: origin.x,
      y: origin.y,
      angle: Math.atan2(target.y - origin.y, target.x - origin.x),
      dockTimer: 0,
      boostTimer: 0,
      starBonus: false,
      cargoName: "建城火种",
      cargoValue: 30,
      trips: 0,
      color: "#5ee6a8",
      rgb: "94, 230, 168",
      phase: this.rng.range(0, Math.PI * 2),
      trail: [],
      state: "拓荒远航",
      whisper: "我们载着炉火飞向未曾命名的浮屿，即将点亮新的灯塔。"
    };
    this.skyships.push(ship);
    this.pulses.push({ x: origin.x, y: origin.y, radius: 10, maxRadius: 120, alpha: 0.85, color: "94, 230, 168" });
    if (!silent) {
      this.addChronicle(`「${origin.name}」派出拓荒星帆「${ship.name}」，驶向未知浮屿！`, true);
      this.pendingEvents.push({
        type: "ship_launch",
        title: `⛵ 拓荒远航 · ${ship.name}`,
        subtitle: `从「${origin.name}」出发，前往新浮屿建立聚落`
      });
    }
    return ship;
  }

  dispatchSkyship() {
    this.ensureTradeNetwork(false);
    let actionDone = false;

    // 1. 优先尝试开辟拓荒星帆（若尚未满 5 座聚落且没有拓荒船在飞）
    if (this.settlements.length < 5 && !this.skyships.some((sh) => sh.kind === "colonizer") && (this.skyships.length >= 2 || this.tradeRoutes.length === 0)) {
      const richest = [...this.settlements].sort((a, b) => b.tier - a.tier || b.lightStored - a.lightStored)[0];
      const col = this.launchColonizer(richest, false);
      if (col) actionDone = true;
    }

    // 2. 否则尝试为现有航线增派一艘光帆飞艇
    if (!actionDone && this.tradeRoutes.length > 0 && this.skyships.length < 8) {
      const route = [...this.tradeRoutes].sort((r1, r2) => {
        const c1 = this.skyships.filter((s) => s.routeId === r1.id).length;
        const c2 = this.skyships.filter((s) => s.routeId === r2.id).length;
        return c1 - c2;
      })[0];
      const sh = this.spawnSkyship(route, this.skyships.length % 2 === 1 ? "flagship" : "merchant", 0.03);
      if (sh) {
        const a = this.settlements.find((s) => s.id === sh.fromId);
        const b = this.settlements.find((s) => s.id === sh.toId);
        if (a) this.pulses.push({ x: a.x, y: a.y, radius: 10, maxRadius: 110, alpha: 0.85, color: sh.rgb });
        this.addChronicle(`造物主降下顺风，「${sh.name}」自「${a ? a.name : "浮港"}」启航！`, true);
        this.pendingEvents.push({
          type: "ship_launch",
          title: `⛵ 光帆启航 · ${sh.name}`,
          subtitle: a && b ? `航线：「${a.name}」→「${b.name}」· 载货【${sh.cargoName}】` : "新商艇已升空"
        });
        actionDone = true;
      }
    }

    // 3. 无论是否新增船只，均为所有航行飞艇施加顺风灵潮加速
    for (const sh of this.skyships) {
      sh.boostTimer = 6.5;
      if (sh.dockTimer <= 0 && sh.kind !== "colonizer") sh.state = "顺风疾驰";
      this.pulses.push({ x: sh.x, y: sh.y, radius: 6, maxRadius: 72, alpha: 0.65, color: sh.rgb || "255, 207, 124" });
    }
    if (!actionDone) {
      this.addChronicle("顺风灵潮席卷云海，所有光帆飞艇同时加速航行！");
      this.pendingEvents.push({
        type: "ship_boost",
        title: "⛵ 顺风灵潮 · 全航线加速",
        subtitle: `当前 ${this.skyships.length} 艘光帆飞艇正穿梭于 ${this.tradeRoutes.length} 条跨岛航线`
      });
    }
  }

  updateSkyships(dt, daylight) {
    // 有机拓荒冷却（存在 2 阶以上繁荣聚落且少于 5 座聚落时自动拓荒）
    if (this.settlements.length < 5 && !this.skyships.some((sh) => sh.kind === "colonizer")) {
      const pioneer = this.settlements.find((s) => s.tier >= 3 || (s.tier >= 2 && s.lightStored >= 150));
      if (pioneer) {
        this.colonizeCooldown -= dt;
        if (this.colonizeCooldown <= 0) {
          this.colonizeCooldown = 68;
          this.launchColonizer(pioneer, false);
        }
      }
    }

    const isNightOrEclipse = daylight < 0.3 || this.eclipseFactor > 0.35;

    for (let i = this.skyships.length - 1; i >= 0; i--) {
      const sh = this.skyships[i];
      if (sh.boostTimer > 0) sh.boostTimer = Math.max(0, sh.boostTimer - dt);

      if (sh.kind === "colonizer") {
        const origin = this.settlements.find((s) => s.id === sh.fromId) || this.settlements[0];
        if (!origin) {
          this.skyships.splice(i, 1);
          continue;
        }
        const speedMul = sh.boostTimer > 0 ? 1.85 : 1;
        sh.t = Math.min(1, sh.t + sh.speed * speedMul * dt);
        const ctrl = this.getRouteControlPoint(origin.x, origin.y, sh.targetX, sh.targetY, sh.curveRatio);
        const pt = this.sampleQuadratic(origin, ctrl, { x: sh.targetX, y: sh.targetY }, sh.t);
        sh.x = pt.x; sh.y = pt.y;
        sh.angle = Math.atan2(pt.dy, pt.dx);
        sh.trail.push({ x: sh.x, y: sh.y });
        if (sh.trail.length > (sh.boostTimer > 0 ? 22 : 14)) sh.trail.shift();

        if (sh.t >= 1) {
          const created = this.foundSettlement(sh.targetX, sh.targetY, 1, 36);
          if (created) {
            this.pulses.push({ x: created.x, y: created.y, radius: 10, maxRadius: 185, alpha: 0.95, color: created.emblemRgb });
            for (let l = 0; l < 4; l++) {
              this.spawnLantern(created.x + this.rng.range(-16, 16), created.y, created.emblemColor);
            }
            this.pendingEvents.push({
              type: "settlement_founded",
              title: `✦ 新聚落建立 · ${created.name}`,
              subtitle: `拓荒星帆「${sh.name}」在${this.sampleBiome(created.x, created.y)}点亮了炉火`
            });
            if (this.selectedEntity === sh) this.selectedEntity = created;
          } else if (this.selectedEntity === sh) {
            this.selectedEntity = null;
          }
          this.skyships.splice(i, 1);
        }
        continue;
      }

      const route = this.tradeRoutes.find((r) => r.id === sh.routeId);
      const a = route ? this.settlements.find((s) => s.id === route.fromId) : null;
      const b = route ? this.settlements.find((s) => s.id === route.toId) : null;
      if (!route || !a || !b) {
        if (this.selectedEntity === sh) this.selectedEntity = null;
        this.skyships.splice(i, 1);
        continue;
      }

      if (sh.festiveTimer > 0) sh.festiveTimer = Math.max(0, sh.festiveTimer - dt);
      sh.festive = sh.festiveTimer > 0 || this.festivalFactor > 0.25;

      // 泊港休整与卸货
      if (sh.dockTimer > 0) {
        sh.dockTimer -= dt;
        sh.state = "泊港卸货";
        if (sh.dockTimer <= 0) {
          sh.direction = -sh.direction;
          sh.fromId = sh.direction === 1 ? a.id : b.id;
          sh.toId = sh.direction === 1 ? b.id : a.id;
          const originCity = sh.direction === 1 ? a : b;
          const nextCargo = this.rng.pick(TRADE_GOODS);
          const voyagerBonus = originCity.faction && originCity.faction.id === "voyager" ? 1.2 : 1;
          sh.cargoName = nextCargo.name;
          sh.cargoValue = Math.round((sh.kind === "flagship" ? nextCargo.value * 1.45 : nextCargo.value) * voyagerBonus);
          sh.starBonus = false;
          sh.state = sh.festive ? "挂灯巡航" : "跨海巡航";
          sh.whisper = this.rng.pick(WHISPERS.skyship);
        }
        continue;
      }

      // 天象、遗迹、派系与灵雨交互
      let speedMul = 1;
      const departure = sh.direction === 1 ? a : b;
      if (departure.faction && departure.faction.id === "voyager") speedMul *= 1.18;
      if (this.constellationCompleted) speedMul *= 1.1;
      if (sh.boostTimer > 0) speedMul *= 1.85;
      if (this.eclipseFactor > 0.35) speedMul *= 1.18;
      if (sh.festive) speedMul *= 1.08;
      const inRain = this.rainZones.some((z) => Math.hypot(sh.x - z.x, sh.y - z.y) < z.radius);
      if (inRain) {
        speedMul *= 0.8;
        sh.state = "破雨稳航";
      } else if (sh.boostTimer > 0) {
        sh.state = "顺风疾驰";
      } else if (sh.festive) {
        sh.state = "挂灯巡航";
      } else if (this.eclipseFactor > 0.35) {
        sh.state = "极光夜航";
      } else {
        sh.state = "跨海巡航";
      }

      // 已觉醒遗迹赐福加成
      for (const ob of this.obelisks) {
        if (ob.awake && Math.hypot(sh.x - ob.x, sh.y - ob.y) < 170) {
          speedMul *= 1.18;
          break;
        }
      }

      // 途径星陨晶簇收集星屑加成（双倍贸易红利）
      if (!sh.starBonus) {
        for (const sc of this.starCrystals) {
          if (sc.energy > 12 && Math.hypot(sh.x - sc.x, sh.y - sc.y) < 68) {
            sc.energy -= 12;
            sh.starBonus = true;
            sh.cargoName = "星陨秘晶";
            sh.cargoValue = Math.round(sh.cargoValue * 1.8);
            sh.whisper = "我们在途中捞起了一缕坠星微辉，此次贸易价值翻倍！";
            this.pulses.push({ x: sh.x, y: sh.y, radius: 6, maxRadius: 56, alpha: 0.72, color: "255, 224, 140" });
            break;
          }
        }
      }

      sh.t += sh.direction * sh.speed * speedMul * dt;
      const clampedT = Math.max(0, Math.min(1, sh.t));
      const ctrl = this.getRouteControlPoint(a.x, a.y, b.x, b.y, route.curveRatio);
      const pt = this.sampleQuadratic(a, ctrl, b, clampedT);
      sh.x = pt.x; sh.y = pt.y;
      sh.angle = Math.atan2(pt.dy * sh.direction, pt.dx * sh.direction);

      sh.trail.push({ x: sh.x, y: sh.y });
      const maxTrail = sh.boostTimer > 0 ? 22 : (isNightOrEclipse || sh.festive ? 18 : 13);
      while (sh.trail.length > maxTrail) sh.trail.shift();

      if (sh.t >= 1 || sh.t <= 0) {
        sh.t = sh.t >= 1 ? 1 : 0;
        sh.dockTimer = 2.6;
        sh.trips += 1;
        route.trips += 1;
        const dest = sh.t === 1 ? b : a;
        const origin = sh.t === 1 ? a : b;
        const bonus = (sh.starBonus ? 6 : 0) + (sh.festive ? Math.round(sh.cargoValue * 0.15) : 0);
        const profit = sh.cargoValue + bonus;
        dest.lightStored += profit;
        origin.lightStored += Math.round(profit * 0.35);
        dest.tradeCount = (dest.tradeCount || 0) + 1;
        dest.tradeProfit = (dest.tradeProfit || 0) + profit;
        origin.tradeCount = (origin.tradeCount || 0) + 1;
        sh.color = dest.emblemColor || "#ffcf7c";
        sh.rgb = dest.emblemRgb || "255, 207, 124";
        this.pulses.push({ x: dest.x, y: dest.y, radius: 8, maxRadius: 68, alpha: 0.62, color: dest.emblemRgb || "255, 207, 124" });
        this.recordTradeDiplomacy(origin, dest, sh.starBonus || sh.festive);
        if (isNightOrEclipse || sh.festive) {
          this.spawnLantern(dest.x + this.rng.range(-10, 10), dest.y - 4, dest.emblemColor || "#ffcf7c", { isFestival: sh.festive });
        }
        if (sh.starBonus || sh.festive || sh.trips % 3 === 1) {
          this.addChronicle(`「${sh.name}」抵达${dest.name}，交付【${sh.cargoName}】获 +${profit} 光晶${sh.festive ? "（灯节彩礼）" : ""}。`);
        }
        this.pendingEvents.push({
          type: "skyship_trade",
          profit,
          destName: dest.name,
          shipName: sh.name
        });
      }
    }
  }
}

window.AetherisWorld = AetherisWorld;