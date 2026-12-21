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

  fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  lerp(a, b, t) {
    return a + t * (b - a);
  }

  hash(x, y) {
    return this.perm[(this.perm[x & 255] + (y & 255)) & 255] / 255;
  }

  noise(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = this.fade(xf);
    const v = this.fade(yf);

    const aa = this.hash(xi, yi);
    const ba = this.hash(xi + 1, yi);
    const ab = this.hash(xi, yi + 1);
    const bb = this.hash(xi + 1, yi + 1);

    return this.lerp(this.lerp(aa, ba, u), this.lerp(ab, bb, u), v);
  }

  fbm(x, y, octaves = 4) {
    let total = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      total += this.noise(x * freq, y * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.05;
    }
    return total / norm;
  }
}

const NAME_SYLLABLES_A = ["汐", "璃", "星", "岚", "微", "青", "澄", "霜", "曜", "穹", "灵", "浮", "霁", "昭"];
const NAME_SYLLABLES_B = ["羽", "光", "澜", "影", "歌", "芽", "露", "尘", "舟", "心", "辉", "音", "汐", "铃"];
const SETTLEMENT_PREFIX = ["明汐", "青冥", "星港", "浮光", "琥珀", "霁云", "晶湾", "流萤", "苍穹", "织光"];
const SETTLEMENT_SUFFIX = ["营地", "村落", "晶塔城"];

const WHISPERS = {
  wisp: [
    "双日的潮汐正在呼唤远方的光孢……",
    "乘着青冥月的微风漂流真安心。",
    "刚才那阵灵雨的味道像碎裂的星尘。",
    "要离那些红色晶翼远一点才行。"
  ],
  shardwing: [
    "高空的风流清晰地映出下方游弋的微光。",
    "双翼划过极光时，水晶会发出低鸣。",
    "巡视群岛是掠影一族古老的本能。",
    "今日的猎场比昨日更加丰饶。"
  ],
  kin: [
    "我们在高处筑起灯塔，这样双星就能看见我们。",
    "把今日的潮汐刻进光晶石碑里吧。",
    "听说海那边的岛屿也亮起了温暖的火光。",
    "每当极光垂落，长老便会讲述创世之夜的故事。"
  ],
  settlement: [
    "穹顶晶塔正柔和地汇聚着潮汐灵能。",
    "广场上的光晶炉火昼夜不息，照亮归途。",
    "微民们正在观测青冥月的轨道偏角。"
  ]
};

class AetherisWorld {
  constructor(width, height, seed = 20261221) {
    this.width = width;
    this.height = height;
    this.seed = seed;
    this.rng = new SeededRandom(seed);
    this.noise = new ValueNoise2D(seed);
    this.moistureNoise = new ValueNoise2D(seed + 7919);

    this.dayCount = 1;
    this.timeOfDay = 0.24; // 从清晨琥珀晨曦开始
    this.elapsed = 0;
    this.timeScale = 1;
    this.paused = false;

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
    this.rainZones = [];
    this.raindrops = [];
    this.pulses = [];
    this.lanterns = [];
    this.stars = [];
    this.clouds = [];
    this.chronicles = [];
    this.history = [];
    this.historyTimer = 0;
    this.entityIdCounter = 1;
    this.selectedEntity = null;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.seedInitialLife();
    this.addChronicle("创世纪开启：双星「琥珀阳」与「青冥月」照亮浮空群岛。", true);
  }

  resize(width, height) {
    const sx = width / Math.max(1, this.width);
    const sy = height / Math.max(1, this.height);
    this.width = width;
    this.height = height;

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
    scalePos(this.rainZones);
    scalePos(this.lanterns);
    this.generateStars();
    this.rebuildLandPoints();
  }

  generateName() {
    return this.rng.pick(NAME_SYLLABLES_A) + this.rng.pick(NAME_SYLLABLES_B);
  }

  generateStars() {
    this.stars = [];
    const rng = new SeededRandom(this.seed + 303);
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: rng.next() * this.width,
        y: rng.next() * this.height,
        r: rng.range(0.6, 2.0),
        phase: rng.range(0, Math.PI * 2),
        speed: rng.range(0.8, 2.4)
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

  generateTerrain() {
    // 构造 4~5 座和谐分布的主浮岛群 + 细碎环礁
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
        if (e >= 0.44 && e <= 0.76) {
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

  seedInitialLife() {
    for (let i = 0; i < 85; i++) {
      const pt = this.rng.pick(this.landPoints);
      if (pt) {
        this.spawnFlora(pt.x + this.rng.range(-12, 12), pt.y + this.rng.range(-12, 12));
      }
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
    // 初始 2 座筑光微民聚落
    const candidates = this.landPoints.filter((p) => p.e >= 0.48 && p.e <= 0.66);
    if (candidates.length > 0) {
      const first = this.rng.pick(candidates);
      this.foundSettlement(first.x, first.y);
      const far = candidates.filter((p) => Math.hypot(p.x - first.x, p.y - first.y) > Math.min(this.width, this.height) * 0.28);
      if (far.length > 0) {
        const second = this.rng.pick(far);
        this.foundSettlement(second.x, second.y);
      }
    }
  }

  spawnFlora(x, y) {
    if (this.flora.length >= 240) return null;
    const e = this.sampleElevation(x, y);
    if (e < 0.41 || e > 0.8) return null;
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
    const angle = this.rng.range(0, Math.PI * 2);
    const sw = {
      id: this.entityIdCounter++,
      type: "shardwing",
      name: this.generateName(),
      x,
      y,
      vx: Math.cos(angle) * 44,
      vy: Math.sin(angle) * 44,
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
    if (this.kin.length >= 48) return null;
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
      energy: this.rng.range(75, 100),
      maxEnergy: 120,
      age: 0,
      phase: this.rng.range(0, Math.PI * 2),
      state: "采集光晶",
      whisper: this.rng.pick(WHISPERS.kin)
    };
    this.kin.push(k);
    return k;
  }

  summonRain(x, y, radius = 115, duration = 12) {
    this.rainZones.push({
      x,
      y,
      radius,
      life: duration,
      maxLife: duration,
      vx: this.rng.range(4, 12),
      vy: this.rng.range(-2, 3)
    });
    this.addChronicle(`灵雨降临在${this.sampleBiome(x, y)}上空，唤醒沉睡的光孢。`);
  }

  triggerTidePulse(x, y) {
    this.pulses.push({
      x,
      y,
      radius: 8,
      maxRadius: 230,
      alpha: 1
    });
    // 脉动滋养范围内生灵并激发光孢生长
    for (const f of this.flora) {
      if (Math.hypot(f.x - x, f.y - y) < 200) {
        f.energy = Math.min(f.maxEnergy, f.energy + 30);
      }
    }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y);
      if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22);
        w.vx += ((w.x - x) / d) * 38;
        w.vy += ((w.y - y) / d) * 38;
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const r = this.rng.range(18, 95);
      this.spawnFlora(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    this.addChronicle(`星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`);
  }

  addChronicle(text, highlight = false) {
    const timeLabel = `第${this.dayCount}昼夜 · ${this.getPhaseName()}`;
    this.chronicles.unshift({ text, timeLabel, highlight });
    if (this.chronicles.length > 36) this.chronicles.pop();
  }

  getDaylight() {
    // 0.25 晨曦, 0.5 正午(1.0), 0.75 暮色, 0/1 深夜(0.0)
    const raw = Math.sin((this.timeOfDay - 0.25) * Math.PI * 2);
    return Math.max(0, Math.min(1, raw * 0.5 + 0.5));
  }

  getAuroraStrength() {
    const night = 1 - this.getDaylight();
    return Math.max(0, (night - 0.42) / 0.58);
  }

  getPhaseName() {
    const t = this.timeOfDay;
    if (t >= 0.18 && t < 0.32) return "琥珀晨曦";
    if (t >= 0.32 && t < 0.68) return "金阳正午";
    if (t >= 0.68 && t < 0.82) return "绯红暮色";
    return "青冥灵夜";
  }

  getRainIntensity() {
    let total = 0;
    for (const z of this.rainZones) {
      total += Math.min(1, z.life / 3);
    }
    return Math.min(1, total * 0.65);
  }

  findEntityAt(x, y, maxDist = 36) {
    let best = null;
    let bestDist = maxDist;
    const scan = (arr) => {
      for (const e of arr) {
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < bestDist) {
          bestDist = d;
          best = e;
        }
      }
    };
    scan(this.settlements);
    scan(this.kin);
    scan(this.shardwings);
    scan(this.wisps);
    return best;
  }

  step(rawDt) {
    if (this.paused) return;
    const dt = Math.min(0.05, rawDt) * this.timeScale;
    this.elapsed += dt;

    // 昼夜推进（每 ~90 秒完成 1 完整昼夜）
    const prevTime = this.timeOfDay;
    this.timeOfDay += dt / 92;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.dayCount += 1;
      this.addChronicle(`第 ${this.dayCount} 个双星昼夜降临，青冥月潮汐再度流转。`, true);
    }
    if (prevTime < 0.82 && this.timeOfDay >= 0.82) {
      this.addChronicle("青冥灵夜笼罩浮界，高空极光缎带缓缓点亮。");
    }

    const daylight = this.getDaylight();

    // 云层漂移
    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x - c.rx > this.width) c.x = -c.rx;
    }

    // 自然随机灵雨
    if (this.rainZones.length < 2 && Math.random() < dt * 0.025) {
      const pt = this.rng.pick(this.landPoints);
      if (pt) {
        this.summonRain(pt.x, pt.y, this.rng.range(95, 145), this.rng.range(10, 16));
      }
    }

    // 更新降雨区与雨滴粒子
    for (let i = this.rainZones.length - 1; i >= 0; i--) {
      const z = this.rainZones[i];
      z.x += z.vx * dt;
      z.y += z.vy * dt;
      z.life -= dt;
      if (Math.random() < dt * 45) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * z.radius;
        this.raindrops.push({
          x: z.x + Math.cos(a) * r,
          y: z.y + Math.sin(a) * r,
          life: 0.55,
          maxLife: 0.55
        });
      }
      if (z.life <= 0) this.rainZones.splice(i, 1);
    }

    for (let i = this.raindrops.length - 1; i >= 0; i--) {
      const d = this.raindrops[i];
      d.life -= dt;
      if (d.life <= 0) this.raindrops.splice(i, 1);
    }

    // 更新星潮脉动
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += 145 * dt;
      p.alpha = Math.max(0, 1 - p.radius / p.maxRadius);
      if (p.radius >= p.maxRadius) this.pulses.splice(i, 1);
    }

    // 更新孔明灯/浮光灯笼
    for (let i = this.lanterns.length - 1; i >= 0; i--) {
      const l = this.lanterns[i];
      l.y -= l.speed * dt;
      l.x += Math.sin(this.elapsed * 1.4 + l.phase) * 9 * dt;
      l.life -= dt;
      if (l.life <= 0) this.lanterns.splice(i, 1);
    }

    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    // 生态保底涌生（避免自然极端波动导致空城）
    if (this.wisps.length < 10 && Math.random() < dt * 0.5) {
      this.spawnWisp(this.rng.range(40, this.width - 40), this.rng.range(40, this.height - 40));
    }
    if (this.shardwings.length < 3 && Math.random() < dt * 0.25) {
      this.spawnShardwing(this.rng.range(40, this.width - 40), 20);
    }
    if (this.flora.length < 40 && this.landPoints.length > 0 && Math.random() < dt * 1.5) {
      const pt = this.rng.pick(this.landPoints);
      this.spawnFlora(pt.x, pt.y);
    }

    // 校验选中实体是否仍存活
    if (this.selectedEntity) {
      const stillExists =
        this.wisps.includes(this.selectedEntity) ||
        this.shardwings.includes(this.selectedEntity) ||
        this.kin.includes(this.selectedEntity) ||
        this.settlements.includes(this.selectedEntity);
      if (!stillExists) this.selectedEntity = null;
    }

    // 记录生态曲线采样（每 1.2 秒一次）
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

  isRainingAt(x, y) {
    for (const z of this.rainZones) {
      if (Math.hypot(x - z.x, y - z.y) <= z.radius) return true;
    }
    return false;
  }

  updateFlora(dt, daylight) {
    for (let i = this.flora.length - 1; i >= 0; i--) {
      const f = this.flora[i];
      f.age += dt;
      const rainBoost = this.isRainingAt(f.x, f.y) ? 14 : 0;
      f.energy = Math.min(f.maxEnergy, f.energy + (2.4 + daylight * 4.5 + rainBoost) * dt);

      if (f.energy > 86 && this.flora.length < 220 && Math.random() < dt * (rainBoost > 0 ? 0.28 : 0.05)) {
        const a = Math.random() * Math.PI * 2;
        const r = this.rng.range(14, 34);
        if (this.spawnFlora(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r)) {
          f.energy -= 32;
        }
      }
      if (f.energy <= 0) this.flora.splice(i, 1);
    }
  }

  updateWisps(dt) {
    for (let i = this.wisps.length - 1; i >= 0; i--) {
      const w = this.wisps[i];
      w.age += dt;
      w.energy -= 2.0 * dt;

      let ax = 0;
      let ay = 0;
      w.state = "随潮漂游";

      // 1. 规避晶翼掠影
      let threat = null;
      let threatDist = 115;
      for (const s of this.shardwings) {
        const d = Math.hypot(s.x - w.x, s.y - w.y);
        if (d < threatDist) {
          threatDist = d;
          threat = s;
        }
      }
      if (threat) {
        const dx = w.x - threat.x;
        const dy = w.y - threat.y;
        const d = Math.max(1, threatDist);
        ax += (dx / d) * 140;
        ay += (dy / d) * 140;
        w.state = "闪避晶翼";
      } else {
        // 2. 寻找最近的光孢藻进食
        let nearestFlora = null;
        let floraDist = 175;
        for (const f of this.flora) {
          if (f.energy < 20) continue;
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

      // 3. 柔和群聚 + 轻盈洋流
      let cx = 0, cy = 0, count = 0;
      for (const other of this.wisps) {
        if (other === w) continue;
        const d = Math.hypot(other.x - w.x, other.y - w.y);
        if (d < 55 && d > 0.1) {
          if (d < 18) {
            ax += ((w.x - other.x) / d) * 32;
            ay += ((w.y - other.y) / d) * 32;
          } else {
            cx += other.x;
            cy += other.y;
            count++;
          }
        }
      }
      if (count > 0) {
        ax += (cx / count - w.x) * 0.45;
        ay += (cy / count - w.y) * 0.45;
      }

      ax += Math.cos(this.elapsed * 0.7 + w.phase) * 16;
      ay += Math.sin(this.elapsed * 0.8 + w.phase) * 16;

      // 边界柔和回推
      const margin = 38;
      if (w.x < margin) ax += 75;
      if (w.x > this.width - margin) ax -= 75;
      if (w.y < margin) ay += 75;
      if (w.y > this.height - margin) ay -= 75;

      w.vx = (w.vx + ax * dt) * 0.98;
      w.vy = (w.vy + ay * dt) * 0.98;
      const spd = Math.hypot(w.vx, w.vy);
      const maxSpd = threat ? 76 : 44;
      if (spd > maxSpd) {
        w.vx = (w.vx / spd) * maxSpd;
        w.vy = (w.vy / spd) * maxSpd;
      }

      w.x += w.vx * dt;
      w.y += w.vy * dt;

      w.trail.push({ x: w.x, y: w.y });
      if (w.trail.length > 8) w.trail.shift();

      // 繁殖
      if (w.energy > 134 && this.wisps.length < 72) {
        w.energy -= 56;
        this.spawnWisp(w.x + this.rng.range(-10, 10), w.y + this.rng.range(-10, 10));
      }

      if (w.energy <= 0 || w.age > 260) {
        this.wisps.splice(i, 1);
      }
    }
  }

  updateShardwings(dt) {
    for (let i = this.shardwings.length - 1; i >= 0; i--) {
      const s = this.shardwings[i];
      s.age += dt;
      s.energy -= 3.1 * dt;

      let ax = Math.cos(this.elapsed * 0.55 + s.phase) * 28;
      let ay = Math.sin(this.elapsed * 0.65 + s.phase) * 28;
      s.state = "高空滑翔";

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
            const idx = this.wisps.indexOf(prey);
            if (idx !== -1) this.wisps.splice(idx, 1);
            s.energy = Math.min(s.maxEnergy, s.energy + 62);
          }
        }
      }

      const margin = 48;
      if (s.x < margin) ax += 95;
      if (s.x > this.width - margin) ax -= 95;
      if (s.y < margin) ay += 95;
      if (s.y > this.height - margin) ay -= 95;

      s.vx = (s.vx + ax * dt) * 0.985;
      s.vy = (s.vy + ay * dt) * 0.985;
      const spd = Math.hypot(s.vx, s.vy);
      const maxSpd = s.state === "俯冲狩猎" ? 88 : 58;
      if (spd > maxSpd) {
        s.vx = (s.vx / spd) * maxSpd;
        s.vy = (s.vy / spd) * maxSpd;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;

      if (s.energy > 168 && this.shardwings.length < 16) {
        s.energy -= 70;
        const child = this.spawnShardwing(s.x, s.y);
        if (child) this.addChronicle(`一只新生晶翼掠影「${child.name}」在云端展翼。`);
      }

      if (s.energy <= 0 || s.age > 320) {
        this.shardwings.splice(i, 1);
      }
    }
  }

  updateSettlementsAndKin(dt, daylight) {
    // 聚落升级与夜灯放飞
    for (const st of this.settlements) {
      st.age += dt;
      st.pulse += dt * 2.2;
      st.lightStored += dt * (0.65 + (1 - daylight) * 0.5);

      const nextThreshold = st.tier === 1 ? 85 : st.tier === 2 ? 210 : Infinity;
      if (st.lightStored >= nextThreshold && st.tier < 3) {
        st.tier += 1;
        st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        this.addChronicle(`「${st.name}」完成光晶穹顶扩建，步入第 ${st.tier} 阶文明形态！`, true);
        for (let i = 0; i < 2; i++) {
          this.spawnKin(st.x + this.rng.range(-16, 16), st.y + this.rng.range(-16, 16), st.id);
        }
      }

      // 夜间偶尔放飞浮光灯笼
      if (daylight < 0.35 && Math.random() < dt * (0.12 * st.tier)) {
        this.lanterns.push({
          x: st.x + this.rng.range(-12, 12),
          y: st.y - 6,
          speed: this.rng.range(12, 22),
          phase: Math.random() * Math.PI * 2,
          life: this.rng.range(4.5, 8.5),
          maxLife: 8.5
        });
      }

      // 若聚落繁荣，可能派出开拓者建立新聚落
      if (st.tier >= 2 && this.settlements.length < 6 && Math.random() < dt * 0.008) {
        const farPts = this.landPoints.filter((p) => {
          if (p.e < 0.47 || p.e > 0.67) return false;
          return this.settlements.every((s) => Math.hypot(s.x - p.x, s.y - p.y) > 155);
        });
        if (farPts.length > 0) {
          const target = this.rng.pick(farPts);
          this.foundSettlement(target.x, target.y);
        }
      }
    }

    // 微民自主行为：采光、回城、守护
    for (const k of this.kin) {
      k.age += dt;
      const home = this.settlements.find((s) => s.id === k.homeId) || this.settlements[0];
      if (!home) continue;

      let tx = home.x;
      let ty = home.y;

      if (k.carrying >= 18) {
        k.state = "护送光晶返城";
        const dHome = Math.hypot(home.x - k.x, home.y - k.y);
        if (dHome < 16) {
          home.lightStored += k.carrying;
          k.carrying = 0;
          k.energy = Math.min(k.maxEnergy, k.energy + 18);
        }
      } else {
        // 在聚落周围寻找光孢采集
        let bestFlora = null;
        let bestDist = 145;
        for (const f of this.flora) {
          if (f.energy < 24) continue;
          const d = Math.hypot(f.x - k.x, f.y - k.y);
          if (d < bestDist && Math.hypot(f.x - home.x, f.y - home.y) < 175) {
            bestDist = d;
            bestFlora = f;
          }
        }
        if (bestFlora) {
          tx = bestFlora.x;
          ty = bestFlora.y;
          k.state = "采撷灵光";
          if (bestDist < 13) {
            const take = Math.min(16 * dt, bestFlora.energy - 8);
            if (take > 0) {
              bestFlora.energy -= take;
              k.carrying += take;
            }
          }
        } else {
          const orbitAngle = this.elapsed * 0.4 + k.phase;
          tx = home.x + Math.cos(orbitAngle) * 42;
          ty = home.y + Math.sin(orbitAngle) * 34;
          k.state = daylight < 0.35 ? "灯塔观星" : "巡视岛屿";
        }
      }

      const dx = tx - k.x;
      const dy = ty - k.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 2) {
        const speed = 24;
        const nx = k.x + (dx / dist) * speed * dt;
        const ny = k.y + (dy / dist) * speed * dt;
        // 尽量走在陆地/浅滩上
        if (this.sampleElevation(nx, ny) >= 0.36) {
          k.x = nx;
          k.y = ny;
        } else {
          k.x += (home.x - k.x) * 0.04;
          k.y += (home.y - k.y) * 0.04;
        }
      }
    }
  }
}

window.AetherisWorld = AetherisWorld;
