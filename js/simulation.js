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

const AIRSHIP_NAMES = ["逐光号", "澄澜帆", "星潮梭", "琥珀舟", "青冥翼", "溯风舰", "霁云筏", "浮萤号", "曜岚船", "曦光槎"];
const SETTLEMENT_EMBLEMS = ["#ffcf7c", "#5ce1e6", "#ff8fb1", "#b68cff", "#5ee6a8", "#ffd86b"];
const BIOME_SPECIALTIES = {
  "浮光苔原": ["灵藻织物", "星萤锦缎", "晨露蜜晶"],
  "绯红林冠": ["绯木星雕", "赤羽香珀", "岚影纸鸢"],
  "灰烬玄武峰": ["玄晶灯器", "曜石星盘", "烬纹铜铃"],
  "星尘浅滩": ["潮音琉璃", "沧珠夜灯", "碎星盐晶"]
};

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "远古方尖碑的低鸣，仿佛在指引我们追寻星辰。", "抬头看，光帆商艇又带着远岛的星晶靠港啦！"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。", "天港的航标灯正引导光帆飞艇缓缓归航。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。"],
  obelisk: ["冰冷的碑身深处，沉睡着微弱的星辰回响……", "若以星潮脉动叩击，或许能听见旧纪元的吟唱。", "风蚀的符文等待着双星交汇或微民的脚步。"],
  starCrystal: ["从苍穹坠落的炽热碎片，仍在散发清越的星辉。", "微民将其采回城邦，可凝炼为双倍的光晶能量。"],
  airship: ["光帆已蓄满晨风，航迹将把双岛连成星链。", "船舷挂着暖金提灯，即便日食降临也不会迷航。", "下方灵海浮起鲸歌回响，整艘船仿佛随浪呼吸。", "货舱里的特产与光晶，将在港湾换回新的繁华。"]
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
    this.airships = []; this.tradeRoutes = [];
    this.obelisks = []; this.starCrystals = [];
    this.meteors = []; this.meteorImpacts = [];
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.chronicles = []; this.history = [];
    this.pendingEvents = [];
    this.historyTimer = 0; this.entityIdCounter = 1;
    this.selectedEntity = null;

    this.totalTrades = 0;
    this.manualDispatchCount = 0;
    this.pioneerCooldown = 78;
    this.airshipNameIdx = 0;

    this.phenomenon = null;
    this.phenomenonCooldown = 46;
    this.lastPhenomenonType = "eclipse";
    this.eclipseFactor = 0;
    this.ambientMeteorTimer = 9;
    this.lanternTimer = 0;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.generateObelisks();
    this.seedInitialLife();
    this.spawnWhale();
    this.addChronicle("云帆通航纪元开启：光帆飞艇自群岛天港启航，织就星海商路！", true);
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
    for (const m of this.meteors) {
      m.sx *= sx; m.sy *= sy; m.tx *= sx; m.ty *= sy; m.x *= sx; m.y *= sy;
      if (m.trail) { for (const pt of m.trail) { pt.x *= sx; pt.y *= sy; } }
    }
    for (const ship of this.airships) {
      ship.sx *= sx; ship.sy *= sy; ship.tx *= sx; ship.ty *= sy;
      ship.cx *= sx; ship.cy *= sy; ship.x *= sx; ship.y *= sy;
      if (ship.trail) { for (const pt of ship.trail) { pt.x *= sx; pt.y *= sy; } }
    }
    this.rebuildTradeRoutes();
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
      const s1 = this.foundSettlement(first.x, first.y, 2);
      const far = candidates.filter((p) => Math.hypot(p.x - first.x, p.y - first.y) > Math.min(this.width, this.height) * 0.28);
      let secondPt = far.length > 0 ? this.rng.pick(far) : null;
      if (!secondPt && candidates.length > 1) {
        secondPt = candidates.reduce((best, p) => (
          Math.hypot(p.x - first.x, p.y - first.y) > Math.hypot(best.x - first.x, best.y - first.y) ? p : best
        ), candidates[0]);
      }
      const s2 = secondPt ? this.foundSettlement(secondPt.x, secondPt.y, 2) : null;
      if (s1 && s2) {
        this.rebuildTradeRoutes();
        this.spawnAirship(s1, s2, { initialProgress: 0.22, curveDir: 1, silent: true });
        this.spawnAirship(s2, s1, { initialProgress: 0.64, curveDir: -1, silent: true });
      }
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

  getSpecialtyForBiome(biome) {
    const pool = BIOME_SPECIALTIES[biome] || ["星光琥珀", "苍穹琉璃"];
    const used = new Set(this.settlements.map((s) => s.specialty));
    const fresh = pool.filter((item) => !used.has(item));
    return this.rng.pick(fresh.length > 0 ? fresh : pool);
  }

  foundSettlement(x, y, initialTier = 1) {
    if (this.settlements.length >= 8) return null;
    const biome = this.sampleBiome(x, y);
    const usedPrefixes = new Set(this.settlements.map((s) => s.baseName));
    const availablePrefixes = SETTLEMENT_PREFIX.filter((p) => !usedPrefixes.has(p));
    const prefix = this.rng.pick(availablePrefixes.length > 0 ? availablePrefixes : SETTLEMENT_PREFIX);
    const tier = Math.max(1, Math.min(3, initialTier));
    const emblemColor = SETTLEMENT_EMBLEMS[this.settlements.length % SETTLEMENT_EMBLEMS.length];
    const settlement = {
      id: this.entityIdCounter++,
      type: "settlement",
      baseName: prefix,
      name: `${prefix}${SETTLEMENT_SUFFIX[tier - 1]}`,
      x,
      y,
      tier,
      lightStored: tier === 1 ? 25 : (tier === 2 ? 96 : 220),
      specialty: this.getSpecialtyForBiome(biome),
      emblemColor,
      tradeCount: 0,
      airshipTimer: this.rng.range(10, 18),
      age: 0,
      pulse: this.rng.range(0, Math.PI * 2),
      whisper: this.rng.pick(WHISPERS.settlement)
    };
    this.settlements.push(settlement);
    for (let i = 0; i < 4; i++) this.spawnKin(x + this.rng.range(-18, 18), y + this.rng.range(-18, 18), settlement.id);
    this.addChronicle(`筑光微民在${biome}点亮了新聚落「${settlement.name}」，盛产【${settlement.specialty}】。`, true);
    if (tier >= 2) this.rebuildTradeRoutes();
    return settlement;
  }

  computeRouteCurve(sx, sy, tx, ty, curveDir = 1) {
    const dx = tx - sx;
    const dy = ty - sy;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / dist;
    const ny = dx / dist;
    const bend = Math.max(30, Math.min(92, dist * 0.19)) * curveDir;
    return {
      cx: (sx + tx) * 0.5 + nx * bend,
      cy: (sy + ty) * 0.5 + ny * bend
    };
  }

  evalQuadratic(sx, sy, cx, cy, tx, ty, t) {
    const u = 1 - t;
    const x = u * u * sx + 2 * u * t * cx + t * t * tx;
    const y = u * u * sy + 2 * u * t * cy + t * t * ty;
    const dx = 2 * u * (cx - sx) + 2 * t * (tx - cx);
    const dy = 2 * u * (cy - sy) + 2 * t * (ty - cy);
    return { x, y, angle: Math.atan2(dy, dx) };
  }

  rebuildTradeRoutes() {
    const prevTraffic = new Map();
    for (const r of this.tradeRoutes || []) {
      const key = r.aId < r.bId ? `${r.aId}-${r.bId}` : `${r.bId}-${r.aId}`;
      prevTraffic.set(key, r.traffic || 0);
    }
    const hubs = this.settlements.filter((s) => s.tier >= 2);
    const routes = [];
    const seen = new Set();

    if (hubs.length >= 2) {
      for (const a of hubs) {
        const neighbors = hubs
          .filter((b) => b.id !== a.id)
          .map((b) => ({ b, d: Math.hypot(b.x - a.x, b.y - a.y) }))
          .sort((u, v) => u.d - v.d)
          .slice(0, 2);
        for (const { b } of neighbors) {
          const key = a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const { cx, cy } = this.computeRouteCurve(a.x, a.y, b.x, b.y, 1);
          routes.push({
            key,
            aId: a.id,
            bId: b.id,
            cx,
            cy,
            traffic: prevTraffic.get(key) || 0.25,
            phase: this.rng.range(0, Math.PI * 2)
          });
        }
      }
    }
    this.tradeRoutes = routes;
  }

  spawnAirship(origin, dest, opts = {}) {
    if (!origin || !dest || this.airships.length >= 10) return null;
    const isPioneer = !!opts.isPioneer;
    const nearCrystal = !isPioneer && this.starCrystals.some((sc) => Math.hypot(sc.x - origin.x, sc.y - origin.y) < 220);
    const nearKinObelisk = !isPioneer && this.obelisks.some((ob) => ob.awake && ob.blessing.id === "kin" && Math.hypot(ob.x - origin.x, ob.y - origin.y) < 280);
    const isExpress = !!opts.isExpress || nearCrystal || nearKinObelisk;

    const sx = origin.x;
    const sy = origin.y;
    const tx = dest.x;
    const ty = dest.y;
    const curveDir = opts.curveDir !== undefined ? opts.curveDir : (Math.random() < 0.5 ? 1 : -1);
    const { cx, cy } = this.computeRouteCurve(sx, sy, tx, ty, curveDir);
    const progress = Math.max(0, Math.min(0.95, opts.initialProgress || 0));
    const pt = this.evalQuadratic(sx, sy, cx, cy, tx, ty, progress);

    const trail = [];
    for (let i = 10; i >= 0; i--) {
      const tp = Math.max(0, progress - i * 0.012);
      const tpt = this.evalQuadratic(sx, sy, cx, cy, tx, ty, tp);
      trail.push({ x: tpt.x, y: tpt.y });
    }

    const name = AIRSHIP_NAMES[this.airshipNameIdx % AIRSHIP_NAMES.length];
    this.airshipNameIdx++;
    const baseCargo = origin.tier >= 3 ? 28 : 20;
    const cargo = isPioneer ? 30 : Math.round(baseCargo * (isExpress ? 1.6 : 1));
    const goods = isPioneer ? "建港火种" : (isExpress ? `星陨${origin.specialty}` : origin.specialty);
    const baseSpeed = (origin.tier >= 3 ? 0.068 : 0.052) * (isExpress ? 1.18 : 1) * this.rng.range(0.92, 1.08);

    const ship = {
      id: this.entityIdCounter++,
      type: "airship",
      name,
      originId: origin.id,
      destId: isPioneer ? null : dest.id,
      originName: origin.name,
      destName: isPioneer ? `${this.sampleBiome(tx, ty)}新港` : dest.name,
      sx, sy, cx, cy, tx, ty,
      curveDir,
      x: pt.x,
      y: pt.y,
      angle: pt.angle,
      progress,
      speed: baseSpeed,
      cargo,
      goods,
      isExpress,
      isPioneer,
      deliveredCount: 0,
      windBoost: 0,
      color: isPioneer ? "#5ee6a8" : (isExpress ? "#fff0a8" : (origin.emblemColor || "#ffcf7c")),
      bobPhase: this.rng.range(0, Math.PI * 2),
      trail,
      energy: Math.round(progress * 100),
      maxEnergy: 100,
      state: isPioneer ? "开拓新屿" : (isExpress ? "星陨急递" : "巡海商贸"),
      whisper: this.rng.pick(WHISPERS.airship)
    };

    this.airships.push(ship);
    if (!opts.silent) {
      const eventTitle = isPioneer ? `⛵ 开拓星舟 · ${ship.name}` : (isExpress ? `✦ 星陨急递 · ${ship.name}` : `⛵ 光帆启航 · ${ship.name}`);
      const sub = `${ship.originName} → ${ship.destName} · 载运【${ship.goods}】`;
      this.addChronicle(`「${ship.name}」自${ship.originName}扬帆驶向${ship.destName}（${ship.goods}）。`, isPioneer || isExpress);
      this.pendingEvents.push({ type: "airship_launch", title: eventTitle, subtitle: sub });
    }
    return ship;
  }

  findPioneerSpot() {
    if (this.settlements.length >= 6 || this.landPoints.length === 0) return null;
    const minDist = Math.min(this.width, this.height) * 0.23;
    const candidates = this.landPoints.filter((p) => (
      p.e >= 0.47 && p.e <= 0.66 &&
      this.settlements.every((s) => Math.hypot(s.x - p.x, s.y - p.y) > minDist)
    ));
    return candidates.length > 0 ? this.rng.pick(candidates) : null;
  }

  dispatchAirship() {
    const hubs = this.settlements.filter((s) => s.tier >= 2);
    this.manualDispatchCount++;
    const pioneerSpot = this.findPioneerSpot();
    const shouldPioneer = pioneerSpot && (
      hubs.length < 2 ||
      (this.airships.length >= 3 && this.manualDispatchCount % 3 === 0)
    );
    if (shouldPioneer && (hubs.length > 0 || this.settlements.length > 0)) {
      const origin = hubs.length > 0 ? this.rng.pick(hubs) : this.settlements[0];
      return this.spawnAirship(origin, pioneerSpot, { isPioneer: true, isExpress: false });
    }
    if (hubs.length >= 2) {
      const origin = this.rng.pick(hubs);
      const others = hubs.filter((h) => h.id !== origin.id);
      const dest = this.rng.pick(others);
      return this.spawnAirship(origin, dest, { isExpress: true, curveDir: this.manualDispatchCount % 2 === 0 ? 1 : -1 });
    }
    if (pioneerSpot && this.settlements.length > 0) {
      return this.spawnAirship(this.settlements[0], pioneerSpot, { isPioneer: true });
    }
    this.addChronicle("群岛暂无可启航的新航线或空闲锚地。");
    return null;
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
    for (const ship of this.airships) {
      if (Math.hypot(ship.x - x, ship.y - y) < 230) {
        ship.windBoost = 1.0;
        ship.state = "乘风疾航";
        ship.cargo = Math.min(60, ship.cargo + 6);
        boostedShips++;
        this.pendingEvents.push({ type: "airship_boost", x: ship.x, y: ship.y });
      }
    }
    if (resonated > 0) {
      this.addChronicle(`星潮脉动叩响了${this.sampleBiome(x, y)}附近的远古方尖碑。`);
    } else if (boostedShips > 0) {
      this.addChronicle(`星潮顺风托起了${boostedShips}艘光帆飞艇，金色航迹骤然明亮！`, true);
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
    scan(this.whales, 28); scan(this.airships, 18); scan(this.obelisks, 14);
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
    this.updateAirships(dt, daylight);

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
    let routesDirty = false;
    const hubs = this.settlements.filter((s) => s.tier >= 2);
    this.pioneerCooldown -= dt;

    for (const st of this.settlements) {
      st.age += dt; st.pulse += dt * 2.2; st.lightStored += dt * (0.65 + (1 - daylight) * 0.5);
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++; st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
        if (st.tier >= 2) routesDirty = true;
        if (st.tier === 2) {
          this.pulses.push({ x: st.x, y: st.y, radius: 10, maxRadius: 165, alpha: 0.8, color: "255, 214, 130" });
        }
      }
      if (st.tier >= 2 && hubs.length >= 2) {
        st.airshipTimer = (st.airshipTimer || 12) - dt;
        if (st.airshipTimer <= 0) {
          const maxPerHub = st.tier >= 3 ? 2 : 1;
          const activeFromHub = this.airships.filter((a) => !a.isPioneer && a.originId === st.id).length;
          if (activeFromHub < maxPerHub && this.airships.length < 8) {
            const others = hubs.filter((h) => h.id !== st.id);
            const target = this.rng.pick(others);
            this.spawnAirship(st, target, { curveDir: Math.random() < 0.5 ? 1 : -1 });
          }
          st.airshipTimer = st.tier >= 3 ? this.rng.range(18, 28) : this.rng.range(24, 36);
        }
      }
      if (st.tier >= 3 && this.pioneerCooldown <= 0 && this.settlements.length < 5 && this.airships.length < 9) {
        const spot = this.findPioneerSpot();
        if (spot) {
          this.spawnAirship(st, spot, { isPioneer: true });
          this.pioneerCooldown = 140;
        }
      }
    }
    if (routesDirty) this.rebuildTradeRoutes();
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

  updateAirships(dt, daylight) {
    // 航线热度自然衰减
    for (const r of this.tradeRoutes || []) {
      r.traffic = Math.max(0.22, r.traffic - dt * 0.035);
    }

    for (let i = this.airships.length - 1; i >= 0; i--) {
      const ship = this.airships[i];
      if (ship.windBoost > 0) {
        ship.windBoost = Math.max(0, ship.windBoost - dt * 0.22);
      }

      const eclipseSpeed = this.eclipseFactor > 0.2 ? 1 + this.eclipseFactor * 0.24 : 1;
      const seasonSpeed = this.season === 2 ? 0.9 : (this.season === 1 ? 1.12 : 1);
      const speedMult = (1 + ship.windBoost * 1.2) * eclipseSpeed * seasonSpeed;

      ship.progress += ship.speed * speedMult * dt;
      const t = Math.min(1, ship.progress);
      const pt = this.evalQuadratic(ship.sx, ship.sy, ship.cx, ship.cy, ship.tx, ship.ty, t);
      ship.x = pt.x;
      ship.y = pt.y;
      ship.angle = pt.angle;
      ship.energy = Math.round(t * 100);

      ship.trail.push({ x: ship.x, y: ship.y });
      const maxTrail = ship.windBoost > 0.1 || ship.isExpress ? 24 : 15;
      while (ship.trail.length > maxTrail) ship.trail.shift();

      // 天气与沧溟鲸灵生态互动
      let inRain = false;
      for (const z of this.rainZones) {
        if (Math.hypot(ship.x - z.x, ship.y - z.y) < z.radius) {
          inRain = true;
          ship.cargo = Math.min(60, ship.cargo + 1.8 * dt);
          break;
        }
      }
      let nearWhale = false;
      for (const w of this.whales) {
        if (Math.hypot(ship.x - w.x, ship.y - w.y) < 165) {
          nearWhale = true;
          ship.cargo = Math.min(60, ship.cargo + 1.2 * dt);
          break;
        }
      }

      if (ship.isPioneer) {
        ship.state = ship.windBoost > 0.15 ? "乘风开拓" : "开拓新屿";
      } else if (ship.windBoost > 0.15) {
        ship.state = "乘风疾航";
      } else if (nearWhale) {
        ship.state = "鲸歌伴航";
      } else if (inRain) {
        ship.state = "穿雨航行";
      } else if (ship.isExpress) {
        ship.state = "星陨急递";
      } else {
        ship.state = "巡海商贸";
      }

      if (ship.progress >= 1) {
        if (ship.isPioneer) {
          const tooClose = this.settlements.some((s) => Math.hypot(s.x - ship.tx, s.y - ship.ty) < 60);
          if (!tooClose && this.settlements.length < 8) {
            const newPort = this.foundSettlement(ship.tx, ship.ty, 1);
            if (newPort) {
              newPort.lightStored += 26;
              this.pulses.push({ x: newPort.x, y: newPort.y, radius: 10, maxRadius: 190, alpha: 0.9, color: "94, 230, 168" });
              for (let l = 0; l < 4; l++) {
                this.spawnLantern(newPort.x + this.rng.range(-18, 18), newPort.y - 6, "#5ee6a8");
              }
              this.pendingEvents.push({
                type: "airship_arrive",
                title: `🏝️ 新港落成 · ${newPort.name}`,
                subtitle: `开拓星舟「${ship.name}」在${this.sampleBiome(newPort.x, newPort.y)}燃起新的灯塔`
              });
            }
          }
          if (this.selectedEntity === ship) this.selectedEntity = null;
          this.airships.splice(i, 1);
          continue;
        }

        const origin = this.settlements.find((s) => s.id === ship.originId);
        const dest = this.settlements.find((s) => s.id === ship.destId);
        if (!dest) {
          if (this.selectedEntity === ship) this.selectedEntity = null;
          this.airships.splice(i, 1);
          continue;
        }

        const delivered = Math.round(ship.cargo);
        dest.lightStored += delivered;
        dest.tradeCount = (dest.tradeCount || 0) + 1;
        if (origin) {
          origin.lightStored += 5;
          origin.tradeCount = (origin.tradeCount || 0) + 1;
        }
        ship.deliveredCount = (ship.deliveredCount || 0) + 1;
        this.totalTrades++;

        const routeKey = origin ? (origin.id < dest.id ? `${origin.id}-${dest.id}` : `${dest.id}-${origin.id}`) : "";
        const route = (this.tradeRoutes || []).find((r) => r.key === routeKey);
        if (route) route.traffic = Math.min(1.5, route.traffic + 0.55);

        this.pulses.push({ x: dest.x, y: dest.y, radius: 6, maxRadius: 68, alpha: 0.65, color: "255, 214, 130" });
        if (daylight < 0.35 || this.eclipseFactor > 0.3 || ship.isExpress) {
          this.spawnLantern(dest.x + this.rng.range(-10, 10), dest.y - 6, ship.color || "#ffcf7c");
        }

        if (ship.isExpress || this.totalTrades === 1 || this.totalTrades % 3 === 0) {
          this.addChronicle(`「${ship.name}」抵达${dest.name}，交付【${ship.goods}】+${delivered} 光晶。`, ship.isExpress);
        }
        this.pendingEvents.push({
          type: "airship_arrive",
          quiet: !ship.isExpress && this.totalTrades > 1,
          title: ship.isExpress ? `✦ 急递靠港 · ${dest.name}` : `⛵ 商艇抵港 · ${dest.name}`,
          subtitle: `「${ship.name}」交付【${ship.goods}】，城邦光晶 +${delivered}`
        });

        // 返航或转航至另一座二阶以上天港
        const nextHubs = this.settlements.filter((s) => s.tier >= 2 && s.id !== dest.id);
        const nextDest = origin && origin.tier >= 2 && Math.random() < 0.72 ? origin : this.rng.pick(nextHubs);
        if (!nextDest) {
          if (this.selectedEntity === ship) this.selectedEntity = null;
          this.airships.splice(i, 1);
          continue;
        }
        const nearCrystal = this.starCrystals.some((sc) => Math.hypot(sc.x - dest.x, sc.y - dest.y) < 220);
        const nearKinObelisk = this.obelisks.some((ob) => ob.awake && ob.blessing.id === "kin" && Math.hypot(ob.x - dest.x, ob.y - dest.y) < 280);
        ship.originId = dest.id;
        ship.destId = nextDest.id;
        ship.originName = dest.name;
        ship.destName = nextDest.name;
        ship.sx = dest.x;
        ship.sy = dest.y;
        ship.tx = nextDest.x;
        ship.ty = nextDest.y;
        ship.curveDir = -ship.curveDir;
        const curve = this.computeRouteCurve(ship.sx, ship.sy, ship.tx, ship.ty, ship.curveDir);
        ship.cx = curve.cx;
        ship.cy = curve.cy;
        ship.progress = 0;
        ship.trail = [{ x: dest.x, y: dest.y }];
        ship.isExpress = nearCrystal || nearKinObelisk;
        ship.cargo = Math.round((dest.tier >= 3 ? 28 : 20) * (ship.isExpress ? 1.6 : 1));
        ship.goods = ship.isExpress ? `星陨${dest.specialty}` : dest.specialty;
        ship.color = ship.isExpress ? "#fff0a8" : (dest.emblemColor || "#ffcf7c");
        ship.whisper = this.rng.pick(WHISPERS.airship);
      }
    }
  }
}

window.AetherisWorld = AetherisWorld;