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
const STARFALL_NAMES = ["曜星晶簇", "青冥陨核", "琥珀星髓", "苍穹碎玉", "流光星矿"];

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "天穹坠落的星矿正回应着炉火的呼唤！"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。", "当双星交叠，沧溟将为群岛吟唱旧日之歌。"],
  starfall: ["晶体内部仍回荡着穿越穹顶时的炽热星鸣。", "指尖触碰之处，双日的微光正沿晶面流淌。", "来自遥远星轨的余烬，正悄然滋养浮屿灵脉。", "微民们视它为苍穹赐予城邦的稀世星髓。"]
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
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.meteors = []; this.starfallShards = []; this.impactRings = [];
    this.eventQueue = [];

    this.meteorShowerTimer = 0;
    this.meteorSpawnAccum = 0;
    this.meteorFocus = null;
    this.nextMeteorCooldown = this.rng.range(9, 14);

    this.eclipseTimer = 0;
    this.eclipseDuration = 18;
    this.eclipseFade = 0;
    this.nextEclipseCooldown = this.rng.range(85, 120);
    this.lanternTimer = 0;

    this.chronicles = []; this.history = [];
    this.historyTimer = 0; this.entityIdCounter = 1;
    this.selectedEntity = null;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.seedInitialLife();
    this.spawnWhale();
    this.addChronicle("第 2 纪元开启：双星交轨之兆显现，星陨矿脉落于浮屿。", true);
  }

  resize(width, height) {
    const sx = width / Math.max(1, this.width), sy = height / Math.max(1, this.height);
    this.width = width; this.height = height;
    const scalePos = (arr) => { for (const item of arr) { item.x *= sx; item.y *= sy; } };
    scalePos(this.flora); scalePos(this.wisps); scalePos(this.shardwings); scalePos(this.kin);
    scalePos(this.settlements); scalePos(this.rainZones); scalePos(this.lanterns); scalePos(this.whales);
    scalePos(this.starfallShards); scalePos(this.impactRings);
    for (const m of this.meteors) {
      m.x *= sx; m.y *= sy; m.tx *= sx; m.ty *= sy; m.sx *= sx; m.sy *= sy;
      if (m.trail) { for (const t of m.trail) { t.x *= sx; t.y *= sy; } }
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
    // 创世初落 3 枚古老星陨矿脉，让新纪元特征立即可见可采撷
    const shardSpots = this.landPoints.filter((p) => p.e >= 0.46 && p.e <= 0.74);
    for (let i = 0; i < 3; i++) {
      const pt = this.rng.pick(shardSpots.length ? shardSpots : this.landPoints);
      if (pt) this.spawnStarfallShard(pt.x + this.rng.range(-18, 18), pt.y + this.rng.range(-18, 18));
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

  spawnStarfallShard(x, y, energy = null) {
    if (this.starfallShards.length >= 28) return null;
    const e = this.sampleElevation(x, y);
    if (e < 0.34) return null;
    const maxEnergy = 120;
    const shard = {
      id: this.entityIdCounter++,
      type: "starfall",
      name: this.rng.pick(STARFALL_NAMES),
      x: Math.max(18, Math.min(this.width - 18, x)),
      y: Math.max(18, Math.min(this.height - 18, y)),
      energy: energy !== null ? energy : this.rng.range(85, maxEnergy),
      maxEnergy,
      hue: this.rng.pick([44, 274, 188, 306]),
      purity: this.rng.pick(["星辉极纯", "凝芒稀世", "双蚀共鸣"]),
      phase: this.rng.range(0, Math.PI * 2),
      age: 0,
      state: "星辉辐射",
      whisper: this.rng.pick(WHISPERS.starfall)
    };
    this.starfallShards.push(shard);
    return shard;
  }

  spawnMeteor(targetX = null, targetY = null) {
    const hasTarget = typeof targetX === "number" && typeof targetY === "number";
    const tx = hasTarget ? Math.max(24, Math.min(this.width - 24, targetX)) : this.rng.range(this.width * 0.1, this.width * 0.9);
    const ty = hasTarget ? Math.max(24, Math.min(this.height - 24, targetY)) : this.rng.range(this.height * 0.12, this.height * 0.88);
    const sx = tx + this.rng.range(-290, -170);
    const sy = ty - this.rng.range(240, 380);
    const duration = this.rng.range(0.68, 1.05);
    const hue = this.rng.pick([42, 278, 190, 315]);
    this.meteors.push({
      x: sx, y: sy, sx, sy, tx, ty,
      t: 0, duration, hue,
      trail: [{ x: sx, y: sy }]
    });
    this.eventQueue.push({ type: "meteor_whoosh" });
  }

  triggerMeteorShower(x = null, y = null, count = 7, duration = 6.5) {
    this.meteorShowerTimer = Math.max(this.meteorShowerTimer, duration);
    this.meteorSpawnAccum = 0.2;
    this.meteorFocus = (typeof x === "number" && typeof y === "number") ? { x, y } : null;
    const immediate = Math.min(3, count);
    for (let i = 0; i < immediate; i++) {
      const tx = this.meteorFocus ? this.meteorFocus.x + this.rng.range(-125, 125) : null;
      const ty = this.meteorFocus ? this.meteorFocus.y + this.rng.range(-95, 95) : null;
      this.spawnMeteor(tx, ty);
    }
    const loc = this.meteorFocus ? `${this.sampleBiome(x, y)}上空` : "浮空群岛天幕";
    this.addChronicle(`流星雨划破${loc}，星陨碎晶正悄然坠落。`, true);
  }

  launchLantern(x, y, count = 1, hue = null) {
    for (let i = 0; i < count; i++) {
      if (this.lanterns.length >= 64) this.lanterns.shift();
      this.lanterns.push({
        x: x + this.rng.range(-14, 14),
        y: y + this.rng.range(-8, 8),
        speed: this.rng.range(11, 22),
        phase: this.rng.range(0, Math.PI * 2),
        hue: hue !== null ? hue : this.rng.pick([36, 44, 186, 286]),
        life: this.rng.range(8, 15),
        maxLife: 15
      });
    }
  }

  triggerEclipse(duration = 18) {
    const alreadyActive = this.eclipseTimer > 0;
    this.eclipseDuration = duration;
    this.eclipseTimer = duration;
    if (!alreadyActive) {
      this.addChronicle("天象奇观「双星日食」降临：琥珀阳与青冥月交叠，极光炽盛、全岛光孢同步暴绽！", true);
      this.eventQueue.push({ type: "eclipse_start" });
      for (const f of this.flora) {
        f.energy = Math.min(f.maxEnergy, f.energy + 28);
      }
      for (const st of this.settlements) {
        this.launchLantern(st.x, st.y, 4);
        this.pulses.push({ x: st.x, y: st.y, radius: 6, maxRadius: 140, alpha: 0.9 });
      }
      for (const wh of this.whales) {
        this.pulses.push({ x: wh.x, y: wh.y, radius: 12, maxRadius: 210, alpha: 0.95 });
      }
    }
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
    const k = { id: this.entityIdCounter++, type: "kin", name: this.generateName(), homeId, x, y, vx: 0, vy: 0, carrying: 0, carryingStarlight: false, energy: 100, maxEnergy: 120, age: 0, phase: this.rng.range(0, Math.PI * 2), state: "采集光晶", whisper: this.rng.pick(WHISPERS.kin) };
    this.kin.push(k); return k;
  }

  summonRain(x, y, radius = 115, duration = 12) {
    this.rainZones.push({ x, y, radius, life: duration, maxLife: duration, vx: this.rng.range(4, 12), vy: this.rng.range(-2, 3) });
    this.addChronicle(`灵雨降临在${this.sampleBiome(x, y)}上空，唤醒沉睡的光孢。`);
  }

  triggerTidePulse(x, y) {
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1 });
    for (const f of this.flora) { if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30); }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y); if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22); w.vx += ((w.x - x) / d) * 38; w.vy += ((w.y - y) / d) * 38;
      }
    }
    this.addChronicle(`星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`);
  }

  addChronicle(text, highlight = false) {
    const timeLabel = `第${this.dayCount}昼夜 · ${this.getPhaseName()}`;
    this.chronicles.unshift({ text, timeLabel, highlight });
    if (this.chronicles.length > 36) this.chronicles.pop();
  }

  getDaylight() { const raw = Math.sin((this.timeOfDay - 0.25) * Math.PI * 2); return Math.max(0, Math.min(1, raw * 0.5 + 0.5)); }
  getEclipseStrength() { return this.eclipseFade; }
  getAuroraStrength() { const night = 1 - this.getDaylight(); return Math.min(1, Math.max(0, (night - 0.34) / 0.66) + this.eclipseFade * 0.85); }
  getRainIntensity() { return Math.min(1, this.rainZones.length * 0.45); }
  getOmenName() {
    const parts = [];
    if (this.eclipseTimer > 0 || this.eclipseFade > 0.15) parts.push("双星日食");
    if (this.meteorShowerTimer > 0 || this.meteors.length > 0) parts.push("流星雨");
    return parts.join(" · ");
  }
  getPhaseName() {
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
    scan(this.whales, 28); scan(this.settlements, 10); scan(this.starfallShards, 8); scan(this.kin); scan(this.shardwings); scan(this.wisps);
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
    for (let i = this.impactRings.length - 1; i >= 0; i--) { const r = this.impactRings[i]; r.radius += 110 * dt; r.alpha = Math.max(0, 1 - r.radius / r.maxRadius); if (r.radius >= r.maxRadius) this.impactRings.splice(i, 1); }
    for (let i = this.lanterns.length - 1; i >= 0; i--) { const l = this.lanterns[i]; l.y -= l.speed * dt; l.x += Math.sin(this.elapsed * 1.4 + l.phase) * 9 * dt; l.life -= dt; if (l.life <= 0) this.lanterns.splice(i, 1); }

    this.updateCelestialEvents(dt, daylight);
    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    if (this.historyTimer += dt, this.historyTimer >= 1.2) {
      this.historyTimer = 0; this.history.push({ flora: this.flora.length, wisps: this.wisps.length, shardwings: this.shardwings.length, kin: this.kin.length, starfall: this.starfallShards.length });
      if (this.history.length > 60) this.history.shift();
    }
  }

  updateCelestialEvents(dt, daylight) {
    // 1. 双星日食生命周期与平滑淡入淡出
    if (this.eclipseTimer > 0) {
      this.eclipseTimer = Math.max(0, this.eclipseTimer - dt);
      this.eclipseFade = Math.min(1, this.eclipseFade + dt * 0.55);
      if (this.eclipseTimer === 0) {
        this.addChronicle("双星日食渐歇，琥珀阳与青冥月重归各自星轨。");
      }
    } else {
      this.eclipseFade = Math.max(0, this.eclipseFade - dt * 0.35);
      this.nextEclipseCooldown -= dt;
      if (this.nextEclipseCooldown <= 0) {
        this.triggerEclipse(18);
        this.nextEclipseCooldown = this.rng.range(150, 210);
      }
    }

    // 2. 流星雨周期触发
    if (this.meteorShowerTimer > 0) {
      this.meteorShowerTimer = Math.max(0, this.meteorShowerTimer - dt);
      this.meteorSpawnAccum -= dt;
      if (this.meteorSpawnAccum <= 0) {
        const tx = this.meteorFocus ? this.meteorFocus.x + this.rng.range(-155, 155) : null;
        const ty = this.meteorFocus ? this.meteorFocus.y + this.rng.range(-115, 115) : null;
        this.spawnMeteor(tx, ty);
        this.meteorSpawnAccum = this.rng.range(0.55, 1.1);
      }
      if (this.meteorShowerTimer === 0) {
        this.meteorFocus = null;
      }
    } else {
      this.nextMeteorCooldown -= dt;
      if (this.nextMeteorCooldown <= 0) {
        this.triggerMeteorShower(null, null, 6, this.rng.range(5.5, 8.5));
        this.nextMeteorCooldown = this.rng.range(55, 95);
      }
    }

    // 3. 流星飞行轨迹与陨落凝晶
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.t += dt / m.duration;
      const clamped = Math.min(1, m.t);
      const ease = 1 - Math.pow(1 - clamped, 1.35);
      m.x = m.sx + (m.tx - m.sx) * ease;
      m.y = m.sy + (m.ty - m.sy) * ease;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();

      if (m.t >= 1) {
        const isLand = this.sampleElevation(m.tx, m.ty) >= 0.34;
        this.impactRings.push({ x: m.tx, y: m.ty, radius: 6, maxRadius: isLand ? 96 : 68, alpha: 0.95, hue: m.hue });
        this.eventQueue.push({ type: "starfall_impact", isLand });
        if (isLand) {
          this.spawnStarfallShard(m.tx, m.ty);
          for (const f of this.flora) {
            if (Math.hypot(f.x - m.tx, f.y - m.ty) < 92) f.energy = Math.min(f.maxEnergy, f.energy + 20);
          }
          for (const w of this.wisps) {
            if (Math.hypot(w.x - m.tx, w.y - m.ty) < 110) w.energy = Math.min(w.maxEnergy, w.energy + 12);
          }
        }
        this.meteors.splice(i, 1);
      }
    }

    // 4. 更新星陨矿脉
    for (let i = this.starfallShards.length - 1; i >= 0; i--) {
      const sh = this.starfallShards[i];
      sh.age += dt;
      sh.energy = Math.min(sh.maxEnergy, sh.energy + this.eclipseFade * 3.5 * dt);
      if (sh.energy <= 0 || sh.age > 340) {
        if (this.selectedEntity === sh) this.selectedEntity = null;
        this.starfallShards.splice(i, 1);
      }
    }

    // 5. 夜间与天象期间聚落定期放飞浮光灯笼
    const nightOrOmen = daylight < 0.38 || this.eclipseFade > 0.25 || this.meteorShowerTimer > 0;
    if (nightOrOmen && this.settlements.length > 0) {
      this.lanternTimer += dt;
      const interval = this.eclipseFade > 0.25 ? 2.4 : 5.2;
      if (this.lanternTimer >= interval) {
        this.lanternTimer = 0;
        const st = this.rng.pick(this.settlements);
        if (st) this.launchLantern(st.x, st.y, 1);
      }
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : (this.season === 1 ? 1.2 : (this.season === 2 ? 0.6 : 0.8));
    const eclipseBloom = this.eclipseFade * 11;
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i]; f.age += dt;
      let rainBoost = 0;
      for (const z of this.rainZones) {
        if (Math.hypot(f.x - z.x, f.y - z.y) < z.radius) { rainBoost = 16; break; }
      }
      let starBoost = 0;
      for (const sh of this.starfallShards) {
        if (Math.hypot(f.x - sh.x, f.y - sh.y) < 90) { starBoost = 9; break; }
      }
      f.energy = Math.min(f.maxEnergy, f.energy + (2.4 + daylight * 4.5 + rainBoost + starBoost + eclipseBloom) * dt * seasonBuff);
      if (f.energy > 86 && this.flora.length < 220 && Math.random() < dt * (0.05 + this.eclipseFade * 0.08)) {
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
      let nearestShard = null, shardDist = 145;
      for (const sh of this.starfallShards) {
        const d = Math.hypot(sh.x - w.x, sh.y - w.y);
        if (d < shardDist) { shardDist = d; nearestShard = sh; }
      }
      let nearestFlora = null, floraDist = 175;
      for (const f of this.flora) { const d = Math.hypot(f.x - w.x, f.y - w.y); if (d < floraDist) { floraDist = d; nearestFlora = f; } }
      if (nearestShard && w.energy < 120 && shardDist < floraDist * 0.95) {
        const d = Math.max(1, shardDist);
        ax += ((nearestShard.x - w.x) / d) * 48; ay += ((nearestShard.y - w.y) / d) * 48;
        w.state = "星矿共鸣";
        if (d < 20) {
          w.energy = Math.min(w.maxEnergy, w.energy + 20 * dt);
        }
      } else if (nearestFlora) {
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
      st.age += dt; st.pulse += dt * 2.2; st.lightStored += dt * (0.65 + (1 - daylight) * 0.5 + this.eclipseFade * 0.8);
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++; st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        this.launchLantern(st.x, st.y, 4, 42);
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
      }
    }
    for (const k of this.kin) {
      k.age += dt; const home = this.settlements.find(s => s.id === k.homeId) || this.settlements[0]; if (!home) continue;
      let tx = home.x, ty = home.y;
      let moveSpeed = 24;
      if (this.season === 3 && k.carrying < 6 && !k.carryingStarlight) {
        k.state = "晶塔祈祷";
      } else if (k.carrying >= 18) {
        k.state = k.carryingStarlight ? "携星归城" : "归还光晶";
        moveSpeed = k.carryingStarlight ? 29 : 24;
        const d = Math.hypot(home.x - k.x, home.y - k.y);
        if (d < 16) {
          const multiplier = k.carryingStarlight ? 2.4 : 1;
          home.lightStored += k.carrying * multiplier;
          if (k.carryingStarlight) {
            this.launchLantern(home.x, home.y, 2, 46);
            k.carryingStarlight = false;
          }
          k.carrying = 0;
          k.energy = Math.min(k.maxEnergy, k.energy + 18);
        }
      } else {
        let bestShard = null, shardDist = 215;
        for (const sh of this.starfallShards) {
          const d = Math.hypot(sh.x - k.x, sh.y - k.y);
          if (d < shardDist) { shardDist = d; bestShard = sh; }
        }
        if (bestShard) {
          tx = bestShard.x; ty = bestShard.y; moveSpeed = 28;
          k.state = "采掘星陨";
          if (shardDist < 16) {
            const take = Math.min(20 * dt, bestShard.energy);
            if (take > 0) {
              bestShard.energy -= take;
              k.carrying += take;
              k.carryingStarlight = true;
            }
          }
        } else {
          let bestFlora = null, bestDist = 145;
          for (const f of this.flora) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < bestDist) { bestDist = d; bestFlora = f; } }
          if (bestFlora) { tx = bestFlora.x; ty = bestFlora.y; k.state = "采集光晶"; if (bestDist < 13) { const take = Math.min(16 * dt, bestFlora.energy - 8); if (take > 0) { bestFlora.energy -= take; k.carrying += take; } } }
          else { k.state = "巡守聚落"; }
        }
      }
      const dx = tx - k.x, dy = ty - k.y, dist = Math.hypot(dx, dy);
      if (dist > 2) { k.x += (dx / dist) * moveSpeed * dt; k.y += (dy / dist) * moveSpeed * dt; }
    }
  }
}

window.AetherisWorld = AetherisWorld;