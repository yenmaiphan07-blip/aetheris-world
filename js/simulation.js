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
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。"]
};

const RUIN_ARCHETYPES = [
  {
    name: "苍穹观星碑",
    glyph: 0,
    minE: 0.66,
    maxE: 1.0,
    color: "#ffd97d",
    blessingName: "星轨聚能",
    blessingDesc: "持续向各座聚落汇入星轨光晶",
    riddle: "当青冥双影垂落玄峰，未竟之轨待星潮重续……",
    poem: "玄峰承双星，青冥垂旧轨。\n一念潮光起，万古星图回。"
  },
  {
    name: "翡翠生息坛",
    glyph: 1,
    minE: 0.45,
    maxE: 0.60,
    color: "#5ee6a8",
    blessingName: "灵原丰饶",
    blessingDesc: "周期性催生浮光孢藻并润养苔原",
    riddle: "苔原之下眠着初春种火，静候潮雨或朝圣的脚步……",
    poem: "苔色连云海，孢光破长夜。\n根脉同呼吸，春风醒古石。"
  },
  {
    name: "绯岚羽翼冢",
    glyph: 2,
    minE: 0.57,
    maxE: 0.77,
    color: "#ff8ab8",
    blessingName: "风翎守护",
    blessingDesc: "抚慰晶翼掠影与汐灵并回复灵能",
    riddle: "绯林高处风声呜咽，唯有振翼者记得旧日盟约……",
    poem: "红冠栖清岚，晶翼划极光。\n羽音答古碑，生灵永相望。"
  },
  {
    name: "沧澜潮音柱",
    glyph: 3,
    minE: 0.25,
    maxE: 0.44,
    color: "#5ce1e6",
    blessingName: "沧溟回响",
    blessingDesc: "呼应深海鲸歌并荡开荧光潮汐",
    riddle: "波心立石无人问，唯待深海巨歌再度叩响……",
    poem: "沧海沉星石，长鲸吟潮声。\n千波化涟漪，灵屿共浮沉。"
  },
  {
    name: "琥珀烬火台",
    glyph: 4,
    minE: 0.46,
    maxE: 0.64,
    color: "#ffbe6b",
    blessingName: "长明灯愿",
    blessingDesc: "向夜空放飞群聚浮光灯笼照耀群岛",
    riddle: "余烬在石台内低语：点亮我，长夜便不再孤单……",
    poem: "微火聚成河，天灯浮碧空。\n归舟认此光，万家共长明。"
  }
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
    this.ruins = []; this.leyLines = []; this.awakeningBeams = [];
    this.ambientParticles = [];
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.chronicles = []; this.history = [];
    this.historyTimer = 0; this.lanternTimer = 0; this.whaleRippleTimer = 0;
    this.networkResonance = false; this.resonanceBurstTimer = 0;
    this.onRuinEvent = null;
    this.entityIdCounter = 1;
    this.selectedEntity = null;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.generateRuins();
    this.generateAmbientParticles();
    this.seedInitialLife();
    this.spawnWhale();
    this.addChronicle("创世纪开启：双星「琥珀阳」与「青冥月」照亮浮空群岛。", true);
    this.addChronicle("第 2 纪元降临：五座远古星碑自尘封中浮现，等待潮汐与微民唤醒。", true);
  }

  resize(width, height) {
    const sx = width / Math.max(1, this.width), sy = height / Math.max(1, this.height);
    this.width = width; this.height = height;
    const scalePos = (arr) => { for (const item of arr) { item.x *= sx; item.y *= sy; } };
    scalePos(this.flora); scalePos(this.wisps); scalePos(this.shardwings); scalePos(this.kin);
    scalePos(this.settlements); scalePos(this.rainZones); scalePos(this.lanterns); scalePos(this.whales);
    scalePos(this.ruins); scalePos(this.awakeningBeams); scalePos(this.ambientParticles);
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

  generateRuins() {
    this.ruins = [];
    this.leyLines = [];
    const marginX = this.width * 0.1;
    const marginY = this.height * 0.14;
    const minSpacing = Math.min(this.width, this.height) * 0.16;

    const candidates = [];
    for (let gy = 5; gy < this.gridH - 5; gy += 2) {
      for (let gx = 6; gx < this.gridW - 6; gx += 2) {
        const x = ((gx + 0.5) / this.gridW) * this.width;
        const y = ((gy + 0.5) / this.gridH) * this.height;
        if (x < marginX || x > this.width - marginX || y < marginY || y > this.height - marginY) continue;
        candidates.push({ x, y, e: this.elevation[gy * this.gridW + gx] });
      }
    }

    for (const arch of RUIN_ARCHETYPES) {
      let pool = candidates.filter((p) => p.e >= arch.minE && p.e <= arch.maxE && this.ruins.every((r) => Math.hypot(r.x - p.x, r.y - p.y) >= minSpacing));
      if (pool.length === 0) {
        pool = candidates.filter((p) => p.e >= arch.minE - 0.12 && p.e <= arch.maxE + 0.12 && this.ruins.every((r) => Math.hypot(r.x - p.x, r.y - p.y) >= minSpacing * 0.72));
      }
      if (pool.length === 0) {
        pool = candidates.filter((p) => this.ruins.every((r) => Math.hypot(r.x - p.x, r.y - p.y) >= minSpacing * 0.45));
      }
      const chosen = pool.length > 0 ? this.rng.pick(pool) : {
        x: this.rng.range(marginX, this.width - marginX),
        y: this.rng.range(marginY, this.height - marginY),
        e: 0.5
      };
      this.ruins.push({
        id: this.entityIdCounter++,
        type: "ruin",
        name: arch.name,
        glyph: arch.glyph,
        color: arch.color,
        blessingName: arch.blessingName,
        blessingDesc: arch.blessingDesc,
        riddle: arch.riddle,
        poem: arch.poem,
        x: chosen.x,
        y: chosen.y,
        elevation: chosen.e,
        awakened: false,
        charge: 0,
        maxCharge: 100,
        pulsePhase: this.rng.range(0, Math.PI * 2),
        blessingTimer: this.rng.range(2.5, 6.0),
        age: 0,
        state: "沉睡封印",
        whisper: arch.riddle,
        chargeChimeCooldown: 0
      });
    }
  }

  generateAmbientParticles() {
    this.ambientParticles = [];
    for (let i = 0; i < 42; i++) {
      this.ambientParticles.push({
        x: this.rng.range(0, this.width),
        y: this.rng.range(0, this.height),
        vx: this.rng.range(-8, 14),
        vy: this.rng.range(6, 20),
        size: this.rng.range(1.2, 3.0),
        phase: this.rng.range(0, Math.PI * 2),
        alpha: this.rng.range(0.25, 0.72)
      });
    }
  }

  spawnLantern(x, y, color = "#ffd37a") {
    if (this.lanterns.length >= 64) return null;
    const l = {
      x: x + this.rng.range(-10, 10),
      y: y + this.rng.range(-6, 6),
      speed: this.rng.range(10, 22),
      phase: this.rng.range(0, Math.PI * 2),
      life: this.rng.range(8, 15),
      maxLife: 15,
      color
    };
    this.lanterns.push(l);
    return l;
  }

  rebuildLeyLines() {
    this.leyLines = [];
    const awake = this.ruins.filter((r) => r.awakened);
    if (awake.length < 2) return;
    if (awake.length === this.ruins.length) {
      // 全阵觉醒：按中心角排序形成闭合圣环并附带对角星芒线
      const cx = awake.reduce((s, r) => s + r.x, 0) / awake.length;
      const cy = awake.reduce((s, r) => s + r.y, 0) / awake.length;
      const ordered = [...awake].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
      for (let i = 0; i < ordered.length; i++) {
        this.leyLines.push({ a: ordered[i], b: ordered[(i + 1) % ordered.length], phase: i * 1.1 });
        this.leyLines.push({ a: ordered[i], b: ordered[(i + 2) % ordered.length], phase: i * 0.7 + 0.5, star: true });
      }
      return;
    }
    for (let i = 0; i < awake.length; i++) {
      this.leyLines.push({ a: awake[i], b: awake[(i + 1) % awake.length], phase: i * 1.3 });
    }
  }

  getAwakenedRuinCount() {
    let n = 0;
    for (const r of this.ruins) if (r.awakened) n++;
    return n;
  }

  chargeRuin(ruin, amount, source = "星潮脉动", silent = false) {
    if (!ruin || ruin.awakened) return false;
    ruin.charge = Math.min(ruin.maxCharge, ruin.charge + amount);
    ruin.state = `封印松动 (${Math.floor(ruin.charge)}%)`;

    if (ruin.charge >= ruin.maxCharge) {
      ruin.awakened = true;
      ruin.charge = 100;
      ruin.state = `已觉醒 · ${ruin.blessingName}`;
      ruin.whisper = ruin.poem;
      ruin.blessingTimer = 1.5;

      this.pulses.push({ x: ruin.x, y: ruin.y, radius: 10, maxRadius: 270, alpha: 1, color: ruin.color });
      this.pulses.push({ x: ruin.x, y: ruin.y, radius: 4, maxRadius: 170, alpha: 0.9, color: "#fff4cc" });
      this.awakeningBeams.push({ x: ruin.x, y: ruin.y, color: ruin.color, life: 4.5, maxLife: 4.5 });
      for (let i = 0; i < 10; i++) this.spawnLantern(ruin.x, ruin.y, ruin.color);
      this.applyRuinBlessing(ruin, true);
      this.rebuildLeyLines();

      const firstLine = ruin.poem.split("\n")[0];
      this.addChronicle(`「${ruin.name}」因${source}苏醒！古铭显现：${firstLine}`, true);
      if (typeof this.onRuinEvent === "function") {
        this.onRuinEvent({ kind: "awaken", ruin });
      }

      if (this.ruins.length > 0 && this.getAwakenedRuinCount() === this.ruins.length && !this.networkResonance) {
        this.networkResonance = true;
        this.resonanceBurstTimer = 8;
        for (const r of this.ruins) {
          this.pulses.push({ x: r.x, y: r.y, radius: 12, maxRadius: 310, alpha: 1, color: "#ffd97d" });
          this.awakeningBeams.push({ x: r.x, y: r.y, color: "#ffe7a3", life: 6.0, maxLife: 6.0 });
          for (let i = 0; i < 5; i++) this.spawnLantern(r.x, r.y, r.color);
        }
        this.addChronicle("星阵大圆满！五座远古星碑缔结天穹共振，群岛沐浴于恒久灵辉之中。", true);
        if (typeof this.onRuinEvent === "function") {
          this.onRuinEvent({ kind: "resonance" });
        }
      }
      return true;
    }

    if (!silent && ruin.chargeChimeCooldown <= 0) {
      ruin.chargeChimeCooldown = 0.35;
      if (typeof this.onRuinEvent === "function") {
        this.onRuinEvent({ kind: "charge", ruin, ratio: ruin.charge / ruin.maxCharge });
      }
    }
    return false;
  }

  applyRuinBlessing(ruin, initial = false) {
    const scale = this.networkResonance ? 1.5 : 1.0;
    if (ruin.glyph === 0) {
      for (const st of this.settlements) st.lightStored += (initial ? 16 : 6) * scale;
      this.pulses.push({ x: ruin.x, y: ruin.y, radius: 8, maxRadius: 145, alpha: 0.72, color: ruin.color });
    } else if (ruin.glyph === 1) {
      const count = initial ? 6 : 2;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = this.rng.range(18, 80);
        this.spawnFlora(ruin.x + Math.cos(a) * r, ruin.y + Math.sin(a) * r);
      }
      for (const f of this.flora) {
        if (Math.hypot(f.x - ruin.x, f.y - ruin.y) < 160) f.energy = Math.min(f.maxEnergy, f.energy + 22 * scale);
      }
    } else if (ruin.glyph === 2) {
      for (const w of this.wisps) {
        if (Math.hypot(w.x - ruin.x, w.y - ruin.y) < 220) w.energy = Math.min(w.maxEnergy, w.energy + 22 * scale);
      }
      for (const sw of this.shardwings) {
        if (Math.hypot(sw.x - ruin.x, sw.y - ruin.y) < 240) sw.energy = Math.min(sw.maxEnergy, sw.energy + 26 * scale);
      }
      if (initial) this.spawnWisp(ruin.x + 12, ruin.y - 8);
    } else if (ruin.glyph === 3) {
      this.pulses.push({ x: ruin.x, y: ruin.y, radius: 6, maxRadius: 185, alpha: 0.78, color: ruin.color });
      for (const f of this.flora) {
        if (Math.hypot(f.x - ruin.x, f.y - ruin.y) < 180) f.energy = Math.min(f.maxEnergy, f.energy + 18 * scale);
      }
    } else if (ruin.glyph === 4) {
      const count = this.getDaylight() < 0.45 || initial ? 4 : 2;
      for (let i = 0; i < count; i++) this.spawnLantern(ruin.x, ruin.y, "#ffd37a");
    }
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
    const id = this.entityIdCounter++;
    const k = { id, type: "kin", name: this.generateName(), role: id % 3 === 0 ? "探碑者" : "采光民", homeId, x, y, vx: 0, vy: 0, carrying: 0, energy: 100, maxEnergy: 120, age: 0, phase: this.rng.range(0, Math.PI * 2), state: "采集光晶", whisper: this.rng.pick(WHISPERS.kin) };
    this.kin.push(k); return k;
  }

  summonRain(x, y, radius = 115, duration = 12) {
    this.rainZones.push({ x, y, radius, life: duration, maxLife: duration, vx: this.rng.range(4, 12), vy: this.rng.range(-2, 3) });
    this.addChronicle(`灵雨降临在${this.sampleBiome(x, y)}上空，唤醒沉睡的光孢。`);
  }

  triggerTidePulse(x, y) {
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1, color: "#5ce1e6" });
    for (const f of this.flora) { if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30); }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y); if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22); w.vx += ((w.x - x) / d) * 38; w.vy += ((w.y - y) / d) * 38;
      }
    }
    let resonatedRuin = false;
    for (const r of this.ruins) {
      const d = Math.hypot(r.x - x, r.y - y);
      if (d < 210) {
        if (!r.awakened) {
          const amount = d < 65 ? 100 : Math.max(46, Math.round((1 - d / 240) * 95));
          this.chargeRuin(r, amount, "神之星潮脉动");
          resonatedRuin = true;
        } else {
          r.blessingTimer = Math.min(r.blessingTimer, 0.25);
          this.pulses.push({ x: r.x, y: r.y, radius: 8, maxRadius: 120, alpha: 0.65, color: r.color });
        }
      }
    }
    if (!resonatedRuin) {
      this.addChronicle(`星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`);
    }
  }

  addChronicle(text, highlight = false) {
    const timeLabel = `第${this.dayCount}昼夜 · ${this.getPhaseName()}`;
    this.chronicles.unshift({ text, timeLabel, highlight });
    if (this.chronicles.length > 36) this.chronicles.pop();
  }

  getDaylight() { const raw = Math.sin((this.timeOfDay - 0.25) * Math.PI * 2); return Math.max(0, Math.min(1, raw * 0.5 + 0.5)); }
  getAuroraStrength() { const night = 1 - this.getDaylight(); return Math.max(0, (night - 0.36) / 0.64); }
  getRainIntensity() { return Math.min(1, this.rainZones.length * 0.45); }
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
    scan(this.whales, 28); scan(this.ruins, 22); scan(this.settlements, 12); scan(this.kin); scan(this.shardwings); scan(this.wisps);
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

    // 更新巨兽及星碑鲸歌共鸣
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
      w.state = "滋养群岛";
      // 巨兽滋养周围
      for (const f of this.flora) { if (Math.hypot(f.x - w.x, f.y - w.y) < 160) f.energy = Math.min(f.maxEnergy, f.energy + 15 * dt); }
      for (const r of this.ruins) {
        if (!r.awakened && Math.hypot(r.x - w.x, r.y - w.y) < 190) {
          w.state = "鲸歌共鸣星碑";
          this.chargeRuin(r, 12 * dt, "沧溟鲸灵共鸣", true);
        }
      }
      if (this.whaleRippleTimer >= 3.2) {
        this.pulses.push({ x: w.x, y: w.y, radius: 14, maxRadius: 118, alpha: 0.42, color: "#b68cff" });
      }
    }
    if (this.whaleRippleTimer >= 3.2) this.whaleRippleTimer = 0;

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
    for (let i = this.awakeningBeams.length - 1; i >= 0; i--) { const b = this.awakeningBeams[i]; b.life -= dt; if (b.life <= 0) this.awakeningBeams.splice(i, 1); }

    this.updateRuins(dt);
    this.updateAmbientParticles(dt);
    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    if (this.historyTimer += dt, this.historyTimer >= 1.2) {
      this.historyTimer = 0; this.history.push({ flora: this.flora.length, wisps: this.wisps.length, shardwings: this.shardwings.length, kin: this.kin.length });
      if (this.history.length > 60) this.history.shift();
    }
  }

  updateRuins(dt) {
    for (const r of this.ruins) {
      r.age += dt;
      r.pulsePhase += dt * (r.awakened ? 2.2 : 0.9);
      if (r.chargeChimeCooldown > 0) r.chargeChimeCooldown -= dt;
      if (r.awakened) {
        r.blessingTimer -= dt;
        if (r.blessingTimer <= 0) {
          r.blessingTimer = this.networkResonance ? 6.5 : 10.5;
          this.applyRuinBlessing(r, false);
        }
      }
    }
    if (this.networkResonance) {
      this.resonanceBurstTimer -= dt;
      if (this.resonanceBurstTimer <= 0) {
        this.resonanceBurstTimer = 18;
        const pick = this.rng.pick(this.ruins);
        if (pick) this.spawnLantern(pick.x, pick.y, "#ffe7a3");
      }
    }
  }

  updateAmbientParticles(dt) {
    const seasonWind = this.season === 2 ? 1.4 : (this.season === 3 ? 0.5 : 1.0);
    for (const p of this.ambientParticles) {
      p.x += (p.vx * seasonWind + Math.sin(this.elapsed * 0.8 + p.phase) * 8) * dt;
      p.y += (p.vy * (this.season === 3 ? 0.35 : 0.7)) * dt;
      if (p.y > this.height + 10) { p.y = -10; p.x = Math.random() * this.width; }
      if (p.x > this.width + 10) p.x = -10;
      else if (p.x < -10) p.x = this.width + 10;
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : (this.season === 1 ? 1.2 : (this.season === 2 ? 0.6 : 0.8));
    const resonanceBuff = this.networkResonance ? 1.2 : 1.0;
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
    this.lanternTimer += dt;
    const emitLanterns = daylight < 0.36 && this.lanternTimer >= 3.4;
    if (emitLanterns) this.lanternTimer = 0;

    for (const st of this.settlements) {
      st.age += dt; st.pulse += dt * 2.2; st.lightStored += dt * (0.65 + (1 - daylight) * 0.5 + (this.networkResonance ? 0.35 : 0));
      if (emitLanterns && Math.random() < 0.65) {
        this.spawnLantern(st.x, st.y, "#ffd37a");
      }
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++; st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
        for (let i = 0; i < 6; i++) this.spawnLantern(st.x, st.y, "#ffdf96");
      }
    }

    const sleepingRuins = this.ruins.filter((r) => !r.awakened);
    for (const k of this.kin) {
      k.age += dt; const home = this.settlements.find(s => s.id === k.homeId) || this.settlements[0]; if (!home) continue;
      let tx = home.x, ty = home.y;
      let speed = 24;

      if (k.role === "探碑者" && sleepingRuins.length > 0 && k.carrying < 6 && this.season !== 3) {
        let targetRuin = null, minDist = Infinity;
        for (const r of sleepingRuins) {
          const d = Math.hypot(r.x - k.x, r.y - k.y);
          if (d < minDist) { minDist = d; targetRuin = r; }
        }
        if (targetRuin) {
          tx = targetRuin.x; ty = targetRuin.y;
          speed = 28;
          if (minDist < 22) {
            k.state = "铭刻朝圣";
            this.chargeRuin(targetRuin, 7.5 * dt, `微民「${k.name}」朝圣铭刻`, true);
          } else {
            k.state = "寻访星碑";
          }
        }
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
      if (dist > 2) { k.x += (dx / dist) * speed * dt; k.y += (dy / dist) * speed * dt; }
    }
  }
}

window.AetherisWorld = AetherisWorld;