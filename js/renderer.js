// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星碑初醒 · 天穹共鸣）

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
          r = 7 + t * 10;
          g = 16 + t * 26;
          b = 36 + t * 44;
        } else if (e < 0.39) {
          const t = (e - 0.28) / 0.11;
          r = 17 + t * 25;
          g = 46 + t * 60;
          b = 82 + t * 66;
        } else if (e < 0.44) {
          const t = (e - 0.39) / 0.05;
          r = 56 + t * 62;
          g = 122 + t * 44;
          b = 152 + t * 24;
        } else if (e < 0.61) {
          const t = (e - 0.44) / 0.17;
          if (s === 0) {
            // 萌芽季：翡翠浮光苔原
            r = 32 + t * 26 + m * 10;
            g = 106 + t * 48 + m * 14;
            b = 88 + t * 20;
          } else if (s === 1) {
            // 炽光季：暖金琥珀苔原
            r = 86 + t * 44 + m * 10;
            g = 124 + t * 42 + m * 12;
            b = 58 + t * 18;
          } else if (s === 2) {
            // 霜晶季：浅蓝银霜
            r = 92 + t * 38;
            g = 126 + t * 34;
            b = 158 + t * 30;
          } else {
            // 星寂季：深幽靛蓝
            r = 28 + t * 22;
            g = 48 + t * 28;
            b = 86 + t * 34;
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
            r = 78 + t * 54;
            g = 62 + t * 22;
            b = 104 + t * 24;
          }
        } else {
          const t = (e - 0.77) / 0.23;
          r = 102 + t * 92;
          g = 112 + t * 96;
          b = 136 + t * 92;
        }

        // 浅海潮岸微光边
        if (e >= 0.422 && e < 0.44) {
          r += 16;
          g += 28;
          b += 30;
        }

        const light = Math.max(-28, Math.min(34, shade * 155));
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

    // 昼夜天光遮罩与星阵共振柔辉
    const nightAlpha = (1 - daylight) * (this.world.networkResonance ? 0.38 : 0.48);
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 星空、鲸灵、星脉连线
    this.drawStars(ctx, daylight, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawLeyLines(ctx, elapsed);

    // 生态与文明
    this.drawFlora(ctx, daylight, elapsed);
    this.drawRuins(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx, elapsed);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);

    // 灵雨、脉冲、天灯、觉醒光柱、云雾与四季飘散微粒
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawAwakeningBeams(ctx);
    this.drawLanterns(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间天象氛围层：双日余晕、极光缎带、四季飘尘与微暗角
    this.drawCelestialGlows(ctx, w, h, daylight);
    this.drawAurora(ctx, w, h, elapsed);
    this.drawAmbientParticles(ctx, daylight, elapsed);
    this.drawVignette(ctx, w, h);

    ctx.restore();
  }

  drawCelestialGlows(ctx, w, h, daylight) {
    const t = this.world.timeOfDay;
    // 琥珀阳 Solis 暖光晕
    const sunX = w * (0.15 + t * 0.7);
    const sunY = h * (0.04 + Math.abs(t - 0.5) * 0.24);
    const sunAlpha = Math.max(0, Math.min(0.24, daylight * 0.22));
    if (sunAlpha > 0.01) {
      const sg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, Math.max(w, h) * 0.42);
      sg.addColorStop(0, `rgba(255, 206, 128, ${sunAlpha.toFixed(3)})`);
      sg.addColorStop(0.5, `rgba(255, 160, 100, ${(sunAlpha * 0.28).toFixed(3)})`);
      sg.addColorStop(1, "rgba(255, 160, 100, 0)");
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, w, h);
    }

    // 青冥月 Vela 冷辉
    const moonPhase = (t + 0.5) % 1;
    const moonX = w * (0.18 + moonPhase * 0.64);
    const moonY = h * (0.06 + Math.abs(moonPhase - 0.5) * 0.2);
    const moonAlpha = Math.max(0, Math.min(0.22, (1 - daylight) * 0.2));
    if (moonAlpha > 0.01) {
      const mg = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, Math.max(w, h) * 0.36);
      mg.addColorStop(0, `rgba(116, 226, 255, ${moonAlpha.toFixed(3)})`);
      mg.addColorStop(0.5, `rgba(148, 120, 255, ${(moonAlpha * 0.32).toFixed(3)})`);
      mg.addColorStop(1, "rgba(120, 140, 255, 0)");
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawAurora(ctx, w, h, elapsed) {
    const strength = this.world.getAuroraStrength() + (this.world.networkResonance ? 0.25 : 0);
    if (strength <= 0.02) return;
    const palettes = [
      ["rgba(94, 230, 168, ", "rgba(92, 225, 230, "],
      ["rgba(255, 198, 112, ", "rgba(92, 225, 230, "],
      ["rgba(148, 222, 255, ", "rgba(186, 152, 255, "],
      ["rgba(148, 128, 255, ", "rgba(92, 225, 230, "]
    ];
    const pal = palettes[this.world.season] || palettes[0];
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.14 + band * 0.09);
      const grad = ctx.createLinearGradient(0, baseY - 60, 0, baseY + 120);
      grad.addColorStop(0, `${pal[band]}0)`);
      grad.addColorStop(0.45, `${pal[band]}${(Math.min(0.24, strength * 0.14)).toFixed(3)})`);
      grad.addColorStop(1, `${pal[band]}0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + 120);
      for (let x = 0; x <= w; x += Math.max(24, w / 28)) {
        const wave = Math.sin(x * 0.0045 + elapsed * (0.28 + band * 0.12) + band * 2.1) * 32
          + Math.sin(x * 0.011 - elapsed * 0.19) * 14;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(w, baseY + 120);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawVignette(ctx, w, h) {
    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.76);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(2, 6, 14, 0.42)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  drawStars(ctx, daylight, elapsed) {
    const nightFactor = Math.max(0.14, 1 - daylight);
    for (const s of this.world.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(210, 236, 255, ${(twinkle * nightFactor * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawClouds(ctx, daylight) {
    const alphaScale = 0.55 + daylight * 0.65;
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

  drawAmbientParticles(ctx, daylight, elapsed) {
    const s = this.world.season;
    const colors = [
      "rgba(255, 198, 220, ", // 萌芽季：落樱微瓣
      "rgba(255, 220, 128, ", // 炽光季：日晖浮尘
      "rgba(220, 240, 255, ", // 霜晶季：银霜飞雪
      "rgba(176, 162, 255, "  // 星寂季：幽星微粒
    ];
    const base = colors[s] || colors[0];
    const vis = s === 3 ? (0.45 + (1 - daylight) * 0.55) : 0.75;
    for (const p of this.world.ambientParticles || []) {
      const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 2.2 + p.phase);
      ctx.fillStyle = `${base}${(p.alpha * twinkle * vis).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawLeyLines(ctx, elapsed) {
    const lines = this.world.leyLines;
    if (!lines || lines.length === 0) return;
    const full = this.world.networkResonance;

    ctx.save();
    for (const line of lines) {
      const { a, b } = line;
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 1.9 + line.phase);
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, a.color);
      grad.addColorStop(0.5, full ? "#fff3c2" : "#9cf6ff");
      grad.addColorStop(1, b.color);

      ctx.strokeStyle = grad;
      ctx.globalAlpha = (line.star ? 0.22 : 0.38) + pulse * (full ? 0.24 : 0.14);
      ctx.lineWidth = line.star ? 1.2 : (full ? 2.2 : 1.6);
      ctx.setLineDash([8, 10]);
      ctx.lineDashOffset = -elapsed * (full ? 28 : 16);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // 沿星脉流动的灵能光珠
      const travel = (elapsed * (line.star ? 0.14 : 0.2) + line.phase * 0.23) % 1;
      const px = a.x + (b.x - a.x) * travel;
      const py = a.y + (b.y - a.y) * travel;
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = full ? "#fff6d1" : "#c6fbff";
      ctx.beginPath();
      ctx.arc(px, py, full ? 2.8 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawRuins(ctx, daylight, elapsed) {
    const nightBoost = 0.8 + (1 - daylight) * 0.4;
    for (const r of this.world.ruins || []) {
      const awake = r.awakened;
      const ratio = Math.max(0, Math.min(1, r.charge / (r.maxCharge || 100)));
      const bob = Math.sin(elapsed * 2.1 + r.pulsePhase) * (awake ? 2.6 : 0.9);
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 2.6 + r.pulsePhase);

      ctx.save();
      ctx.translate(r.x, r.y);

      // 底层光环
      const haloR = awake ? 52 * pulse : 26 + ratio * 16;
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, haloR);
      if (awake) {
        halo.addColorStop(0, `${r.color}88`);
        halo.addColorStop(0.5, `${r.color}28`);
        halo.addColorStop(1, "rgba(0,0,0,0)");
      } else {
        halo.addColorStop(0, `rgba(170, 200, 230, ${(0.18 + ratio * 0.28).toFixed(3)})`);
        halo.addColorStop(1, "rgba(0,0,0,0)");
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      // 古石祭坛外环
      ctx.strokeStyle = awake ? r.color : "rgba(175, 202, 228, 0.42)";
      ctx.globalAlpha = awake ? 0.65 * nightBoost : 0.52;
      ctx.lineWidth = awake ? 1.5 : 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();

      // 旋转刻度符文
      ctx.save();
      ctx.rotate(elapsed * (awake ? 0.42 : 0.12) + r.glyph);
      ctx.strokeStyle = awake ? "#fff2c6" : "rgba(190, 214, 240, 0.45)";
      ctx.lineWidth = 1.2;
      const ticks = 4 + (r.glyph % 3);
      for (let i = 0; i < ticks; i++) {
        const a = (i / ticks) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a) * (awake ? 21 : 19), Math.sin(a) * (awake ? 21 : 19));
        ctx.stroke();
      }
      ctx.restore();

      // 充能进度弧线（未觉醒且已有充能时显现）
      if (!awake && ratio > 0.01) {
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      }

      // 觉醒后轨道碎晶
      if (awake) {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = "#fff8e0";
        for (let i = 0; i < 3; i++) {
          const a = elapsed * 1.15 + (i * Math.PI * 2) / 3 + r.glyph;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 23, Math.sin(a) * 10 - 2, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 方尖碑主体（立体菱锥）
      ctx.globalAlpha = 1;
      ctx.translate(0, bob - 2);
      ctx.fillStyle = awake ? "#243554" : "#222f46";
      ctx.strokeStyle = awake ? r.color : "rgba(182, 206, 232, 0.55)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(7, 2);
      ctx.lineTo(0, 10);
      ctx.lineTo(-7, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 碑面高光侧面
      ctx.fillStyle = awake ? `${r.color}55` : "rgba(140, 175, 210, 0.16)";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(7, 2);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();

      // 核心铭文光印
      ctx.fillStyle = awake ? "#fff9e6" : `${r.color}70`;
      ctx.beginPath();
      if (r.glyph === 0) {
        ctx.arc(0, -2, awake ? 3.2 : 2.1, 0, Math.PI * 2);
      } else if (r.glyph === 1) {
        ctx.moveTo(0, -7); ctx.lineTo(3.2, -2); ctx.lineTo(0, 3); ctx.lineTo(-3.2, -2); ctx.closePath();
      } else if (r.glyph === 2) {
        ctx.moveTo(-4, -3); ctx.lineTo(0, -7); ctx.lineTo(4, -3); ctx.lineTo(0, 0); ctx.closePath();
      } else if (r.glyph === 3) {
        ctx.arc(0, -2, 3.0, 0, Math.PI * 2);
      } else {
        ctx.moveTo(0, -8); ctx.lineTo(2.8, 0); ctx.lineTo(-2.8, 0); ctx.closePath();
      }
      ctx.fill();

      // 悬浮碑名
      ctx.translate(0, -(bob - 2));
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = awake ? "#ffeab3" : "rgba(210, 226, 245, 0.72)";
      ctx.fillText(awake ? `✦ ${r.name}` : r.name, 0, 31);

      ctx.restore();
    }
  }

  drawAwakeningBeams(ctx) {
    for (const b of this.world.awakeningBeams || []) {
      const fade = Math.max(0, b.life / b.maxLife);
      const beamW = 24 + (1 - fade) * 44;
      ctx.save();
      const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y - 420);
      grad.addColorStop(0, `${b.color}${Math.round(fade * 145).toString(16).padStart(2, "0")}`);
      grad.addColorStop(0.55, `${b.color}${Math.round(fade * 52).toString(16).padStart(2, "0")}`);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(b.x - beamW / 2, b.y - 420, beamW, 420);
      ctx.restore();
    }
  }

  drawLanterns(ctx) {
    for (const l of this.world.lanterns || []) {
      const alpha = Math.max(0, Math.min(1, l.life / 3));
      const grad = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 11);
      grad.addColorStop(0, `rgba(255, 244, 198, ${(0.9 * alpha).toFixed(3)})`);
      grad.addColorStop(0.45, l.color ? l.color : "#ffd37a");
      grad.addColorStop(1, "rgba(255, 190, 100, 0)");
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff9e6";
      ctx.beginPath();
      ctx.arc(l.x, l.y, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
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
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 86);
      g.addColorStop(0, "rgba(176, 152, 255, 0.62)");
      g.addColorStop(0.55, "rgba(92, 225, 230, 0.24)");
      g.addColorStop(1, "rgba(100, 200, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, 86, 36, 0, 0, Math.PI * 2);
      ctx.fill();

      // 舒展胸鳍
      const finWave = Math.sin(elapsed * 1.9 + w.phase) * 2.8;
      ctx.fillStyle = "rgba(182, 224, 255, 0.65)";
      ctx.beginPath();
      ctx.moveTo(8, -7);
      ctx.quadraticCurveTo(0, -24 + finWave, -12, -19 + finWave);
      ctx.quadraticCurveTo(-4, -10, 0, -6);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(8, 7);
      ctx.quadraticCurveTo(0, 24 - finWave, -12, 19 - finWave);
      ctx.quadraticCurveTo(-4, 10, 0, 6);
      ctx.fill();

      // 鲸灵躯干与尾鳍
      const tailWag = Math.sin(elapsed * 2.4 + w.phase) * 5;
      ctx.fillStyle = "rgba(225, 240, 255, 0.9)";
      ctx.beginPath();
      ctx.ellipse(4, 0, 26, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-37, -11 + tailWag);
      ctx.lineTo(-29, tailWag * 0.4);
      ctx.lineTo(-37, 11 + tailWag);
      ctx.closePath();
      ctx.fill();

      // 脊背星光斑点
      ctx.fillStyle = "#5ce1e6";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(16 - i * 8, 0, 1.4 - i * 0.16, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  drawFlora(ctx, daylight, elapsed) {
    const glowBoost = 0.65 + (1 - daylight) * 0.35;
    for (const f of this.world.flora) {
      const r = 2 + (f.energy / 100) * 4.2;
      const p = 0.84 + 0.16 * Math.sin(elapsed * 2 + f.phase);
      ctx.fillStyle = `hsla(${f.hue}, 82%, 70%, ${(0.76 * glowBoost).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSettlements(ctx, daylight, elapsed) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5.5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * 2.05);
      aura.addColorStop(0, "rgba(255, 206, 118, 0.42)");
      aura.addColorStop(0.5, "rgba(255, 190, 100, 0.12)");
      aura.addColorStop(1, "rgba(255, 206, 118, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * 2.05 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 外城光环
      ctx.strokeStyle = "rgba(255, 204, 108, 0.66)";
      ctx.lineWidth = st.tier >= 3 ? 2.1 : 1.7;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // 二阶：卫星护灯；三阶：六芒星晶塔冠环
      if (st.tier >= 2) {
        ctx.strokeStyle = "rgba(92, 225, 230, 0.45)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(st.x, st.y, r - 5, 0, Math.PI * 2);
        ctx.stroke();
        const nodes = st.tier === 2 ? 4 : 6;
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(elapsed * (st.tier === 3 ? 0.35 : 0.18));
        ctx.fillStyle = st.tier === 3 ? "#8af7ff" : "#ffe29b";
        for (let i = 0; i < nodes; i++) {
          const a = (i / nodes) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * r, Math.sin(a) * r, st.tier === 3 ? 2.2 : 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.fillStyle = st.tier === 3 ? "#fff3c2" : "#ffd37a";
      ctx.beginPath();
      ctx.arc(st.x, st.y, 3.6 + st.tier * 0.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.94)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, st.x, st.y - r - 6);
    }
  }

  drawKin(ctx, elapsed) {
    for (const k of this.world.kin) {
      const pilgrim = k.state === "寻访星碑" || k.state === "铭刻朝圣";
      if (pilgrim) {
        ctx.strokeStyle = `rgba(255, 222, 130, ${(0.35 + 0.25 * Math.sin(elapsed * 5 + k.phase)).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(k.x, k.y, 4.6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = pilgrim ? "#ffe48f" : (k.carrying > 0 ? "#5ce1e6" : "#ffbe6b");
      ctx.beginPath();
      ctx.arc(k.x, k.y, pilgrim ? 2.6 : 2.3, 0, Math.PI * 2);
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
      ctx.moveTo(7.5, 0);
      ctx.lineTo(-5, -5.5 + flap);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 5.5 - flap);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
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
      ctx.save();
      ctx.strokeStyle = p.color || "#5ce1e6";
      ctx.globalAlpha = Math.max(0, p.alpha * 0.85);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "ruin" ? 31 : (e.type === "settlement" ? 28 : 18));
    ctx.strokeStyle = e.type === "ruin" ? (e.color || "#ffd97d") : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;