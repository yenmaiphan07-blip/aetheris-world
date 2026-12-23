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
const SHIP_NAMES = [
  "曜帆号", "青澜号", "星槎号", "浮羽号", "霁风号",
  "琉光号", "澄潮号", "岚影号", "琥珀舟", "灵汐号",
  "溯星号", "流云号"
];
const SETTLEMENT_FACTIONS = [
  { id: "sail", label: "航行派", specialty: "晶石器", color: "#5ce1e6", rgb: "92, 225, 230" },
  { id: "craft", label: "筑焰派", specialty: "绯木雕", color: "#ffbe6b", rgb: "255, 190, 107" },
  { id: "flora", label: "耕光派", specialty: "灵藻织物", color: "#5ee6a8", rgb: "94, 230, 168" },
  { id: "star", label: "观星派", specialty: "星砂灯", color: "#b68cff", rgb: "182, 140, 255" }
];
const SHIP_CLASSES = {
  courier: { label: "星舟信使", sails: 1, baseSpeed: 26, size: 1.0, bonus: 6 },
  cargo: { label: "光帆货艇", sails: 2, baseSpeed: 22, size: 1.24, bonus: 11 },
  flagship: { label: "曜金商舰", sails: 3, baseSpeed: 19, size: 1.48, bonus: 16 },
  pioneer: { label: "拓荒方舟", sails: 3, baseSpeed: 20, size: 1.42, bonus: 0 }
};

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "远古方尖碑的低鸣，仿佛在指引我们追寻星辰。", "抬头看，跨岛的光帆正载着晶石器掠过云渊。"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。", "浮空港的灯标已点亮，静候远方商帆靠岸。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。"],
  obelisk: ["冰冷的碑身深处，沉睡着微弱的星辰回响……", "若以星潮脉动叩击，或许能听见旧纪元的吟唱。", "风蚀的符文等待着双星交汇或微民的脚步。"],
  starCrystal: ["从苍穹坠落的炽热碎片，仍在散发清越的星辉。", "微民将其采回城邦，可凝炼为双倍的光晶能量。"],
  airship: ["光帆借着双星潮汐的风息，在云海间织出金色航迹。", "甲板上的光晶箱微微发烫，只待抵达对岸港塔。", "掠过方尖碑上空时，船帆的丝弦会随之轻鸣。", "若能借一阵星潮脉动顺风，定能提前抵港！"]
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
    this.tradeRoutes = []; this.airships = [];
    this.obelisks = []; this.starCrystals = [];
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
    this.totalTrades = 0;
    this.routeSyncTimer = 0;
    this.shipSpawnTimer = 6;
    this.pioneerCooldown = 34;
    this.tradeLogCooldown = 0;
    this.routesInitialized = false;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.generateObelisks();
    this.seedInitialLife();
    this.spawnWhale();
    this.syncTradeRoutes(true);
    this.routesInitialized = true;
    if (this.tradeRoutes.length > 0) {
      this.launchAirship(this.tradeRoutes[0], "courier", 0.28, false, true);
    }
    this.addChronicle("云帆商路开启：跨岛航线相连，首艘光帆飞艇已扬帆启航。", true);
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
    for (const s of this.airships) {
      s.x *= sx; s.y *= sy;
      if (typeof s.tx === "number") s.tx *= sx;
      if (typeof s.ty === "number") s.ty *= sy;
      if (typeof s.sx === "number") s.sx *= sx;
      if (typeof s.sy === "number") s.sy *= sy;
      if (s.trail) { for (const pt of s.trail) { pt.x *= sx; pt.y *= sy; } }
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

  foundSettlement(x, y, foundedBy = null) {
    if (this.settlements.length >= 8) return null;
    const usedPrefixes = new Set(this.settlements.map((s) => s.baseName));
    const freePrefixes = SETTLEMENT_PREFIX.filter((p) => !usedPrefixes.has(p));
    const prefix = freePrefixes.length > 0 ? this.rng.pick(freePrefixes) : this.rng.pick(SETTLEMENT_PREFIX);
    const biome = this.sampleBiome(x, y);
    let faction;
    if (biome === "绯红林冠") faction = SETTLEMENT_FACTIONS[1];
    else if (biome === "浮光苔原") faction = SETTLEMENT_FACTIONS[2];
    else if (biome === "灰烬玄武峰") faction = SETTLEMENT_FACTIONS[3];
    else faction = SETTLEMENT_FACTIONS[this.settlements.length % SETTLEMENT_FACTIONS.length];
    if (this.settlements.some((s) => s.faction && s.faction.id === faction.id)) {
      const unused = SETTLEMENT_FACTIONS.find((f) => !this.settlements.some((s) => s.faction && s.faction.id === f.id));
      if (unused) faction = unused;
    }
    const settlement = {
      id: this.entityIdCounter++,
      type: "settlement",
      baseName: prefix,
      name: `${prefix}${SETTLEMENT_SUFFIX[0]}`,
      x,
      y,
      tier: 1,
      lightStored: 28,
      age: 0,
      pulse: this.rng.range(0, Math.PI * 2),
      faction,
      specialty: faction.specialty,
      tradeCount: 0,
      dockGlow: foundedBy ? 1 : 0,
      whisper: this.rng.pick(WHISPERS.settlement)
    };
    this.settlements.push(settlement);
    for (let i = 0; i < 4; i++) this.spawnKin(x + this.rng.range(-18, 18), y + this.rng.range(-18, 18), settlement.id);
    if (foundedBy) {
      this.pulses.push({ x, y, radius: 10, maxRadius: 185, alpha: 0.9, color: faction.rgb });
      for (let i = 0; i < 4; i++) this.spawnLantern(x + this.rng.range(-16, 16), y, faction.color);
      this.addChronicle(`拓荒方舟「${foundedBy}」在${biome}建立新港「${settlement.name}」，特产【${settlement.specialty}】。`, true);
      this.pendingEvents.push({
        type: "colony_founded",
        title: `⛵ 新港落成 · ${settlement.name}`,
        subtitle: `「${foundedBy}」开辟跨岛新航点 · 盛产【${settlement.specialty}】`
      });
    } else {
      this.addChronicle(`筑光微民在${biome}点亮了新聚落「${settlement.name}」（${faction.label} · ${settlement.specialty}）。`, true);
    }
    if (this.routesInitialized) this.syncTradeRoutes(false);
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
    for (const s of this.airships) {
      if (Math.hypot(s.x - x, s.y - y) < 220) {
        s.boostTimer = 6.5;
        s.whisper = "星潮顺风托起光帆，航速骤增！";
        this.pulses.push({ x: s.x, y: s.y, radius: 6, maxRadius: 72, alpha: 0.78, color: "255, 217, 125" });
        boostedShips++;
      }
    }
    if (resonated > 0 && boostedShips > 0) {
      this.addChronicle(`星潮脉动叩响远古方尖碑，并为 ${boostedShips} 艘光帆飞艇注入顺风。`);
    } else if (resonated > 0) {
      this.addChronicle(`星潮脉动叩响了${this.sampleBiome(x, y)}附近的远古方尖碑。`);
    } else if (boostedShips > 0) {
      this.addChronicle(`星潮顺风轻拂「${this.airships.find((s) => s.boostTimer >= 6.4)?.name || "光帆飞艇"}」，航迹熠熠生辉。`);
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
    scan(this.whales, 28); scan(this.airships, 16); scan(this.obelisks, 14);
    scan(this.settlements, 10); scan(this.starCrystals, 8);
    scan(this.kin); scan(this.shardwings); scan(this.wisps);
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
    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);
    this.updateTradeAndAirships(dt);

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
      if (st.dockGlow > 0) st.dockGlow = Math.max(0, st.dockGlow - dt * 0.45);
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++; st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        const rgb = st.faction ? st.faction.rgb : "255, 206, 118";
        this.pulses.push({ x: st.x, y: st.y, radius: 10, maxRadius: 165, alpha: 0.85, color: rgb });
        for (let i = 0; i < 3; i++) this.spawnLantern(st.x + this.rng.range(-16, 16), st.y - 4, st.faction ? st.faction.color : "#ffcf7c");
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
        if (this.routesInitialized) this.syncTradeRoutes(false);
        this.shipSpawnTimer = Math.min(this.shipSpawnTimer, 1.5);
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

  getRouteGeometry(from, to, curveSign = 1) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / dist;
    const ny = dx / dist;
    const offset = Math.min(62, dist * 0.16) * (curveSign || 1);
    return {
      x0: from.x,
      y0: from.y,
      cx: (from.x + to.x) * 0.5 + nx * offset,
      cy: (from.y + to.y) * 0.5 + ny * offset,
      x1: to.x,
      y1: to.y,
      dist
    };
  }

  sampleRoutePoint(route, t, reverse = false) {
    const a = this.settlements.find((s) => s.id === (reverse ? route.toId : route.fromId));
    const b = this.settlements.find((s) => s.id === (reverse ? route.fromId : route.toId));
    if (!a || !b) return null;
    const g = this.getRouteGeometry(a, b, reverse ? -route.curveSign : route.curveSign);
    const u = 1 - t;
    const x = u * u * g.x0 + 2 * u * t * g.cx + t * t * g.x1;
    const y = u * u * g.y0 + 2 * u * t * g.cy + t * t * g.y1;
    const tx = 2 * u * (g.cx - g.x0) + 2 * t * (g.x1 - g.cx);
    const ty = 2 * u * (g.cy - g.y0) + 2 * t * (g.y1 - g.cy);
    return { x, y, angle: Math.atan2(ty, tx), dist: g.dist * 1.06, from: a, to: b };
  }

  pickShipName() {
    const used = new Set(this.airships.map((s) => s.name));
    const free = SHIP_NAMES.filter((n) => !used.has(n));
    return free.length > 0 ? this.rng.pick(free) : `星帆·${this.entityIdCounter}`;
  }

  syncTradeRoutes(silent = false) {
    const n = this.settlements.length;
    if (n < 2) {
      this.tradeRoutes = [];
      return;
    }
    const existingKey = (id1, id2) => (id1 < id2 ? `${id1}-${id2}` : `${id2}-${id1}`);
    const existingMap = new Map(this.tradeRoutes.map((r) => [existingKey(r.fromId, r.toId), r]));
    const wantedPairs = new Map();
    const maxDist = Math.min(this.width, this.height) * 0.72;

    const addPair = (a, b) => {
      const key = existingKey(a.id, b.id);
      if (!wantedPairs.has(key)) wantedPairs.set(key, [a, b]);
    };

    // Ensure every settlement connects to its nearest neighbor
    for (let i = 0; i < n; i++) {
      let nearest = null, bestD = Infinity;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const d = Math.hypot(this.settlements[i].x - this.settlements[j].x, this.settlements[i].y - this.settlements[j].y);
        if (d < bestD) { bestD = d; nearest = this.settlements[j]; }
      }
      if (nearest) addPair(this.settlements[i], nearest);
    }

    // Add additional scenic sky-lanes between close or high-tier cities
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = this.settlements[i];
        const b = this.settlements[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const bothHigh = a.tier >= 2 && b.tier >= 2;
        if (d < maxDist || (bothHigh && d < Math.max(this.width, this.height) * 0.78)) {
          addPair(a, b);
        }
      }
    }

    const nextRoutes = [];
    for (const [key, [a, b]] of wantedPairs.entries()) {
      const prev = existingMap.get(key);
      if (prev) {
        nextRoutes.push(prev);
      } else {
        const route = {
          id: key,
          fromId: a.id,
          toId: b.id,
          curveSign: nextRoutes.length % 2 === 0 ? 1 : -1,
          traffic: 0,
          pulsePhase: this.rng.range(0, Math.PI * 2)
        };
        nextRoutes.push(route);
        if (!silent) {
          this.addChronicle(`新跨岛航线贯通：「${a.name}」⇄「${b.name}」光帆灯标已点亮。`, true);
          this.pendingEvents.push({
            type: "route_opened",
            title: "🧭 新航线贯通",
            subtitle: `「${a.name}」与「${b.name}」之间的云海商路正式启航`
          });
        }
      }
    }
    this.tradeRoutes = nextRoutes;
  }

  getBestShipClassForRoute(route) {
    const a = this.settlements.find((s) => s.id === route.fromId);
    const b = this.settlements.find((s) => s.id === route.toId);
    if (!a || !b) return "courier";
    if (a.tier >= 3 && b.tier >= 3) return "flagship";
    if (a.tier >= 2 && b.tier >= 2) return "cargo";
    return "courier";
  }

  launchAirship(route, shipClass = null, initialProgress = 0, reverse = false, silent = false) {
    if (!route || this.airships.length >= 7) return null;
    const sample = this.sampleRoutePoint(route, initialProgress, reverse);
    if (!sample) return null;
    const clsKey = shipClass || this.getBestShipClassForRoute(route);
    const cls = SHIP_CLASSES[clsKey] || SHIP_CLASSES.courier;
    const cargoBonus = this.starCrystals.length > 0 && Math.random() < 0.35 ? "星陨矿砂" : (sample.from.specialty || "光晶包");
    const ship = {
      id: this.entityIdCounter++,
      type: "airship",
      name: this.pickShipName(),
      shipClass: clsKey,
      classLabel: cls.label,
      sails: cls.sails,
      size: cls.size,
      routeId: route.id,
      reverse,
      progress: initialProgress,
      speed: cls.baseSpeed,
      cargoName: cargoBonus,
      cargoValue: cls.bonus + (cargoBonus === "星陨矿砂" ? 8 : 0),
      originId: sample.from.id,
      targetId: sample.to.id,
      originName: sample.from.name,
      targetName: sample.to.name,
      color: sample.from.faction ? sample.from.faction.color : "#ffcf7c",
      rgb: sample.from.faction ? sample.from.faction.rgb : "255, 207, 124",
      x: sample.x,
      y: sample.y,
      angle: sample.angle,
      phase: this.rng.range(0, Math.PI * 2),
      boostTimer: 0,
      trips: 0,
      age: 0,
      trail: [],
      state: `运送${cargoBonus}`,
      whisper: this.rng.pick(WHISPERS.airship)
    };
    this.airships.push(ship);
    if (!silent) {
      this.pendingEvents.push({ type: "ship_launched", x: ship.x, y: ship.y });
    }
    return ship;
  }

  launchPioneerShip(origin) {
    if (!origin || this.settlements.length >= 5 || this.airships.some((s) => s.shipClass === "pioneer")) return null;
    const minSpacing = Math.min(this.width, this.height) * 0.24;
    const candidates = this.landPoints.filter((p) =>
      p.e >= 0.48 && p.e <= 0.68 &&
      p.x > 75 && p.x < this.width - 75 &&
      p.y > 90 && p.y < this.height - 90 &&
      this.settlements.every((st) => Math.hypot(st.x - p.x, st.y - p.y) > minSpacing)
    );
    if (candidates.length === 0) return null;
    const dest = this.rng.pick(candidates);
    const cls = SHIP_CLASSES.pioneer;
    const ship = {
      id: this.entityIdCounter++,
      type: "airship",
      name: this.pickShipName(),
      shipClass: "pioneer",
      classLabel: cls.label,
      sails: cls.sails,
      size: cls.size,
      routeId: null,
      sx: origin.x,
      sy: origin.y,
      tx: dest.x,
      ty: dest.y,
      progress: 0,
      speed: cls.baseSpeed,
      cargoName: "建城晶核",
      cargoValue: 28,
      originId: origin.id,
      targetId: null,
      originName: origin.name,
      targetName: "未知浮屿",
      color: "#ffe49c",
      rgb: "255, 228, 156",
      x: origin.x,
      y: origin.y,
      angle: Math.atan2(dest.y - origin.y, dest.x - origin.x),
      phase: this.rng.range(0, Math.PI * 2),
      boostTimer: 0,
      trips: 0,
      age: 0,
      trail: [],
      state: "跨岛拓荒",
      whisper: "我们载着炉火与星图，前往彼岸浮屿筑起新港。"
    };
    origin.lightStored = Math.max(40, origin.lightStored - 35);
    this.airships.push(ship);
    this.pioneerCooldown = 95;
    this.addChronicle(`「${origin.name}」派出拓荒方舟「${ship.name}」，驶向远方浮屿开辟新港！`, true);
    this.pendingEvents.push({ type: "ship_launched", x: ship.x, y: ship.y });
    return ship;
  }

  updateTradeAndAirships(dt) {
    this.routeSyncTimer += dt;
    if (this.tradeLogCooldown > 0) this.tradeLogCooldown = Math.max(0, this.tradeLogCooldown - dt);
    if (this.pioneerCooldown > 0) this.pioneerCooldown = Math.max(0, this.pioneerCooldown - dt);

    if (this.routeSyncTimer >= 2.5) {
      this.routeSyncTimer = 0;
      this.syncTradeRoutes(false);
    }

    // Spawn additional trade ships as routes and tiers grow
    this.shipSpawnTimer -= dt;
    const totalTiers = this.settlements.reduce((sum, s) => sum + s.tier, 0);
    const maxTradeShips = Math.min(6, Math.max(1, this.tradeRoutes.length + Math.floor(totalTiers / 4)));
    const activeTradeShips = this.airships.filter((s) => s.shipClass !== "pioneer");
    if (this.shipSpawnTimer <= 0 && this.tradeRoutes.length > 0 && activeTradeShips.length < maxTradeShips) {
      const routeCounts = new Map();
      for (const s of activeTradeShips) {
        routeCounts.set(s.routeId, (routeCounts.get(s.routeId) || 0) + 1);
      }
      const openRoutes = [...this.tradeRoutes].sort((a, b) => (routeCounts.get(a.id) || 0) - (routeCounts.get(b.id) || 0));
      const chosen = openRoutes[0];
      if (chosen && (routeCounts.get(chosen.id) || 0) < 2) {
        this.launchAirship(chosen, null, 0, Math.random() < 0.5, false);
        this.shipSpawnTimer = 14;
      } else {
        this.shipSpawnTimer = 8;
      }
    }

    // Dispatch pioneer ark when a settlement thrives
    if (this.pioneerCooldown <= 0 && this.settlements.length >= 2 && this.settlements.length < 5) {
      const prosperous = this.settlements.find((s) => s.tier >= 2 && s.lightStored >= 135);
      if (prosperous) this.launchPioneerShip(prosperous);
    }

    const seasonWind = this.season === 1 ? 1.12 : (this.season === 2 ? 0.88 : (this.season === 3 ? 0.94 : 1.0));

    for (let i = this.airships.length - 1; i >= 0; i--) {
      const s = this.airships[i];
      s.age += dt;
      if (s.boostTimer > 0) s.boostTimer = Math.max(0, s.boostTimer - dt);
      const speedMult = seasonWind * (s.boostTimer > 0 ? 1.7 : 1.0);

      if (s.shipClass === "pioneer") {
        const dist = Math.max(1, Math.hypot(s.tx - s.sx, s.ty - s.sy));
        s.progress += (s.speed * speedMult * dt) / dist;
        const t = Math.min(1, s.progress);
        const arcLift = Math.sin(t * Math.PI) * 28;
        s.x = s.sx + (s.tx - s.sx) * t;
        s.y = s.sy + (s.ty - s.sy) * t - arcLift;
        s.angle = Math.atan2((s.ty - s.sy) - Math.cos(t * Math.PI) * Math.PI * 28, s.tx - s.sx);
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 24) s.trail.shift();

        if (s.progress >= 1) {
          this.foundSettlement(s.tx, s.ty, s.name);
          if (this.selectedEntity === s) this.selectedEntity = null;
          this.airships.splice(i, 1);
          continue;
        }
      } else {
        const route = this.tradeRoutes.find((r) => r.id === s.routeId);
        if (!route) {
          if (this.selectedEntity === s) this.selectedEntity = null;
          this.airships.splice(i, 1);
          continue;
        }
        const cur = this.sampleRoutePoint(route, Math.min(1, s.progress), s.reverse);
        if (!cur) {
          if (this.selectedEntity === s) this.selectedEntity = null;
          this.airships.splice(i, 1);
          continue;
        }
        s.progress += (s.speed * speedMult * dt) / cur.dist;
        const next = this.sampleRoutePoint(route, Math.min(1, s.progress), s.reverse);
        if (next) {
          s.x = next.x;
          s.y = next.y;
          s.angle = next.angle;
        }
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 22) s.trail.shift();

        if (s.progress >= 1) {
          const dest = next ? next.to : cur.to;
          const orig = next ? next.from : cur.from;
          dest.lightStored += s.cargoValue;
          orig.lightStored += Math.round(s.cargoValue * 0.45);
          dest.tradeCount = (dest.tradeCount || 0) + 1;
          orig.tradeCount = (orig.tradeCount || 0) + 1;
          dest.dockGlow = 1;
          route.traffic += 1;
          this.totalTrades += 1;
          s.trips += 1;

          this.pulses.push({ x: dest.x, y: dest.y, radius: 8, maxRadius: 88, alpha: 0.72, color: s.rgb });
          for (let l = 0; l < 2; l++) {
            this.spawnLantern(dest.x + this.rng.range(-12, 12), dest.y - 4, s.color);
          }
          this.pendingEvents.push({ type: "ship_arrived", x: dest.x, y: dest.y, name: s.name });

          if (this.tradeLogCooldown <= 0 || s.shipClass === "flagship") {
            this.tradeLogCooldown = 14;
            this.addChronicle(`${s.classLabel}「${s.name}」携【${s.cargoName}】抵港「${dest.name}」，商贸 +${s.cargoValue} 光晶。`);
          }

          // Upgrade hull class when both connected ports advance
          const upgradedKey = this.getBestShipClassForRoute(route);
          const upgradedCls = SHIP_CLASSES[upgradedKey];
          if (upgradedCls && upgradedCls.size > s.size) {
            s.shipClass = upgradedKey;
            s.classLabel = upgradedCls.label;
            s.sails = upgradedCls.sails;
            s.size = upgradedCls.size;
            s.speed = upgradedCls.baseSpeed;
            this.addChronicle(`「${dest.name}」船坞升级了「${s.name}」，焕新为【${s.classLabel}】！`, true);
          }

          // Reverse for return voyage
          s.reverse = !s.reverse;
          s.progress = 0;
          s.trail = [];
          const ret = this.sampleRoutePoint(route, 0, s.reverse);
          if (ret) {
            s.originId = ret.from.id;
            s.targetId = ret.to.id;
            s.originName = ret.from.name;
            s.targetName = ret.to.name;
            s.color = ret.from.faction ? ret.from.faction.color : "#ffcf7c";
            s.rgb = ret.from.faction ? ret.from.faction.rgb : "255, 207, 124";
            s.cargoName = this.starCrystals.length > 0 && Math.random() < 0.35 ? "星陨矿砂" : (ret.from.specialty || "光晶包");
            s.cargoValue = (SHIP_CLASSES[s.shipClass]?.bonus || 10) + (s.cargoName === "星陨矿砂" ? 8 : 0);
            s.state = `运送${s.cargoName}`;
            s.whisper = this.rng.pick(WHISPERS.airship);
          }
        }
      }

      // Subtle obelisk sail resonance when flying overhead
      for (const ob of this.obelisks) {
        if (!ob.awake && Math.hypot(ob.x - s.x, ob.y - s.y) < 110) {
          ob.resonance = Math.min(100, ob.resonance + 1.8 * dt);
          ob.state = "帆影共鸣中";
          if (ob.resonance >= 100) this.awakenObelisk(ob, `飞艇「${s.name}」的帆音共鸣`);
        }
      }
    }
  }
}

window.AetherisWorld = AetherisWorld;