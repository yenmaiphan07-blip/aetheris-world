// 《汐光浮界 · Aetheris》核心生态、文明与物理模拟引擎（第 2 纪元 · 星陨遗迹 · 双星日食）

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

const OBELISK_NAMES = ["曜辰方尖碑", "玄潮古碑", "青冥铭碑", "浮星祭柱", "栖光神石"];
const OBELISK_SLEEP_WHISPERS = [
  "石面铭文沉睡在潮汐低语之中，静候微民参悟或星潮唤醒。",
  "微弱的蓝紫星纹沿碑棱明灭，仿佛在等待双星再度交叠。",
  "碑底刻着远古航路图，尚需灵能注入方能通连灵脉。"
];
const OBELISK_POEMS = [
  "双日垂环照孤屿，千载灵脉自此苏醒。",
  "星辰坠入潮汐之渊，化作永不熄灭的灯火。",
  "听啊，四方古碑同频共振，海面正铺开银河。",
  "凡筑光者，终将以微尘之辉点亮苍穹。",
  "沧溟低吟，极光落笔，写下浮界的新诗行。"
];

const WHISPERS = {
  wisp: ["双日的潮汐正在呼唤远方的光孢……", "乘着青冥月的微风漂流真安心。", "刚才那阵灵雨的味道像碎裂的星尘。", "星陨坠落之处，连海雾都闪着甜光。", "要离那些红色晶翼远一点才行。"],
  shardwing: ["高空的风流清晰地映出下方游弋的微光。", "双翼划过极光时，水晶会发出低鸣。", "巡视群岛是掠影一族古老的本能。", "今日的猎场比昨日更加丰饶。"],
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说玄武峰上的古老方尖碑开始发光了！", "流星坠下的晶簇，能让整座晶塔亮上好几个昼夜。", "每当极光垂落，长老便会讲述创世之夜的故事。"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月与琥珀阳的轨道偏角。", "观测台记录到远古遗迹的微弱共鸣波形。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。", "当双星交叠，我将与古碑一同咏唱。"],
  starshard: ["温热的星核晶体，仍在散逸着高空流火的余韵。", "它来自双星轨道之外，蕴含极纯的潮汐光能。"]
};

class AetherisWorld {
  constructor(width, height, seed = 20261221) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.seed = seed;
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

    this.gridW = 160;
    this.gridH = 96;
    this.elevation = new Float32Array(this.gridW * this.gridH);
    this.moisture = new Float32Array(this.gridW * this.gridH);
    this.landPoints = [];

    this.flora = [];
    this.wisps = [];
    this.shardwings = [];
    this.kin = [];
    this.settlements = [];
    this.whales = [];
    this.obelisks = [];
    this.meteors = [];
    this.starShards = [];
    this.rainZones = [];
    this.raindrops = [];
    this.pulses = [];
    this.lanterns = [];
    this.whaleRipples = [];
    this.ambientParticles = [];
    this.stars = [];
    this.clouds = [];
    this.chronicles = [];
    this.history = [];
    this.pendingAudioEvents = [];

    this.eclipse = { active: false, intensity: 0, timer: 0, duration: 28, cooldown: 85 };
    this.meteorShower = { active: false, life: 0, cooldown: 28, spawnTimer: 0 };
    this.convergence = { active: false, timer: 0, celebrated: false };
    this.lanternTimer = 0;
    this.whaleRippleTimer = 0;
    this.historyTimer = 0;
    this.entityIdCounter = 1;
    this.selectedEntity = null;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.seedInitialLife();
    this.generateObelisks();
    this.seedAmbientParticles();
    this.spawnWhale();
    this.addChronicle("第 2 纪元开启：远古星辰遗迹现世，双星日食与流星雨降临浮空群岛。", true);
  }

  resize(width, height) {
    const newW = Math.max(1, width);
    const newH = Math.max(1, height);
    const sx = newW / Math.max(1, this.width);
    const sy = newH / Math.max(1, this.height);
    this.width = newW;
    this.height = newH;
    const scalePos = (arr) => {
      for (const item of arr) {
        item.x *= sx;
        item.y *= sy;
      }
    };
    scalePos(this.flora);
    scalePos(this.wisps);
    scalePos(this.shardwings);
    scalePos(this.kin);
    scalePos(this.settlements);
    scalePos(this.obelisks);
    scalePos(this.starShards);
    scalePos(this.rainZones);
    scalePos(this.lanterns);
    scalePos(this.whales);
    scalePos(this.whaleRipples);
    scalePos(this.ambientParticles);
    for (const w of this.wisps) {
      if (w.trail) {
        for (const t of w.trail) {
          t.x *= sx;
          t.y *= sy;
        }
      }
    }
    for (const m of this.meteors) {
      m.x *= sx;
      m.y *= sy;
      m.targetX *= sx;
      m.targetY *= sy;
      for (const t of m.trail) {
        t.x *= sx;
        t.y *= sy;
      }
    }
    this.generateStars();
    this.rebuildLandPoints();
  }

  queueAudio(kind) {
    if (this.pendingAudioEvents.length < 16) {
      this.pendingAudioEvents.push(kind);
    }
  }

  drainAudioEvents() {
    if (this.pendingAudioEvents.length === 0) return [];
    const copy = this.pendingAudioEvents.slice();
    this.pendingAudioEvents.length = 0;
    return copy;
  }

  generateName() {
    return this.rng.pick(NAME_SYLLABLES_A) + this.rng.pick(NAME_SYLLABLES_B);
  }

  generateStars() {
    this.stars = [];
    const rng = new SeededRandom(this.seed + 303);
    for (let i = 0; i < 125; i++) {
      this.stars.push({
        x: rng.next() * this.width,
        y: rng.next() * this.height,
        r: rng.range(0.6, 2.2),
        phase: rng.range(0, Math.PI * 2),
        speed: rng.range(0.8, 2.6)
      });
    }
  }

  generateClouds() {
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      this.clouds.push({
        x: this.rng.range(0, this.width),
        y: this.rng.range(this.height * 0.08, this.height * 0.88),
        rx: this.rng.range(90, 190),
        ry: this.rng.range(28, 56),
        speed: this.rng.range(4, 11),
        alpha: this.rng.range(0.04, 0.1)
      });
    }
  }

  seedAmbientParticles() {
    this.ambientParticles = [];
    for (let i = 0; i < 42; i++) {
      this.ambientParticles.push({
        x: this.rng.range(0, this.width),
        y: this.rng.range(0, this.height),
        vx: this.rng.range(-8, 12),
        vy: this.rng.range(6, 18),
        r: this.rng.range(1.2, 2.8),
        phase: this.rng.range(0, Math.PI * 2),
        alpha: this.rng.range(0.28, 0.72)
      });
    }
  }

  generateTerrain() {
    const anchors = [
      { x: 0.28, y: 0.48, r: 0.24, w: 0.96 },
      { x: 0.56, y: 0.42, r: 0.26, w: 1.0 },
      { x: 0.72, y: 0.65, r: 0.21, w: 0.9 },
      { x: 0.40, y: 0.72, r: 0.17, w: 0.82 },
      { x: 0.18, y: 0.28, r: 0.14, w: 0.72 }
    ];
    for (let gy = 0; gy < this.gridH; gy++) {
      const ny = gy / (this.gridH - 1);
      for (let gx = 0; gx < this.gridW; gx++) {
        const nx = gx / (this.gridW - 1);
        let mask = 0;
        for (const a of anchors) {
          const dx = (nx - a.x) * 1.15;
          const dy = ny - a.y;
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
        if (e >= 0.44 && e <= 0.85) {
          this.landPoints.push({
            x: ((gx + 0.5) / this.gridW) * this.width,
            y: ((gy + 0.5) / this.gridH) * this.height,
            e
          });
        }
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
    if (e < 0.28) return "深空灵海";
    if (e < 0.39) return "晶簇浅海";
    if (e < 0.44) return "星尘浅滩";
    if (e < 0.61) return "浮光苔原";
    if (e < 0.77) return "绯红林冠";
    return "灰烬玄武峰";
  }

  generateObelisks() {
    this.obelisks = [];
    const targetCount = 4;
    const minDist = Math.min(this.width, this.height) * 0.22;
    const highs = this.landPoints.filter((p) => p.e >= 0.6);
    const pool = highs.length >= 6 ? highs : this.landPoints;
    if (pool.length === 0) return;

    const hues = [188, 272, 42, 318];
    let tries = 0;

    // 优先在初始聚落附近适度距离安置第一座遗迹，让微民能够自然探索觉醒
    if (this.settlements.length > 0) {
      const home = this.settlements[0];
      const near = this.landPoints.filter((p) => {
        const d = Math.hypot(p.x - home.x, p.y - home.y);
        return d >= 65 && d <= Math.min(this.width, this.height) * 0.24;
      });
      if (near.length > 0) {
        const pt = this.rng.pick(near);
        this.obelisks.push({
          id: this.entityIdCounter++,
          type: "obelisk",
          name: OBELISK_NAMES[0],
          x: pt.x,
          y: pt.y,
          progress: 18,
          maxProgress: 100,
          awakened: false,
          beamAlpha: 0,
          pulse: this.rng.range(0, Math.PI * 2),
          hue: hues[0],
          state: "微弱共鸣",
          poem: OBELISK_POEMS[0],
          whisper: OBELISK_SLEEP_WHISPERS[0]
        });
      }
    }

    while (this.obelisks.length < targetCount && tries < 180) {
      tries++;
      const pt = this.rng.pick(tries < 110 ? pool : this.landPoints);
      if (!pt) break;
      const tooClose = this.obelisks.some((o) => Math.hypot(o.x - pt.x, o.y - pt.y) < minDist);
      const onTown = this.settlements.some((s) => Math.hypot(s.x - pt.x, s.y - pt.y) < 42);
      if (tooClose || onTown) continue;
      const idx = this.obelisks.length;
      this.obelisks.push({
        id: this.entityIdCounter++,
        type: "obelisk",
        name: OBELISK_NAMES[idx % OBELISK_NAMES.length],
        x: pt.x,
        y: pt.y,
        progress: 0,
        maxProgress: 100,
        awakened: false,
        beamAlpha: 0,
        pulse: this.rng.range(0, Math.PI * 2),
        hue: hues[idx % hues.length],
        state: "沉睡中",
        poem: OBELISK_POEMS[idx % OBELISK_POEMS.length],
        whisper: OBELISK_SLEEP_WHISPERS[idx % OBELISK_SLEEP_WHISPERS.length]
      });
    }
  }

  seedInitialLife() {
    for (let i = 0; i < 85; i++) {
      const pt = this.rng.pick(this.landPoints);
      if (pt) this.spawnFlora(pt.x + this.rng.range(-12, 12), pt.y + this.rng.range(-12, 12));
    }
    for (let i = 0; i < 24; i++) {
      this.spawnWisp(
        this.rng.range(this.width * 0.15, this.width * 0.85),
        this.rng.range(this.height * 0.18, this.height * 0.82)
      );
    }
    for (let i = 0; i < 6; i++) {
      this.spawnShardwing(
        this.rng.range(this.width * 0.1, this.width * 0.9),
        this.rng.range(this.height * 0.1, this.height * 0.9)
      );
    }
    const candidates = this.landPoints.filter((p) => p.e >= 0.48 && p.e <= 0.66);
    if (candidates.length > 0) {
      const first = this.rng.pick(candidates);
      this.foundSettlement(first.x, first.y);
      const far = candidates.filter(
        (p) => Math.hypot(p.x - first.x, p.y - first.y) > Math.min(this.width, this.height) * 0.28
      );
      if (far.length > 0) {
        const second = this.rng.pick(far);
        this.foundSettlement(second.x, second.y);
      }
    }
  }

  spawnFlora(x, y) {
    if (this.flora.length >= 240) return null;
    const e = this.sampleElevation(x, y);
    if (e < 0.41 || e > 0.82) return null;
    const item = {
      id: this.entityIdCounter++,
      type: "flora",
      x,
      y,
      energy: this.rng.range(28, 55),
      maxEnergy: 100,
      hue: e > 0.61 ? this.rng.range(315, 355) : this.rng.range(145, 185),
      phase: this.rng.range(0, Math.PI * 2),
      age: 0
    };
    this.flora.push(item);
    return item;
  }

  spawnWisp(x, y) {
    if (this.wisps.length >= 90) return null;
    const angle = this.rng.range(0, Math.PI * 2);
    const wisp = {
      id: this.entityIdCounter++,
      type: "wisp",
      name: this.generateName(),
      x,
      y,
      vx: Math.cos(angle) * 26,
      vy: Math.sin(angle) * 26,
      energy: this.rng.range(72, 105),
      maxEnergy: 150,
      age: 0,
      phase: this.rng.range(0, Math.PI * 2),
      hue: this.rng.range(172, 215),
      state: "巡游觅光",
      whisper: this.rng.pick(WHISPERS.wisp),
      trail: []
    };
    this.wisps.push(wisp);
    return wisp;
  }

  spawnShardwing(x, y) {
    if (this.shardwings.length >= 26) return null;
    const sw = {
      id: this.entityIdCounter++,
      type: "shardwing",
      name: this.generateName(),
      x,
      y,
      vx: this.rng.range(-44, 44),
      vy: this.rng.range(-44, 44),
      energy: this.rng.range(95, 130),
      maxEnergy: 190,
      age: 0,
      phase: this.rng.range(0, Math.PI * 2),
      state: "高空巡弋",
      whisper: this.rng.pick(WHISPERS.shardwing)
    };
    this.shardwings.push(sw);
    return sw;
  }

  spawnWhale() {
    const w = {
      id: this.entityIdCounter++,
      type: "whale",
      name: "沧溟鲸灵",
      x: this.width * 0.5,
      y: this.height * 0.72,
      vx: 5,
      vy: 0,
      energy: 1000,
      maxEnergy: 1000,
      age: 0,
      angle: 0,
      phase: 0,
      state: "深海巡游",
      whisper: this.rng.pick(WHISPERS.whale)
    };
    this.whales.push(w);
    return w;
  }

  foundSettlement(x, y) {
    if (this.settlements.length >= 8) return null;
    const prefix = this.rng.pick(SETTLEMENT_PREFIX);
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
      whisper: this.rng.pick(WHISPERS.settlement)
    };
    this.settlements.push(settlement);
    for (let i = 0; i < 4; i++) {
      this.spawnKin(x + this.rng.range(-18, 18), y + this.rng.range(-18, 18), settlement.id);
    }
    this.addChronicle(`筑光微民在${this.sampleBiome(x, y)}点亮了新聚落「${settlement.name}」。`, true);
    return settlement;
  }

  spawnKin(x, y, homeId) {
    if (this.kin.length >= 64) return null;
    const k = {
      id: this.entityIdCounter++,
      type: "kin",
      name: this.generateName(),
      homeId,
      x,
      y,
      vx: 0,
      vy: 0,
      carrying: 0,
      carryingStar: false,
      energy: 100,
      maxEnergy: 120,
      age: 0,
      phase: this.rng.range(0, Math.PI * 2),
      state: "采集光晶",
      whisper: this.rng.pick(WHISPERS.kin)
    };
    this.kin.push(k);
    return k;
  }

  emitLantern(x, y, hue = 36) {
    if (this.lanterns.length >= 60) return;
    this.lanterns.push({
      x: x + this.rng.range(-10, 10),
      y: y + this.rng.range(-6, 6),
      speed: this.rng.range(12, 24),
      phase: this.rng.range(0, Math.PI * 2),
      life: this.rng.range(7, 13),
      maxLife: 13,
      hue
    });
  }

  spawnStarShard(x, y) {
    if (this.starShards.length >= 24) {
      this.starShards.shift();
    }
    const shard = {
      id: this.entityIdCounter++,
      type: "starshard",
      name: "星陨晶簇",
      x: Math.max(20, Math.min(this.width - 20, x)),
      y: Math.max(20, Math.min(this.height - 20, y)),
      energy: 180,
      maxEnergy: 180,
      hue: this.rng.pick([44, 186, 286, 336]),
      phase: this.rng.range(0, Math.PI * 2),
      age: 0,
      state: "散发星辉",
      whisper: this.rng.pick(WHISPERS.starshard)
    };
    this.starShards.push(shard);
    return shard;
  }

  summonMeteor(targetX, targetY, fromPlayer = false) {
    if (this.meteors.length >= 18) return null;
    const tx = Math.max(28, Math.min(this.width - 28, targetX));
    const ty = Math.max(28, Math.min(this.height - 28, targetY));
    const fromRight = this.rng.next() < 0.35;
    const startX = tx + (fromRight ? this.rng.range(180, 320) : -this.rng.range(180, 340));
    const startY = ty - this.rng.range(240, 390);
    const speed = this.rng.range(320, 460);
    const dist = Math.max(1, Math.hypot(tx - startX, ty - startY));
    const meteor = {
      x: startX,
      y: startY,
      targetX: tx,
      targetY: ty,
      vx: ((tx - startX) / dist) * speed,
      vy: ((ty - startY) / dist) * speed,
      hue: this.rng.pick([42, 188, 290, 340]),
      r: this.rng.range(2.6, 4.2),
      trail: [{ x: startX, y: startY }],
      fromPlayer
    };
    this.meteors.push(meteor);
    if (fromPlayer) {
      this.addChronicle(`神之手引动星陨流火，正坠向${this.sampleBiome(tx, ty)}。`);
    }
    this.queueAudio("meteor");
    return meteor;
  }

  triggerMeteorShower(duration = 16) {
    this.meteorShower.active = true;
    this.meteorShower.life = duration;
    this.meteorShower.spawnTimer = 0.2;
    this.addChronicle("天象奇观：绚烂流星雨划破苍穹，星陨矿脉散落群岛。", true);
  }

  triggerEclipse() {
    if (this.eclipse.active) {
      this.triggerMeteorShower(10);
      return false;
    }
    this.eclipse.active = true;
    this.eclipse.timer = 0;
    this.eclipse.duration = 28;
    this.eclipse.cooldown = 120;
    this.addChronicle("天象奇观：双星日食！青冥月遮蔽琥珀阳，全岛极光与光孢同步暴绽！", true);
    this.queueAudio("eclipse");
    for (const f of this.flora) {
      f.energy = Math.min(f.maxEnergy, f.energy + 18);
    }
    for (const st of this.settlements) {
      this.emitLantern(st.x, st.y, 46);
      this.emitLantern(st.x, st.y, 190);
    }
    this.summonMeteor(
      this.rng.range(this.width * 0.2, this.width * 0.8),
      this.rng.range(this.height * 0.24, this.height * 0.78),
      false
    );
    return true;
  }

  awakenObelisk(ob, reason = "星潮共鸣") {
    if (ob.awakened) return;
    ob.awakened = true;
    ob.progress = 100;
    ob.beamAlpha = 1;
    ob.state = "灵脉觉醒";
    ob.whisper = ob.poem;
    this.pulses.push({ x: ob.x, y: ob.y, radius: 10, maxRadius: 270, alpha: 1, color: `hsla(${ob.hue}, 92%, 74%,` });
    for (const f of this.flora) {
      if (Math.hypot(f.x - ob.x, f.y - ob.y) < 230) f.energy = Math.min(f.maxEnergy, f.energy + 42);
    }
    for (const w of this.wisps) {
      if (Math.hypot(w.x - ob.x, w.y - ob.y) < 240) w.energy = Math.min(w.maxEnergy, w.energy + 35);
    }
    for (let i = 0; i < 4; i++) this.emitLantern(ob.x, ob.y, ob.hue);
    this.addChronicle(`遗迹觉醒：${ob.name}因「${reason}」而点亮！「${ob.poem}」`, true);
    this.queueAudio("obelisk");
    this.checkAstralConvergence();
  }

  checkAstralConvergence() {
    if (this.obelisks.length === 0) return;
    if (this.obelisks.every((o) => o.awakened) && !this.convergence.celebrated) {
      this.convergence.active = true;
      this.convergence.timer = 22;
      this.convergence.celebrated = true;
      this.addChronicle("万碑共鸣：全部远古星辰遗迹已觉醒，群岛灵脉织成星阵！", true);
      this.queueAudio("convergence");
      for (const st of this.settlements) {
        st.lightStored += 38;
        for (let i = 0; i < 4; i++) this.emitLantern(st.x, st.y, 44 + i * 28);
        this.spawnStarShard(st.x + this.rng.range(-48, 48), st.y + this.rng.range(-42, 42));
      }
      for (const f of this.flora) f.energy = Math.min(f.maxEnergy, f.energy + 36);
      for (const w of this.wisps) w.energy = Math.min(w.maxEnergy, w.energy + 30);
    }
  }

  summonRain(x, y, radius = 115, duration = 12) {
    this.rainZones.push({ x, y, radius, life: duration, maxLife: duration, vx: this.rng.range(4, 12), vy: this.rng.range(-2, 3) });
    this.addChronicle(`灵雨降临在${this.sampleBiome(x, y)}上空，唤醒沉睡的光孢。`);
  }

  triggerTidePulse(x, y) {
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1, color: "rgba(92, 225, 230," });
    for (const f of this.flora) {
      if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30);
    }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y);
      if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22);
        w.vx += ((w.x - x) / d) * 38;
        w.vy += ((w.y - y) / d) * 38;
      }
    }
    for (const ob of this.obelisks) {
      if (!ob.awakened && Math.hypot(ob.x - x, ob.y - y) < 210) {
        ob.progress = Math.min(ob.maxProgress, ob.progress + 48);
        ob.state = "星潮充能";
        if (ob.progress >= ob.maxProgress) {
          this.awakenObelisk(ob, "星潮脉动");
        }
      }
    }
    this.addChronicle(`星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`);
  }

  addChronicle(text, highlight = false) {
    const timeLabel = `第${this.dayCount}昼夜 · ${this.getPhaseName()}`;
    this.chronicles.unshift({ text, timeLabel, highlight });
    if (this.chronicles.length > 38) this.chronicles.pop();
  }

  getRawDaylight() {
    const raw = Math.sin((this.timeOfDay - 0.25) * Math.PI * 2);
    return Math.max(0, Math.min(1, raw * 0.5 + 0.5));
  }

  getDaylight() {
    const base = this.getRawDaylight();
    return base * (1 - this.eclipse.intensity * 0.78);
  }

  getAuroraStrength() {
    const night = 1 - this.getDaylight();
    return Math.min(1, Math.max((night - 0.36) / 0.64, this.eclipse.intensity * 0.95));
  }

  getRainIntensity() {
    return Math.min(1, this.rainZones.length * 0.45);
  }

  getPhaseName() {
    const t = this.timeOfDay;
    if (t >= 0.18 && t < 0.32) return "琥珀晨曦";
    if (t >= 0.32 && t < 0.68) return "金阳正午";
    if (t >= 0.68 && t < 0.82) return "绯红暮色";
    return "青冥灵夜";
  }

  getSeasonName() {
    return SEASONS[this.season];
  }

  getCelestialEventLabel() {
    if (this.eclipse.active) return "双星日食";
    if (this.convergence.active) return "万碑共鸣";
    if (this.meteorShower.active) return "星陨流星雨";
    return "";
  }

  getAwakenedObeliskCount() {
    let n = 0;
    for (const o of this.obelisks) if (o.awakened) n++;
    return n;
  }

  findEntityAt(x, y, maxDist = 36) {
    let best = null;
    let bestDist = maxDist;
    const scan = (arr, bonus = 0) => {
      for (const e of arr) {
        const d = Math.hypot(e.x - x, e.y - y) - bonus;
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
    };
    scan(this.whales, 28);
    scan(this.obelisks, 16);
    scan(this.settlements, 10);
    scan(this.starShards, 6);
    scan(this.kin);
    scan(this.shardwings);
    scan(this.wisps);
    return best;
  }

  step(rawDt) {
    if (this.paused) return;
    const dt = Math.min(0.05, rawDt) * this.timeScale;
    this.elapsed += dt;
    this.timeOfDay += dt / 92;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.dayCount += 1;
    }

    this.seasonProgress += dt / 300;
    if (this.seasonProgress >= 1) {
      this.seasonProgress = 0;
      this.season = (this.season + 1) % 4;
      this.addChronicle(`群岛进入「${this.getSeasonName()}」，法则气息悄然改变。`, true);
    }

    // 双星日食周期与渐变强度
    if (this.eclipse.active) {
      this.eclipse.timer += dt;
      const p = this.eclipse.timer / this.eclipse.duration;
      this.eclipse.intensity = p < 0.2 ? p / 0.2 : p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1;
      if (this.eclipse.timer >= this.eclipse.duration) {
        this.eclipse.active = false;
        this.eclipse.intensity = 0;
        this.eclipse.timer = 0;
        this.addChronicle("双星缓缓分离，天光重返群岛。");
      }
    } else {
      this.eclipse.cooldown -= dt;
      if (this.eclipse.cooldown <= 0 && this.getRawDaylight() > 0.45) {
        this.triggerEclipse();
      }
    }

    // 流星雨周期
    if (this.meteorShower.active) {
      this.meteorShower.life -= dt;
      this.meteorShower.spawnTimer -= dt;
      if (this.meteorShower.spawnTimer <= 0) {
        this.meteorShower.spawnTimer = this.rng.range(1.6, 3.0);
        const pt = this.landPoints.length > 0 && this.rng.next() < 0.72
          ? this.rng.pick(this.landPoints)
          : { x: this.rng.range(this.width * 0.14, this.width * 0.86), y: this.rng.range(this.height * 0.18, this.height * 0.82) };
        this.summonMeteor(pt.x, pt.y, false);
      }
      if (this.meteorShower.life <= 0) {
        this.meteorShower.active = false;
        this.meteorShower.cooldown = this.rng.range(72, 115);
      }
    } else {
      this.meteorShower.cooldown -= dt;
      if (this.meteorShower.cooldown <= 0) {
        this.triggerMeteorShower(14);
      }
    }

    if (this.convergence.active) {
      this.convergence.timer -= dt;
      if (this.convergence.timer <= 0) {
        this.convergence.active = false;
      }
    }

    const daylight = this.getDaylight();

    // 云雾
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.rx > this.width) c.x = -c.rx;
    }

    // 季节环境飘散粒子
    for (const pt of this.ambientParticles) {
      const sway = Math.sin(this.elapsed * 0.9 + pt.phase) * 10;
      pt.x += (pt.vx + sway * (this.season === 0 ? 1.4 : 0.7)) * dt;
      pt.y += (pt.vy * (this.season === 3 ? -0.35 : this.season === 2 ? 1.25 : 0.75)) * dt;
      if (pt.x < -10) pt.x = this.width + 10;
      if (pt.x > this.width + 10) pt.x = -10;
      if (pt.y > this.height + 10) { pt.y = -10; pt.x = this.rng.range(0, this.width); }
      if (pt.y < -10) { pt.y = this.height + 10; pt.x = this.rng.range(0, this.width); }
    }

    // 更新沧溟鲸灵与其荧光尾波
    this.whaleRippleTimer += dt;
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
      w.state = this.eclipse.active ? "伴星咏唱" : "滋养群岛";
      if (this.whaleRippleTimer >= 1.2 && this.whaleRipples.length < 28) {
        this.whaleRipples.push({ x: w.x, y: w.y, r: 16, maxR: 78, alpha: 0.45 });
      }
      for (const f of this.flora) {
        if (Math.hypot(f.x - w.x, f.y - w.y) < 160) f.energy = Math.min(f.maxEnergy, f.energy + 15 * dt);
      }
    }
    if (this.whaleRippleTimer >= 1.2) this.whaleRippleTimer = 0;

    for (let i = this.whaleRipples.length - 1; i >= 0; i--) {
      const rp = this.whaleRipples[i];
      rp.r += 18 * dt;
      rp.alpha = Math.max(0, 0.45 * (1 - rp.r / rp.maxR));
      if (rp.r >= rp.maxR) this.whaleRipples.splice(i, 1);
    }

    // 更新坠落流星
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 16) m.trail.shift();

      if (m.y >= m.targetY || Math.hypot(m.targetX - m.x, m.targetY - m.y) < 14) {
        const ix = m.targetX;
        const iy = m.targetY;
        this.pulses.push({ x: ix, y: iy, radius: 6, maxRadius: 115, alpha: 0.95, color: `hsla(${m.hue}, 95%, 76%,` });
        this.spawnStarShard(ix, iy);
        for (const ob of this.obelisks) {
          if (!ob.awakened && Math.hypot(ob.x - ix, ob.y - iy) < 120) {
            ob.progress = Math.min(ob.maxProgress, ob.progress + 34);
            ob.state = "星陨引动";
            if (ob.progress >= ob.maxProgress) this.awakenObelisk(ob, "星陨落辉");
          }
        }
        this.queueAudio("impact");
        this.meteors.splice(i, 1);
      }
    }

    // 更新星陨晶簇
    for (let i = this.starShards.length - 1; i >= 0; i--) {
      const ss = this.starShards[i];
      ss.age += dt;
      ss.energy -= 0.45 * dt;
      if (ss.energy <= 0 || ss.age > 260) {
        if (this.selectedEntity === ss) this.selectedEntity = null;
        this.starShards.splice(i, 1);
      }
    }

    // 更新遗迹脉冲与光柱
    for (const ob of this.obelisks) {
      ob.pulse += dt * 1.9;
      if (ob.awakened) {
        ob.beamAlpha = Math.max(0.55, ob.beamAlpha - dt * 0.25);
        for (const f of this.flora) {
          if (Math.hypot(f.x - ob.x, f.y - ob.y) < 130) {
            f.energy = Math.min(f.maxEnergy, f.energy + 5 * dt);
          }
        }
      } else if (ob.progress >= ob.maxProgress) {
        this.awakenObelisk(ob, "灵能盈满");
      }
    }

    // 更新降雨区与粒子
    for (let i = this.rainZones.length - 1; i >= 0; i--) {
      const z = this.rainZones[i];
      z.x += z.vx * dt;
      z.y += z.vy * dt;
      z.life -= dt;
      if (Math.random() < dt * 45) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * z.radius;
        this.raindrops.push({ x: z.x + Math.cos(a) * r, y: z.y + Math.sin(a) * r, life: 0.55, maxLife: 0.55 });
      }
      if (z.life <= 0) this.rainZones.splice(i, 1);
    }
    for (let i = this.raindrops.length - 1; i >= 0; i--) {
      const d = this.raindrops[i];
      d.life -= dt;
      if (d.life <= 0) this.raindrops.splice(i, 1);
    }
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += 145 * dt;
      p.alpha = Math.max(0, 1 - p.radius / p.maxRadius);
      if (p.radius >= p.maxRadius) this.pulses.splice(i, 1);
    }
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.y -= l.speed * dt;
      l.x += Math.sin(this.elapsed * 1.4 + l.phase) * 9 * dt;
      l.life -= dt;
      if (l.life <= 0) this.lanterns.splice(i, 1);
    }

    // 夜晚与日食时聚落放飞浮光灯笼
    this.lanternTimer += dt;
    if ((daylight < 0.36 || this.eclipse.active || this.convergence.active) && this.lanternTimer >= 2.8) {
      this.lanternTimer = 0;
      if (this.settlements.length > 0) {
        const st = this.rng.pick(this.settlements);
        this.emitLantern(st.x, st.y, this.eclipse.active ? 290 : 38);
      }
    }

    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    this.historyTimer += dt;
    if (this.historyTimer >= 1.2) {
      this.historyTimer = 0;
      this.history.push({
        flora: this.flora.length,
        wisps: this.wisps.length,
        shardwings: this.shardwings.length,
        kin: this.kin.length
      });
      if (this.history.length > 60) this.history.shift();
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : this.season === 1 ? 1.2 : this.season === 2 ? 0.6 : 0.8;
    const eclipseBuff = this.eclipse.active ? 1.85 : 1.0;
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i];
      f.age += dt;
      let rainBoost = 0;
      for (const z of this.rainZones) {
        if (Math.hypot(f.x - z.x, f.y - z.y) < z.radius) {
          rainBoost = 16;
          break;
        }
      }
      f.energy = Math.min(f.maxEnergy, f.energy + (2.4 + daylight * 4.5 + rainBoost) * dt * seasonBuff * eclipseBuff);
      if (f.energy > 86 && this.flora.length < 220 && Math.random() < dt * 0.05) {
        const a = Math.random() * Math.PI * 2;
        const r = this.rng.range(14, 34);
        if (this.spawnFlora(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r)) f.energy -= 32;
      }
      if (f.energy <= 0) this.flora.splice(i, 1);
    }
  }

  updateWisps(dt) {
    for (let i = this.wisps.length - 1; i >= 0; i--) {
      const w = this.wisps[i];
      w.age += dt;
      w.energy -= 2.0 * dt;
      let ax = Math.cos(this.elapsed * 0.7 + w.phase) * 10;
      let ay = Math.sin(this.elapsed * 0.8 + w.phase) * 10;
      w.state = "随潮漂游";

      let targetShard = null;
      let shardDist = 200;
      for (const ss of this.starShards) {
        const d = Math.hypot(ss.x - w.x, ss.y - w.y);
        if (d < shardDist) {
          shardDist = d;
          targetShard = ss;
        }
      }

      if (targetShard) {
        const d = Math.max(1, shardDist);
        ax += ((targetShard.x - w.x) / d) * 62;
        ay += ((targetShard.y - w.y) / d) * 62;
        w.state = "汲取星辉";
        if (d < 16) {
          const sip = Math.min(targetShard.energy, 18 * dt);
          targetShard.energy -= sip * 0.16;
          w.energy = Math.min(w.maxEnergy, w.energy + sip * 1.5);
        }
      } else {
        let nearestFlora = null;
        let floraDist = 175;
        for (const f of this.flora) {
          const d = Math.hypot(f.x - w.x, f.y - w.y);
          if (d < floraDist) {
            floraDist = d;
            nearestFlora = f;
          }
        }
        if (nearestFlora) {
          const d = Math.max(1, floraDist);
          ax += ((nearestFlora.x - w.x) / d) * 58;
          ay += ((nearestFlora.y - w.y) / d) * 58;
          w.state = "采撷光孢";
          if (d < 14) {
            const bite = Math.min(nearestFlora.energy, 38 * dt);
            nearestFlora.energy -= bite;
            w.energy = Math.min(w.maxEnergy, w.energy + bite * 1.35);
          }
        }
      }

      if (w.x < 40) ax += 45;
      else if (w.x > this.width - 40) ax -= 45;
      if (w.y < 40) ay += 45;
      else if (w.y > this.height - 40) ay -= 45;
      w.vx = (w.vx + ax * dt) * 0.98;
      w.vy = (w.vy + ay * dt) * 0.98;
      w.x = Math.max(10, Math.min(this.width - 10, w.x + w.vx * dt));
      w.y = Math.max(10, Math.min(this.height - 10, w.y + w.vy * dt));
      w.trail.push({ x: w.x, y: w.y });
      if (w.trail.length > 8) w.trail.shift();
      if (w.energy > 134 && this.wisps.length < 72) {
        w.energy -= 56;
        this.spawnWisp(w.x, w.y);
      }
      if (w.energy <= 0 || w.age > 260) {
        if (this.selectedEntity === w) this.selectedEntity = null;
        this.wisps.splice(i, 1);
      }
    }
  }

  updateShardwings(dt) {
    for (let i = this.shardwings.length - 1; i >= 0; i--) {
      const s = this.shardwings[i];
      s.age += dt;
      s.energy -= 3.1 * dt;
      s.state = "高空巡弋";
      let ax = Math.cos(this.elapsed * 0.55 + s.phase) * 28;
      let ay = Math.sin(this.elapsed * 0.65 + s.phase) * 28;
      if (s.energy < 145) {
        let prey = null;
        let preyDist = 230;
        for (const w of this.wisps) {
          const d = Math.hypot(w.x - s.x, w.y - s.y);
          if (d < preyDist) {
            preyDist = d;
            prey = w;
          }
        }
        if (prey) {
          const d = Math.max(1, preyDist);
          ax += ((prey.x - s.x) / d) * 125;
          ay += ((prey.y - s.y) / d) * 125;
          s.state = "俯冲狩猎";
          if (d < 13) {
            if (this.selectedEntity === prey) this.selectedEntity = null;
            this.wisps.splice(this.wisps.indexOf(prey), 1);
            s.energy = Math.min(s.maxEnergy, s.energy + 62);
          }
        }
      }
      if (s.x < 45) ax += 60;
      else if (s.x > this.width - 45) ax -= 60;
      if (s.y < 45) ay += 60;
      else if (s.y > this.height - 45) ay -= 60;
      s.vx = (s.vx + ax * dt) * 0.985;
      s.vy = (s.vy + ay * dt) * 0.985;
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
      st.age += dt;
      st.pulse += dt * 2.2;
      st.lightStored += dt * (0.65 + (1 - daylight) * 0.5 + (this.convergence.active ? 0.9 : 0));
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++;
        st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
        for (let i = 0; i < 3; i++) this.emitLantern(st.x, st.y, 44);
      }
    }
    for (const k of this.kin) {
      k.age += dt;
      const home = this.settlements.find((s) => s.id === k.homeId) || this.settlements[0];
      if (!home) continue;

      let tx = home.x;
      let ty = home.y;

      // 靠近沉睡古碑时自然参悟充能
      let studying = null;
      for (const ob of this.obelisks) {
        if (!ob.awakened) {
          const d = Math.hypot(ob.x - k.x, ob.y - k.y);
          if (d < 46) {
            ob.progress = Math.min(ob.maxProgress, ob.progress + 9.5 * dt);
            ob.state = "微民参悟中";
            if (ob.progress >= ob.maxProgress) this.awakenObelisk(ob, `微民「${k.name}」参悟`);
          }
          if (!studying && d < 210 && Math.hypot(ob.x - home.x, ob.y - home.y) < 235) {
            studying = ob;
          }
        }
      }

      if (this.season === 3 && k.carrying < 6) {
        k.state = "晶塔祈祷";
      } else if (k.carrying >= 18) {
        k.state = k.carryingStar ? "护送星陨晶" : "归还光晶";
        const d = Math.hypot(home.x - k.x, home.y - k.y);
        if (d < 16) {
          home.lightStored += k.carrying * (k.carryingStar ? 2.1 : 1);
          k.carrying = 0;
          k.carryingStar = false;
          k.energy = Math.min(k.maxEnergy, k.energy + 18);
        }
      } else {
        let bestShard = null;
        let shardDist = 210;
        for (const ss of this.starShards) {
          const d = Math.hypot(ss.x - k.x, ss.y - k.y);
          if (d < shardDist) {
            shardDist = d;
            bestShard = ss;
          }
        }
        if (bestShard) {
          tx = bestShard.x;
          ty = bestShard.y;
          k.state = "采集星陨晶";
          if (shardDist < 15) {
            const take = Math.min(12 * dt, bestShard.energy);
            if (take > 0) {
              bestShard.energy -= take * 0.45;
              k.carrying += take;
              k.carryingStar = true;
            }
          }
        } else if (studying && Math.random() < 0.85 && k.carrying < 4) {
          tx = studying.x;
          ty = studying.y;
          k.state = "探访古碑";
        } else {
          let bestFlora = null;
          let bestDist = 145;
          for (const f of this.flora) {
            const d = Math.hypot(f.x - k.x, f.y - k.y);
            if (d < bestDist) {
              bestDist = d;
              bestFlora = f;
            }
          }
          if (bestFlora) {
            tx = bestFlora.x;
            ty = bestFlora.y;
            k.state = "采集光晶";
            if (bestDist < 13) {
              const take = Math.min(16 * dt, bestFlora.energy - 8);
              if (take > 0) {
                bestFlora.energy -= take;
                k.carrying += take;
              }
            }
          } else {
            k.state = "巡守聚落";
          }
        }
      }

      const dx = tx - k.x;
      const dy = ty - k.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        k.x += (dx / dist) * 26 * dt;
        k.y += (dy / dist) * 26 * dt;
      }
    }
  }
}

window.AetherisWorld = AetherisWorld;