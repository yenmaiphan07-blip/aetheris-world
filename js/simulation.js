// 《汐光浮界 · Aetheris》核心生态、文明与物理模拟引擎（第 2 纪元 · 星碑初醒）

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

const OBELISK_PRESETS = [
  {
    name: "星穹碑 · 曜影",
    blessing: "光孢涌泉",
    blessingDesc: "周期催生周围光孢藻并加速盛放",
    inscription: "双星初照之夜，第一枚光孢落于玄武之上，化作不熄的翠绿星屑。",
    dormantWhisper: "碑面铭文沉睡在霜雾之中，静候星潮或旅人将其唤醒……",
    hue: 162,
    prefer: "high"
  },
  {
    name: "潮汐碑 · 寂澜",
    blessing: "汐灵安栖",
    blessingDesc: "温润汐灵之息，回复周围汐灵灵能并轻唤新影",
    inscription: "汐水无言，却替青冥月记下了每一只水母迁徙的航迹。",
    dormantWhisper: "青蓝色的符文若隐若现，似在应和远方灵海的低鸣。",
    hue: 192,
    prefer: "shallow"
  },
  {
    name: "晨曦碑 · 织火",
    blessing: "星炬引航",
    blessingDesc: "向最近聚落输送光晶，并在灵夜放飞浮光灯笼",
    inscription: "微民以晶为火，以塔为帆，在悬浮群岛上织出对抗长夜的暖光。",
    dormantWhisper: "石座残留着温热的微光，仿佛千年前炉火犹在。",
    hue: 38,
    prefer: "land"
  },
  {
    name: "沧溟碑 · 归歌",
    blessing: "沧溟回声",
    blessingDesc: "激发深海荧光涟漪，呼应鲸灵并振奋四方生灵",
    inscription: "巨兽游过之处，浅海苏醒，古老的鲸歌穿过云流回荡至今。",
    dormantWhisper: "贴近碑石，能听见来自灵海深处的悠远回响。",
    hue: 266,
    prefer: "shallow"
  },
  {
    name: "青冥碑 · 余响",
    blessing: "穹光护佑",
    blessingDesc: "安抚霜寂寒意，增幅聚落光晶与微民灵能共鸣",
    inscription: "当五碑同明，双星之光将在云海间连成最初的创世星图。",
    dormantWhisper: "穹顶星纹微颤，等待着最后一道星潮脉动。",
    hue: 215,
    prefer: "high"
  }
];

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "远古星碑上的符文似乎在呼唤我们前去朝拜。"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。", "沉睡的星碑，听见我的歌声了吗？"]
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
    this.obelisks = []; this.whaleRipples = []; this.seasonalMotes = [];
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.chronicles = []; this.history = []; this.pendingEvents = [];
    this.historyTimer = 0; this.entityIdCounter = 1;
    this.selectedEntity = null;
    this.grandResonanceActive = false;
    this.grandResonanceTimer = 0;
    this.lanternTimer = 0;

    this.generateStars();
    this.generateClouds();
    this.generateSeasonalMotes();
    this.generateTerrain();
    this.seedInitialLife();
    this.placeObelisks();
    this.spawnWhale();
    this.addChronicle("创世纪开启：双星「琥珀阳」与「青冥月」照亮浮空群岛。", true);
    this.addChronicle(`第 2 纪元降临：${this.obelisks.length} 座远古星碑于群岛与浅海间浮现，等待星潮或微民将其唤醒。`, true);
  }

  resize(width, height) {
    const sx = width / Math.max(1, this.width), sy = height / Math.max(1, this.height);
    this.width = width; this.height = height;
    const scalePos = (arr) => { for (const item of arr) { item.x *= sx; item.y *= sy; } };
    scalePos(this.flora); scalePos(this.wisps); scalePos(this.shardwings); scalePos(this.kin);
    scalePos(this.settlements); scalePos(this.rainZones); scalePos(this.lanterns); scalePos(this.whales);
    scalePos(this.obelisks); scalePos(this.whaleRipples); scalePos(this.seasonalMotes);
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

  generateSeasonalMotes() {
    this.seasonalMotes = [];
    for (let i = 0; i < 42; i++) {
      this.seasonalMotes.push({
        x: this.rng.range(0, this.width),
        y: this.rng.range(0, this.height),
        size: this.rng.range(1.3, 3.0),
        speedX: this.rng.range(8, 22),
        speedY: this.rng.range(6, 18),
        phase: this.rng.range(0, Math.PI * 2),
        alpha: this.rng.range(0.28, 0.68)
      });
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

  placeObelisks() {
    this.obelisks = [];
    const highPts = [];
    const shallowPts = [];
    const landPts = [];

    for (let gy = 8; gy < this.gridH - 8; gy += 3) {
      for (let gx = 10; gx < this.gridW - 10; gx += 3) {
        const e = this.elevation[gy * this.gridW + gx];
        const x = ((gx + 0.5) / this.gridW) * this.width;
        const y = ((gy + 0.5) / this.gridH) * this.height;
        if (x < this.width * 0.11 || x > this.width * 0.84 || y < this.height * 0.14 || y > this.height * 0.86) continue;
        if (e >= 0.69) highPts.push({ x, y, e });
        else if (e >= 0.29 && e <= 0.43) shallowPts.push({ x, y, e });
        else if (e >= 0.46 && e <= 0.68) landPts.push({ x, y, e });
      }
    }

    const baseMinDist = Math.min(this.width, this.height) * 0.21;
    const pickSpot = (pool) => {
      for (const scale of [1, 0.72, 0.45, 0.2]) {
        const minDist = baseMinDist * scale;
        const filtered = pool.filter((pt) => {
          for (const ob of this.obelisks) {
            if (Math.hypot(ob.x - pt.x, ob.y - pt.y) < minDist) return false;
          }
          for (const st of this.settlements) {
            if (Math.hypot(st.x - pt.x, st.y - pt.y) < 56) return false;
          }
          return true;
        });
        if (filtered.length > 0) return this.rng.pick(filtered);
      }
      return pool.length > 0 ? this.rng.pick(pool) : null;
    };

    const allFallback = [...highPts, ...landPts, ...shallowPts];
    for (let i = 0; i < OBELISK_PRESETS.length; i++) {
      const preset = OBELISK_PRESETS[i];
      let pool = preset.prefer === "high" ? highPts : (preset.prefer === "shallow" ? shallowPts : landPts);
      if (pool.length < 3) pool = allFallback;
      let spot = pickSpot(pool);
      if (!spot) spot = pickSpot(allFallback);
      if (!spot) {
        spot = { x: this.width * (0.2 + i * 0.14), y: this.height * (0.3 + ((i % 2) * 0.34)) };
      }
      const ob = {
        id: this.entityIdCounter++,
        type: "obelisk",
        presetIndex: i,
        name: preset.name,
        blessing: preset.blessing,
        blessingDesc: preset.blessingDesc,
        inscription: preset.inscription,
        dormantWhisper: preset.dormantWhisper,
        whisper: preset.dormantWhisper,
        hue: preset.hue,
        x: spot.x,
        y: spot.y,
        charge: 0,
        maxCharge: 100,
        energy: 0,
        maxEnergy: 100,
        awakened: false,
        awakenedOrder: 0,
        pulsePhase: this.rng.range(0, Math.PI * 2),
        blessingTimer: this.rng.range(0, 2.5),
        state: "沉睡",
        age: 0
      };
      this.obelisks.push(ob);
    }

    // 让距离首个聚落最近的一座星碑微弱感应，开局即可看见符文呼应
    if (this.obelisks.length > 0 && this.settlements.length > 0) {
      const st = this.settlements[0];
      let closest = this.obelisks[0], bestD = Infinity;
      for (const ob of this.obelisks) {
        const d = Math.hypot(ob.x - st.x, ob.y - st.y);
        if (d < bestD) { bestD = d; closest = ob; }
      }
      closest.charge = 26;
      closest.energy = 26;
      closest.state = "微光初现";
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
    const w = { id: this.entityIdCounter++, type: "whale", name: "沧溟鲸灵", x: this.width * 0.5, y: this.height * 0.7, vx: 5, vy: 0, energy: 1000, maxEnergy: 1000, age: 0, angle: 0, phase: 0, rippleTimer: 0, state: "深海巡游", whisper: this.rng.pick(WHISPERS.whale) };
    this.whales.push(w);
    return w;
  }

  spawnLantern(x, y, hue = 36) {
    if (this.lanterns.length >= 52) return null;
    const l = {
      x: x + this.rng.range(-10, 10),
      y: y + this.rng.range(-6, 4),
      speed: this.rng.range(12, 24),
      phase: this.rng.range(0, Math.PI * 2),
      life: this.rng.range(7, 13),
      maxLife: 13,
      hue,
      size: this.rng.range(2.2, 3.6)
    };
    this.lanterns.push(l);
    return l;
  }

  foundSettlement(x, y) {
    if (this.settlements.length >= 8) return null;
    const prefix = this.rng.pick(SETTLEMENT_PREFIX);
    const settlement = { id: this.entityIdCounter++, type: "settlement", baseName: prefix, name: `${prefix}${SETTLEMENT_SUFFIX[0]}`, x, y, tier: 1, lightStored: 25, age: 0, pulse: this.rng.range(0, Math.PI * 2), whisper: this.rng.pick(WHISPERS.settlement) };
    this.settlements.push(settlement);
    for (let i = 0; i < 4; i++) this.spawnKin(x + this.rng.range(-18, 18), y + this.rng.range(-18, 18), settlement.id);
    this.addChronicle(`筑光微民在${this.sampleBiome(x, y)}点亮了新聚落「${settlement.name}」。`, true);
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

  awakenObelisk(ob, sourceLabel = "星潮脉动") {
    if (!ob || ob.awakened) return false;
    ob.awakened = true;
    ob.charge = ob.maxCharge;
    ob.energy = ob.maxEnergy;
    ob.state = "已觉醒";
    ob.whisper = ob.inscription;
    const order = this.getAwakenedObeliskCount();
    ob.awakenedOrder = order;

    this.pulses.push({ x: ob.x, y: ob.y, radius: 10, maxRadius: 230, alpha: 1, hue: ob.hue });
    this.whaleRipples.push({ x: ob.x, y: ob.y, r: 16, maxR: 130, alpha: 0.72, hue: ob.hue });
    for (let i = 0; i < 6; i++) this.spawnLantern(ob.x, ob.y, ob.hue);
    this.addChronicle(`星碑觉醒：「${ob.name}」因${sourceLabel}重燃星光（${order}/${this.obelisks.length}）！铭文：“${ob.inscription}”`, true);
    this.pendingEvents.push({ type: "obelisk_awaken", order });

    if (this.obelisks.length > 0 && order === this.obelisks.length && !this.grandResonanceActive) {
      this.grandResonanceActive = true;
      this.grandResonanceTimer = 18;
      this.addChronicle(`群星归位！全部 ${order} 座星碑连结成创世星图，穹光大共鸣降临浮空群岛！`, true);
      for (const st of this.settlements) {
        st.lightStored += 35;
        for (let i = 0; i < 4; i++) this.spawnLantern(st.x, st.y, 40);
      }
      for (const f of this.flora) f.energy = Math.min(f.maxEnergy, f.energy + 35);
      for (const w of this.wisps) w.energy = Math.min(w.maxEnergy, w.energy + 35);
      for (const k of this.kin) k.energy = Math.min(k.maxEnergy, k.energy + 25);
      this.pendingEvents.push({ type: "grand_resonance" });
    }
    return true;
  }

  triggerTidePulse(x, y) {
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1, hue: 184 });
    for (const f of this.flora) { if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30); }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y); if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22); w.vx += ((w.x - x) / d) * 38; w.vy += ((w.y - y) / d) * 38;
      }
    }
    let resonated = false;
    for (const ob of this.obelisks) {
      const d = Math.hypot(ob.x - x, ob.y - y);
      if (d < 220) {
        resonated = true;
        if (!ob.awakened) {
          ob.charge = Math.min(ob.maxCharge, ob.charge + 58);
          ob.energy = ob.charge;
          ob.state = ob.charge >= 60 ? "共鸣将醒" : "微光初现";
          this.pulses.push({ x: ob.x, y: ob.y, radius: 12, maxRadius: 96, alpha: 0.85, hue: ob.hue });
          if (ob.charge >= ob.maxCharge) {
            this.awakenObelisk(ob, "星潮脉动");
          } else {
            this.addChronicle(`星潮触及「${ob.name}」，碑面符文共鸣升至 ${Math.floor(ob.charge)}%。`);
          }
        } else {
          ob.blessingTimer = Math.max(ob.blessingTimer, 6.0);
          this.pulses.push({ x: ob.x, y: ob.y, radius: 12, maxRadius: 150, alpha: 0.78, hue: ob.hue });
          this.spawnLantern(ob.x, ob.y, ob.hue);
        }
      }
    }
    if (!resonated) {
      this.addChronicle(`星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`);
    }
  }

  consumeEvents() {
    if (this.pendingEvents.length === 0) return [];
    const list = this.pendingEvents.slice();
    this.pendingEvents.length = 0;
    return list;
  }

  addChronicle(text, highlight = false) {
    const timeLabel = `第${this.dayCount}昼夜 · ${this.getPhaseName()}`;
    this.chronicles.unshift({ text, timeLabel, highlight });
    if (this.chronicles.length > 36) this.chronicles.pop();
  }

  getDaylight() { const raw = Math.sin((this.timeOfDay - 0.25) * Math.PI * 2); return Math.max(0, Math.min(1, raw * 0.5 + 0.5)); }
  getAuroraStrength() { const night = 1 - this.getDaylight(); return Math.max(0, (night - 0.35) / 0.65); }
  getRainIntensity() { return Math.min(1, this.rainZones.length * 0.45); }
  getPhaseName() {
    const t = this.timeOfDay;
    if (t >= 0.18 && t < 0.32) return "琥珀晨曦"; if (t >= 0.32 && t < 0.68) return "金阳正午";
    if (t >= 0.68 && t < 0.82) return "绯红暮色"; return "青冥灵夜";
  }

  getSeasonName() { return SEASONS[this.season]; }
  getAwakenedObeliskCount() {
    let n = 0;
    for (const o of this.obelisks) if (o.awakened) n++;
    return n;
  }

  hasEntity(ent) {
    if (!ent) return false;
    const map = {
      obelisk: this.obelisks,
      whale: this.whales,
      settlement: this.settlements,
      kin: this.kin,
      shardwing: this.shardwings,
      wisp: this.wisps
    };
    const arr = map[ent.type];
    return Array.isArray(arr) && arr.includes(ent);
  }

  findEntityAt(x, y, maxDist = 36) {
    let best = null, bestDist = maxDist;
    const scan = (arr, bonus = 0) => {
      for (const e of arr) {
        const d = Math.hypot(e.x - x, e.y - y) - bonus;
        if (d < bestDist) { bestDist = d; best = e; }
      }
    };
    scan(this.obelisks, 18); scan(this.whales, 28); scan(this.settlements, 10); scan(this.kin); scan(this.shardwings); scan(this.wisps);
    return best;
  }

  step(rawDt) {
    if (this.paused) return;
    const dt = Math.min(0.05, rawDt) * this.timeScale; this.elapsed += dt;
    this.timeOfDay += dt / 92;
    if (this.timeOfDay >= 1) { this.timeOfDay -= 1; this.dayCount += 1; }

    this.seasonProgress += dt / 300; // 每300秒一个季节
    if (this.seasonProgress >= 1) { this.seasonProgress = 0; this.season = (this.season + 1) % 4; this.addChronicle(`群岛进入「${this.getSeasonName()}」，法则气息悄然改变。`, true); }

    if (this.grandResonanceActive && this.grandResonanceTimer > 0) {
      this.grandResonanceTimer = Math.max(0, this.grandResonanceTimer - dt);
    }

    const daylight = this.getDaylight();
    for (const c of this.clouds) { c.x += c.speed * dt; if (c.x - c.rx > this.width) c.x = -c.rx; }

    // 更新巨兽与海面荧光涟漪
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
      for (const f of this.flora) { if (Math.hypot(f.x - w.x, f.y - w.y) < 160) f.energy = Math.min(f.maxEnergy, f.energy + 15 * dt); }
      w.rippleTimer = (w.rippleTimer || 0) + dt;
      if (w.rippleTimer >= 1.35) {
        w.rippleTimer = 0;
        if (this.whaleRipples.length < 24) {
          this.whaleRipples.push({ x: w.x, y: w.y, r: 22, maxR: 112, alpha: 0.42, hue: 196 });
        }
      }
    }
    this.updateWhaleRipples(dt);
    this.updateSeasonalMotes(dt);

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

    // 青冥灵夜从聚落与觉醒星碑放飞浮光灯笼
    if (daylight < 0.36) {
      this.lanternTimer += dt;
      if (this.lanternTimer >= 2.2) {
        this.lanternTimer = 0;
        if (this.settlements.length > 0 && Math.random() < 0.65) {
          const st = this.rng.pick(this.settlements);
          this.spawnLantern(st.x, st.y, 38);
        }
        const awake = this.obelisks.filter((o) => o.awakened);
        if (awake.length > 0 && Math.random() < 0.55) {
          const ob = this.rng.pick(awake);
          this.spawnLantern(ob.x, ob.y, ob.hue);
        }
      }
    }

    this.updateObelisks(dt, daylight);
    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    if (this.historyTimer += dt, this.historyTimer >= 1.2) {
      this.historyTimer = 0; this.history.push({ flora: this.flora.length, wisps: this.wisps.length, shardwings: this.shardwings.length, kin: this.kin.length });
      if (this.history.length > 60) this.history.shift();
    }
  }

  updateWhaleRipples(dt) {
    for (let i = this.whaleRipples.length - 1; i >= 0; i--) {
      const rp = this.whaleRipples[i];
      rp.r += 34 * dt;
      rp.alpha = Math.max(0, (1 - rp.r / rp.maxR) * 0.45);
      if (rp.r >= rp.maxR) this.whaleRipples.splice(i, 1);
    }
  }

  updateSeasonalMotes(dt) {
    const s = this.season;
    const xMult = s === 2 ? 0.5 : (s === 3 ? 0.25 : 0.85);
    const yMult = s === 2 ? 1.15 : (s === 1 ? -0.35 : (s === 3 ? -0.18 : 0.55));
    for (const m of this.seasonalMotes) {
      m.x += (m.speedX * xMult + Math.sin(this.elapsed * 0.9 + m.phase) * 9) * dt;
      m.y += (m.speedY * yMult + Math.cos(this.elapsed * 0.7 + m.phase) * 4) * dt;
      if (m.x > this.width + 12) m.x = -12;
      if (m.x < -12) m.x = this.width + 12;
      if (m.y > this.height + 12) m.y = -12;
      if (m.y < -12) m.y = this.height + 12;
    }
  }

  updateObelisks(dt, daylight) {
    const interval = this.grandResonanceActive ? 3.2 : 5.6;
    for (const ob of this.obelisks) {
      ob.age += dt;
      ob.pulsePhase += dt * (ob.awakened ? 2.4 : 1.1);
      if (!ob.awakened) {
        let chargingSource = null;
        for (const w of this.whales) {
          if (Math.hypot(w.x - ob.x, w.y - ob.y) < 175) {
            ob.charge += 12 * dt;
            chargingSource = "沧溟鲸歌";
            ob.state = "鲸歌共鸣";
            break;
          }
        }
        let nearKin = 0;
        for (const k of this.kin) {
          if (Math.hypot(k.x - ob.x, k.y - ob.y) < 64) nearKin++;
        }
        if (nearKin > 0) {
          ob.charge += (4.5 + nearKin * 3.5) * dt;
          if (!chargingSource) {
            chargingSource = "微民巡礼";
            ob.state = "微民祈礼";
          }
        }
        if (!chargingSource) {
          ob.state = ob.charge >= 60 ? "共鸣将醒" : (ob.charge > 10 ? "微光初现" : "沉睡");
        }
        ob.energy = Math.min(ob.maxCharge, ob.charge);
        if (ob.charge >= ob.maxCharge) {
          this.awakenObelisk(ob, chargingSource || "星穹共鸣");
        }
      } else {
        ob.blessingTimer += dt;
        if (ob.blessingTimer >= interval) {
          ob.blessingTimer = 0;
          if (ob.blessing === "光孢涌泉") {
            for (const f of this.flora) {
              if (Math.hypot(f.x - ob.x, f.y - ob.y) < 190) f.energy = Math.min(f.maxEnergy, f.energy + 18);
            }
            const a = this.rng.range(0, Math.PI * 2), r = this.rng.range(18, 68);
            this.spawnFlora(ob.x + Math.cos(a) * r, ob.y + Math.sin(a) * r);
          } else if (ob.blessing === "汐灵安栖") {
            for (const w of this.wisps) {
              if (Math.hypot(w.x - ob.x, w.y - ob.y) < 200) w.energy = Math.min(w.maxEnergy, w.energy + 16);
            }
            if (this.wisps.length < 48 && Math.random() < 0.35) this.spawnWisp(ob.x + this.rng.range(-24, 24), ob.y + this.rng.range(-24, 24));
          } else if (ob.blessing === "星炬引航") {
            let nearest = null, bestD = Infinity;
            for (const st of this.settlements) {
              const d = Math.hypot(st.x - ob.x, st.y - ob.y);
              if (d < bestD) { bestD = d; nearest = st; }
            }
            if (nearest) nearest.lightStored += 4;
            if (daylight < 0.55) this.spawnLantern(ob.x, ob.y, ob.hue);
          } else if (ob.blessing === "沧溟回声") {
            if (this.whaleRipples.length < 24) this.whaleRipples.push({ x: ob.x, y: ob.y, r: 12, maxR: 120, alpha: 0.48, hue: ob.hue });
            for (const f of this.flora) {
              if (Math.hypot(f.x - ob.x, f.y - ob.y) < 170) f.energy = Math.min(f.maxEnergy, f.energy + 12);
            }
          } else {
            for (const st of this.settlements) st.lightStored += 1.6;
            for (const k of this.kin) {
              if (Math.hypot(k.x - ob.x, k.y - ob.y) < 240) k.energy = Math.min(k.maxEnergy, k.energy + 10);
            }
          }
        }
      }
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : (this.season === 1 ? 1.2 : (this.season === 2 ? 0.6 : 0.8));
    const resonanceBuff = this.grandResonanceActive ? 1.25 : 1.0;
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i]; f.age += dt;
      let rainBoost = 0;
      for (const z of this.rainZones) {
        if (Math.hypot(f.x - z.x, f.y - z.y) < z.radius) { rainBoost = 16; break; }
      }
      f.energy = Math.min(f.maxEnergy, f.energy + (2.4 + daylight * 4.5 + rainBoost) * dt * seasonBuff * resonanceBuff);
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
        for (let i = 0; i < 4; i++) this.spawnLantern(st.x, st.y, 40);
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
      }
    }

    const dormantObelisks = this.obelisks.filter((o) => !o.awakened);
    for (const k of this.kin) {
      k.age += dt; const home = this.settlements.find(s => s.id === k.homeId) || this.settlements[0]; if (!home) continue;
      let tx = home.x, ty = home.y;

      // 部分微民会向附近的沉睡星碑朝拜巡礼（星寂季尤为积极）
      let pilgrimOb = null;
      if (dormantObelisks.length > 0 && k.carrying < 6 && (this.season === 3 || k.id % 3 === 0)) {
        const searchRadius = this.season === 3 ? 420 : 210;
        let bestD = searchRadius;
        for (const ob of dormantObelisks) {
          const d = Math.hypot(ob.x - k.x, ob.y - k.y);
          if (d < bestD) { bestD = d; pilgrimOb = ob; }
        }
      }

      if (pilgrimOb) {
        tx = pilgrimOb.x; ty = pilgrimOb.y;
        k.state = "巡礼星碑";
      } else if (this.season === 3 && k.carrying < 6) {
        k.state = "晶塔祈祷";
      } else if (k.carrying >= 18) {
        k.state = "归还光晶"; const d = Math.hypot(home.x - k.x, home.y - k.y); if (d < 16) { home.lightStored += k.carrying; k.carrying = 0; k.energy = Math.min(k.maxEnergy, k.energy + 18); }
      } else {
        let bestFlora = null, bestDist = 145;
        for (const f of this.flora) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < bestDist) { bestDist = d; bestFlora = f; } }
        if (bestFlora) { tx = bestFlora.x; ty = bestFlora.y; k.state = "采集光晶"; if (bestDist < 13) { const take = Math.min(16 * dt, bestFlora.energy - 8); if (take > 0) { bestFlora.energy -= take; k.carrying += take; } } }
        else { k.state = "巡守聚落"; }
      }
      const dx = tx - k.x, dy = ty - k.y, dist = Math.hypot(dx, dy);
      if (dist > (pilgrimOb ? 22 : 2)) {
        const spd = pilgrimOb ? 22 : 24;
        k.x += (dx / dist) * spd * dt; k.y += (dy / dist) * spd * dt;
      }
    }
  }
}

window.AetherisWorld = AetherisWorld;