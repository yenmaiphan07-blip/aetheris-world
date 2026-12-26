// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 5 纪元 · 星轨灵裔 · 万象合流）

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
    const fest = this.world.festivalFactor || 0;
    const auroraStrength = Math.max(this.world.getAuroraStrength(), fest * 0.45);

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

    // 昼夜、双星日食与光灯节天光遮罩
    const nightAlpha = Math.min(0.68, (1 - daylight) * 0.48 + eclipse * 0.36 + fest * 0.16);
    ctx.fillStyle = eclipse > 0.1
      ? `rgba(10, 8, 30, ${nightAlpha.toFixed(3)})`
      : fest > 0.12
      ? `rgba(18, 12, 34, ${nightAlpha.toFixed(3)})`
      : `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 极光缎带、星空、双星天象仪与深海巨兽
    this.drawAurora(ctx, w, h, auroraStrength, elapsed);
    this.drawStars(ctx, daylight, elapsed, eclipse);
    this.drawCelestialOrrery(ctx, w, h, daylight, elapsed, eclipse);
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed, eclipse);
    this.drawStarCrystals(ctx, elapsed);
    this.drawTradeRoutes(ctx, daylight, elapsed, eclipse, fest);
    this.drawConstellationLines(ctx, daylight, elapsed, eclipse);
    this.drawFestivalLanterns(ctx, elapsed);
    this.drawObelisks(ctx, daylight, elapsed, eclipse);
    this.drawSettlements(ctx, daylight, elapsed, fest);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawSkyships(ctx, daylight, elapsed, eclipse, fest);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawBioSparks(ctx);
    this.drawMeteors(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间双星日食日冕奇观
    if (eclipse > 0.03) {
      this.drawEclipseCorona(ctx, w, h, eclipse, elapsed);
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

  drawCelestialOrrery(ctx, w, h, daylight, elapsed, eclipse = 0) {
    const vis = this.world.getStarChartVisibility ? this.world.getStarChartVisibility() : 0;
    if (vis <= 0.02) return;

    const cx = w * 0.5;
    const cy = h * 0.5;
    const baseR = Math.min(w, h) * 0.43;
    const orbitRx = Math.min(w * 0.43, baseR * 1.18);
    const orbitRy = baseR * 0.88;
    const starFade = Math.max(0, 1 - eclipse * 1.15);

    ctx.save();
    // 外层浑天仪主圆环与刻度
    ctx.strokeStyle = `rgba(176, 218, 255, ${(0.15 * vis).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36 + elapsed * 0.008;
      const major = i % 3 === 0;
      const inner = baseR - (major ? 9 : 4);
      const outer = baseR + (major ? 4 : 1);
      ctx.strokeStyle = major
        ? `rgba(255, 224, 152, ${(0.24 * vis).toFixed(3)})`
        : `rgba(155, 212, 255, ${(0.12 * vis).toFixed(3)})`;
      ctx.lineWidth = major ? 1.15 : 0.7;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.stroke();
    }

    // 缓慢旋转的内层虚线赤道环
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(elapsed * 0.014);
    ctx.strokeStyle = `rgba(128, 225, 236, ${(0.12 * vis).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.setLineDash([4, 9]);
    ctx.beginPath();
    ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 交叉经纬弧（微缩浑天仪立体层次）
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = `rgba(150, 200, 255, ${(0.08 * vis).toFixed(3)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, orbitRx, orbitRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(0.36);
    ctx.beginPath();
    ctx.ellipse(0, 0, baseR * 1.06, baseR * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-0.72);
    ctx.beginPath();
    ctx.ellipse(0, 0, baseR * 1.06, baseR * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 双星「琥珀阳 Solis」与「青冥月 Vela」轨道运行坐标
    if (starFade > 0.05) {
      const theta = (this.world.timeOfDay - 0.25) * Math.PI * 2;
      const sx = cx + Math.cos(theta) * orbitRx;
      const sy = cy - Math.sin(theta) * orbitRy;
      const vx = cx + Math.cos(theta + Math.PI) * orbitRx;
      const vy = cy - Math.sin(theta + Math.PI) * orbitRy;

      // 双星对衡连线（微弱天轴）
      ctx.strokeStyle = `rgba(255, 232, 186, ${(0.07 * vis * starFade).toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.setLineDash([3, 8]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(vx, vy);
      ctx.stroke();
      ctx.setLineDash([]);

      // 琥珀阳 Solis
      const sAlpha = Math.min(1, (0.52 + daylight * 0.45) * vis * starFade);
      const sGlow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 28);
      sGlow.addColorStop(0, `rgba(255, 232, 168, ${(0.82 * sAlpha).toFixed(3)})`);
      sGlow.addColorStop(0.42, `rgba(255, 190, 102, ${(0.34 * sAlpha).toFixed(3)})`);
      sGlow.addColorStop(1, "rgba(255, 190, 102, 0)");
      ctx.fillStyle = sGlow;
      ctx.beginPath();
      ctx.arc(sx, sy, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 236, 180, ${(0.72 * sAlpha).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 4; i++) {
        const ra = (i * Math.PI) / 2 + elapsed * 0.25;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(ra) * 7, sy + Math.sin(ra) * 7);
        ctx.lineTo(sx + Math.cos(ra) * 12, sy + Math.sin(ra) * 12);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(255, 248, 214, ${(0.95 * sAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 5.2, 0, Math.PI * 2);
      ctx.fill();

      // 青冥月 Vela
      const vAlpha = Math.min(1, (0.55 + (1 - daylight) * 0.45) * vis * starFade);
      const vGlow = ctx.createRadialGradient(vx, vy, 2, vx, vy, 24);
      vGlow.addColorStop(0, `rgba(170, 244, 255, ${(0.72 * vAlpha).toFixed(3)})`);
      vGlow.addColorStop(0.48, `rgba(92, 225, 230, ${(0.28 * vAlpha).toFixed(3)})`);
      vGlow.addColorStop(1, "rgba(92, 225, 230, 0)");
      ctx.fillStyle = vGlow;
      ctx.beginPath();
      ctx.arc(vx, vy, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(218, 250, 255, ${(0.92 * vAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(vx, vy, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(14, 26, 52, ${(0.78 * vAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(vx + 2.1, vy - 1.1, 3.8, 0, Math.PI * 2);
      ctx.fill();

      if (vis > 0.34) {
        ctx.font = "9.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = `rgba(255, 232, 178, ${(0.74 * sAlpha).toFixed(3)})`;
        ctx.fillText("琥珀阳", sx, sy + 18);
        ctx.fillStyle = `rgba(174, 242, 255, ${(0.74 * vAlpha).toFixed(3)})`;
        ctx.fillText("青冥月", vx, vy + 18);
      }
    }

    ctx.restore();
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
    const glowBoost = Math.min(1.3, 0.68 + (1 - daylight) * 0.35 + eclipse * 0.42);
    for (const f of this.world.flora) {
      const g = f.genome;
      const sizeScale = g ? g.size : 1;
      const glowScale = g ? g.glowRadius : 1;
      const isMutant = Boolean(g && g.mutant);
      const gen = g ? g.generation : 1;
      const r = (1.9 + (f.energy / Math.max(1, f.maxEnergy)) * 3.8 + eclipse * 0.8) * sizeScale;
      const p = 0.85 + 0.15 * Math.sin(elapsed * 2.1 + f.phase);
      const haloR = r * (1.8 + 0.55 * glowScale + (isMutant ? 0.45 : 0)) * p;

      // 柔和荧光晕（变种与高世代光孢在昼夜均清晰可见）
      const haloAlpha = Math.min(0.42, (isMutant ? 0.25 : 0.11 + (1 - daylight) * 0.1 + eclipse * 0.22));
      ctx.fillStyle = `hsla(${f.hue}, 92%, 74%, ${haloAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // 变异或三代以上光孢的星光进化环
      if (isMutant || gen >= 3) {
        ctx.strokeStyle = `hsla(${f.hue}, 96%, 86%, ${(isMutant ? 0.56 : 0.32).toFixed(2)})`;
        ctx.lineWidth = isMutant ? 1.15 : 0.85;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 1.55 * p, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 孢核主体
      ctx.fillStyle = `hsla(${f.hue}, 86%, ${isMutant ? 76 : 70}%, ${Math.min(1, 0.78 * glowBoost).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();

      if (isMutant) {
        ctx.fillStyle = `hsla(${f.hue}, 100%, 94%, 0.88)`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, Math.max(1.1, r * 0.38), 0, Math.PI * 2);
        ctx.fill();
      }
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

      // 碑名与守护星宿标注
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awake ? ob.blessing.color : "rgba(192, 214, 242, 0.78)";
      ctx.textAlign = "center";
      ctx.fillText(ob.awake ? `${ob.starGlyph || "✦"} ${ob.name}` : ob.name, 0, 19);
      const vis = this.world.getStarChartVisibility ? this.world.getStarChartVisibility() : 0;
      if (ob.starName && (ob.awake || vis > 0.65 || this.camera.zoom >= 1.25)) {
        ctx.font = "9px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.fillStyle = ob.awake ? "rgba(255, 238, 184, 0.82)" : "rgba(166, 210, 245, 0.56)";
        ctx.fillText(ob.starName, 0, 31);
      }

      ctx.restore();
    }
  }

  drawTradeRoutes(ctx, daylight, elapsed, eclipse = 0, fest = 0) {
    const glowBoost = 0.72 + (1 - daylight) * 0.3 + eclipse * 0.35 + fest * 0.45;
    // 常规跨岛商路
    for (const route of this.world.tradeRoutes || []) {
      const a = this.world.settlements.find((s) => s.id === route.fromId);
      const b = this.world.settlements.find((s) => s.id === route.toId);
      if (!a || !b) continue;
      const ctrl = this.world.getRouteControlPoint(a.x, a.y, b.x, b.y, route.curveRatio);
      const rel = this.world.diplomacy ? this.world.diplomacy[route.key] : null;
      const tier = rel ? this.world.getDiplomacyTier(rel.affinity) : { tier: 0, rgb: "255, 224, 152", color: "#ffe098" };

      // 柔和航道辉光底线（随邦交升华与光灯节加宽增亮）
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, `rgba(${a.emblemRgb || "255, 207, 124"}, ${(0.18 * glowBoost).toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(${tier.rgb}, ${((0.22 + tier.tier * 0.05) * glowBoost).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${b.emblemRgb || "92, 225, 230"}, ${(0.18 * glowBoost).toFixed(3)})`);

      ctx.save();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3.6 + tier.tier * 0.9 + fest * 3.4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
      ctx.stroke();

      // 盟约/同辉邦交附加双股编织金线
      if (tier.tier >= 2 || fest > 0.2) {
        ctx.strokeStyle = `rgba(${tier.tier >= 3 || fest > 0.2 ? "255, 232, 156" : tier.rgb}, ${Math.min(0.65, 0.28 * glowBoost).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 7]);
        ctx.lineDashOffset = elapsed * 10;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y);
        ctx.stroke();
      }

      // 虚线航标轨
      ctx.strokeStyle = `rgba(255, 230, 168, ${Math.min(0.78, 0.36 * glowBoost).toFixed(3)})`;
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
        ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(148, 234, 255, ${(0.42 * Math.min(1, glowBoost)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ptRev.x, ptRev.y, 1.2, 0, Math.PI * 2);
        ctx.fill();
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

  drawFestivalLanterns(ctx, elapsed) {
    const list = this.world.festivalLanterns || [];
    if (list.length === 0) return;
    ctx.save();
    for (const fl of list) {
      const shimmer = 0.82 + 0.18 * Math.sin(elapsed * 6 + fl.swayPhase);
      const rHalo = fl.size * 4.8 * shimmer;
      const halo = ctx.createRadialGradient(fl.x, fl.y, 0.6, fl.x, fl.y, rHalo);
      halo.addColorStop(0, `rgba(255, 240, 190, 0.85)`);
      halo.addColorStop(0.45, `rgba(${fl.rgb}, 0.36)`);
      halo.addColorStop(1, `rgba(${fl.rgb}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, rHalo, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fl.color || "#ffe8a3";
      ctx.beginPath();
      ctx.ellipse(fl.x, fl.y, fl.size * 0.78, fl.size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawConstellationLines(ctx, daylight, elapsed, eclipse = 0) {
    const vis = this.world.getStarChartVisibility ? this.world.getStarChartVisibility() : 0;
    const links = this.world.constellationLinks || [];
    if (vis <= 0.02 || links.length === 0) return;

    const obMap = new Map();
    for (const ob of this.world.obelisks || []) obMap.set(ob.id, ob);

    ctx.save();
    for (const link of links) {
      const a = obMap.get(link.aId);
      const b = obMap.get(link.bId);
      if (!a || !b) continue;

      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const wave = link.resonanceWave || 0;

      if (link.active) {
        // 已贯通星座共鸣桥：双层柔光金弦
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, `rgba(${a.blessing.rgb}, ${(0.42 * vis + wave * 0.35).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(255, 236, 174, ${(0.58 * vis + wave * 0.35).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${b.blessing.rgb}, ${(0.42 * vis + wave * 0.35).toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 4.2 + wave * 3.0;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 248, 218, ${Math.min(0.95, 0.72 * vis + wave * 0.3).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // 双向巡行光珠
        for (let k = 0; k < 2; k++) {
          const t = (elapsed * 0.14 + k * 0.5) % 1;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          ctx.fillStyle = `rgba(255, 246, 206, ${Math.min(1, 0.85 * vis).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }

        // 中点菱形星符
        const pulse = 0.85 + 0.15 * Math.sin(elapsed * 3.2 + link.id);
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(elapsed * 0.5 + link.id);
        ctx.fillStyle = `rgba(255, 238, 178, ${Math.min(1, 0.85 * vis).toFixed(3)})`;
        const d = 4.2 * pulse;
        ctx.beginPath();
        ctx.moveTo(0, -d);
        ctx.lineTo(d, 0);
        ctx.lineTo(0, d);
        ctx.lineTo(-d, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (link.charge >= 0.22 || wave > 0.05) {
        // 共鸣导流中
        const cAlpha = Math.min(0.85, (0.2 + link.charge * 0.38) * vis + wave * 0.45);
        ctx.strokeStyle = `rgba(126, 224, 242, ${cAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.2 + wave * 1.8;
        ctx.setLineDash([5, 6]);
        ctx.lineDashOffset = -elapsed * 16 * link.flowDir;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);

        const t = link.flowDir === 1 ? (elapsed * 0.22) % 1 : 1 - ((elapsed * 0.22) % 1);
        ctx.fillStyle = `rgba(176, 242, 255, ${Math.min(1, cAlpha + 0.2).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1.9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 沉睡星轨虚线
        ctx.strokeStyle = `rgba(154, 206, 255, ${(0.18 * vis + wave * 0.35).toFixed(3)})`;
        ctx.lineWidth = 0.95 + wave * 1.4;
        ctx.setLineDash([3, 8]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 弦线星名标签（常显/夜间/贯通/放大时浮现）
      if (vis > 0.36 || link.active || this.camera.zoom >= 1.15) {
        const textAlpha = link.active ? Math.min(0.9, 0.72 * vis + 0.16) : 0.48 * vis;
        ctx.font = "9.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = link.active
          ? `rgba(255, 240, 186, ${textAlpha.toFixed(3)})`
          : `rgba(176, 214, 248, ${textAlpha.toFixed(3)})`;
        ctx.fillText(link.spanName, mx, my - 7);
      }
    }

    // 五星归位：「汐光穹冕」内五芒星阵
    if (this.world.constellationComplete && this.world.obelisks.length >= 3) {
      const glow = Math.max(0.15, this.world.constellationGlow || 0);
      const c = this.world.getConstellationCentroid();
      const sorted = [...this.world.obelisks].sort(
        (a, b) => Math.atan2(a.y - c.y, a.x - c.x) - Math.atan2(b.y - c.y, b.x - c.x)
      );
      const crownPulse = 0.8 + 0.2 * Math.sin(elapsed * 2.2);
      ctx.strokeStyle = `rgba(255, 228, 146, ${(0.28 * glow * vis * crownPulse).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (let i = 0; i < sorted.length; i++) {
        const p1 = sorted[i];
        const p2 = sorted[(i + 2) % sorted.length];
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();

      // 中心穹冕印记
      const r = 18 + Math.sin(elapsed * 2) * 2.5;
      ctx.strokeStyle = `rgba(255, 232, 162, ${(0.52 * glow * vis).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = `rgba(255, 240, 186, ${(0.88 * glow * vis).toFixed(3)})`;
      ctx.fillText("✦ 汐光穹冕", c.x, c.y - r - 6);
    }

    ctx.restore();
  }

  drawSettlements(ctx, daylight, elapsed, fest = 0) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const rgb = st.emblemRgb || "255, 206, 118";
      const emblemColor = st.emblemColor || "#ffd37a";
      const sect = st.sect || null;

      // 跨岛光灯节盛典灯冕光晕
      if (fest > 0.05) {
        const crownR = r * (2.6 + 0.25 * Math.sin(elapsed * 3.4 + st.pulse));
        const crown = ctx.createRadialGradient(st.x, st.y, r * 0.6, st.x, st.y, crownR);
        crown.addColorStop(0, `rgba(255, 232, 160, ${(0.34 * fest).toFixed(3)})`);
        crown.addColorStop(0.55, `rgba(${rgb}, ${(0.18 * fest).toFixed(3)})`);
        crown.addColorStop(1, "rgba(255, 190, 107, 0)");
        ctx.fillStyle = crown;
        ctx.beginPath();
        ctx.arc(st.x, st.y, crownR, 0, Math.PI * 2);
        ctx.fill();
      }

      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * 1.9);
      aura.addColorStop(0, `rgba(${rgb}, 0.36)`);
      aura.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(${rgb}, 0.68)`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // 文化学派专属几何纹环
      if (sect) {
        ctx.save();
        ctx.translate(st.x, st.y);
        if (sect.id === "stargazer") {
          ctx.rotate(elapsed * 0.22);
          ctx.fillStyle = sect.color;
          for (let i = 0; i < 4; i++) {
            const ang = (i * Math.PI) / 2;
            const px = Math.cos(ang) * (r + 8);
            const py = Math.sin(ang) * (r + 8);
            ctx.beginPath();
            ctx.moveTo(px, py - 2.6);
            ctx.lineTo(px + 2.2, py);
            ctx.lineTo(px, py + 2.6);
            ctx.lineTo(px - 2.2, py);
            ctx.closePath();
            ctx.fill();
          }
        } else if (sect.id === "lumicult") {
          ctx.strokeStyle = `rgba(${sect.rgb}, 0.58)`;
          ctx.lineWidth = 1.5;
          for (let i = 0; i < 3; i++) {
            const a0 = elapsed * 0.18 + (i * Math.PI * 2) / 3;
            ctx.beginPath();
            ctx.arc(0, 0, r + 7.5, a0, a0 + 0.9);
            ctx.stroke();
          }
        } else if (sect.id === "voyager") {
          ctx.rotate(-elapsed * 0.28);
          ctx.strokeStyle = `rgba(${sect.rgb}, 0.65)`;
          ctx.lineWidth = 1.3;
          for (let i = 0; i < 8; i++) {
            const ang = (i * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * (r + 5), Math.sin(ang) * (r + 5));
            ctx.lineTo(Math.cos(ang) * (r + 9.2), Math.sin(ang) * (r + 9.2));
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 2 阶以上商港外环航标虚环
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
      ctx.fillStyle = fest > 0.25 ? "#fff3c4" : "rgba(244, 249, 255, 0.94)";
      ctx.textAlign = "center";
      ctx.fillText(fest > 0.25 ? `🏮 ${st.name}` : st.name, st.x, st.y - r - 10);

      if (sect && st.craft) {
        ctx.font = "9.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.fillStyle = "rgba(202, 224, 248, 0.72)";
        ctx.fillText(`${sect.symbol} ${sect.name} · ${st.craft.name}`, st.x, st.y + r + 17);
      }
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : (k.state === "遗迹朝圣" ? "#d5b8ff" : "#ffbe6b");
      ctx.beginPath();
      ctx.arc(k.x, k.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWisps(ctx, elapsed) {
    for (const w of this.world.wisps) {
      const g = w.genome;
      const sizeScale = g ? g.size : 1;
      const glowScale = g ? g.glowRadius : 1;
      const isMutant = Boolean(g && g.mutant);
      const gen = g ? g.generation : 1;
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4 + w.phase);
      const r = 3.9 * sizeScale * pulse;

      if (w.trail && w.trail.length > 1) {
        ctx.strokeStyle = `hsla(${w.hue}, 92%, 78%, ${(isMutant ? 0.42 : 0.28).toFixed(2)})`;
        ctx.lineWidth = (isMutant ? 2.1 : 1.4) * Math.min(1.35, sizeScale);
        ctx.beginPath();
        ctx.moveTo(w.trail[0].x, w.trail[0].y);
        for (let i = 1; i < w.trail.length; i++) {
          ctx.lineTo(w.trail[i].x, w.trail[i].y);
        }
        ctx.stroke();
      }

      // 遗传发光外晕
      const haloR = r * (2.2 + 0.8 * glowScale);
      const halo = ctx.createRadialGradient(w.x, w.y, r * 0.25, w.x, w.y, haloR);
      halo.addColorStop(0, `hsla(${w.hue}, 95%, 84%, ${(isMutant ? 0.48 : 0.26).toFixed(2)})`);
      halo.addColorStop(1, `hsla(${w.hue}, 92%, 72%, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(w.x, w.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // 变异或三代以上汐灵的灵纹外环
      if (isMutant || gen >= 3) {
        ctx.strokeStyle = `hsla(${w.hue}, 98%, 88%, ${(isMutant ? 0.62 : 0.36).toFixed(2)})`;
        ctx.lineWidth = isMutant ? 1.2 : 0.85;
        ctx.beginPath();
        ctx.arc(w.x, w.y, r * 1.85, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = `hsla(${w.hue}, 94%, ${isMutant ? 86 : 82}%, 0.9)`;
      ctx.beginPath();
      ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
      ctx.fill();

      if ((this.camera.zoom >= 1.55 && (isMutant || gen >= 2)) || this.world.selectedEntity === w) {
        ctx.font = "9.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.fillStyle = `hsla(${w.hue}, 95%, 88%, 0.92)`;
        ctx.textAlign = "center";
        ctx.fillText(g ? `${g.subspecies} · G${gen}` : w.name, w.x, w.y - r * 2.2 - 3);
      }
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
      const halo = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 12);
      halo.addColorStop(0, `rgba(255, 224, 150, ${(0.55 * fade).toFixed(3)})`);
      halo.addColorStop(1, "rgba(255, 190, 107, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = l.color || "#ffcf7c";
      ctx.globalAlpha = fade * 0.92;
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

  drawBioSparks(ctx) {
    for (const sp of this.world.bioSparks || []) {
      const a = Math.max(0, Math.min(1, sp.life / sp.maxLife));
      ctx.fillStyle = `rgba(${sp.rgb}, ${(a * 0.92).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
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

  drawSkyships(ctx, daylight, elapsed, eclipse = 0, fest = 0) {
    const nightGlow = Math.min(1, 0.55 + (1 - daylight) * 0.45 + eclipse * 0.45 + fest * 0.35);
    for (const sh of this.world.skyships || []) {
      const isFlag = sh.kind === "flagship";
      const isCol = sh.kind === "colonizer";
      const boosted = sh.boostTimer > 0 || !!sh.onStarBridge;
      const festive = fest > 0.25 || sh.festivalGift;
      const rgb = sh.rgb || "255, 207, 124";
      const sailColor = isCol ? "#5ee6a8" : (sh.starBonus ? "#ffe58c" : (sh.color || "#ffcf7c"));

      // 金色/星尘尾迹航道
      if (sh.trail && sh.trail.length > 2) {
        const tail = sh.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, sh.x, sh.y);
        grad.addColorStop(0, `rgba(${boosted || festive ? "255, 228, 138" : rgb}, 0)`);
        grad.addColorStop(1, `rgba(${boosted || festive ? "255, 238, 168" : "255, 218, 138"}, ${(boosted ? 0.85 : festive ? 0.72 : 0.48 * nightGlow).toFixed(3)})`);
        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = isFlag ? 3.2 : (boosted || festive ? 2.8 : 1.9);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sh.trail[0].x, sh.trail[0].y);
        for (let i = 1; i < sh.trail.length; i++) ctx.lineTo(sh.trail[i].x, sh.trail[i].y);
        ctx.stroke();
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
      const haloR = (isFlag ? 26 : 21) + (boosted ? 6 : 0);
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, haloR);
      halo.addColorStop(0, sh.starBonus ? "rgba(255, 236, 150, 0.56)" : `rgba(${rgb}, ${(0.34 * nightGlow).toFixed(3)})`);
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

      ctx.restore();

      // 船名标签（微距缩放或被选中/顺风时更加清晰）
      const selected = this.world.selectedEntity === sh;
      if (selected || this.camera.zoom >= 1.05 || boosted || isCol) {
        ctx.font = "10px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.fillStyle = selected ? "#fff2c2" : "rgba(235, 245, 255, 0.82)";
        ctx.textAlign = "center";
        ctx.fillText(isCol ? `✦ ${sh.name}` : sh.name, 0, -14 * scale);
      }
      ctx.restore();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR =
      e.type === "whale" ? 56 :
      e.type === "obelisk" ? 34 :
      e.type === "settlement" ? 28 :
      e.type === "skyship" ? 24 :
      e.type === "flora" ? 15 : 18;
    ctx.strokeStyle =
      e.type === "obelisk" && e.blessing ? e.blessing.color :
      e.type === "settlement" && e.emblemColor ? e.emblemColor :
      e.type === "skyship" ? (e.color || "#ffcf7c") :
      (e.type === "flora" || e.type === "wisp") && typeof e.hue === "number" ? `hsl(${Math.round(e.hue)}, 94%, 76%)` :
      e.type === "starCrystal" ? "#ffcf7c" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (e.type === "flora" && e.genome) {
      ctx.font = "10px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = `hsla(${Math.round(e.hue)}, 96%, 88%, 0.95)`;
      ctx.textAlign = "center";
      ctx.fillText(`${e.genome.subspecies} · G${e.genome.generation}`, e.x, e.y - baseR - 6);
    }
  }
}

window.AetherisRenderer = AetherisRenderer;