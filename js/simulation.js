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

const AIRSHIP_NAMES = ["逐星", "明澜", "云梭", "琥珀翼", "青冥舟", "流光", "朔风", "霁帆", "沧浪", "星渡", "灵汐", "昭影"];
const AIRSHIP_TIER_LABELS = ["", "引航光帆", "商贸飞艇", "金冕旗舰"];
const TRADE_GOODS = [
  { key: "kelp", label: "浮光藻织", color: "#5ee6a8", rgb: "94, 230, 168", bonus: 1.0 },
  { key: "amber", label: "琥珀松脂", color: "#ffbe6b", rgb: "255, 190, 107", bonus: 1.15 },
  { key: "timber", label: "绯红木雕", color: "#ff88ae", rgb: "255, 136, 174", bonus: 1.25 },
  { key: "crystal", label: "曜峰晶器", color: "#7ce7ff", rgb: "124, 231, 255", bonus: 1.35 }
];
const GUILD_PROFILES = [
  { id: "voyager", label: "航行派", color: "#5ce1e6", rgb: "92, 225, 230" },
  { id: "stargazer", label: "观星派", color: "#b68cff", rgb: "182, 140, 255" },
  { id: "cultivator", label: "耕光派", color: "#ffbe6b", rgb: "255, 190, 107" }
];

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "远古方尖碑的低鸣，仿佛在指引我们追寻星辰。"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。", "浮空港的灯塔已点亮，等待下一艘光帆归航。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。"],
  obelisk: ["冰冷的碑身深处，沉睡着微弱的星辰回响……", "若以星潮脉动叩击，或许能听见旧纪元的吟唱。", "风蚀的符文等待着双星交汇或微民的脚步。"],
  starCrystal: ["从苍穹坠落的炽热碎片，仍在散发清越的星辉。", "微民将其采回城邦，可凝炼为双倍的光晶能量。"],
  airship: [
    "光帆兜满双星的潮风，将远岛的灯火缝成一线。",
    "船舷下是沉浮的云海，船舱里是跳动的星陨晶辉。",
    "若在航道上遇见沧溟鲸灵，舵手便会摇响三声铜铃。",
    "每抵达一座浮空港，我们都会放飞一盏守望灯笼。"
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
    this.meteors = []; this.meteorImpacts = [];
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.airships = []; this.tradeRoutes = []; this.windStreaks = [];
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
    this.tradeWindTimer = 0;
    this.tradeWindFactor = 0;
    this.totalVoyages = 0;
    this.totalTradeLight = 0;
    this.airshipSpawnTimer = 10;
    this.whaleSaluteCooldown = 0;
    this.colonyCooldown = 36;
    this.windStreakTimer = 0.6;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.generateObelisks();
    this.seedInitialLife();
    this.spawnWhale();
    this.rebuildTradeRoutes();
    this.seedInitialAirships();
    this.addChronicle("云帆通商纪元开启：浮空光帆航线贯通群岛，第一艘引航飞艇启程。", true);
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
    scalePos(this.meteorImpacts); scalePos(this.windStreaks);
    for (const sh of this.airships) {
      sh.x *= sx; sh.y *= sy;
      if (sh.colonyTarget) { sh.colonyTarget.x *= sx; sh.colonyTarget.y *= sy; }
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
      const first = this.rng.pick(candidates); this.foundSettlement(first.x, first.y);
      const far = candidates.filter((p) => Math.hypot(p.x - first.x, p.y - first.y) > Math.min(this.width, this.height) * 0.28);
      if (far.length > 0) { const second = this.rng.pick(far); this.foundSettlement(second.x, second.y); }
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

  sampleMoisture(x, y) {
    const gx = Math.max(0, Math.min(this.gridW - 1, Math.floor((x / this.width) * this.gridW)));
    const gy = Math.max(0, Math.min(this.gridH - 1, Math.floor((y / this.height) * this.gridH)));
    return this.moisture[gy * this.gridW + gx];
  }

  pickSettlementGood(x, y) {
    const e = this.sampleElevation(x, y);
    const m = this.sampleMoisture(x, y);
    if (e >= 0.64) return TRADE_GOODS[3];
    if (e >= 0.56) return TRADE_GOODS[2];
    if (m >= 0.54) return TRADE_GOODS[0];
    return TRADE_GOODS[1];
  }

  foundSettlement(x, y) {
    if (this.settlements.length >= 8) return null;
    const usedPrefixes = new Set(this.settlements.map((s) => s.baseName));
    const availablePrefixes = SETTLEMENT_PREFIX.filter((p) => !usedPrefixes.has(p));
    const prefix = this.rng.pick(availablePrefixes.length > 0 ? availablePrefixes : SETTLEMENT_PREFIX);
    const guild = GUILD_PROFILES[this.settlements.length % GUILD_PROFILES.length];
    const specialty = this.pickSettlementGood(x, y);
    const settlement = {
      id: this.entityIdCounter++,
      type: "settlement",
      baseName: prefix,
      name: `${prefix}${SETTLEMENT_SUFFIX[0]}`,
      x,
      y,
      tier: 1,
      lightStored: 25,
      age: 0,
      pulse: this.rng.range(0, Math.PI * 2),
      guild,
      specialty,
      tradeTrips: 0,
      dockAngle: this.rng.range(0, Math.PI * 2),
      whisper: this.rng.pick(WHISPERS.settlement)
    };
    this.settlements.push(settlement);
    for (let i = 0; i < 4; i++) this.spawnKin(x + this.rng.range(-18, 18), y + this.rng.range(-18, 18), settlement.id);
    if (this.settlements.length >= 2) this.rebuildTradeRoutes();
    this.addChronicle(`筑光微民（${guild.label}）在${this.sampleBiome(x, y)}点亮了「${settlement.name}」，特产【${specialty.label}】。`, true);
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
          runePhase: this.rng.range(0, Math.PI * 2),
          pulseCooldown: 2 + idx * 1.4,
          age: 0,
          state: initialResonance > 25 ? "微光共鸣" : "沉睡守望",
          whisper: this.rng.pick(WHISPERS.obelisk)
        });
      }
    }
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
      this.spawnLantern(ob.x + this.rng.range(-24, 24), ob.y + this.rng.range(-12, 12), ob.blessing.color);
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

  spawnLantern(x, y, color = "#ffcf7c") {
    if (this.lanterns.length >= 42) return null;
    const l = {
      x,
      y,
      speed: this.rng.range(12, 24),
      phase: this.rng.range(0, Math.PI * 2),
      life: this.rng.range(7, 13),
      maxLife: 13,
      color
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

  getSettlementById(id) {
    return this.settlements.find((s) => s.id === id) || null;
  }

  getRouteControl(a, b, laneSign = 1) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / dist;
    const ny = dx / dist;
    const offset = laneSign * Math.min(54, Math.max(20, dist * 0.16));
    return {
      cx: (a.x + b.x) * 0.5 + nx * offset,
      cy: (a.y + b.y) * 0.5 + ny * offset,
      dist
    };
  }

  evalRoutePoint(a, b, t, laneSign = 1) {
    const { cx, cy, dist } = this.getRouteControl(a, b, laneSign);
    const u = 1 - t;
    const x = u * u * a.x + 2 * u * t * cx + t * t * b.x;
    const y = u * u * a.y + 2 * u * t * cy + t * t * b.y;
    const tx = 2 * u * (cx - a.x) + 2 * t * (b.x - cx);
    const ty = 2 * u * (cy - a.y) + 2 * t * (b.y - cy);
    return { x, y, tx, ty, cx, cy, dist };
  }

  rebuildTradeRoutes() {
    this.tradeRoutes = [];
    const n = this.settlements.length;
    if (n < 2) return;
    const seen = new Set();
    const addEdge = (a, b) => {
      if (!a || !b || a.id === b.id) return;
      const key = a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
      if (seen.has(key)) return;
      seen.add(key);
      this.tradeRoutes.push({ aId: a.id, bId: b.id, phase: this.rng.range(0, Math.PI * 2) });
    };

    // Connect each settlement to its closest neighbor and build a spanning chain
    const connected = new Set([this.settlements[0].id]);
    while (connected.size < n) {
      let bestA = null, bestB = null, bestD = Infinity;
      for (const a of this.settlements) {
        if (!connected.has(a.id)) continue;
        for (const b of this.settlements) {
          if (connected.has(b.id)) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < bestD) { bestD = d; bestA = a; bestB = b; }
        }
      }
      if (!bestA || !bestB) break;
      addEdge(bestA, bestB);
      connected.add(bestB.id);
    }

    // Add scenic cross-links when 3+ settlements exist
    if (n >= 3) {
      for (let i = 0; i < n; i++) {
        const a = this.settlements[i];
        const sorted = this.settlements
          .filter((s) => s.id !== a.id)
          .sort((u, v) => Math.hypot(u.x - a.x, u.y - a.y) - Math.hypot(v.x - a.x, v.y - a.y));
        if (sorted[1]) addEdge(a, sorted[1]);
      }
    }
  }

  getMaxAirships() {
    if (this.settlements.length < 2) return 0;
    const totalTier = this.settlements.reduce((sum, s) => sum + (s.tier || 1), 0);
    return Math.min(8, Math.max(2, Math.floor(totalTier * 0.7) + 1));
  }

  seedInitialAirships() {
    if (this.settlements.length < 2) return;
    const a = this.settlements[0];
    const b = this.settlements[1];
    const pioneer = this.spawnAirship(a, b, { tier: 1, progress: 0.34, silent: true });
    if (pioneer) {
      // Pre-populate a short luminous wake so the ship looks alive immediately on load
      const laneSign = pioneer.originId < pioneer.destId ? 1 : -1;
      for (let i = 10; i >= 0; i--) {
        const pt = this.evalRoutePoint(a, b, Math.max(0.02, pioneer.progress - i * 0.018), laneSign);
        pioneer.trail.push({ x: pt.x, y: pt.y });
      }
    }
  }

  spawnAirship(origin, dest, opts = {}) {
    if (!origin) return null;
    if (!opts.isColonyShip && (!dest || origin.id === dest.id)) return null;
    const isColonyShip = Boolean(opts.isColonyShip);
    const baseTier = opts.tier || Math.min(3, Math.max(origin.tier || 1, dest ? (dest.tier || 1) : 1));
    const good = origin.specialty || TRADE_GOODS[0];
    const usedNames = new Set(this.airships.map((s) => s.name.replace(/(拓航号|星冕号|号)$/, "")));
    const availNames = AIRSHIP_NAMES.filter((n) => !usedNames.has(n));
    const nameBase = this.rng.pick(availNames.length > 0 ? availNames : AIRSHIP_NAMES);
    const suffix = isColonyShip ? "拓航号" : (baseTier === 3 ? "星冕号" : "号");
    const laneSign = isColonyShip ? 1 : (origin.id < dest.id ? 1 : -1);
    const startT = typeof opts.progress === "number" ? opts.progress : 0;
    const endPt = isColonyShip ? opts.colonyTarget : dest;
    const pt = this.evalRoutePoint(origin, endPt, startT, laneSign);
    const baseCargo = baseTier === 3 ? 36 : (baseTier === 2 ? 24 : 14);
    const ship = {
      id: this.entityIdCounter++,
      type: "airship",
      name: `${nameBase}${suffix}`,
      tier: baseTier,
      originId: origin.id,
      destId: dest ? dest.id : null,
      isColonyShip,
      colonyTarget: isColonyShip ? { x: opts.colonyTarget.x, y: opts.colonyTarget.y } : null,
      progress: startT,
      laneSign,
      x: pt.x,
      y: pt.y,
      vx: pt.tx,
      vy: pt.ty,
      heading: Math.atan2(pt.ty, pt.tx),
      good,
      guild: origin.guild || GUILD_PROFILES[0],
      cargo: Math.round(baseCargo * good.bonus),
      energy: 100,
      maxEnergy: 100,
      voyages: 0,
      blessed: false,
      surgeTimer: opts.surgeTimer || 0,
      phase: this.rng.range(0, Math.PI * 2),
      trail: [],
      state: isColonyShip ? "远海拓殖" : `航向${dest.name}`,
      whisper: this.rng.pick(WHISPERS.airship)
    };
    this.airships.push(ship);
    if (!opts.silent) {
      if (isColonyShip) {
        this.addChronicle(`拓殖光帆「${ship.name}」自「${origin.name}」启航，驶向未开发的浮空屿。`, true);
        this.pendingEvents.push({
          type: "airship_launch",
          title: `⛵ 拓殖启航 · ${ship.name}`,
          subtitle: `载满【${good.label}】与微民火种，前往远海筑立新城`
        });
      } else {
        this.addChronicle(`浮空商艇「${ship.name}」（${AIRSHIP_TIER_LABELS[baseTier]}）自「${origin.name}」启航，载送【${good.label}】。`);
      }
    }
    return ship;
  }

  triggerTradeWind() {
    this.tradeWindTimer = 14;
    this.tradeWindFactor = 1;
    for (let i = 0; i < 16; i++) {
      this.windStreaks.push({
        x: this.rng.range(-40, this.width * 0.9),
        y: this.rng.range(this.height * 0.1, this.height * 0.9),
        len: this.rng.range(48, 125),
        speed: this.rng.range(160, 310),
        alpha: this.rng.range(0.28, 0.65),
        life: this.rng.range(1.6, 3.2),
        maxLife: 3.2,
        hue: Math.random() < 0.55 ? 42 : 186
      });
    }
    let launched = false;
    if (this.settlements.length >= 2 && this.airships.length < this.getMaxAirships()) {
      const origin = this.rng.pick(this.settlements);
      const others = this.settlements.filter((s) => s.id !== origin.id);
      const dest = this.rng.pick(others);
      if (origin && dest) {
        const ship = this.spawnAirship(origin, dest, { surgeTimer: 12, silent: true });
        if (ship) {
          launched = true;
          this.addChronicle(`顺风商潮鼓荡帆影，「${ship.name}」自「${origin.name}」破浪启航，全线航速倍增！`, true);
        }
      }
    }
    for (const sh of this.airships) {
      sh.surgeTimer = Math.max(sh.surgeTimer, 14);
      sh.energy = sh.maxEnergy;
      this.pulses.push({ x: sh.x, y: sh.y, radius: 6, maxRadius: 72, alpha: 0.7, color: "255, 214, 122" });
    }
    if (!launched) {
      for (const st of this.settlements) {
        this.spawnLantern(st.x + this.rng.range(-16, 16), st.y - 6, "#ffcf7c");
      }
      this.addChronicle("金色顺风商潮掠过浮空群岛，所有光帆飞艇满帆疾驰！", true);
    }
    this.pendingEvents.push({
      type: "trade_wind",
      title: launched ? "⛵ 顺风商潮 · 新舰启航" : "⛵ 顺风商潮 · 满帆疾驰",
      subtitle: launched ? "金色潮风吹拂群岛，新商艇并入航线且全线航速大幅提升" : "金色潮风托举全部光帆飞艇，加速运送跨岛光晶"
    });
  }

  findColonySite() {
    if (this.landPoints.length === 0 || this.settlements.length >= 5) return null;
    const minDist = Math.min(this.width, this.height) * 0.24;
    const candidates = this.landPoints.filter((p) => {
      if (p.e < 0.48 || p.e > 0.67) return false;
      return this.settlements.every((st) => Math.hypot(st.x - p.x, st.y - p.y) > minDist);
    });
    if (candidates.length === 0) return null;
    return this.rng.pick(candidates);
  }

  triggerTidePulse(x, y) {
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1, color: "92, 225, 230" });
    for (const f of this.flora) { if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30); }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y); if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22); w.vx += ((w.x - x) / d) * 38; w.vy += ((w.y - y) / d) * 38;
      }
    }
    let boostedShips = 0;
    for (const sh of this.airships) {
      if (Math.hypot(sh.x - x, sh.y - y) < 240) {
        sh.surgeTimer = Math.max(sh.surgeTimer, 10);
        sh.blessed = true;
        boostedShips++;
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
    if (resonated > 0) {
      this.addChronicle(`星潮脉动叩响了${this.sampleBiome(x, y)}附近的远古方尖碑。`);
    } else if (boostedShips > 0) {
      this.addChronicle(`星潮脉动托起${boostedShips}艘浮空光帆，赐予顺风与星辉加护！`);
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
    scan(this.whales, 28); scan(this.airships, 18); scan(this.obelisks, 14); scan(this.settlements, 10);
    scan(this.starCrystals, 8); scan(this.kin); scan(this.shardwings); scan(this.wisps);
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
    for (let i = this.lanterns.length - 1; i >= 0; i--) { const l = this.lanterns[i]; l.y -= l.speed * dt; l.x += Math.sin(this.elapsed * 1.4 + l.phase) * 9 * dt; l.life -= dt; if (l.life <= 0) this.lanterns.splice(i, 1); }

    this.updatePhenomenon(dt);
    this.updateMeteors(dt);
    this.updateObelisks(dt);
    this.updateLanterns(dt, daylight);
    this.updateWindStreaks(dt);
    this.updateAirships(dt, daylight);
    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    if (this.historyTimer += dt, this.historyTimer >= 1.2) {
      this.historyTimer = 0; this.history.push({ flora: this.flora.length, wisps: this.wisps.length, shardwings: this.shardwings.length, kin: this.kin.length });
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
        for (const w of this.whales) {
          if (Math.hypot(w.x - ob.x, w.y - ob.y) < 180) {
            ob.resonance = Math.min(100, ob.resonance + 4.8 * dt);
            ob.state = "鲸歌共鸣中";
          }
        }
        if (ob.resonance >= 100) {
          this.awakenObelisk(ob, this.eclipseFactor > 0.3 ? "双星日食" : "生灵共鸣");
        }
      } else {
        ob.pulseCooldown -= dt;
        if (ob.pulseCooldown <= 0) {
          ob.pulseCooldown = 9.5;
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

  updateLanterns(dt, daylight) {
    if (this.settlements.length === 0) return;
    const isNightOrEclipse = daylight < 0.28 || this.eclipseFactor > 0.35;
    if (!isNightOrEclipse) return;
    this.lanternTimer -= dt;
    if (this.lanternTimer <= 0) {
      this.lanternTimer = this.eclipseFactor > 0.35 ? 1.4 : 2.8;
      const st = this.rng.pick(this.settlements);
      if (st) this.spawnLantern(st.x + this.rng.range(-14, 14), st.y - 6, "#ffcf7c");
    }
  }

  updateWindStreaks(dt) {
    if (this.tradeWindTimer > 0) {
      this.tradeWindTimer = Math.max(0, this.tradeWindTimer - dt);
    }
    const target = this.tradeWindTimer > 0 ? 1 : 0;
    this.tradeWindFactor += (target - this.tradeWindFactor) * Math.min(1, dt * 1.8);

    this.windStreakTimer -= dt;
    const interval = this.tradeWindFactor > 0.15 ? 0.12 : 1.65;
    if (this.windStreakTimer <= 0 && this.windStreaks.length < 36) {
      this.windStreakTimer = interval;
      this.windStreaks.push({
        x: -60,
        y: this.rng.range(this.height * 0.08, this.height * 0.92),
        len: this.tradeWindFactor > 0.15 ? this.rng.range(58, 130) : this.rng.range(36, 74),
        speed: this.tradeWindFactor > 0.15 ? this.rng.range(160, 290) : this.rng.range(58, 108),
        alpha: this.tradeWindFactor > 0.15 ? this.rng.range(0.24, 0.56) : this.rng.range(0.08, 0.16),
        life: this.tradeWindFactor > 0.15 ? this.rng.range(2.2, 4.0) : this.rng.range(4.0, 7.0),
        maxLife: 4.0,
        hue: this.season === 2 ? 202 : (this.tradeWindFactor > 0.15 ? 42 : 184)
      });
    }

    for (let i = this.windStreaks.length - 1; i >= 0; i--) {
      const ws = this.windStreaks[i];
      ws.x += ws.speed * dt;
      ws.y += Math.sin(this.elapsed * 0.9 + ws.y * 0.01) * 8 * dt;
      ws.life -= dt;
      if (ws.life <= 0 || ws.x - ws.len > this.width + 40) {
        this.windStreaks.splice(i, 1);
      }
    }
  }

  updateAirships(dt, daylight) {
    if (this.whaleSaluteCooldown > 0) this.whaleSaluteCooldown = Math.max(0, this.whaleSaluteCooldown - dt);
    if (this.colonyCooldown > 0) this.colonyCooldown = Math.max(0, this.colonyCooldown - dt);

    // 随聚落壮大自动建造更多浮空商艇
    if (this.settlements.length >= 2) {
      this.airshipSpawnTimer -= dt;
      const maxShips = this.getMaxAirships();
      if (this.airshipSpawnTimer <= 0 && this.airships.length < maxShips) {
        this.airshipSpawnTimer = 24;
        const origin = this.rng.pick(this.settlements);
        const others = this.settlements.filter((s) => s.id !== origin.id);
        const dest = this.rng.pick(others);
        if (origin && dest) this.spawnAirship(origin, dest);
      }
      // 繁盛的 3 阶城邦有概率派遣拓航号前往远海开辟新聚落
      if (this.colonyCooldown <= 0 && this.settlements.length < 5) {
        const metropolis = this.settlements.find((s) => s.tier >= 3 && s.lightStored >= 270);
        const alreadyColonizing = this.airships.some((sh) => sh.isColonyShip);
        if (metropolis && !alreadyColonizing) {
          const site = this.findColonySite();
          if (site) {
            metropolis.lightStored -= 50;
            this.colonyCooldown = 95;
            this.spawnAirship(metropolis, null, { tier: 2, isColonyShip: true, colonyTarget: site });
          } else {
            this.colonyCooldown = 45;
          }
        }
      }
    }

    const seasonWind = this.season === 1 ? 1.15 : (this.season === 2 ? 0.85 : (this.season === 3 ? 0.96 : 1.0));

    for (let i = this.airships.length - 1; i >= 0; i--) {
      const sh = this.airships[i];
      if (sh.surgeTimer > 0) sh.surgeTimer = Math.max(0, sh.surgeTimer - dt);
      sh.phase += dt;

      const origin = this.getSettlementById(sh.originId) || this.settlements[0];
      const dest = sh.isColonyShip ? sh.colonyTarget : (this.getSettlementById(sh.destId) || this.settlements.find((s) => s.id !== origin?.id));
      if (!origin || !dest) continue;

      const baseSpeed = sh.tier === 3 ? 44 : (sh.tier === 2 ? 38 : 30);
      const speedMult = seasonWind * (1 + this.tradeWindFactor * 0.9 + (sh.surgeTimer > 0 ? 0.65 : 0));
      const approxDist = Math.max(90, Math.hypot(dest.x - origin.x, dest.y - origin.y) * 1.08);
      sh.progress += (baseSpeed * speedMult * dt) / approxDist;
      const t = Math.min(1, sh.progress);

      const pt = this.evalRoutePoint(origin, dest, t, sh.laneSign);
      sh.x = pt.x;
      sh.y = pt.y;
      sh.vx = pt.tx;
      sh.vy = pt.ty;
      sh.heading = Math.atan2(pt.ty, pt.tx);

      sh.trail.push({ x: sh.x, y: sh.y });
      const maxTrail = sh.tier === 3 ? 28 : 20;
      if (sh.trail.length > maxTrail) sh.trail.shift();

      // 与远古方尖碑共鸣 / 受祝福
      for (const ob of this.obelisks) {
        if (Math.hypot(ob.x - sh.x, ob.y - sh.y) < 165) {
          if (!ob.awake) {
            ob.resonance = Math.min(100, ob.resonance + 3.2 * dt);
            ob.state = "商船鸣钟共鸣";
            if (ob.resonance >= 100) this.awakenObelisk(ob, `光帆「${sh.name}」的鸣钟`);
          } else if (!sh.blessed) {
            sh.blessed = true;
          }
        }
      }

      // 掠过沧溟鲸灵上空时鸣钟致意
      if (this.whaleSaluteCooldown <= 0) {
        for (const w of this.whales) {
          if (Math.hypot(w.x - sh.x, w.y - sh.y) < 130) {
            this.whaleSaluteCooldown = 36;
            this.pulses.push({ x: sh.x, y: sh.y, radius: 8, maxRadius: 118, alpha: 0.85, color: "176, 152, 255" });
            this.spawnLantern(sh.x - 6, sh.y, "#d5b8ff");
            this.spawnLantern(sh.x + 6, sh.y, "#ffcf7c");
            this.addChronicle(`光帆「${sh.name}」掠过沧溟鲸灵上空，摇响三声铜铃并撒下祈愿灯火。`);
            this.pendingEvents.push({ type: "whale_salute", x: sh.x, y: sh.y });
            break;
          }
        }
      }

      if (sh.progress >= 1) {
        if (sh.isColonyShip) {
          const colony = this.foundSettlement(dest.x, dest.y);
          this.pulses.push({ x: dest.x, y: dest.y, radius: 10, maxRadius: 160, alpha: 0.95, color: "255, 214, 122" });
          for (let l = 0; l < 4; l++) {
            this.spawnLantern(dest.x + this.rng.range(-18, 18), dest.y - 6, "#ffcf7c");
          }
          if (colony && this.selectedEntity === sh) this.selectedEntity = colony;
          this.pendingEvents.push({
            type: "colony_founded",
            title: `✦ 新城落成 · ${colony ? colony.name : "浮空新港"}`,
            subtitle: `「${sh.name}」完成远海拓殖，群岛商贸航网已自动连通`
          });
          this.airships.splice(i, 1);
          continue;
        }

        // 常规贸易抵港结算
        const blessingBonus = sh.blessed ? 1.3 : 1;
        const eclipseBonus = this.eclipseFactor > 0.25 ? 1.25 : 1;
        const delivered = Math.max(8, Math.round(sh.cargo * blessingBonus * eclipseBonus));
        dest.lightStored += delivered;
        dest.tradeTrips = (dest.tradeTrips || 0) + 1;
        origin.tradeTrips = (origin.tradeTrips || 0) + 1;
        sh.voyages = (sh.voyages || 0) + 1;
        this.totalVoyages += 1;
        this.totalTradeLight += delivered;

        this.pulses.push({ x: dest.x, y: dest.y, radius: 6, maxRadius: sh.tier === 3 ? 108 : 72, alpha: 0.8, color: sh.good.rgb });
        const lanternCount = sh.tier === 3 ? (daylight < 0.35 ? 3 : 2) : ((daylight < 0.32 || this.eclipseFactor > 0.3 || Math.random() < 0.45) ? 1 : 0);
        for (let l = 0; l < lanternCount; l++) {
          this.spawnLantern(dest.x + this.rng.range(-14, 14), dest.y - 4, sh.good.color);
        }

        // 随港口等阶升格飞艇
        const maxPortTier = Math.min(3, Math.max(origin.tier || 1, dest.tier || 1));
        if (maxPortTier > sh.tier) {
          sh.tier = maxPortTier;
          if (sh.tier === 3 && !sh.name.includes("星冕")) {
            sh.name = sh.name.replace(/号$/, "") + "星冕号";
            this.addChronicle(`「${dest.name}」为「${sh.name}」加冕金帆，升格为第 3 阶【金冕旗舰】！`, true);
          } else {
            this.addChronicle(`「${sh.name}」在「${dest.name}」整装升级为【${AIRSHIP_TIER_LABELS[sh.tier]}】。`);
          }
        } else if (sh.voyages % 2 === 1 || sh.tier === 3 || delivered >= 32) {
          this.addChronicle(`「${sh.name}」抵港「${dest.name}」，交付【${sh.good.label}】+${delivered} 光晶${sh.blessed ? "（星辉加护）" : ""}。`);
        }

        this.pendingEvents.push({ type: "airship_arrive", x: dest.x, y: dest.y, tier: sh.tier });

        // 规划下一段返航或转港航程
        let nextDest = origin;
        if (this.settlements.length >= 3 && Math.random() < 0.45) {
          const candidates = this.settlements.filter((s) => s.id !== dest.id);
          if (candidates.length > 0) nextDest = this.rng.pick(candidates);
        }
        sh.originId = dest.id;
        sh.destId = nextDest.id;
        sh.laneSign = dest.id < nextDest.id ? 1 : -1;
        sh.good = dest.specialty || TRADE_GOODS[0];
        sh.guild = dest.guild || GUILD_PROFILES[0];
        const baseCargo = sh.tier === 3 ? 36 : (sh.tier === 2 ? 24 : 14);
        sh.cargo = Math.round(baseCargo * sh.good.bonus);
        sh.blessed = false;
        sh.progress = 0;
        sh.trail = [];
        sh.state = `航向${nextDest.name}`;
      } else {
        sh.state = sh.isColonyShip ? "远海拓殖" : (sh.surgeTimer > 0 ? `顺风航向${dest.name}` : `航向${dest.name}`);
      }
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : (this.season === 1 ? 1.2 : (this.season === 2 ? 0.6 : 0.8));
    const eclipseBloom = this.eclipseFactor > 0.25 ? 12 * this.eclipseFactor : 0;
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i]; f.age += dt;
      let rainBoost = 0;
      for (const z of this.rainZones) {
        if (Math.hypot(f.x - z.x, f.y - z.y) < z.radius) { rainBoost = 16; break; }
      }
      f.energy = Math.min(f.maxEnergy, f.energy + (2.4 + daylight * 4.5 + rainBoost + eclipseBloom) * dt * seasonBuff);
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
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++; st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
      }
    }
    for (let idx = 0; idx < this.kin.length; idx++) {
      const k = this.kin[idx];
      k.age += dt; const home = this.settlements.find(s => s.id === k.homeId) || this.settlements[0]; if (!home) continue;
      let tx = home.x, ty = home.y;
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
      if (this.season === 3 && k.carrying < 6 && !targetObelisk) {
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
            if (take > 0) { bestCrystal.energy -= take; k.carrying += take * 1.8; }
          }
        } else {
          let bestFlora = null, bestDist = 145;
          for (const f of this.flora) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < bestDist) { bestDist = d; bestFlora = f; } }
          if (bestFlora) { tx = bestFlora.x; ty = bestFlora.y; k.state = "采集光晶"; if (bestDist < 13) { const take = Math.min(16 * dt, bestFlora.energy - 8); if (take > 0) { bestFlora.energy -= take; k.carrying += take; } } }
          else { k.state = "巡守聚落"; }
        }
      }
      const dx = tx - k.x, dy = ty - k.y, dist = Math.hypot(dx, dy);
      if (dist > 2) { k.x += (dx / dist) * 24 * dt; k.y += (dy / dist) * 24 * dt; }
    }
  }
}

window.AetherisWorld = AetherisWorld;