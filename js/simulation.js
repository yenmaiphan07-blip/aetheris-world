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

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "远古方尖碑的低鸣，好像在回应星潮脉动。"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。"],
  obeliskDormant: ["符文蒙尘，正等待第一束共鸣的微光……", "碑身深处传来遥远而沉静的脉动。", "若微民或星潮靠近，沉睡的星盘或许会重燃。"],
  starShard: ["自天穹坠落的炽热星骸，仍在低吟。", "微民若能采回此晶，城邦便会跃升新阶。"]
};

const OBELISK_NAMES = ["苍穹星柱", "潮汐古碑", "青冥日晷", "琉璃祭坛", "朔光方尖碑", "幽海铭石"];
const OBELISK_BLESSINGS = [
  "灵光滋养 · 周边光孢加速繁盛",
  "潮汐指引 · 聚落光晶稳步汇聚",
  "星脉共振 · 唤醒跨岛灵能连线",
  "汐灵庇佑 · 引来浮游光灵栖息",
  "苍穹回响 · 夜间放飞祈愿灯笼"
];
const OBELISK_POEMS = [
  "「双星交错于无垠之海，微光落处，浮屿便学会了呼吸。」",
  "「凡仰望极光之人，终将在石碑间织出连接群岛的星河。」",
  "「鲸灵衔来深海之梦，筑光者以灯火回应天穹的凝视。」",
  "「流星并非陨落，而是远古星辰写给此界的灼热诗行。」",
  "「当琥珀阳隐入青冥月影，沉睡的每一粒光孢都会苏醒歌唱。」",
  "「石纹铭记潮涨潮落，唯愿炉火长明，岁岁不息。」"
];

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
    this.obelisks = []; this.meteors = []; this.starShards = [];
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.chronicles = []; this.history = [];
    this.historyTimer = 0; this.entityIdCounter = 1;
    this.selectedEntity = null;

    // 天象与事件队列
    this.eclipseTimer = 115;
    this.eclipseActive = false;
    this.eclipseProgress = 0;
    this.eclipseDuration = 28;
    this.eclipsePeakFired = false;
    this.meteorShowerTimer = 42;
    this.meteorShowerRemaining = 0;
    this.meteorSpawnCooldown = 0;
    this.lanternTimer = 0;
    this.pendingEvents = [];

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.seedInitialLife();
    this.generateObelisks();
    this.spawnWhale();
    this.addChronicle("创世纪开启：双星「琥珀阳」与「青冥月」照亮浮空群岛。", true);
    this.addChronicle(`第 2 纪元异象：${this.obelisks.length} 座远古星辰遗迹现身群岛，静待星潮与微民唤醒。`, true);
  }

  resize(width, height) {
    const sx = width / Math.max(1, this.width), sy = height / Math.max(1, this.height);
    this.width = width; this.height = height;
    const scalePos = (arr) => { for (const item of arr) { item.x *= sx; item.y *= sy; } };
    scalePos(this.flora); scalePos(this.wisps); scalePos(this.shardwings); scalePos(this.kin);
    scalePos(this.settlements); scalePos(this.rainZones); scalePos(this.lanterns); scalePos(this.whales);
    scalePos(this.obelisks); scalePos(this.starShards);
    for (const m of this.meteors) {
      m.x *= sx; m.y *= sy; m.tx *= sx; m.ty *= sy;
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

  triggerTidePulse(x, y) {
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1, color: "92, 225, 230" });
    for (const f of this.flora) { if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30); }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y); if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22); w.vx += ((w.x - x) / d) * 38; w.vy += ((w.y - y) / d) * 38;
      }
    }
    let chargedAny = false;
    for (const o of this.obelisks) {
      if (!o.awakened && Math.hypot(o.x - x, o.y - y) < 230) {
        o.charge = Math.min(100, o.charge + 55);
        chargedAny = true;
        if (o.charge >= 100) this.awakenObelisk(o);
      }
    }
    this.addChronicle(
      chargedAny
        ? `星潮脉动激荡于${this.sampleBiome(x, y)}，远古遗迹应声共鸣！`
        : `星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`
    );
  }

  generateObelisks() {
    this.obelisks = [];
    const targetCount = 5;
    const minSpacing = Math.max(115, Math.min(this.width, this.height) * 0.22);
    const pool = [];
    for (let gy = 8; gy < this.gridH - 8; gy += 3) {
      for (let gx = 8; gx < this.gridW - 8; gx += 3) {
        const e = this.elevation[gy * this.gridW + gx];
        if ((e >= 0.64 && e <= 0.92) || (e >= 0.46 && e <= 0.60) || (e >= 0.31 && e <= 0.39)) {
          pool.push({ x: ((gx + 0.5) / this.gridW) * this.width, y: ((gy + 0.5) / this.gridH) * this.height, e });
        }
      }
    }
    // 优先挑选高地与特色地貌
    const peaks = pool.filter((p) => p.e >= 0.64);
    const others = pool.filter((p) => p.e < 0.64);
    const ordered = [...peaks, ...others];

    const canPlace = (pt) => {
      if (pt.x < 70 || pt.x > this.width - 70 || pt.y < 84 || pt.y > this.height - 96) return false;
      for (const st of this.settlements) {
        if (Math.hypot(pt.x - st.x, pt.y - st.y) < 76) return false;
      }
      for (const ob of this.obelisks) {
        if (Math.hypot(pt.x - ob.x, pt.y - ob.y) < minSpacing) return false;
      }
      return true;
    };

    for (let attempt = 0; attempt < 180 && this.obelisks.length < targetCount && ordered.length > 0; attempt++) {
      const idx = attempt < 60 && peaks.length > 0
        ? Math.floor(this.rng.next() * peaks.length)
        : Math.floor(this.rng.next() * ordered.length);
      const pt = attempt < 60 && peaks.length > 0 ? peaks[idx] : ordered[idx];
      if (!pt || !canPlace(pt)) continue;
      const nIdx = this.obelisks.length;
      this.obelisks.push({
        id: this.entityIdCounter++,
        type: "obelisk",
        name: OBELISK_NAMES[nIdx % OBELISK_NAMES.length],
        x: pt.x,
        y: pt.y,
        biome: this.sampleBiome(pt.x, pt.y),
        charge: 0,
        awakened: false,
        awakenTime: 0,
        phase: this.rng.range(0, Math.PI * 2),
        blessing: OBELISK_BLESSINGS[nIdx % OBELISK_BLESSINGS.length],
        poem: OBELISK_POEMS[nIdx % OBELISK_POEMS.length],
        state: "沉睡静默",
        whisper: this.rng.pick(WHISPERS.obeliskDormant),
        links: []
      });
    }

    // 令距离首个聚落最近的方尖碑预先微弱苏醒，开场即可直观感知共鸣进度环
    if (this.obelisks.length > 0 && this.settlements.length > 0) {
      const ref = this.settlements[0];
      let closest = this.obelisks[0];
      let minD = Math.hypot(closest.x - ref.x, closest.y - ref.y);
      for (const ob of this.obelisks) {
        const d = Math.hypot(ob.x - ref.x, ob.y - ref.y);
        if (d < minD) { minD = d; closest = ob; }
      }
      closest.charge = 66;
      closest.state = "共鸣渐醒";
    }
  }

  awakenObelisk(ob) {
    if (ob.awakened) return;
    ob.awakened = true;
    ob.charge = 100;
    ob.awakenTime = this.elapsed;
    ob.state = "星脉觉醒";
    ob.whisper = "「古碑重燃，灵脉正回应你的凝视。」";

    this.pulses.push({ x: ob.x, y: ob.y, radius: 10, maxRadius: 270, alpha: 1, color: "255, 229, 153", lineWidth: 3.0 });
    for (let i = 0; i < 6; i++) {
      this.spawnLantern(ob.x + this.rng.range(-24, 24), ob.y + this.rng.range(-10, 10));
    }
    this.recomputeLeylines();
    this.pendingEvents.push({ type: "obeliskAwaken" });
    this.addChronicle(`远古遗迹「${ob.name}」觉醒于${ob.biome}！碑铭：${ob.poem}`, true);
  }

  recomputeLeylines() {
    const awakened = this.obelisks.filter((o) => o.awakened);
    for (const o of this.obelisks) o.links = [];
    if (awakened.length < 2) return;
    for (const a of awakened) {
      const sorted = awakened
        .filter((b) => b.id !== a.id)
        .sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y));
      for (const b of sorted.slice(0, 2)) {
        if (!a.links.includes(b.id)) a.links.push(b.id);
        if (!b.links.includes(a.id)) b.links.push(a.id);
      }
    }
  }

  spawnLantern(x, y) {
    if (this.lanterns.length >= 60) return;
    const life = this.rng.range(7.5, 12.5);
    this.lanterns.push({
      x,
      y,
      speed: this.rng.range(10, 19),
      phase: this.rng.range(0, Math.PI * 2),
      life,
      maxLife: life
    });
  }

  spawnMeteor(targetX, targetY) {
    const tx = Math.max(40, Math.min(this.width - 40, targetX));
    const ty = Math.max(60, Math.min(this.height - 50, targetY));
    const startX = tx + this.rng.range(150, 290);
    const startY = ty - this.rng.range(180, 320);
    const speed = this.rng.range(360, 490);
    const hue = this.rng.pick([46, 185, 275]);
    this.meteors.push({ x: startX, y: startY, tx, ty, speed, hue, trail: [{ x: startX, y: startY }] });
  }

  summonMeteorShower(x, y, count = 5) {
    for (let i = 0; i < count; i++) {
      const ox = i === 0 ? 0 : this.rng.range(-125, 125);
      const oy = i === 0 ? 0 : this.rng.range(-85, 85);
      this.spawnMeteor(x + ox, y + oy);
    }
    this.pendingEvents.push({ type: "meteorImpact" });
    this.addChronicle(`星陨掠空：造物主于${this.sampleBiome(x, y)}上空唤降流星雨！`, true);
  }

  spawnStarShard(x, y) {
    if (this.starShards.length >= 26) return null;
    const shard = {
      id: this.entityIdCounter++,
      type: "starShard",
      name: "星陨晶簇",
      x,
      y,
      energy: this.rng.range(68, 95),
      maxEnergy: 95,
      hue: this.rng.pick([48, 182, 268]),
      phase: this.rng.range(0, Math.PI * 2),
      age: 0,
      state: "散发星能",
      whisper: this.rng.pick(WHISPERS.starShard)
    };
    this.starShards.push(shard);
    return shard;
  }

  triggerEclipse() {
    if (this.eclipseActive) return;
    this.eclipseActive = true;
    this.eclipseProgress = 0;
    this.eclipsePeakFired = false;
    this.pendingEvents.push({ type: "eclipseStart" });
    this.addChronicle("天象奇观：「琥珀阳」与「青冥月」交汇日食开启，光孢与星碑静待暴绽！", true);
  }

  getEclipseStrength() {
    if (!this.eclipseActive) return 0;
    return Math.max(0, Math.sin(this.eclipseProgress * Math.PI));
  }

  drainEvents() {
    if (this.pendingEvents.length === 0) return [];
    const out = this.pendingEvents;
    this.pendingEvents = [];
    return out;
  }

  addChronicle(text, highlight = false) {
    const timeLabel = `第${this.dayCount}昼夜 · ${this.getPhaseName()}`;
    this.chronicles.unshift({ text, timeLabel, highlight });
    if (this.chronicles.length > 36) this.chronicles.pop();
  }

  getDaylight() { const raw = Math.sin((this.timeOfDay - 0.25) * Math.PI * 2); return Math.max(0, Math.min(1, raw * 0.5 + 0.5)); }
  getAuroraStrength() { const night = 1 - this.getDaylight(); return Math.max(0, (night - 0.42) / 0.58); }
  getRainIntensity() { return Math.min(1, this.rainZones.length * 0.45); }
  getPhaseName() {
    if (this.eclipseActive && this.getEclipseStrength() > 0.35) return "双星日食";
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
    scan(this.whales, 28); scan(this.obelisks, 14); scan(this.settlements, 10);
    scan(this.starShards, 8); scan(this.kin); scan(this.shardwings); scan(this.wisps);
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

    this.updateEclipse(dt);
    this.updateMeteorsAndShards(dt);
    this.updateObelisks(dt);
    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    if (this.historyTimer += dt, this.historyTimer >= 1.2) {
      this.historyTimer = 0; this.history.push({ flora: this.flora.length, wisps: this.wisps.length, shardwings: this.shardwings.length, kin: this.kin.length });
      if (this.history.length > 60) this.history.shift();
    }
  }

  updateEclipse(dt) {
    if (!this.eclipseActive) {
      this.eclipseTimer -= dt;
      if (this.eclipseTimer <= 0) {
        this.triggerEclipse();
      }
      return;
    }
    this.eclipseProgress += dt / this.eclipseDuration;
    if (!this.eclipsePeakFired && this.eclipseProgress >= 0.48) {
      this.eclipsePeakFired = true;
      for (const f of this.flora) f.energy = Math.min(f.maxEnergy, f.energy + 38);
      for (const o of this.obelisks) {
        if (!o.awakened) {
          o.charge = Math.min(100, o.charge + 18);
          if (o.charge >= 100) this.awakenObelisk(o);
        }
      }
      for (const st of this.settlements) {
        for (let i = 0; i < 4; i++) this.spawnLantern(st.x + this.rng.range(-18, 18), st.y + this.rng.range(-10, 10));
      }
      this.pulses.push({ x: this.width * 0.5, y: this.height * 0.5, radius: 14, maxRadius: Math.max(this.width, this.height) * 0.55, alpha: 0.9, color: "255, 224, 150", lineWidth: 2.8 });
      this.addChronicle("双星日食抵达极盛：群岛光孢同步暴绽，万千灯笼飞向穹顶！", true);
    }
    if (this.eclipseProgress >= 1) {
      this.eclipseActive = false;
      this.eclipseProgress = 0;
      this.eclipseTimer = this.rng.range(180, 260);
      this.addChronicle("双星缓缓分离，天光重新洒满浮空群岛。");
    }
  }

  updateMeteorsAndShards(dt) {
    // 周期性自然流星雨
    this.meteorShowerTimer -= dt;
    if (this.meteorShowerTimer <= 0 && this.meteorShowerRemaining <= 0) {
      this.meteorShowerRemaining = 3 + Math.floor(this.rng.next() * 4);
      this.meteorSpawnCooldown = 0;
      this.meteorShowerTimer = this.rng.range(72, 118);
      this.addChronicle("天穹划过璀璨流星雨，星陨晶簇正坠向群岛。");
    }
    if (this.meteorShowerRemaining > 0) {
      this.meteorSpawnCooldown -= dt;
      if (this.meteorSpawnCooldown <= 0) {
        this.meteorShowerRemaining--;
        this.meteorSpawnCooldown = this.rng.range(0.55, 1.35);
        const pt = this.rng.pick(this.landPoints);
        const tx = pt ? pt.x + this.rng.range(-30, 30) : this.rng.range(90, this.width - 90);
        const ty = pt ? pt.y + this.rng.range(-30, 30) : this.rng.range(90, this.height - 90);
        this.spawnMeteor(tx, ty);
      }
    }

    // 推进流星轨迹与坠落
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      const dx = m.tx - m.x;
      const dy = m.ty - m.y;
      const dist = Math.hypot(dx, dy);
      const stepDist = m.speed * dt;
      if (dist <= stepDist + 4) {
        this.pulses.push({ x: m.tx, y: m.ty, radius: 6, maxRadius: 72, alpha: 0.9, color: m.hue < 90 ? "255, 224, 145" : "130, 232, 255", lineWidth: 2.0 });
        this.spawnStarShard(m.tx, m.ty);
        for (const f of this.flora) {
          if (Math.hypot(f.x - m.tx, f.y - m.ty) < 90) f.energy = Math.min(f.maxEnergy, f.energy + 22);
        }
        for (const o of this.obelisks) {
          if (!o.awakened && Math.hypot(o.x - m.tx, o.y - m.ty) < 130) {
            o.charge = Math.min(100, o.charge + 45);
            if (o.charge >= 100) this.awakenObelisk(o);
          }
        }
        this.pendingEvents.push({ type: "meteorImpact" });
        this.meteors.splice(i, 1);
      } else {
        m.x += (dx / dist) * stepDist;
        m.y += (dy / dist) * stepDist;
        m.trail.push({ x: m.x, y: m.y });
        if (m.trail.length > 10) m.trail.shift();
      }
    }

    // 更新星陨晶簇生命周期
    for (let i = this.starShards.length - 1; i >= 0; i--) {
      const s = this.starShards[i];
      s.age += dt;
      s.energy -= 0.4 * dt;
      if (s.energy <= 0 || s.age > 210) {
        if (this.selectedEntity === s) this.selectedEntity = null;
        this.starShards.splice(i, 1);
      }
    }
  }

  updateObelisks(dt) {
    for (const o of this.obelisks) {
      if (o.awakened) {
        // 觉醒遗迹持续滋养周边光孢与聚落
        for (const f of this.flora) {
          if (Math.hypot(f.x - o.x, f.y - o.y) < 155) f.energy = Math.min(f.maxEnergy, f.energy + 9 * dt);
        }
        for (const st of this.settlements) {
          if (Math.hypot(st.x - o.x, st.y - o.y) < 240) st.lightStored += 1.45 * dt;
        }
        if (Math.random() < dt * 0.14) {
          this.spawnLantern(o.x + this.rng.range(-14, 14), o.y - 8);
        }
      } else {
        let rate = this.eclipseActive ? 3.5 : 0;
        for (const k of this.kin) {
          if (Math.hypot(k.x - o.x, k.y - o.y) < 88) { rate += 14; break; }
        }
        for (const w of this.whales) {
          if (Math.hypot(w.x - o.x, w.y - o.y) < 145) { rate += 11; break; }
        }
        for (const wi of this.wisps) {
          if (Math.hypot(wi.x - o.x, wi.y - o.y) < 65) { rate += 3.5; break; }
        }
        if (rate > 0) {
          o.charge = Math.min(100, o.charge + rate * dt);
          if (o.charge > 20) o.state = "共鸣渐醒";
          if (o.charge >= 100) this.awakenObelisk(o);
        }
      }
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : (this.season === 1 ? 1.2 : (this.season === 2 ? 0.6 : 0.8));
    const eclipseBoost = this.eclipseActive ? 1.65 : 1;
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i]; f.age += dt;
      let rainBoost = 0;
      for (const z of this.rainZones) {
        if (Math.hypot(f.x - z.x, f.y - z.y) < z.radius) { rainBoost = 16; break; }
      }
      f.energy = Math.min(f.maxEnergy, f.energy + (2.4 + daylight * 4.5 + rainBoost) * dt * seasonBuff * eclipseBoost);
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
        for (let i = 0; i < 5; i++) this.spawnLantern(st.x + this.rng.range(-16, 16), st.y + this.rng.range(-8, 8));
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
      }
    }

    // 夜间、星寂季或日食时放飞浮光灯笼
    this.lanternTimer += dt;
    if (this.lanternTimer >= 2.2 && (daylight < 0.36 || this.season === 3 || this.eclipseActive)) {
      this.lanternTimer = 0;
      for (const st of this.settlements) {
        if (Math.random() < (this.eclipseActive ? 0.85 : 0.45)) {
          this.spawnLantern(st.x + this.rng.range(-14, 14), st.y - 4);
        }
      }
    }

    for (const k of this.kin) {
      k.age += dt; const home = this.settlements.find(s => s.id === k.homeId) || this.settlements[0]; if (!home) continue;
      let tx = home.x, ty = home.y;
      if (this.season === 3 && k.carrying < 6) {
        k.state = "晶塔祈祷";
      } else if (k.carrying >= 18) {
        k.state = k.carryingStar ? "献归星陨" : "归还光晶";
        const d = Math.hypot(home.x - k.x, home.y - k.y);
        if (d < 16) {
          home.lightStored += k.carryingStar ? k.carrying * 1.45 : k.carrying;
          k.carrying = 0;
          k.carryingStar = false;
          k.energy = Math.min(k.maxEnergy, k.energy + 18);
        }
      } else {
        // 优先采集附近的星陨晶簇
        let bestShard = null, bestShardDist = 175;
        for (const s of this.starShards) {
          const d = Math.hypot(s.x - k.x, s.y - k.y);
          if (d < bestShardDist) { bestShardDist = d; bestShard = s; }
        }
        if (bestShard) {
          tx = bestShard.x; ty = bestShard.y; k.state = "采撷星陨";
          if (bestShardDist < 14) {
            const take = Math.min(28 * dt, bestShard.energy);
            if (take > 0) {
              bestShard.energy -= take;
              k.carrying += take;
              k.carryingStar = true;
            }
          }
        } else {
          // 若有较近的沉睡遗迹，部分微民会前往巡礼唤醒
          let nearObelisk = null, nearObDist = 210;
          if (k.id % 3 === 0) {
            for (const o of this.obelisks) {
              if (!o.awakened) {
                const d = Math.hypot(o.x - k.x, o.y - k.y);
                if (d < nearObDist) { nearObDist = d; nearObelisk = o; }
              }
            }
          }
          if (nearObelisk) {
            tx = nearObelisk.x; ty = nearObelisk.y; k.state = "巡礼遗迹";
          } else {
            let bestFlora = null, bestDist = 145;
            for (const f of this.flora) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < bestDist) { bestDist = d; bestFlora = f; } }
            if (bestFlora) { tx = bestFlora.x; ty = bestFlora.y; k.state = "采集光晶"; if (bestDist < 13) { const take = Math.min(16 * dt, bestFlora.energy - 8); if (take > 0) { bestFlora.energy -= take; k.carrying += take; } } }
            else { k.state = "巡守聚落"; }
          }
        }
      }
      const dx = tx - k.x, dy = ty - k.y, dist = Math.hypot(dx, dy);
      if (dist > 2) { k.x += (dx / dist) * 25 * dt; k.y += (dy / dist) * 25 * dt; }
    }
  }
}

window.AetherisWorld = AetherisWorld;