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
const OBELISK_NAMES = ["星穹碑", "汐音柱", "玄曜塔", "青冥铭", "流光坛", "天枢印", "极光石", "古潮尖"];
const OBELISK_HUES = [184, 42, 266, 156, 332];
const OBELISK_VERSES = [
  "双星交汇之时，沉睡之石将复述灵海的第一声呼吸。",
  "潮汐托起浮屿，微光织成航路，凡仰望者皆获星辉。",
  "当青冥掩去琥珀，暗夜并非终结，而是万孢同绽之刻。",
  "以玄武为骨、以光晶为心，遗迹铭记着未曾熄灭的歌。",
  "每一颗坠落的星陨，都是苍穹递给微民的温暖火种。"
];
const OBELISK_BLESSINGS = ["灵脉滋养（周围光孢加速繁盛）", "星辉牵引（引导微民凝结光晶）", "极光共振（增强夜间灵能回涌）", "潮汐和鸣（安抚汐灵并汇聚光环）", "苍穹庇佑（双星日食充能加倍）"];

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "山巅的远古方尖碑，昨夜似乎闪过一丝星光。"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。", "若能集齐星陨晶矿，晶塔便能触及更高的天穹。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。"],
  obelisk_dormant: ["石碑表面的星纹冰凉而寂静，似乎在等待脉动、星陨或微民的吟唱。", "若有足够的光与声响靠近，这段沉睡千年的铭文将再次苏醒。"],
  obelisk_awake: ["星轨灵脉已经贯通，古老的祝福正缓缓流向每一座浮屿。", "方尖碑发出清越的低鸣，仿佛在回应苍穹之上的双星。"],
  starfall: ["天外坠落的星陨碎晶，正散发着清冽而充沛的星辉灵能。", "筑光微民视其为稀世瑰宝，采撷后可令聚落迅速繁盛。"]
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
    this.obelisks = []; this.starfalls = []; this.meteors = [];
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.particles = [];
    this.chronicles = []; this.history = [];
    this.pendingSounds = [];
    this.historyTimer = 0; this.entityIdCounter = 1;
    this.selectedEntity = null;

    this.eclipseTimer = 155;
    this.eclipseDuration = 0;
    this.eclipseMaxDuration = 24;
    this.eclipseStrength = 0;
    this.meteorShowerTimer = 68;
    this.meteorShowerRemaining = 0;
    this.openingMeteorSent = false;
    this.allAwakenedAnnounced = false;
    this.lastMeteorSoundAt = -10;

    this.generateStars();
    this.generateClouds();
    this.generateParticles();
    this.generateTerrain();
    this.seedInitialLife();
    this.generateObelisks();
    this.spawnWhale();
    this.addChronicle("创世纪开启：双星「琥珀阳」与「青冥月」照亮浮空群岛。", true);
    this.addChronicle("第 2 纪元异象：五座远古星辰方尖碑在玄武峰与浅海静候觉醒，星陨随时可能划破天穹。", true);
  }

  resize(width, height) {
    const sx = width / Math.max(1, this.width), sy = height / Math.max(1, this.height);
    this.width = width; this.height = height;
    const scalePos = (arr) => { for (const item of arr) { item.x *= sx; item.y *= sy; } };
    scalePos(this.flora); scalePos(this.wisps); scalePos(this.shardwings); scalePos(this.kin);
    scalePos(this.settlements); scalePos(this.rainZones); scalePos(this.lanterns); scalePos(this.whales);
    scalePos(this.obelisks); scalePos(this.starfalls); scalePos(this.particles);
    for (const m of this.meteors) {
      m.x *= sx; m.y *= sy; m.tx *= sx; m.ty *= sy; m.vx *= sx; m.vy *= sy;
      if (m.trail) for (const t of m.trail) { t.x *= sx; t.y *= sy; }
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

  generateParticles() {
    this.particles = [];
    for (let i = 0; i < 42; i++) {
      this.particles.push({
        x: this.rng.range(0, this.width),
        y: this.rng.range(0, this.height),
        vx: this.rng.range(4, 16),
        vy: this.rng.range(6, 22),
        r: this.rng.range(1.1, 2.8),
        phase: this.rng.range(0, Math.PI * 2),
        alpha: this.rng.range(0.28, 0.72),
        speed: this.rng.range(0.8, 1.9)
      });
    }
  }

  generateObelisks() {
    this.obelisks = [];
    this.starfalls = [];
    const poolHigh = [];
    const poolShallow = [];
    for (let gy = 8; gy < this.gridH - 8; gy += 3) {
      for (let gx = 10; gx < this.gridW - 10; gx += 3) {
        const e = this.elevation[gy * this.gridW + gx];
        const pt = { x: ((gx + 0.5) / this.gridW) * this.width, y: ((gy + 0.5) / this.gridH) * this.height, e };
        if (e >= 0.66) poolHigh.push(pt);
        else if (e >= 0.31 && e <= 0.43) poolShallow.push(pt);
      }
    }
    const minDist = Math.min(this.width, this.height) * 0.19;
    const chosen = [];
    const tryPick = (pool, maxCount) => {
      let guard = 0;
      while (chosen.length < maxCount && pool.length > 0 && guard < 120) {
        guard++;
        const pt = this.rng.pick(pool);
        if (!pt) break;
        const ok = chosen.every((c) => Math.hypot(c.x - pt.x, c.y - pt.y) >= minDist);
        const awayFromTown = this.settlements.every((st) => Math.hypot(st.x - pt.x, st.y - pt.y) >= 72);
        if (ok && awayFromTown) chosen.push(pt);
      }
    };
    tryPick(poolHigh, 3);
    tryPick(poolShallow, 5);
    if (chosen.length < 5) tryPick(this.landPoints, 5);

    const names = [...OBELISK_NAMES];
    chosen.slice(0, 5).forEach((pt, idx) => {
      const nIdx = Math.floor(this.rng.next() * names.length);
      const name = names.splice(nIdx, 1)[0] || `星碑${idx + 1}`;
      this.obelisks.push({
        id: this.entityIdCounter++,
        type: "obelisk",
        name,
        x: pt.x,
        y: pt.y,
        hue: OBELISK_HUES[idx % OBELISK_HUES.length],
        awakened: false,
        progress: idx === 0 ? 35 : this.rng.range(0, 14),
        maxProgress: 100,
        pulse: this.rng.range(0, Math.PI * 2),
        pulseTimer: this.rng.range(2, 6),
        age: 0,
        verse: OBELISK_VERSES[idx % OBELISK_VERSES.length],
        blessing: OBELISK_BLESSINGS[idx % OBELISK_BLESSINGS.length],
        state: "沉睡静默",
        whisper: this.rng.pick(WHISPERS.obelisk_dormant)
      });
    });

    // 预置 2 处远古星陨晶矿，开局立即可观、可采撷
    for (let i = 0; i < 2; i++) {
      const pt = this.rng.pick(this.landPoints);
      if (pt) this.spawnStarfall(pt.x + this.rng.range(-18, 18), pt.y + this.rng.range(-18, 18), 90, false);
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
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1, color: "rgba(92, 225, 230, " });
    for (const f of this.flora) { if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30); }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y); if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22); w.vx += ((w.x - x) / d) * 38; w.vy += ((w.y - y) / d) * 38;
      }
    }
    let resonated = 0;
    for (const ob of this.obelisks) {
      if (Math.hypot(ob.x - x, ob.y - y) < 220) {
        resonated++;
        this.chargeObelisk(ob, 58, "星潮脉动");
      }
    }
    for (const st of this.settlements) {
      if (Math.hypot(st.x - x, st.y - y) < 180) this.spawnLantern(st.x + this.rng.range(-10, 10), st.y - 8);
    }
    this.addChronicle(
      resonated > 0
        ? `星潮脉动激荡于${this.sampleBiome(x, y)}，远古方尖碑随之发出低沉共鸣。`
        : `星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`
    );
  }

  queueSound(kind) {
    if (this.pendingSounds.length < 6) this.pendingSounds.push(kind);
  }

  spawnLantern(x, y) {
    if (this.lanterns.length >= 48) return null;
    const item = {
      x,
      y,
      speed: this.rng.range(16, 30),
      phase: this.rng.range(0, Math.PI * 2),
      life: this.rng.range(9, 16),
      maxLife: 16,
      hue: this.rng.range(30, 52)
    };
    this.lanterns.push(item);
    return item;
  }

  spawnStarfall(x, y, energy = 85, logEvent = true) {
    const cx = Math.max(24, Math.min(this.width - 24, x));
    const cy = Math.max(24, Math.min(this.height - 24, y));
    if (this.starfalls.length >= 24) {
      let lowest = this.starfalls[0];
      for (const sf of this.starfalls) {
        if (sf.energy < lowest.energy) lowest = sf;
      }
      if (lowest) {
        lowest.energy = Math.min(lowest.maxEnergy, lowest.energy + 35);
        return lowest;
      }
    }
    const sf = {
      id: this.entityIdCounter++,
      type: "starfall",
      name: "星陨晶矿",
      x: cx,
      y: cy,
      energy,
      maxEnergy: 120,
      hue: this.rng.pick([46, 186, 272]),
      phase: this.rng.range(0, Math.PI * 2),
      age: 0,
      state: "星辉逸散",
      whisper: this.rng.pick(WHISPERS.starfall)
    };
    this.starfalls.push(sf);
    if (logEvent) {
      this.addChronicle(`星陨坠落于${this.sampleBiome(cx, cy)}，凝结出稀有的「星陨晶矿」。`);
    }
    return sf;
  }

  summonMeteor(targetX, targetY, silentLog = false) {
    const tx = Math.max(36, Math.min(this.width - 36, targetX));
    const ty = Math.max(36, Math.min(this.height - 36, targetY));
    const spanX = this.rng.range(180, 310);
    const spanY = this.rng.range(210, 340);
    const sx = tx - spanX;
    const sy = ty - spanY;
    const duration = this.rng.range(0.75, 1.1);
    const hue = this.rng.pick([42, 188, 308]);
    const meteor = {
      x: sx,
      y: sy,
      tx,
      ty,
      vx: spanX / duration,
      vy: spanY / duration,
      life: duration,
      maxLife: duration,
      hue,
      trail: [],
      silentLog
    };
    this.meteors.push(meteor);
    if (!silentLog && this.elapsed - this.lastMeteorSoundAt > 0.35) {
      this.lastMeteorSoundAt = this.elapsed;
      this.queueSound("meteor");
    }
    return meteor;
  }

  triggerMeteorShower(duration = 16) {
    this.meteorShowerRemaining = Math.max(this.meteorShowerRemaining, duration);
    this.meteorShowerTimer = this.rng.range(120, 170);
    this.addChronicle("天象奇观「星陨流星雨」划破灵海苍穹，坠落星辉滋养群岛！", true);
    this.queueSound("meteor");
  }

  triggerEclipse(duration = 24) {
    this.eclipseMaxDuration = duration;
    this.eclipseDuration = duration;
    this.eclipseTimer = this.rng.range(190, 250);
    for (const st of this.settlements) {
      for (let i = 0; i < 3; i++) {
        this.spawnLantern(st.x + this.rng.range(-18, 18), st.y - this.rng.range(4, 14));
      }
    }
    for (const f of this.flora) {
      f.energy = Math.min(f.maxEnergy, f.energy + 18);
    }
    this.addChronicle("罕见天象「双星日食」降临：琥珀阳与青冥月交汇，全岛光孢同步暴绽，微民放飞浮光灯笼祈愿！", true);
    this.queueSound("eclipse");
  }

  chargeObelisk(ob, amount, source = "探索") {
    if (!ob || ob.awakened) {
      if (ob && ob.awakened) {
        ob.pulseTimer = Math.min(ob.pulseTimer, 0.2);
      }
      return;
    }
    ob.progress = Math.min(ob.maxProgress, ob.progress + amount);
    ob.state = `共鸣充能 (${Math.floor(ob.progress)}%)`;
    if (ob.progress >= ob.maxProgress) {
      this.awakenObelisk(ob, source);
    }
  }

  awakenObelisk(ob, source = "星潮") {
    if (ob.awakened) return;
    ob.awakened = true;
    ob.progress = ob.maxProgress;
    ob.state = "星脉觉醒";
    ob.whisper = this.rng.pick(WHISPERS.obelisk_awake);
    this.pulses.push({ x: ob.x, y: ob.y, radius: 10, maxRadius: 260, alpha: 1, color: `hsla(${ob.hue}, 92%, 72%, ` });
    for (let i = 0; i < 4; i++) {
      this.spawnLantern(ob.x + this.rng.range(-14, 14), ob.y - 14);
    }
    this.addChronicle(`远古遗迹「${ob.name}」受${source}感召苏醒！铭文：“${ob.verse}”`, true);
    this.queueSound("obelisk");

    if (!this.allAwakenedAnnounced && this.obelisks.length > 0 && this.obelisks.every((o) => o.awakened)) {
      this.allAwakenedAnnounced = true;
      for (const st of this.settlements) {
        st.lightStored += 45;
        for (let i = 0; i < 4; i++) this.spawnLantern(st.x + this.rng.range(-20, 20), st.y - 10);
      }
      for (const o of this.obelisks) {
        this.pulses.push({ x: o.x, y: o.y, radius: 14, maxRadius: 310, alpha: 1, color: "rgba(255, 214, 128, " });
      }
      this.addChronicle("群星共鸣达成！五座远古方尖碑织就跨岛星轨灵脉，全境光晶与生态迎来黄金纪元！", true);
      this.queueSound("resonance");
    }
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
    const t = this.timeOfDay;
    if (t >= 0.18 && t < 0.32) return "琥珀晨曦"; if (t >= 0.32 && t < 0.68) return "金阳正午";
    if (t >= 0.68 && t < 0.82) return "绯红暮色"; return "青冥灵夜";
  }

  getSeasonName() { return SEASONS[this.season]; }
  getAwakenedObeliskCount() { return this.obelisks.filter((o) => o.awakened).length; }
  getCelestialEventName() {
    if (this.eclipseStrength > 0.12) return "双星日食";
    if (this.meteorShowerRemaining > 0) return "星陨流星雨";
    return "";
  }

  findEntityAt(x, y, maxDist = 36) {
    let best = null, bestDist = maxDist;
    const scan = (arr, bonus = 0) => {
      for (const e of arr) {
        const d = Math.hypot(e.x - x, e.y - y) - bonus;
        if (d < bestDist) { bestDist = d; best = e; }
      }
    };
    scan(this.whales, 28); scan(this.obelisks, 16); scan(this.settlements, 10); scan(this.starfalls, 7); scan(this.kin); scan(this.shardwings); scan(this.wisps);
    return best;
  }

  step(rawDt) {
    if (this.paused) return;
    const dt = Math.min(0.05, rawDt) * this.timeScale; this.elapsed += dt;
    this.timeOfDay += dt / 92;
    if (this.timeOfDay >= 1) { this.timeOfDay -= 1; this.dayCount += 1; }

    this.seasonProgress += dt / 300; // 每300秒一个季节
    if (this.seasonProgress >= 1) { this.seasonProgress = 0; this.season = (this.season + 1) % 4; this.addChronicle(`群岛进入「${this.getSeasonName()}」，法则气息悄然改变。`, true); }

    // 开局约 1.8 秒后送出一颗迎幕流星，呈现即时奇观
    if (!this.openingMeteorSent && this.elapsed >= 1.8) {
      this.openingMeteorSent = true;
      const target = this.rng.pick(this.landPoints) || { x: this.width * 0.52, y: this.height * 0.48 };
      this.summonMeteor(target.x, target.y, false);
    }

    // 双星日食与流星雨周期演化
    if (this.eclipseDuration > 0) {
      this.eclipseDuration = Math.max(0, this.eclipseDuration - dt);
      const p = 1 - this.eclipseDuration / Math.max(1, this.eclipseMaxDuration);
      this.eclipseStrength = p < 0.2 ? p / 0.2 : (p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1);
      if (this.eclipseDuration === 0) {
        this.eclipseStrength = 0;
        this.addChronicle("双星缓缓分离，琥珀阳的光芒重返浮空群岛。");
      }
    } else {
      this.eclipseStrength = Math.max(0, this.eclipseStrength - dt * 0.6);
      this.eclipseTimer -= dt;
      if (this.eclipseTimer <= 0) this.triggerEclipse(24);
    }

    if (this.meteorShowerRemaining > 0) {
      this.meteorShowerRemaining = Math.max(0, this.meteorShowerRemaining - dt);
      if (Math.random() < dt * 0.95) {
        const pt = Math.random() < 0.68 && this.landPoints.length > 0
          ? this.rng.pick(this.landPoints)
          : { x: this.rng.range(60, this.width - 60), y: this.rng.range(60, this.height - 60) };
        this.summonMeteor(pt.x, pt.y, true);
      }
    } else {
      this.meteorShowerTimer -= dt;
      if (this.meteorShowerTimer <= 0) this.triggerMeteorShower(16);
    }

    const daylight = this.getDaylight();
    const aurora = this.getAuroraStrength();
    for (const c of this.clouds) { c.x += c.speed * dt; if (c.x - c.rx > this.width) c.x = -c.rx; }

    // 四季环境粒子（花瓣/暖芒/霜雪/星尘）
    for (const p of this.particles) {
      const sway = Math.sin(this.elapsed * p.speed + p.phase) * 14;
      const windX = this.season === 3 ? p.vx * 0.35 : p.vx * (this.season === 2 ? 0.6 : 1);
      const driftY = this.season === 3 ? -p.vy * 0.32 : p.vy * (this.season === 2 ? 1.35 : 0.72);
      p.x += (windX + sway * 0.35) * dt;
      p.y += driftY * dt;
      if (p.x > this.width + 12) p.x = -12;
      if (p.x < -12) p.x = this.width + 12;
      if (p.y > this.height + 12) p.y = -12;
      if (p.y < -12) p.y = this.height + 12;
    }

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
      w.state = this.eclipseStrength > 0.3 ? "仰望双星" : "滋养群岛";
      // 巨兽滋养周围
      for (const f of this.flora) { if (Math.hypot(f.x - w.x, f.y - w.y) < 160) f.energy = Math.min(f.maxEnergy, f.energy + 15 * dt); }
    }

    // 更新远古星辰方尖碑
    for (const ob of this.obelisks) {
      ob.age += dt;
      ob.pulse += dt * (ob.awakened ? 2.6 : 1.1);
      if (!ob.awakened && this.eclipseStrength > 0.3) {
        this.chargeObelisk(ob, dt * 8.5 * this.eclipseStrength, "双星日食");
      }
      if (ob.awakened) {
        ob.pulseTimer -= dt;
        if (ob.pulseTimer <= 0) {
          ob.pulseTimer = this.allAwakenedAnnounced ? 5.5 : 8.5;
          this.pulses.push({ x: ob.x, y: ob.y, radius: 12, maxRadius: 125, alpha: 0.65, color: `hsla(${ob.hue}, 88%, 74%, ` });
        }
        for (const f of this.flora) {
          if (Math.hypot(f.x - ob.x, f.y - ob.y) < 145) {
            f.energy = Math.min(f.maxEnergy, f.energy + 7.5 * dt);
          }
        }
      }
    }

    // 更新坠落流星
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();
      if (m.life <= 0) {
        this.pulses.push({ x: m.tx, y: m.ty, radius: 6, maxRadius: 115, alpha: 0.95, color: `hsla(${m.hue}, 96%, 76%, ` });
        const elev = this.sampleElevation(m.tx, m.ty);
        if (elev >= 0.34 || !m.silentLog) {
          this.spawnStarfall(m.tx, m.ty, 92, !m.silentLog);
        }
        for (const f of this.flora) {
          if (Math.hypot(f.x - m.tx, f.y - m.ty) < 130) f.energy = Math.min(f.maxEnergy, f.energy + 22);
        }
        for (const ob of this.obelisks) {
          if (Math.hypot(ob.x - m.tx, ob.y - m.ty) < 155) this.chargeObelisk(ob, 46, "星陨冲击");
        }
        this.meteors.splice(i, 1);
      }
    }

    // 更新星陨晶矿
    for (let i = this.starfalls.length - 1; i >= 0; i--) {
      const sf = this.starfalls[i];
      sf.age += dt;
      for (const f of this.flora) {
        if (Math.hypot(f.x - sf.x, f.y - sf.y) < 95) f.energy = Math.min(f.maxEnergy, f.energy + 8 * dt);
      }
      if (sf.energy <= 1 || sf.age > 260) {
        if (this.selectedEntity === sf) this.selectedEntity = null;
        this.starfalls.splice(i, 1);
      }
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

    // 青冥灵夜或双星日食时聚落偶尔放飞浮光灯笼
    if ((aurora > 0.45 || this.eclipseStrength > 0.35) && Math.random() < dt * (0.28 + this.eclipseStrength * 0.6)) {
      const st = this.rng.pick(this.settlements);
      if (st) this.spawnLantern(st.x + this.rng.range(-14, 14), st.y - 8);
    }

    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    if (this.historyTimer += dt, this.historyTimer >= 1.2) {
      this.historyTimer = 0; this.history.push({ flora: this.flora.length, wisps: this.wisps.length, shardwings: this.shardwings.length, kin: this.kin.length });
      if (this.history.length > 60) this.history.shift();
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : (this.season === 1 ? 1.2 : (this.season === 2 ? 0.6 : 0.8));
    const eclipseBuff = 1 + this.eclipseStrength * 2.2;
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i]; f.age += dt;
      let rainBoost = 0;
      for (const z of this.rainZones) {
        if (Math.hypot(f.x - z.x, f.y - z.y) < z.radius) { rainBoost = 16; break; }
      }
      f.energy = Math.min(f.maxEnergy, f.energy + (2.4 + daylight * 4.5 + rainBoost) * dt * seasonBuff * eclipseBuff);
      if (f.energy > 86 && this.flora.length < 220 && Math.random() < dt * (0.05 + this.eclipseStrength * 0.08)) {
        const a = Math.random() * Math.PI * 2, r = this.rng.range(14, 34);
        if (this.spawnFlora(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r)) f.energy -= 32;
      }
      if (f.energy <= 0) this.flora.splice(i, 1);
    }
  }

  updateWisps(dt) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    for (let i = this.wisps.length - 1; i >= 0; i--) {
      const w = this.wisps[i]; w.age += dt; w.energy -= 2.0 * dt;
      let ax = Math.cos(this.elapsed * 0.7 + w.phase) * 10, ay = Math.sin(this.elapsed * 0.8 + w.phase) * 10;
      w.state = "随潮漂游";
      if (this.eclipseStrength > 0.25) {
        // 双星日食时汐灵绕岛屿灵脉起舞
        const dx = cx - w.x, dy = cy - w.y, d = Math.max(1, Math.hypot(dx, dy));
        ax += (-dy / d) * 38 * this.eclipseStrength + (dx / d) * 10 * this.eclipseStrength;
        ay += (dx / d) * 38 * this.eclipseStrength + (dy / d) * 10 * this.eclipseStrength;
        w.state = "蚀光旋舞";
      } else {
        let nearestFlora = null, floraDist = 175;
        for (const f of this.flora) { const d = Math.hypot(f.x - w.x, f.y - w.y); if (d < floraDist) { floraDist = d; nearestFlora = f; } }
        if (nearestFlora) {
          const d = Math.max(1, floraDist); ax += ((nearestFlora.x - w.x) / d) * 58; ay += ((nearestFlora.y - w.y) / d) * 58; w.state = "采撷光孢";
          if (d < 14) { const bite = Math.min(nearestFlora.energy, 38 * dt); nearestFlora.energy -= bite; w.energy = Math.min(w.maxEnergy, w.energy + bite * 1.35); }
        }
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
    const resonanceBonus = this.allAwakenedAnnounced ? 1.45 : 1;
    for (const st of this.settlements) {
      st.age += dt; st.pulse += dt * 2.2; st.lightStored += dt * (0.65 + (1 - daylight) * 0.5) * resonanceBonus;
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++; st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        for (let i = 0; i < 3; i++) this.spawnLantern(st.x + this.rng.range(-14, 14), st.y - 10);
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
      }
    }
    for (const k of this.kin) {
      k.age += dt; const home = this.settlements.find(s => s.id === k.homeId) || this.settlements[0]; if (!home) continue;
      let tx = home.x, ty = home.y;
      let speed = this.allAwakenedAnnounced ? 31 : 24;

      if (this.season === 3 && k.carrying < 6 && this.eclipseStrength < 0.25) {
        k.state = "晶塔祈祷";
      } else if (k.carrying >= 18) {
        k.state = k.carryingStarfall ? "运回星陨" : "归还光晶";
        const d = Math.hypot(home.x - k.x, home.y - k.y);
        if (d < 16) {
          home.lightStored += k.carrying * (k.carryingStarfall ? 1.8 : 1);
          k.carrying = 0;
          k.carryingStarfall = false;
          k.energy = Math.min(k.maxEnergy, k.energy + 18);
        }
      } else {
        let targetStar = null, starDist = 230;
        for (const sf of this.starfalls) {
          const d = Math.hypot(sf.x - k.x, sf.y - k.y);
          if (d < starDist && sf.energy > 4) { starDist = d; targetStar = sf; }
        }
        let targetOb = null, obDist = 185;
        for (const ob of this.obelisks) {
          if (!ob.awakened) {
            const d = Math.hypot(ob.x - k.x, ob.y - k.y);
            if (d < obDist) { obDist = d; targetOb = ob; }
          }
        }
        if (targetStar) {
          tx = targetStar.x; ty = targetStar.y; k.state = "采撷星陨";
          if (starDist < 15) {
            const take = Math.min(24 * dt, targetStar.energy);
            targetStar.energy -= take;
            k.carrying += take * 1.4;
            k.carryingStarfall = true;
          }
        } else if (targetOb && obDist < 165) {
          tx = targetOb.x; ty = targetOb.y; k.state = "解读碑文";
          if (obDist < 28) this.chargeObelisk(targetOb, 16 * dt, `微民「${k.name}」的吟唱`);
        } else {
          let bestFlora = null, bestDist = 145;
          for (const f of this.flora) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < bestDist) { bestDist = d; bestFlora = f; } }
          if (bestFlora) { tx = bestFlora.x; ty = bestFlora.y; k.state = "采集光晶"; if (bestDist < 13) { const take = Math.min(16 * dt, bestFlora.energy - 8); if (take > 0) { bestFlora.energy -= take; k.carrying += take; } } }
          else { k.state = "巡守聚落"; }
        }
      }

      // 路过沉睡方尖碑也会顺带唤醒
      for (const ob of this.obelisks) {
        if (!ob.awakened && Math.hypot(ob.x - k.x, ob.y - k.y) < 38) {
          this.chargeObelisk(ob, 10 * dt, `微民「${k.name}」`);
        }
      }

      const dx = tx - k.x, dy = ty - k.y, dist = Math.hypot(dx, dy);
      if (dist > 2) { k.x += (dx / dist) * speed * dt; k.y += (dy / dist) * speed * dt; }
    }
  }
}

window.AetherisWorld = AetherisWorld;