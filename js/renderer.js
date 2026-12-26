// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 4 纪元 · 星灯万邦 · 文化祭典）

class AetherisRenderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.world = world;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.terrainCanvas = document.createElement("canvas");
    this.terrainCtx = this.terrainCanvas.getContext("2d");
    this.terrainDirty = true;
    this.lastSeason = -1;
    this.camera = { x: 0, y: 0, zoom: 1 };
  }

  resize(width, height) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(height * this.dpr));
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.terrainDirty = true;
  }

  bakeTerrain() {
    const w = this.world.gridW;
    const h = this.world.gridH;
    this.terrainCanvas.width = w;
    this.terrainCanvas.height = h;
    const img = this.terrainCtx.createImageData(w, h);
    const data = img.data;
    const s = this.world.season;

    for (let y = 0; y < h; y++) {
      for (let gx = 0; gx < w; gx++) {
        const idx = y * w + gx;
        const e = this.world.elevation[idx];
        const m = this.world.moisture[idx];
        const p = idx * 4;

        const eL = this.world.elevation[y * w + Math.max(0, gx - 1)];
        const eU = this.world.elevation[Math.max(0, y - 1) * w + gx];
        const shade = (e - eL) * 1.8 + (e - eU) * 1.8;

        let r, g, b;
        if (e < 0.28) {
          const t = e / 0.28;
          r = 7 + t * 9;
          g = 15 + t * 24;
          b = 34 + t * 40;
        } else if (e < 0.39) {
          const t = (e - 0.28) / 0.11;
          r = 16 + t * 22;
          g = 42 + t * 56;
          b = 78 + t * 62;
        } else if (e < 0.44) {
          const t = (e - 0.39) / 0.05;
          r = 52 + t * 60;
          g = 114 + t * 42;
          b = 144 + t * 24;
        } else if (e < 0.61) {
          const t = (e - 0.44) / 0.17;
          if (s === 0) {
            // 萌芽季：翡翠浮光苔原
            r = 32 + t * 26 + m * 10;
            g = 104 + t * 46 + m * 14;
            b = 88 + t * 20;
          } else if (s === 1) {
            // 炽光季：暖金琥珀苔原
            r = 84 + t * 44 + m * 10;
            g = 122 + t * 42 + m * 12;
            b = 58 + t * 18;
          } else if (s === 2) {
            // 霜晶季：浅蓝银霜
            r = 92 + t * 38;
            g = 124 + t * 34;
            b = 154 + t * 30;
          } else {
            // 星寂季：深幽靛蓝
            r = 28 + t * 22;
            g = 48 + t * 28;
            b = 84 + t * 34;
          }
        } else if (e < 0.77) {
          const t = (e - 0.61) / 0.16;
          if (s === 2) {
            r = 112 + t * 44;
            g = 128 + t * 42;
            b = 162 + t * 34;
          } else if (s === 3) {
            r = 46 + t * 34;
            g = 42 + t * 24;
            b = 94 + t * 32;
          } else {
            r = 76 + t * 54;
            g = 62 + t * 22;
            b = 104 + t * 24;
          }
        } else {
          const t = (e - 0.77) / 0.23;
          r = 102 + t * 92;
          g = 112 + t * 96;
          b = 136 + t * 92;
        }

        const light = Math.max(-28, Math.min(34, shade * 150));
        data[p] = Math.max(0, Math.min(255, r + light));
        data[p + 1] = Math.max(0, Math.min(255, g + light));
        data[p + 2] = Math.max(0, Math.min(255, b + light));
        data[p + 3] = 255;
      }
    }
    this.terrainCtx.putImageData(img, 0, 0);
    this.terrainDirty = false;
    this.lastSeason = s;
  }

  render() {
    if (this.terrainDirty || this.lastSeason !== this.world.season) {
      this.bakeTerrain();
    }
    const ctx = this.ctx;
    const w = this.world.width;
    const h = this.world.height;
    const daylight = this.world.getDaylight();
    const elapsed = this.world.elapsed;
    const eclipse = this.world.eclipseFactor || 0;
    const festivalGlow = this.world.getFestivalGlow ? this.world.getFestivalGlow() : 0;
    const auroraStrength = Math.max(this.world.getAuroraStrength(), festivalGlow * 0.45);

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = "#040812";
    ctx.fillRect(0, 0, w, h);

    // 应用相机变换
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-w / 2 + this.camera.x, -h / 2 + this.camera.y);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.terrainCanvas, 0, 0, w, h);

    // 昼夜、双星日食与祭典暮光遮罩
    const nightAlpha = Math.min(0.68, Math.max((1 - daylight) * 0.48 + eclipse * 0.36, festivalGlow * 0.28));
    ctx.fillStyle = eclipse > 0.1
      ? `rgba(10, 8, 30, ${nightAlpha.toFixed(3)})`
      : festivalGlow > 0.1
      ? `rgba(18, 12, 34, ${nightAlpha.toFixed(3)})`
      : `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 极光缎带、星空与深海巨兽
    this.drawAurora(ctx, w, h, auroraStrength, elapsed);
    this.drawStars(ctx, daylight, elapsed, eclipse);
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed, eclipse);
    this.drawStarCrystals(ctx, elapsed);
    this.drawTradeRoutes(ctx, daylight, elapsed, eclipse, festivalGlow);
    this.drawBridgeLanterns(ctx, elapsed);
    this.drawObelisks(ctx, daylight, elapsed, eclipse);
    this.drawSettlements(ctx, daylight, elapsed, festivalGlow);
    this.drawKin(ctx, festivalGlow);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawSkyships(ctx, daylight, elapsed, eclipse, festivalGlow);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawMeteors(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间双星日食日冕奇观
    if (eclipse > 0.03) {
      this.drawEclipseCorona(ctx, w, h, eclipse, elapsed);
    }
    // 屏幕空间跨岛光灯节暖辉边光
    if (festivalGlow > 0.05 && this.world.festival) {
      this.drawFestivalAura(ctx, w, h, festivalGlow, elapsed);
    }

    ctx.restore();
  }

  drawAurora(ctx, w, h, strength, elapsed) {
    if (strength <= 0.02) return;
    const seasonPalettes = [
      ["rgba(94, 230, 168, ", "rgba(92, 225, 230, "],
      ["rgba(255, 190, 107, ", "rgba(255, 128, 160, "],
      ["rgba(145, 220, 255, ", "rgba(182, 140, 255, "],
      ["rgba(128, 150, 255, ", "rgba(92, 225, 230, "]
    ];
    const pal = seasonPalettes[this.world.season] || seasonPalettes[0];
    ctx.save();
    for (let b = 0; b < 3; b++) {
      const baseY = h * (0.14 + b * 0.14);
      const amp = 22 + b * 10;
      const bandH = 68 + b * 18;
      const grad = ctx.createLinearGradient(0, baseY - bandH * 0.6, 0, baseY + bandH);
      grad.addColorStop(0, `${pal[b % 2]}0)`);
      grad.addColorStop(0.45, `${pal[b % 2]}${(0.12 * strength).toFixed(3)})`);
      grad.addColorStop(1, `${pal[(b + 1) % 2]}0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + bandH);
      for (let x = 0; x <= w; x += 28) {
        const y = baseY + Math.sin(x * 0.0055 + elapsed * (0.4 + b * 0.12) + b * 1.9) * amp
          + Math.cos(x * 0.011 - elapsed * 0.25 + b) * (amp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY + bandH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawStars(ctx, daylight, elapsed, eclipse = 0) {
    const nightFactor = Math.max(0.14, 1 - daylight + eclipse * 0.8);
    for (const s of this.world.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(218, 240, 255, ${Math.min(0.95, twinkle * nightFactor * 0.68).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawClouds(ctx, daylight) {
    const alphaScale = 0.5 + daylight * 0.62;
    for (const c of this.world.clouds) {
      const grad = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.rx);
      grad.addColorStop(0, `rgba(185, 225, 255, ${(c.alpha * alphaScale).toFixed(3)})`);
      grad.addColorStop(1, "rgba(185, 225, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWhales(ctx, elapsed) {
    for (const w of this.world.whales) {
      const heading = Math.atan2(w.vy || Math.sin(w.angle), w.vx || Math.cos(w.angle));
      const ripple = 1 + 0.08 * Math.sin(elapsed * 2.2 + w.phase);

      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(heading);

      // 荧光涟漪光环
      ctx.strokeStyle = "rgba(155, 195, 255, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 88 * ripple, 34 * ripple, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 深海灵光辉光
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 84);
      g.addColorStop(0, "rgba(176, 152, 255, 0.62)");
      g.addColorStop(0.55, "rgba(92, 225, 230, 0.24)");
      g.addColorStop(1, "rgba(100, 200, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, 84, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // 鲸灵躯干与尾鳍
      const tailWag = Math.sin(elapsed * 2.4 + w.phase) * 5;
      ctx.fillStyle = "rgba(225, 240, 255, 0.9)";
      ctx.beginPath();
      ctx.ellipse(4, 0, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-34, -10 + tailWag);
      ctx.lineTo(-28, tailWag * 0.4);
      ctx.lineTo(-34, 10 + tailWag);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  drawFlora(ctx, daylight, elapsed, eclipse = 0) {
    const glowBoost = Math.min(1.25, 0.65 + (1 - daylight) * 0.35 + eclipse * 0.4);
    for (const f of this.world.flora) {
      const r = 2 + (f.energy / 100) * 4.2 + eclipse * 0.9;
      const p = 0.84 + 0.16 * Math.sin(elapsed * 2 + f.phase);
      if (eclipse > 0.25) {
        ctx.fillStyle = `hsla(${f.hue}, 95%, 78%, ${(0.18 * eclipse).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 2.1 * p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${f.hue}, 82%, 70%, ${Math.min(1, 0.75 * glowBoost).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStarCrystals(ctx, elapsed) {
    for (const sc of this.world.starCrystals || []) {
      const twinkle = 0.82 + 0.18 * Math.sin(elapsed * 5 + sc.phase);
      const scale = (0.65 + (sc.energy / sc.maxEnergy) * 0.55) * twinkle;
      ctx.save();
      ctx.translate(sc.x, sc.y);

      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 20 * scale);
      halo.addColorStop(0, `hsla(${sc.hue}, 96%, 80%, 0.65)`);
      halo.addColorStop(1, `hsla(${sc.hue}, 96%, 72%, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 20 * scale, 0, Math.PI * 2);
      ctx.fill();

      // 四芒星陨晶簇
      ctx.fillStyle = `hsla(${sc.hue}, 95%, 86%, 0.95)`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + elapsed * 0.4;
        const rad = i % 2 === 0 ? 7.5 * scale : 2.6 * scale;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawObelisks(ctx, daylight, elapsed, eclipse = 0) {
    for (const ob of this.world.obelisks || []) {
      const glow = ob.awake ? 1 : ob.glow;
      const rgb = ob.blessing.rgb;
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * (ob.awake ? 2.8 : 1.5) + ob.runePhase);

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 觉醒天柱光束
      if (ob.awake || glow > 0.25) {
        const beamH = ob.awake ? 118 : 34 + glow * 45;
        const beamAlpha = ob.awake ? 0.28 * pulse : glow * 0.16;
        const beamGrad = ctx.createLinearGradient(0, -beamH, 0, 6);
        beamGrad.addColorStop(0, `rgba(${rgb}, 0)`);
        beamGrad.addColorStop(0.7, `rgba(${rgb}, ${(beamAlpha * 0.8).toFixed(3)})`);
        beamGrad.addColorStop(1, `rgba(${rgb}, ${beamAlpha.toFixed(3)})`);
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-18 - (ob.awake ? 6 : 0), -beamH);
        ctx.lineTo(18 + (ob.awake ? 6 : 0), -beamH);
        ctx.lineTo(10, 0);
        ctx.closePath();
        ctx.fill();
      }

      // 基座星轨法阵
      const auraR = ob.awake ? 34 : 22 + glow * 10;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR * (1 + eclipse * 0.2));
      aura.addColorStop(0, `rgba(${rgb}, ${(0.18 + glow * 0.36).toFixed(3)})`);
      aura.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.scale(1, 0.52);
      ctx.rotate(elapsed * (ob.awake ? 0.55 : 0.18) + ob.runePhase);
      ctx.strokeStyle = `rgba(${rgb}, ${(0.28 + glow * 0.55).toFixed(3)})`;
      ctx.lineWidth = ob.awake ? 1.8 : 1.1;
      ctx.setLineDash(ob.awake ? [6, 5] : [3, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, ob.awake ? 24 : 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 投影阴影
      ctx.fillStyle = "rgba(4, 9, 20, 0.48)";
      ctx.beginPath();
      ctx.ellipse(2, 4, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 方尖碑石柱（左明右暗双面立体感）
      const h = 28;
      ctx.fillStyle = ob.awake ? "#253658" : "#1f2a42";
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(-7, 2);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ob.awake ? "#36507d" : "#2c3c5c";
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(7, 2);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();

      // 符文刻线（随共鸣度自下而上点亮）
      const runeHeight = Math.max(4, (h - 6) * glow);
      ctx.strokeStyle = ob.awake
        ? `rgba(255, 255, 255, ${(0.82 * pulse).toFixed(2)})`
        : `rgba(${rgb}, ${(0.22 + glow * 0.72).toFixed(3)})`;
      ctx.lineWidth = ob.awake ? 1.9 : 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.lineTo(0, 1 - runeHeight);
      ctx.stroke();

      // 顶部悬浮星钻
      const bob = Math.sin(elapsed * 3.1 + ob.runePhase) * (ob.awake ? 3 : 1.2);
      const capY = -h - 8 + bob;
      ctx.fillStyle = ob.awake ? ob.blessing.color : `rgba(${rgb}, ${(0.35 + glow * 0.6).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(0, capY - 5.5);
      ctx.lineTo(4, capY);
      ctx.lineTo(0, capY + 5.5);
      ctx.lineTo(-4, capY);
      ctx.closePath();
      ctx.fill();

      // 碑名标注
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awake ? ob.blessing.color : "rgba(192, 214, 242, 0.78)";
      ctx.textAlign = "center";
      ctx.fillText(ob.awake ? `✦ ${ob.name}` : ob.name, 0, 19);

      ctx.restore();
    }
  }

  drawTradeRoutes(ctx, daylight, elapsed, eclipse = 0, festivalGlow = 0) {
    const glowBoost = 0.72 + (1 - daylight) * 0.3 + eclipse * 0.35 + festivalGlow * 0.4;
    // 常规跨岛商路
    for (const route of this.world.tradeRoutes || []) {
      const a = this.world.settlements.find((s) => s.id === route.fromId);
      const b = this.world.settlements.find((s) => s.id === route.toId);
      if (!a || !b) continue;
      const ctrl = this.world.getRouteControlPoint(a.x, a.y, b.x, b.y, route.curveRatio);
      const affinity = route.affinity || 0;
      const isAllied = affinity >= 70;
      const isTrade = affinity >= 40;

      // 柔和航道辉光底线
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, `rgba(${a.emblemRgb || "255, 207, 124"}, ${(0.18 * glowBoost).toFixed(3)})`);
      grad.addColorStop(0.5, isAllied
        ? `rgba(255, 232, 152, ${(0.36 * glowBoost).toFixed(3)})`
        : `rgba(255, 224, 152, ${(0.24 * glowBoost).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${b.emblemRgb || "92, 225, 230"}, ${(0.18 * glowBoost).toFixed(3)})`);

      ctx.save();
      ctx.strokeStyle = grad;
      ctx.lineWidth = isAllied ? 5.2 : 3.6;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();

      // 星盟双股金丝编织光轨
      if (isAllied || festivalGlow > 0.1) {
        const festRgb = this.world.festival ? this.world.festival.rgb : "255, 226, 148";
        ctx.strokeStyle = isAllied
          ? `rgba(255, 234, 156, ${Math.min(0.82, 0.42 * glowBoost).toFixed(3)})`
          : `rgba(${festRgb}, ${(0.28 * festivalGlow).toFixed(3)})`;
        ctx.lineWidth = isAllied ? 1.55 : 1.15;
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = elapsed * 18;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 虚线航标轨
      ctx.strokeStyle = `rgba(255, 230, 168, ${Math.min(0.72, 0.36 * glowBoost).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -elapsed * 14;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // 航道双向流动星尘信标
      for (let i = 0; i < 3; i++) {
        const t = (elapsed * 0.08 + i / 3) % 1;
        const pt = this.world.sampleQuadratic(a, ctrl, b, t);
        const ptRev = this.world.sampleQuadratic(a, ctrl, b, 1 - t);
        ctx.fillStyle = `rgba(255, 232, 160, ${(0.58 * Math.min(1, glowBoost)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isAllied ? 1.9 : 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(148, 234, 255, ${(0.42 * Math.min(1, glowBoost)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ptRev.x, ptRev.y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 中点邦交契约徽点（通商 / 星盟 / 共辉）
      if (isTrade || festivalGlow > 0.1) {
        const mid = this.world.sampleQuadratic(a, ctrl, b, 0.5);
        const bond = this.world.getBondLevel ? this.world.getBondLevel(affinity) : { color: "#5ce1e6", rgb: "92, 225, 230" };
        const pulse = 0.85 + 0.15 * Math.sin(elapsed * 3.2 + route.id);
        ctx.save();
        ctx.translate(mid.x, mid.y);
        const rad = (isAllied ? 4.8 : 3.4) * pulse;
        ctx.fillStyle = `rgba(${bond.rgb}, 0.25)`;
        ctx.beginPath();
        ctx.arc(0, 0, rad * 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bond.color;
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-rad * 0.65, -rad * 0.65, rad * 1.3, rad * 1.3);
        ctx.restore();
      }
      ctx.restore();
    }

    // 拓荒星帆虚线航道
    for (const sh of this.world.skyships || []) {
      if (sh.kind !== "colonizer") continue;
      const origin = this.world.settlements.find((s) => s.id === sh.fromId);
      if (!origin) continue;
      const ctrl = this.world.getRouteControlPoint(origin.x, origin.y, sh.targetX, sh.targetY, sh.curveRatio);
      ctx.save();
      ctx.strokeStyle = "rgba(94, 230, 168, 0.45)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = -elapsed * 18;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, sh.targetX, sh.targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      // 目的浮屿拓荒信标环
      const pulse = 0.8 + 0.2 * Math.sin(elapsed * 4 + sh.phase);
      ctx.strokeStyle = `rgba(94, 230, 168, ${(0.65 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sh.targetX, sh.targetY, 11 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawBridgeLanterns(ctx, elapsed) {
    for (const bl of this.world.bridgeLanterns || []) {
      const route = (this.world.tradeRoutes || []).find((r) => r.id === bl.routeId);
      if (!route) continue;
      const a = this.world.settlements.find((s) => s.id === route.fromId);
      const b = this.world.settlements.find((s) => s.id === route.toId);
      if (!a || !b) continue;
      const ctrl = this.world.getRouteControlPoint(a.x, a.y, b.x, b.y, route.curveRatio);
      const pt = this.world.sampleQuadratic(a, ctrl, b, bl.t);
      const len = Math.max(1, Math.hypot(pt.dx, pt.dy));
      const nx = -pt.dy / len;
      const ny = pt.dx / len;
      const sway = Math.sin(elapsed * 2.6 + bl.swayPhase) * bl.swayAmp;
      const lx = pt.x + nx * sway;
      const ly = pt.y + ny * sway - Math.sin(bl.t * Math.PI) * 14;
      const edgeFade = Math.min(1, bl.t * 6, (1 - bl.t) * 6);

      ctx.save();
      ctx.globalAlpha = Math.max(0.15, edgeFade);
      const halo = ctx.createRadialGradient(lx, ly, 0.8, lx, ly, bl.size * 4.2);
      halo.addColorStop(0, bl.color || "#ffd47a");
      halo.addColorStop(1, "rgba(255, 200, 110, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, bl.size * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.ellipse(lx, ly, bl.size * 0.72, bl.size * 1.02, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawSettlements(ctx, daylight, elapsed, festivalGlow = 0) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const rgb = st.emblemRgb || "255, 206, 118";
      const emblemColor = st.emblemColor || "#ffd37a";
      const cultColor = st.cultureColor || emblemColor;
      const cultRgb = st.cultureRgb || rgb;

      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * (1.9 + festivalGlow * 0.55));
      aura.addColorStop(0, `rgba(${festivalGlow > 0.15 ? cultRgb : rgb}, ${(0.36 + festivalGlow * 0.22).toFixed(3)})`);
      aura.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * (1.9 + festivalGlow * 0.55) * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 祭典双环庆典光波
      if (festivalGlow > 0.1) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 224, 152, ${(0.36 * festivalGlow).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        const festR = r + 8 + ((elapsed * 14 + st.pulse * 4) % 18);
        ctx.beginPath();
        ctx.arc(st.x, st.y, festR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 文化派系几何图腾（观星派星盘 / 耕光派莲环 / 航行派罗盘 / 铸晶派六棱阵）
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.strokeStyle = `rgba(${cultRgb}, 0.52)`;
      ctx.fillStyle = `rgba(${cultRgb}, 0.34)`;
      ctx.lineWidth = 1.1;
      if (st.culture === "stargazer") {
        ctx.rotate(elapsed * 0.22);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(r + 2, 0);
          ctx.lineTo(r + 8, 0);
          ctx.stroke();
        }
      } else if (st.culture === "cultivator") {
        ctx.rotate(-elapsed * 0.16);
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * (r + 3.5), Math.sin(a) * (r + 3.5), 3.4, 1.8, a, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (st.culture === "navigator") {
        ctx.rotate(elapsed * 0.12);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(r + 9, 0);
          ctx.lineTo(r + 3, -2.5);
          ctx.lineTo(r + 3, 2.5);
          ctx.closePath();
          ctx.fill();
        }
      } else if (st.culture === "artisan") {
        ctx.rotate(elapsed * 0.18);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6;
          const px = Math.cos(a) * (r + 6);
          const py = Math.sin(a) * (r + 6);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = `rgba(${rgb}, 0.68)`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // 2 阶以上商港外环航标虚环与港市特产微晶
      if (st.tier >= 2) {
        ctx.save();
        ctx.strokeStyle = `rgba(${rgb}, 0.32)`;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.arc(st.x, st.y, r + 5.5, elapsed * 0.25, elapsed * 0.25 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // 港市特产展示徽晶
        if (st.specialtyName) {
          const craftX = st.x + r + 10;
          const craftY = st.y + Math.sin(elapsed * 2.2 + st.pulse) * 2.6;
          ctx.save();
          ctx.translate(craftX, craftY);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = st.specialtyColor || cultColor;
          ctx.fillRect(-3.1, -3.1, 6.2, 6.2);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
          ctx.lineWidth = 0.8;
          ctx.strokeRect(-3.1, -3.1, 6.2, 6.2);
          ctx.restore();
        }
      }

      // 阶数光塔卫星点
      for (let i = 0; i < st.tier; i++) {
        const ang = (i * Math.PI * 2) / st.tier + elapsed * 0.35;
        ctx.fillStyle = "rgba(255, 240, 200, 0.9)";
        ctx.beginPath();
        ctx.arc(st.x + Math.cos(ang) * (r * 0.65), st.y + Math.sin(ang) * (r * 0.65), 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = emblemColor;
      ctx.beginPath();
      ctx.arc(st.x, st.y, 3.6 + st.tier * 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.94)";
      ctx.textAlign = "center";
      const glyph = st.cultureGlyph ? `${st.cultureGlyph} ` : "";
      ctx.fillText(`${glyph}${st.name}`, st.x, st.y - r - 9);

      if (this.world.selectedEntity === st || this.camera.zoom >= 1.05 || festivalGlow > 0.12) {
        ctx.font = "9.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.fillStyle = cultColor;
        const sub = st.specialtyName ? `${st.cultureLabel} · ${st.specialtyName}` : (st.cultureLabel || "");
        if (sub) ctx.fillText(sub, st.x, st.y + r + 15);
      }
    }
  }

  drawKin(ctx, festivalGlow = 0) {
    for (const k of this.world.kin) {
      const home = this.world.settlements.find((s) => s.id === k.homeId);
      if ((k.state === "灯会欢聚" || k.state === "遗迹朝圣" || k.state === "碑前祝祷") && home && home.cultureRgb) {
        ctx.strokeStyle = `rgba(${home.cultureRgb}, ${(0.45 + festivalGlow * 0.35).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(k.x, k.y, 4.3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = k.carrying > 0
        ? "#5ce1e6"
        : (k.state === "灯会欢聚" ? "#ffe49c" : (k.state === "遗迹朝圣" ? "#d5b8ff" : "#ffbe6b"));
      ctx.beginPath();
      ctx.arc(k.x, k.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWisps(ctx, elapsed) {
    for (const w of this.world.wisps) {
      if (w.trail && w.trail.length > 1) {
        ctx.strokeStyle = `hsla(${w.hue}, 90%, 76%, 0.28)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(w.trail[0].x, w.trail[0].y);
        for (let i = 1; i < w.trail.length; i++) {
          ctx.lineTo(w.trail[i].x, w.trail[i].y);
        }
        ctx.stroke();
      }
      const r = 4 * (0.84 + 0.16 * Math.sin(elapsed * 4 + w.phase));
      ctx.fillStyle = `hsla(${w.hue}, 92%, 82%, 0.85)`;
      ctx.beginPath();
      ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawShardwings(ctx, elapsed) {
    for (const s of this.world.shardwings) {
      const ang = Math.atan2(s.vy, s.vx);
      const flap = Math.sin(elapsed * 12 + s.phase) * 1.5;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(ang);
      ctx.fillStyle = "#ff6e9c";
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-5, -5 + flap);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 5 - flap);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns) {
      const fade = Math.max(0, Math.min(1, l.life / 3));
      const sway = Math.sin(elapsed * 2 + l.phase) * 0.4;
      const halo = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 13);
      halo.addColorStop(0, l.color || "#ffcf7c");
      halo.addColorStop(1, "rgba(255, 190, 107, 0)");
      ctx.globalAlpha = fade * 0.46;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = l.color || "#ffcf7c";
      ctx.globalAlpha = fade * 0.94;
      ctx.beginPath();
      ctx.ellipse(l.x + sway, l.y, 2.3, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawRain(ctx) {
    for (const z of this.world.rainZones) {
      const fade = Math.min(1, z.life / 2);
      const grad = ctx.createRadialGradient(z.x, z.y, 8, z.x, z.y, z.radius);
      grad.addColorStop(0, `rgba(110, 195, 255, ${(0.18 * fade).toFixed(3)})`);
      grad.addColorStop(1, "rgba(110, 195, 255, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(155, 215, 255, 0.55)";
    ctx.lineWidth = 1.1;
    for (const d of this.world.raindrops) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 1.5, d.y + 6);
      ctx.stroke();
    }
  }

  drawPulses(ctx) {
    for (const p of this.world.pulses) {
      const rgb = p.color || "92, 225, 230";
      ctx.strokeStyle = `rgba(${rgb}, ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawMeteors(ctx) {
    for (const m of this.world.meteors || []) {
      if (m.trail && m.trail.length > 1) {
        const tail = m.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, m.x, m.y);
        grad.addColorStop(0, `hsla(${m.hue}, 95%, 80%, 0)`);
        grad.addColorStop(1, `hsla(${m.hue}, 98%, 88%, 0.92)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.isAmbient ? 1.8 : 3.2;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let i = 1; i < m.trail.length; i++) ctx.lineTo(m.trail[i].x, m.trail[i].y);
        ctx.stroke();
      }
      ctx.fillStyle = `hsla(${m.hue}, 100%, 94%, 0.98)`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.isAmbient ? 2.1 : 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const imp of this.world.meteorImpacts || []) {
      ctx.strokeStyle = `hsla(${imp.hue}, 95%, 78%, ${(imp.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(imp.x, imp.y, imp.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `hsla(${imp.hue}, 95%, 90%, ${(imp.alpha * 0.45).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(imp.x, imp.y, imp.radius * 0.58, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawEclipseCorona(ctx, w, h, eclipse, elapsed) {
    const cx = w * 0.5;
    const cy = h * 0.19;
    const r = Math.min(w, h) * 0.055;

    ctx.save();
    // 日冕金青光晕
    const corona = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 4.2);
    corona.addColorStop(0, `rgba(255, 224, 158, ${(0.72 * eclipse).toFixed(3)})`);
    corona.addColorStop(0.28, `rgba(92, 225, 230, ${(0.34 * eclipse).toFixed(3)})`);
    corona.addColorStop(0.65, `rgba(145, 110, 255, ${(0.14 * eclipse).toFixed(3)})`);
    corona.addColorStop(1, "rgba(10, 12, 32, 0)");
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 4.2, 0, Math.PI * 2);
    ctx.fill();

    // 放射日冕丝
    ctx.strokeStyle = `rgba(255, 230, 180, ${(0.22 * eclipse).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 + elapsed * 0.08;
      const len = r * (2.2 + 0.45 * Math.sin(elapsed * 2 + i * 1.7));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }

    // 琥珀阳金边环
    ctx.strokeStyle = `rgba(255, 222, 138, ${(0.95 * eclipse).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // 青冥月遮蔽暗盘
    ctx.fillStyle = `rgba(8, 11, 26, ${(0.92 * eclipse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
    ctx.fill();

    // 钻石环闪光
    const glintA = -Math.PI * 0.25 + Math.sin(elapsed * 0.7) * 0.1;
    const gx = cx + Math.cos(glintA) * r;
    const gy = cy + Math.sin(glintA) * r;
    const glint = ctx.createRadialGradient(gx, gy, 1, gx, gy, r * 0.75);
    glint.addColorStop(0, `rgba(255, 255, 240, ${(0.95 * eclipse).toFixed(3)})`);
    glint.addColorStop(1, "rgba(255, 210, 140, 0)");
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 0.75, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawFestivalAura(ctx, w, h, festivalGlow, elapsed) {
    const fest = this.world.festival;
    const rgb = fest && fest.rgb ? fest.rgb : "255, 200, 120";
    const pulse = 0.88 + 0.12 * Math.sin(elapsed * 1.4);
    ctx.save();
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    grad.addColorStop(0, "rgba(255, 224, 152, 0)");
    grad.addColorStop(1, `rgba(${rgb}, ${(0.18 * festivalGlow * pulse).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  drawSkyships(ctx, daylight, elapsed, eclipse = 0, festivalGlow = 0) {
    const nightGlow = Math.min(1, 0.55 + (1 - daylight) * 0.45 + eclipse * 0.45 + festivalGlow * 0.35);
    const festPalette = this.world.festival ? this.world.festival.palette : null;
    for (const sh of this.world.skyships || []) {
      const isFlag = sh.kind === "flagship";
      const isCol = sh.kind === "colonizer";
      const boosted = sh.boostTimer > 0;
      const isFestive = Boolean(sh.festiveCargo || festivalGlow > 0.1);
      const rgb = sh.rgb || "255, 207, 124";
      const sailColor = isCol ? "#5ee6a8" : (sh.starBonus ? "#ffe58c" : (sh.color || "#ffcf7c"));

      // 金色/星尘尾迹航道
      if (sh.trail && sh.trail.length > 2) {
        const tail = sh.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, sh.x, sh.y);
        grad.addColorStop(0, `rgba(${boosted ? "255, 232, 148" : rgb}, 0)`);
        grad.addColorStop(1, `rgba(${boosted ? "255, 238, 168" : "255, 218, 138"}, ${(boosted ? 0.85 : 0.48 * nightGlow).toFixed(3)})`);
        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = isFlag ? 3.0 : (boosted ? 2.8 : 1.9);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sh.trail[0].x, sh.trail[0].y);
        for (let i = 1; i < sh.trail.length; i++) ctx.lineTo(sh.trail[i].x, sh.trail[i].y);
        ctx.stroke();

        // 祭典礼航：航迹点缀彩灯珠
        if (isFestive && festPalette) {
          for (let i = 2; i < sh.trail.length; i += 4) {
            ctx.fillStyle = festPalette[i % festPalette.length];
            ctx.globalAlpha = 0.72 * (i / sh.trail.length);
            ctx.beginPath();
            ctx.arc(sh.trail[i].x, sh.trail[i].y, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      const bob = Math.sin(elapsed * 3.1 + sh.phase) * 2.1;
      const scale = isFlag ? 1.24 : (isCol ? 1.08 : 1.0);

      ctx.save();
      // 地面悬浮柔影
      ctx.fillStyle = "rgba(3, 8, 18, 0.34)";
      ctx.beginPath();
      ctx.ellipse(sh.x + 2, sh.y + 15, 11 * scale, 4.2 * scale, sh.angle, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(sh.x, sh.y + bob);

      // 外围柔光灯晕
      const haloR = (isFlag ? 26 : 21) + (boosted ? 6 : 0) + (isFestive ? 4 : 0);
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, haloR);
      halo.addColorStop(0, sh.starBonus || isFestive ? "rgba(255, 236, 150, 0.56)" : `rgba(${rgb}, ${(0.34 * nightGlow).toFixed(3)})`);
      halo.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.rotate(sh.angle);
      ctx.scale(scale, scale);

      // 旗舰双侧辅助翼帆
      if (isFlag) {
        ctx.fillStyle = `rgba(255, 240, 198, ${(0.72 * nightGlow).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(-2, -3);
        ctx.lineTo(-9, -11);
        ctx.lineTo(-4, -1);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-2, 3);
        ctx.lineTo(-9, 11);
        ctx.lineTo(-4, 1);
        ctx.closePath();
        ctx.fill();
      }

      // 木晶龙骨船体
      ctx.fillStyle = "#2b3b5c";
      ctx.strokeStyle = sailColor;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(4, -4.4, -7, -3.2);
      ctx.lineTo(-10, 0);
      ctx.lineTo(-7, 3.2);
      ctx.quadraticCurveTo(4, 4.4, 10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 弧形发光主光帆
      ctx.fillStyle = sailColor;
      ctx.globalAlpha = Math.min(1, 0.8 + eclipse * 0.2);
      ctx.beginPath();
      ctx.moveTo(4, -1);
      ctx.quadraticCurveTo(1, -9.5, -5.5, -6.5);
      ctx.quadraticCurveTo(-2.5, -2.5, -3.5, 0);
      ctx.quadraticCurveTo(-2.5, 2.5, -5.5, 6.5);
      ctx.quadraticCurveTo(1, 9.5, 4, 1);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      // 船首航灯与货舱星晶
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(10.5, 0, boosted ? 2.4 : 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = sh.starBonus ? "#fff6b8" : (isCol ? "#92ffd0" : "#5ce1e6");
      ctx.beginPath();
      ctx.arc(-1.2, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // 船尾庆典灯穗
      if (isFestive) {
        const dotColor = festPalette ? festPalette[Math.floor(elapsed * 2 + sh.phase) % festPalette.length] : "#ffe28a";
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(-12, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 船名标签（微距缩放或被选中/顺风/祭典时更加清晰）
      const selected = this.world.selectedEntity === sh;
      if (selected || this.camera.zoom >= 1.05 || boosted || isCol || isFestive) {
        ctx.font = "10px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.fillStyle = selected ? "#fff2c2" : "rgba(235, 245, 255, 0.82)";
        ctx.textAlign = "center";
        ctx.fillText(isCol ? `✦ ${sh.name}` : (isFestive ? `🏮 ${sh.name}` : sh.name), 0, -14 * scale);
      }
      ctx.restore();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR =
      e.type === "whale" ? 56 :
      e.type === "obelisk" ? 34 :
      e.type === "settlement" ? 28 :
      e.type === "skyship" ? 24 : 18;
    ctx.strokeStyle =
      e.type === "obelisk" && e.blessing ? e.blessing.color :
      e.type === "settlement" && e.emblemColor ? e.emblemColor :
      e.type === "skyship" ? (e.color || "#ffcf7c") :
      e.type === "starCrystal" ? "#ffcf7c" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;