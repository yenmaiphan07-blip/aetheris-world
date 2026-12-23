// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星陨神谕 · 遗迹觉醒）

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
    this.atmosParticles = Array.from({ length: 42 }, (_, i) => ({
      u: ((i * 73.13) % 100) / 100,
      v: ((i * 41.79) % 100) / 100,
      size: 1.1 + (i % 4) * 0.55,
      speed: 8 + (i % 5) * 4.5,
      phase: i * 1.37
    }));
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
        const eU2 = this.world.elevation[Math.max(0, y - 2) * w + gx];
        const shade = (e - eL) * 1.9 + (e - eU) * 1.9;

        let r, g, b;
        if (e < 0.28) {
          const t = e / 0.28;
          r = 6 + t * 10;
          g = 14 + t * 26;
          b = 34 + t * 44;
        } else if (e < 0.39) {
          const t = (e - 0.28) / 0.11;
          r = 16 + t * 24;
          g = 44 + t * 62;
          b = 82 + t * 66;
          // 浮岛下方深海投射立体浮影
          if (eU2 > 0.44) {
            r *= 0.62;
            g *= 0.65;
            b *= 0.72;
          }
        } else if (e < 0.44) {
          const t = (e - 0.39) / 0.05;
          r = 56 + t * 68;
          g = 128 + t * 52;
          b = 158 + t * 34;
          // 发光浪花海岸线
          if (e >= 0.415 && e <= 0.436) {
            r += 42;
            g += 54;
            b += 58;
          }
        } else if (e < 0.61) {
          const t = (e - 0.44) / 0.17;
          if (s === 0) {
            // 萌芽季：翡翠浮光苔原
            r = 32 + t * 26 + m * 10;
            g = 108 + t * 48 + m * 16;
            b = 90 + t * 20;
          } else if (s === 1) {
            // 炽光季：暖金琥珀苔原
            r = 88 + t * 46 + m * 10;
            g = 124 + t * 44 + m * 12;
            b = 58 + t * 18;
          } else if (s === 2) {
            // 霜晶季：浅蓝银霜
            r = 96 + t * 40;
            g = 128 + t * 36;
            b = 160 + t * 32;
          } else {
            // 星寂季：深幽靛蓝
            r = 28 + t * 24;
            g = 50 + t * 30;
            b = 88 + t * 36;
          }
        } else if (e < 0.77) {
          const t = (e - 0.61) / 0.16;
          if (s === 2) {
            r = 114 + t * 46;
            g = 132 + t * 44;
            b = 166 + t * 34;
          } else if (s === 3) {
            r = 48 + t * 36;
            g = 44 + t * 26;
            b = 98 + t * 34;
          } else {
            r = 82 + t * 56;
            g = 64 + t * 24;
            b = 108 + t * 24;
          }
        } else {
          const t = (e - 0.77) / 0.23;
          r = 108 + t * 94;
          g = 118 + t * 96;
          b = 142 + t * 94;
        }

        // 精致等高线微亮刻痕
        if (e >= 0.45 && (Math.abs(e - 0.52) < 0.0045 || Math.abs(e - 0.63) < 0.0045 || Math.abs(e - 0.77) < 0.0045)) {
          r += 16;
          g += 18;
          b += 20;
        }

        const light = Math.max(-30, Math.min(38, shade * 165));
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
    const auroraStrength = this.world.getAuroraStrength();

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

    // 动态灵海潮汐波光
    this.drawOceanShimmer(ctx, w, h, daylight, elapsed);

    // 昼夜与双星日食天光遮罩
    const nightAlpha = Math.min(0.68, (1 - daylight) * 0.46 + eclipse * 0.36);
    ctx.fillStyle = eclipse > 0.1
      ? `rgba(10, 8, 30, ${nightAlpha.toFixed(3)})`
      : `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 极光缎带、星空与深海巨兽
    this.drawAurora(ctx, w, h, auroraStrength, elapsed);
    this.drawStars(ctx, daylight, elapsed, eclipse);
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed, eclipse);
    this.drawStarCrystals(ctx, elapsed);
    this.drawObelisks(ctx, daylight, elapsed, eclipse);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx, elapsed);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawMeteors(ctx);
    this.drawSeasonAtmosphere(ctx, w, h, elapsed);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间双星运行轨道与日食日冕奇观
    this.drawCelestialBodies(ctx, w, h, daylight, elapsed, eclipse);
    if (eclipse > 0.03) {
      this.drawEclipseCorona(ctx, w, h, eclipse, elapsed);
    }

    ctx.restore();
  }

  drawOceanShimmer(ctx, w, h, daylight, elapsed) {
    ctx.save();
    const alpha = 0.06 + daylight * 0.08;
    ctx.strokeStyle = `rgba(145, 228, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 24; i++) {
      const rx = ((i * 197.3 + elapsed * (6 + (i % 4) * 2)) % (w + 80)) - 40;
      const ry = ((i * 113.7 + Math.sin(elapsed * 0.7 + i) * 14) % (h - 40)) + 20;
      if (this.world.sampleElevation(rx, ry) < 0.39) {
        const len = 14 + (i % 3) * 8 + Math.sin(elapsed * 2 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(rx - len * 0.5, ry);
        ctx.quadraticCurveTo(rx, ry - 2.2, rx + len * 0.5, ry);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawSeasonAtmosphere(ctx, w, h, elapsed) {
    const s = this.world.season;
    ctx.save();
    for (const p of this.atmosParticles) {
      let x, y;
      if (s === 2) {
        // 霜晶季：飘落雪晶
        x = (p.u * w + Math.sin(elapsed * 0.8 + p.phase) * 28 + w) % w;
        y = (p.v * h + elapsed * p.speed * 1.4) % h;
        ctx.fillStyle = "rgba(218, 240, 255, 0.55)";
      } else if (s === 0) {
        // 萌芽季：上升萤光孢尘
        x = (p.u * w + Math.sin(elapsed * 1.1 + p.phase) * 22 + w) % w;
        y = (p.v * h - elapsed * p.speed * 0.75 + h * 10) % h;
        ctx.fillStyle = "rgba(116, 246, 186, 0.48)";
      } else if (s === 1) {
        // 炽光季：暖金浮尘
        x = (p.u * w + elapsed * p.speed * 0.55) % w;
        y = (p.v * h + Math.cos(elapsed * 0.9 + p.phase) * 18 + h) % h;
        ctx.fillStyle = "rgba(255, 212, 128, 0.45)";
      } else {
        // 星寂季：紫青星屑
        x = (p.u * w + Math.sin(elapsed * 0.5 + p.phase) * 18 + w) % w;
        y = (p.v * h + elapsed * p.speed * 0.5) % h;
        ctx.fillStyle = "rgba(182, 160, 255, 0.48)";
      }
      const tw = 0.55 + 0.45 * Math.sin(elapsed * 2.5 + p.phase);
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawCelestialBodies(ctx, w, h, daylight, elapsed, eclipse) {
    const fade = Math.max(0, 1 - eclipse * 1.4);
    if (fade <= 0.02) return;
    const t = this.world.timeOfDay;
    const arcYBase = h * 0.17;
    const arcSpanY = h * 0.1;

    ctx.save();
    ctx.globalAlpha = fade;

    // 琥珀阳 Solis（白昼高悬）
    const sunAngle = (t - 0.25) * Math.PI * 2;
    const sunElev = Math.sin(sunAngle);
    if (sunElev > -0.15) {
      const sunX = w * (0.5 - Math.cos(sunAngle) * 0.34);
      const sunY = arcYBase - sunElev * arcSpanY;
      const sunVis = Math.max(0, Math.min(1, (sunElev + 0.15) / 0.45));
      const g = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, 54);
      g.addColorStop(0, `rgba(255, 242, 200, ${(0.88 * sunVis).toFixed(3)})`);
      g.addColorStop(0.32, `rgba(255, 190, 102, ${(0.38 * sunVis).toFixed(3)})`);
      g.addColorStop(1, "rgba(255, 170, 80, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 246, 214, ${(0.95 * sunVis).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 青冥月 Vela（夜晚高悬）
    const moonAngle = sunAngle + Math.PI;
    const moonElev = Math.sin(moonAngle);
    if (moonElev > -0.15) {
      const moonX = w * (0.5 - Math.cos(moonAngle) * 0.34);
      const moonY = arcYBase - moonElev * arcSpanY;
      const moonVis = Math.max(0, Math.min(1, (moonElev + 0.15) / 0.45));
      const mg = ctx.createRadialGradient(moonX, moonY, 2, moonX, moonY, 44);
      mg.addColorStop(0, `rgba(186, 246, 255, ${(0.76 * moonVis).toFixed(3)})`);
      mg.addColorStop(0.38, `rgba(92, 225, 230, ${(0.28 * moonVis).toFixed(3)})`);
      mg.addColorStop(1, "rgba(92, 225, 230, 0)");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
      ctx.fill();

      // 月牙立体盘
      ctx.fillStyle = `rgba(218, 250, 255, ${(0.94 * moonVis).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(12, 22, 46, ${(0.78 * moonVis).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(moonX + 3.2, moonY - 1.5, 6.2, 0, Math.PI * 2);
      ctx.fill();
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

      // 双层荧光涟漪与尾迹星泡
      ctx.strokeStyle = "rgba(155, 205, 255, 0.24)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 92 * ripple, 36 * ripple, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(182, 140, 255, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(-6, 0, 68 / ripple, 24 / ripple, 0, 0, Math.PI * 2);
      ctx.stroke();

      for (let b = 0; b < 5; b++) {
        const bx = -38 - b * 11;
        const by = Math.sin(elapsed * 2.6 + b * 1.3 + w.phase) * (4 + b * 1.4);
        ctx.fillStyle = `rgba(140, 232, 255, ${(0.45 - b * 0.07).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx, by, 2.2 - b * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // 深海灵光辉光
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 88);
      g.addColorStop(0, "rgba(176, 152, 255, 0.62)");
      g.addColorStop(0.55, "rgba(92, 225, 230, 0.24)");
      g.addColorStop(1, "rgba(100, 200, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, 88, 36, 0, 0, Math.PI * 2);
      ctx.fill();

      // 舒展胸鳍
      const finSweep = Math.sin(elapsed * 1.8 + w.phase) * 3;
      ctx.fillStyle = "rgba(175, 218, 255, 0.68)";
      ctx.beginPath();
      ctx.moveTo(6, -6);
      ctx.quadraticCurveTo(-4, -22 - finSweep, -14, -18 - finSweep);
      ctx.quadraticCurveTo(-8, -9, -2, -5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(6, 6);
      ctx.quadraticCurveTo(-4, 22 + finSweep, -14, 18 + finSweep);
      ctx.quadraticCurveTo(-8, 9, -2, 5);
      ctx.closePath();
      ctx.fill();

      // 鲸灵躯干与尾鳍
      const tailWag = Math.sin(elapsed * 2.4 + w.phase) * 5.5;
      const bodyGrad = ctx.createLinearGradient(-24, 0, 28, 0);
      bodyGrad.addColorStop(0, "rgba(142, 182, 255, 0.85)");
      bodyGrad.addColorStop(0.6, "rgba(218, 238, 255, 0.94)");
      bodyGrad.addColorStop(1, "rgba(255, 252, 240, 0.96)");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(4, 0, 26, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-17, 0);
      ctx.lineTo(-37, -11 + tailWag);
      ctx.lineTo(-29, tailWag * 0.4);
      ctx.lineTo(-37, 11 + tailWag);
      ctx.closePath();
      ctx.fill();

      // 背部星纹光斑与眼眸
      for (let s = 0; s < 5; s++) {
        const sx = -10 + s * 6.5;
        const sy = Math.sin(s * 1.7) * 2.2;
        ctx.fillStyle = s % 2 === 0 ? "rgba(92, 245, 255, 0.9)" : "rgba(255, 228, 155, 0.9)";
        ctx.beginPath();
        ctx.arc(sx, sy, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#5ce1e6";
      ctx.beginPath();
      ctx.arc(20, -3.5, 1.3, 0, Math.PI * 2);
      ctx.arc(20, 3.5, 1.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawFlora(ctx, daylight, elapsed, eclipse = 0) {
    const glowBoost = Math.min(1.25, 0.65 + (1 - daylight) * 0.35 + eclipse * 0.4);
    for (const f of this.world.flora) {
      const r = 2.2 + (f.energy / 100) * 4.4 + eclipse * 0.9;
      const p = 0.85 + 0.15 * Math.sin(elapsed * 2 + f.phase);
      const rad = r * p;

      // 柔和荧光外晕
      ctx.fillStyle = `hsla(${f.hue}, 92%, 74%, ${Math.min(0.32, (0.14 + eclipse * 0.16) * glowBoost).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, rad * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // 三瓣晶簇花冠
      ctx.fillStyle = `hsla(${f.hue}, 84%, 68%, ${Math.min(1, 0.82 * glowBoost).toFixed(2)})`;
      for (let k = 0; k < 3; k++) {
        const a = f.phase + (k * Math.PI * 2) / 3 + Math.sin(elapsed + f.phase) * 0.08;
        ctx.beginPath();
        ctx.arc(f.x + Math.cos(a) * rad * 0.38, f.y + Math.sin(a) * rad * 0.38, rad * 0.66, 0, Math.PI * 2);
        ctx.fill();
      }

      // 亮白孢心
      ctx.fillStyle = `hsla(${f.hue}, 100%, 92%, ${Math.min(1, 0.88 * glowBoost).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, rad * 0.38, 0, Math.PI * 2);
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

  drawSettlements(ctx, daylight, elapsed) {
    for (const st of this.world.settlements) {
      const r = 13 + st.tier * 5.5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const nightGlow = 0.65 + (1 - daylight) * 0.45;

      ctx.save();
      ctx.translate(st.x, st.y);

      // 暖金城邦灵能光晕
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
      aura.addColorStop(0, `rgba(255, 206, 118, ${(0.42 * nightGlow).toFixed(2)})`);
      aura.addColorStop(0.55, `rgba(92, 225, 230, ${(0.14 * nightGlow).toFixed(2)})`);
      aura.addColorStop(1, "rgba(255, 206, 118, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 城邦石砌基座环
      ctx.fillStyle = "rgba(18, 28, 48, 0.52)";
      ctx.beginPath();
      ctx.ellipse(0, 2, r * 0.92, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 204, 108, 0.52)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, r * 0.92, r * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 文明进阶光晶进度弧
      if (st.tier < 3) {
        const goal = st.tier === 1 ? 85 : 210;
        const frac = Math.min(1, st.lightStored / goal);
        ctx.strokeStyle = "#5ce1e6";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 2, r * 1.06, r * 0.65, 0, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
      }

      // 环绕微民发光小屋
      const hutCount = 2 + st.tier * 2;
      for (let i = 0; i < hutCount; i++) {
        const a = (i * Math.PI * 2) / hutCount + 0.4;
        const hx = Math.cos(a) * (r * 0.62);
        const hy = Math.sin(a) * (r * 0.36) + 2;
        ctx.fillStyle = "#314668";
        ctx.fillRect(hx - 2.6, hy - 3, 5.2, 4);
        ctx.fillStyle = "#ffcf7c";
        ctx.beginPath();
        ctx.moveTo(hx - 3.4, hy - 3);
        ctx.lineTo(hx, hy - 6.2);
        ctx.lineTo(hx + 3.4, hy - 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fff5d6";
        ctx.fillRect(hx - 0.8, hy - 1.6, 1.6, 1.6);
      }

      // 中心筑光晶塔（随阶数增高并长出悬浮星冠）
      const spireH = 11 + st.tier * 7;
      ctx.fillStyle = "#2b4266";
      ctx.beginPath();
      ctx.moveTo(0, -spireH);
      ctx.lineTo(-4.8, 3);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#486b9c";
      ctx.beginPath();
      ctx.moveTo(0, -spireH);
      ctx.lineTo(4.8, 3);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();

      // 塔顶炉火/晶核
      ctx.fillStyle = st.tier >= 3 ? "#8af7ff" : "#ffd884";
      ctx.beginPath();
      ctx.arc(0, -spireH - 2, 2.4 + st.tier * 0.55, 0, Math.PI * 2);
      ctx.fill();

      // 阶数环绕光卫星
      for (let i = 0; i < st.tier; i++) {
        const ang = (i * Math.PI * 2) / st.tier + elapsed * 0.8;
        ctx.fillStyle = st.tier >= 3 ? "#8af7ff" : "rgba(255, 234, 180, 0.9)";
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * (7 + st.tier * 2), -spireH - 2 + Math.sin(ang) * 3.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(246, 250, 255, 0.94)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, 0, -spireH - 10);

      ctx.restore();
    }
  }

  drawKin(ctx, elapsed = 0) {
    for (const k of this.world.kin) {
      const bob = Math.sin(elapsed * 6 + k.phase) * 0.6;
      const isPilgrim = k.state === "遗迹朝圣" || k.state === "碑前祝祷";

      // 地面微影
      ctx.fillStyle = "rgba(4, 9, 20, 0.42)";
      ctx.beginPath();
      ctx.ellipse(k.x, k.y + 2.6, 2.6, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // 披风身形
      ctx.fillStyle = isPilgrim ? "#d5b8ff" : "#ffbe6b";
      ctx.beginPath();
      ctx.moveTo(k.x, k.y - 3.6 + bob);
      ctx.lineTo(k.x - 2.4, k.y + 2.2 + bob);
      ctx.lineTo(k.x + 2.4, k.y + 2.2 + bob);
      ctx.closePath();
      ctx.fill();

      // 携光微民头顶亮青光晶球
      if (k.carrying > 0) {
        ctx.fillStyle = "rgba(92, 225, 230, 0.35)";
        ctx.beginPath();
        ctx.arc(k.x, k.y - 5.2 + bob, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#8af7ff";
        ctx.beginPath();
        ctx.arc(k.x, k.y - 5.2 + bob, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawWisps(ctx, elapsed) {
    for (const w of this.world.wisps) {
      if (w.trail && w.trail.length > 1) {
        ctx.strokeStyle = `hsla(${w.hue}, 92%, 78%, 0.28)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(w.trail[0].x, w.trail[0].y);
        for (let i = 1; i < w.trail.length; i++) {
          ctx.lineTo(w.trail[i].x, w.trail[i].y);
        }
        ctx.stroke();
      }

      const ang = Math.atan2(w.vy || 0, w.vx || 1);
      const r = 4.6 * (0.86 + 0.14 * Math.sin(elapsed * 4 + w.phase));

      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(ang);

      // 柔光外晕
      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.4);
      halo.addColorStop(0, `hsla(${w.hue}, 96%, 84%, 0.42)`);
      halo.addColorStop(1, `hsla(${w.hue}, 96%, 72%, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.4, 0, Math.PI * 2);
      ctx.fill();

      // 飘逸触须
      ctx.strokeStyle = `hsla(${w.hue}, 95%, 80%, 0.62)`;
      ctx.lineWidth = 1.05;
      for (let t = -1; t <= 1; t++) {
        const wave = Math.sin(elapsed * 6 + w.phase + t) * 2.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, t * 1.7);
        ctx.quadraticCurveTo(-r * 1.4, t * 2.2 + wave, -r * 2.5, t * 1.5 - wave * 0.6);
        ctx.stroke();
      }

      // 发光水母伞冠
      ctx.fillStyle = `hsla(${w.hue}, 94%, 84%, 0.9)`;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.quadraticCurveTo(-r * 0.4, 0, 0, -r * 0.98);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(r * 0.25, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawShardwings(ctx, elapsed) {
    for (const s of this.world.shardwings) {
      const ang = Math.atan2(s.vy, s.vx);
      const flap = Math.sin(elapsed * 12 + s.phase) * 2.2;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(ang);

      // 尾流微光
      ctx.strokeStyle = "rgba(255, 110, 156, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-16, 0);
      ctx.stroke();

      // 晶翼主翼膜
      ctx.fillStyle = "#ff6e9c";
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-4, -7.5 + flap);
      ctx.lineTo(-6.5, -2.5 + flap * 0.5);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-6.5, 2.5 - flap * 0.5);
      ctx.lineTo(-4, 7.5 - flap);
      ctx.closePath();
      ctx.fill();

      // 亮青晶脉高光
      ctx.strokeStyle = "rgba(255, 232, 245, 0.85)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-3.5, -5.5 + flap);
      ctx.moveTo(7, 0);
      ctx.lineTo(-3.5, 5.5 - flap);
      ctx.stroke();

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

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "obelisk" ? 34 : (e.type === "settlement" ? 28 : 18));
    ctx.strokeStyle = e.type === "obelisk" && e.blessing ? e.blessing.color : (e.type === "starCrystal" ? "#ffcf7c" : "#5ce1e6");
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;