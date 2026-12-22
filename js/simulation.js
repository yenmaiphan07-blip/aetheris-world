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
  kin: ["我们在高处筑起灯塔，这样双星就能看见我们。", "把今日的潮汐刻进光晶石碑里吧。", "听说海那边的岛屿也亮起了温暖的火光。", "每当极光垂落，长老便会讲述创世之夜的故事。", "若能唤醒山巅沉睡的方尖碑，星空会回应我们吗？"],
  settlement: ["穹顶晶塔正柔和地汇聚着潮汐灵能。", "广场上的光晶炉火昼夜不息，照亮归途。", "微民们正在观测青冥月的轨道偏角。"],
  whale: ["灵海深处的古老共鸣……", "群岛在我的脊背影子里呼吸。", "星辰的碎片，正缓缓沉入梦境。"],
  obeliskDormant: ["碑文蒙着星尘，似乎在等待微光与探索者的触碰……", "沉寂了千年的航仪，偶尔会回应青冥月的潮声。", "一道微弱的脉动，藏在玄武岩深处。"],
  starfall: ["坠落的余温里，细碎的星晶正在呼吸。", "来自苍穹深处的馈赠，悄然唤醒周围的嫩芽。", "夜风拂过晶脉，发出清脆如铃的低鸣。"]
};

const OBELISK_LORE = [
  {
    name: "司潮碑",
    glyph: "◈",
    blessingType: "flora",
    blessingLabel: "灵潮滋育（光孢生长加速）",
    poem: "琥珀沉波青冥起，一粒微光漫千屿。"
  },
  {
    name: "望月台",
    glyph: "✦",
    blessingType: "wisp",
    blessingLabel: "栖灵庇护（汐灵汇聚充能）",
    poem: "极光垂丝引浮影，夜半潮歌过云阶。"
  },
  {
    name: "余烬坛",
    glyph: "✶",
    blessingType: "kin",
    blessingLabel: "炉火长明（聚落光晶增产）",
    poem: "微民燃晶问苍穹，碎火不灭守孤舟。"
  },
  {
    name: "织星柱",
    glyph: "⟡",
    blessingType: "harmony",
    blessingLabel: "灯影共鸣（夜幕灯笼祈福）",
    poem: "千灯浮空如倒海，双星低语照归程。"
  },
  {
    name: "沧澜石",
    glyph: "⬡",
    blessingType: "tide",
    blessingLabel: "星脉潮涌（稳固星陨余辉）",
    poem: "鲸游深渊衔碎星，潮痕所至皆生春。"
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
    this.obelisks = []; this.meteors = []; this.starfalls = [];
    this.ambientMotes = [];
    this.rainZones = []; this.raindrops = []; this.pulses = [];
    this.lanterns = []; this.stars = []; this.clouds = [];
    this.chronicles = []; this.history = []; this.audioEvents = [];
    this.historyTimer = 0; this.entityIdCounter = 1;
    this.selectedEntity = null;

    this.meteorTimer = 26;
    this.meteorShowerRemaining = 0;
    this.meteorShowerGap = 0;
    this.lanternTimer = 2.5;
    this.resonanceActive = false;
    this.resonanceTimer = 0;

    this.generateStars();
    this.generateClouds();
    this.generateTerrain();
    this.seedInitialLife();
    this.spawnObelisks();
    this.spawnAmbientMotes();
    this.spawnWhale();
    this.addChronicle("创世纪开启：双星「琥珀阳」与「青冥月」照亮浮空群岛。", true);
    this.addChronicle("星穹遗迹苏醒前兆：五座沉睡的远古方尖碑在群岛间隐现微光。", true);
  }

  resize(width, height) {
    const sx = width / Math.max(1, this.width), sy = height / Math.max(1, this.height);
    this.width = width; this.height = height;
    const scalePos = (arr) => { for (const item of arr) { item.x *= sx; item.y *= sy; } };
    scalePos(this.flora); scalePos(this.wisps); scalePos(this.shardwings); scalePos(this.kin);
    scalePos(this.settlements); scalePos(this.rainZones); scalePos(this.lanterns); scalePos(this.whales);
    scalePos(this.obelisks); scalePos(this.starfalls); scalePos(this.ambientMotes);
    for (const m of this.meteors) {
      m.x *= sx; m.y *= sy; m.sx *= sx; m.sy *= sy; m.tx *= sx; m.ty *= sy;
      if (m.trail) for (const pt of m.trail) { pt.x *= sx; pt.y *= sy; }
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

  spawnObelisks() {
    this.obelisks = [];
    const candidates = [];
    for (let gy = 6; gy < this.gridH - 6; gy += 3) {
      for (let gx = 6; gx < this.gridW - 6; gx += 3) {
        const e = this.elevation[gy * this.gridW + gx];
        if (e >= 0.31) {
          candidates.push({
            x: ((gx + 0.5) / this.gridW) * this.width,
            y: ((gy + 0.5) / this.gridH) * this.height,
            e
          });
        }
      }
    }
    // 优先选择高耸玄武峰或晶簇海岸，且互相保持距离
    candidates.sort((a, b) => (b.e >= 0.72 ? 1 : 0) - (a.e >= 0.72 ? 1 : 0) || (b.e - a.e));
    let minGap = Math.min(this.width, this.height) * 0.22;
    const picked = [];
    const targetCount = OBELISK_LORE.length;

    const tryPick = (pool, gap) => {
      for (let attempt = 0; attempt < pool.length && picked.length < targetCount; attempt++) {
        const idx = Math.floor(this.rng.next() * Math.min(pool.length, 48 + attempt * 2));
        const pt = pool[idx];
        if (!pt) continue;
        if (picked.every((o) => Math.hypot(o.x - pt.x, o.y - pt.y) >= gap) &&
            this.settlements.every((st) => Math.hypot(st.x - pt.x, st.y - pt.y) >= 56)) {
          picked.push(pt);
        }
      }
    };

    tryPick(candidates, minGap);
    if (picked.length < targetCount) tryPick(candidates, minGap * 0.65);
    if (picked.length < targetCount && this.landPoints.length > 0) tryPick(this.landPoints, 48);

    picked.forEach((pt, idx) => {
      const lore = OBELISK_LORE[idx % OBELISK_LORE.length];
      this.obelisks.push({
        id: this.entityIdCounter++,
        type: "obelisk",
        name: lore.name,
        glyph: lore.glyph,
        x: pt.x,
        y: pt.y,
        awakened: false,
        progress: idx === 0 ? 18 : this.rng.range(0, 12),
        maxProgress: 100,
        blessingType: lore.blessingType,
        blessingLabel: lore.blessingLabel,
        poem: lore.poem,
        pulsePhase: this.rng.range(0, Math.PI * 2),
        awakenGlow: 0,
        age: 0,
        state: "沉睡静默",
        whisper: this.rng.pick(WHISPERS.obeliskDormant)
      });
    });
  }

  spawnAmbientMotes() {
    this.ambientMotes = [];
    for (let i = 0; i < 42; i++) {
      this.ambientMotes.push({
        x: this.rng.range(0, this.width),
        y: this.rng.range(0, this.height),
        vx: this.rng.range(-10, 16),
        vy: this.rng.range(6, 18),
        size: this.rng.range(1.2, 3.0),
        phase: this.rng.range(0, Math.PI * 2),
        alpha: this.rng.range(0.28, 0.72)
      });
    }
  }

  emitLantern(x, y, hue = 38) {
    if (this.lanterns.length >= 48) return;
    this.lanterns.push({
      x: x + this.rng.range(-8, 8),
      y: y + this.rng.range(-6, 6),
      speed: this.rng.range(14, 24),
      phase: this.rng.range(0, Math.PI * 2),
      life: this.rng.range(6.5, 11.5),
      maxLife: 11.5,
      hue
    });
  }

  spawnStarfall(x, y, hue = 192) {
    if (this.starfalls.length >= 10) {
      const oldest = this.starfalls.shift();
      if (this.selectedEntity === oldest) this.selectedEntity = null;
    }
    const clampedX = Math.max(24, Math.min(this.width - 24, x));
    const clampedY = Math.max(24, Math.min(this.height - 24, y));
    const vein = {
      id: this.entityIdCounter++,
      type: "starfall",
      name: `${this.generateName()}星陨晶脉`,
      x: clampedX,
      y: clampedY,
      energy: 120,
      maxEnergy: 120,
      hue,
      phase: this.rng.range(0, Math.PI * 2),
      age: 0,
      state: "星芒辐射",
      whisper: this.rng.pick(WHISPERS.starfall)
    };
    this.starfalls.push(vein);
    this.pulses.push({ x: clampedX, y: clampedY, radius: 6, maxRadius: 125, alpha: 0.9, hue });
    // 星陨冲击能瞬间激活附近的沉睡方尖碑
    for (const ob of this.obelisks) {
      if (!ob.awakened && Math.hypot(ob.x - clampedX, ob.y - clampedY) < 160) {
        this.chargeObelisk(ob, 36);
      }
    }
    return vein;
  }

  summonMeteor(targetX = null, targetY = null) {
    const tx = targetX !== null ? targetX + this.rng.range(-26, 26) : this.rng.range(this.width * 0.1, this.width * 0.9);
    const ty = targetY !== null ? targetY + this.rng.range(-22, 22) : this.rng.range(this.height * 0.16, this.height * 0.84);
    const sx = tx - this.rng.range(180, 320);
    const sy = Math.max(-90, ty - this.rng.range(220, 360));
    const hue = this.rng.next() < 0.55 ? this.rng.range(176, 215) : this.rng.range(36, 56);
    this.meteors.push({
      id: this.entityIdCounter++,
      x: sx,
      y: sy,
      sx,
      sy,
      tx: Math.max(24, Math.min(this.width - 24, tx)),
      ty: Math.max(24, Math.min(this.height - 24, ty)),
      progress: 0,
      speed: this.rng.range(0.85, 1.35),
      hue,
      size: this.rng.range(2.6, 4.2),
      trail: []
    });
    this.audioEvents.push({ kind: "meteor" });
  }

  triggerMeteorShower(count = 5, centerX = null, centerY = null) {
    this.meteorShowerRemaining += count;
    this.meteorShowerGap = 0;
    this.showerAnchor = centerX !== null && centerY !== null ? { x: centerX, y: centerY } : null;
    if (centerX !== null && centerY !== null) {
      this.summonMeteor(centerX, centerY);
      this.meteorShowerRemaining = Math.max(0, this.meteorShowerRemaining - 1);
      this.meteorShowerGap = 0.28;
      this.addChronicle(`造物主引动落星：数道流星划向${this.sampleBiome(centerX, centerY)}，凝结星陨晶脉。`, true);
    } else {
      this.addChronicle("天象奇观：璀璨流星雨划破浮界苍穹，星尘正坠入灵海！", true);
    }
  }

  chargeObelisk(ob, amount) {
    if (!ob || ob.awakened) return;
    ob.progress = Math.min(ob.maxProgress, ob.progress + amount);
    if (ob.progress >= 5) ob.state = "星能汇聚";
    if (ob.progress >= ob.maxProgress) {
      this.awakenObelisk(ob);
    }
  }

  awakenObelisk(ob) {
    if (!ob || ob.awakened) return;
    ob.awakened = true;
    ob.progress = ob.maxProgress;
    ob.awakenGlow = 1;
    ob.state = "已觉醒 · 赐福中";
    ob.whisper = `「${ob.poem}」`;
    this.pulses.push({ x: ob.x, y: ob.y, radius: 10, maxRadius: 270, alpha: 1, hue: 46 });
    for (let i = 0; i < 6; i++) this.emitLantern(ob.x, ob.y, i % 2 === 0 ? 42 : 185);
    this.audioEvents.push({ kind: "obelisk" });
    this.addChronicle(`遗迹觉醒：「${ob.name}」在${this.sampleBiome(ob.x, ob.y)}点亮星脉！“${ob.poem}”`, true);

    if (this.getAwakenedObeliskCount() === this.obelisks.length && this.obelisks.length > 0 && !this.resonanceActive) {
      this.resonanceActive = true;
      this.resonanceTimer = 36;
      for (const node of this.obelisks) {
        this.pulses.push({ x: node.x, y: node.y, radius: 10, maxRadius: 310, alpha: 1, hue: 192 });
        for (let i = 0; i < 5; i++) this.emitLantern(node.x, node.y, this.rng.pick([40, 182, 280]));
      }
      for (const st of this.settlements) {
        st.lightStored += 30;
        for (let i = 0; i < 4; i++) this.emitLantern(st.x, st.y, 40);
      }
      this.audioEvents.push({ kind: "resonance" });
      this.addChronicle("✦ 星穹共鸣：五座远古方尖碑全数觉醒，跨岛星脉连成完整天图，群岛放飞千盏祈福灯！", true);
    }
  }

  getAwakenedObeliskCount() {
    let count = 0;
    for (const ob of this.obelisks) if (ob.awakened) count++;
    return count;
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
    this.pulses.push({ x, y, radius: 8, maxRadius: 230, alpha: 1 });
    for (const f of this.flora) { if (Math.hypot(f.x - x, f.y - y) < 200) f.energy = Math.min(f.maxEnergy, f.energy + 30); }
    for (const w of this.wisps) {
      const d = Math.hypot(w.x - x, w.y - y); if (d < 200 && d > 1) {
        w.energy = Math.min(w.maxEnergy, w.energy + 22); w.vx += ((w.x - x) / d) * 38; w.vy += ((w.y - y) / d) * 38;
      }
    }
    for (const ob of this.obelisks) {
      if (Math.hypot(ob.x - x, ob.y - y) < 230) this.chargeObelisk(ob, 40);
    }
    for (const sf of this.starfalls) {
      if (Math.hypot(sf.x - x, sf.y - y) < 220) sf.energy = Math.min(sf.maxEnergy, sf.energy + 26);
    }
    this.addChronicle(`星潮脉动激荡于${this.sampleBiome(x, y)}，灵能涟漪扩散四方。`);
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

  findEntityAt(x, y, maxDist = 36) {
    let best = null, bestDist = maxDist;
    const scan = (arr, bonus = 0) => {
      for (const e of arr) {
        const d = Math.hypot(e.x - x, e.y - y) - bonus;
        if (d < bestDist) { bestDist = d; best = e; }
      }
    };
    scan(this.whales, 28); scan(this.obelisks, 20); scan(this.starfalls, 12);
    scan(this.settlements, 10); scan(this.kin); scan(this.shardwings); scan(this.wisps);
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

    // 更新季节飘落季尘
    const driftWind = this.season === 2 ? -10 : (this.season === 1 ? 4 : 12);
    for (const m of this.ambientMotes) {
      m.x += (m.vx + driftWind + Math.sin(this.elapsed * 0.8 + m.phase) * 9) * dt;
      m.y += (m.vy + Math.cos(this.elapsed * 0.6 + m.phase) * 3) * dt;
      if (m.y > this.height + 12) { m.y = -10; m.x = this.rng.range(0, this.width); }
      if (m.x > this.width + 12) m.x = -10;
      else if (m.x < -12) m.x = this.width + 10;
    }

    // 周期性流星雨天象
    this.meteorTimer -= dt;
    if (this.meteorTimer <= 0) {
      const nightBonus = daylight < 0.4 ? 52 : 76;
      this.meteorTimer = this.rng.range(nightBonus, nightBonus + 30);
      this.triggerMeteorShower(Math.floor(this.rng.range(4, 7)));
    }
    if (this.meteorShowerRemaining > 0) {
      this.meteorShowerGap -= dt;
      if (this.meteorShowerGap <= 0) {
        const ax = this.showerAnchor ? this.showerAnchor.x + this.rng.range(-120, 120) : null;
        const ay = this.showerAnchor ? this.showerAnchor.y + this.rng.range(-80, 80) : null;
        this.summonMeteor(ax, ay);
        this.meteorShowerRemaining--;
        this.meteorShowerGap = this.rng.range(0.32, 0.72);
        if (this.meteorShowerRemaining <= 0) this.showerAnchor = null;
      }
    }

    // 更新流星轨迹与坠落
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.progress += m.speed * dt;
      const t = Math.min(1, m.progress);
      m.x = m.sx + (m.tx - m.sx) * t;
      m.y = m.sy + (m.ty - m.sy) * t;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();
      if (t >= 1) {
        this.spawnStarfall(m.tx, m.ty, m.hue);
        this.meteors.splice(i, 1);
      }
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

    // 夜幕自动放飞浮光灯笼
    if (this.resonanceActive && this.resonanceTimer > 0) {
      this.resonanceTimer -= dt;
      if (Math.random() < dt * 1.4 && this.obelisks.length > 0) {
        const ob = this.rng.pick(this.obelisks);
        this.emitLantern(ob.x, ob.y, this.rng.pick([40, 185, 290]));
      }
      if (this.resonanceTimer <= 0) this.resonanceTimer = 0;
    }
    this.lanternTimer -= dt;
    if (this.lanternTimer <= 0 && daylight < 0.48 && this.settlements.length > 0) {
      this.lanternTimer = this.rng.range(2.6, 4.8);
      const st = this.rng.pick(this.settlements);
      this.emitLantern(st.x, st.y, 38);
    }

    this.updateObelisksAndStarfalls(dt, daylight);
    this.updateFlora(dt, daylight);
    this.updateWisps(dt);
    this.updateShardwings(dt);
    this.updateSettlementsAndKin(dt, daylight);

    if (this.historyTimer += dt, this.historyTimer >= 1.2) {
      this.historyTimer = 0; this.history.push({ flora: this.flora.length, wisps: this.wisps.length, shardwings: this.shardwings.length, kin: this.kin.length });
      if (this.history.length > 60) this.history.shift();
    }
  }

  updateObelisksAndStarfalls(dt, daylight) {
    const nightBoost = daylight < 0.35 ? 1.8 : 0.6;
    const hasTideBlessing = this.obelisks.some((o) => o.awakened && o.blessingType === "tide");

    for (let i = this.starfalls.length - 1; i >= 0; i--) {
      const sf = this.starfalls[i];
      sf.age += dt;
      sf.energy -= (hasTideBlessing ? 0.55 : 0.9) * dt;
      for (const f of this.flora) {
        if (Math.hypot(f.x - sf.x, f.y - sf.y) < 120) {
          f.energy = Math.min(f.maxEnergy, f.energy + 11 * dt);
        }
      }
      if (sf.energy <= 0) {
        if (this.selectedEntity === sf) this.selectedEntity = null;
        this.starfalls.splice(i, 1);
      }
    }

    for (const ob of this.obelisks) {
      ob.age += dt;
      ob.pulsePhase += dt * (ob.awakened ? 2.4 : 1.0);
      if (ob.awakenGlow > 0) ob.awakenGlow = Math.max(0, ob.awakenGlow - dt * 0.25);

      if (!ob.awakened) {
        let chargeRate = 0.22 * nightBoost;
        for (const k of this.kin) {
          if (Math.hypot(k.x - ob.x, k.y - ob.y) < 62) chargeRate += 5.5;
        }
        for (const w of this.wisps) {
          if (Math.hypot(w.x - ob.x, w.y - ob.y) < 70) chargeRate += 1.4;
        }
        for (const wh of this.whales) {
          if (Math.hypot(wh.x - ob.x, wh.y - ob.y) < 190) chargeRate += 3.2;
        }
        for (const sf of this.starfalls) {
          if (Math.hypot(sf.x - ob.x, sf.y - ob.y) < 155) chargeRate += 4.2;
        }
        this.chargeObelisk(ob, chargeRate * dt);
      } else {
        // 觉醒后的持续赐福
        if (ob.blessingType === "flora") {
          for (const f of this.flora) {
            if (Math.hypot(f.x - ob.x, f.y - ob.y) < 210) f.energy = Math.min(f.maxEnergy, f.energy + 9 * dt);
          }
        } else if (ob.blessingType === "wisp") {
          for (const w of this.wisps) {
            if (Math.hypot(w.x - ob.x, w.y - ob.y) < 210) w.energy = Math.min(w.maxEnergy, w.energy + 6 * dt);
          }
        } else if (ob.blessingType === "kin") {
          for (const st of this.settlements) {
            st.lightStored += 0.35 * dt;
          }
        } else if (ob.blessingType === "harmony" && daylight < 0.45 && Math.random() < dt * 0.25) {
          this.emitLantern(ob.x, ob.y, 185);
        }
      }
    }
  }

  updateFlora(dt, daylight) {
    const seasonBuff = this.season === 0 ? 1.5 : (this.season === 1 ? 1.2 : (this.season === 2 ? 0.6 : 0.8));
    const resonanceBuff = this.resonanceActive ? 1.35 : 1.0;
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
      } else {
        for (const sf of this.starfalls) {
          const d = Math.hypot(sf.x - w.x, sf.y - w.y);
          if (d < 185 && d > 1) {
            ax += ((sf.x - w.x) / d) * 34; ay += ((sf.y - w.y) / d) * 34;
            w.state = "环绕星陨";
            if (d < 28) w.energy = Math.min(w.maxEnergy, w.energy + 10 * dt);
            break;
          }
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
    for (const st of this.settlements) {
      st.age += dt; st.pulse += dt * 2.2; st.lightStored += dt * (0.65 + (1 - daylight) * 0.5);
      if (st.lightStored >= (st.tier === 1 ? 85 : 210) && st.tier < 3) {
        st.tier++; st.name = `${st.baseName}${SETTLEMENT_SUFFIX[st.tier - 1]}`;
        this.addChronicle(`「${st.name}」扩建完成，迈向第 ${st.tier} 阶文明！`, true);
        for (let i = 0; i < 4; i++) this.emitLantern(st.x, st.y, 44);
      }
    }
    for (const k of this.kin) {
      k.age += dt; const home = this.settlements.find(s => s.id === k.homeId) || this.settlements[0]; if (!home) continue;
      let tx = home.x, ty = home.y;
      const nearbyDormant = this.obelisks.find((o) => !o.awakened && Math.hypot(o.x - k.x, o.y - k.y) < 135);
      const nearbyStarfall = this.starfalls.find((sf) => sf.energy > 12 && Math.hypot(sf.x - k.x, sf.y - k.y) < 135);
      if (this.season === 3 && k.carrying < 6) {
        k.state = "晶塔祈祷";
      } else if (k.carrying >= 18) {
        k.state = "归还光晶"; const d = Math.hypot(home.x - k.x, home.y - k.y); if (d < 16) { home.lightStored += k.carrying; k.carrying = 0; k.energy = Math.min(k.maxEnergy, k.energy + 18); }
      } else if (nearbyStarfall && k.carrying < 18) {
        tx = nearbyStarfall.x; ty = nearbyStarfall.y; k.state = "勘采星陨";
        const d = Math.hypot(tx - k.x, ty - k.y);
        if (d < 22) {
          const take = Math.min(20 * dt, nearbyStarfall.energy);
          nearbyStarfall.energy -= take * 0.55;
          k.carrying += take;
        }
      } else if (nearbyDormant && Math.hypot(nearbyDormant.x - home.x, nearbyDormant.y - home.y) < 220) {
        tx = nearbyDormant.x; ty = nearbyDormant.y; k.state = "探索遗迹";
      } else {
        let bestFlora = null, bestDist = 145;
        for (const f of this.flora) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < bestDist) { bestDist = d; bestFlora = f; } }
        if (bestFlora) { tx = bestFlora.x; ty = bestFlora.y; k.state = "采集光晶"; if (bestDist < 13) { const take = Math.min(16 * dt, bestFlora.energy - 8); if (take > 0) { bestFlora.energy -= take; k.carrying += take; } } }
        else { k.state = "巡守聚落"; }
      }
      const dx = tx - k.x, dy = ty - k.y, dist = Math.hypot(dx, dy);
      if (dist > 2) { k.x += (dx / dist) * 24 * dt; k.y += (dy / dist) * 24 * dt; }
    }
  }
}

window.AetherisWorld = AetherisWorld;