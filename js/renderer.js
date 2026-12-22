// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星陨遗迹 · 灵脉复苏）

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
    const eclipseStrength = this.world.getEclipseStrength ? this.world.getEclipseStrength() : 0;
    const auroraStrength = Math.max(
      this.world.getAuroraStrength ? this.world.getAuroraStrength() : 0,
      eclipseStrength * 0.9
    );

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = "#040812";
    ctx.fillRect(0, 0, w, h);

    // 应用相机变换（世界空间）
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-w / 2 + this.camera.x, -h / 2 + this.camera.y);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.terrainCanvas, 0, 0, w, h);

    // 昼夜与双星日食天光遮罩
    const nightAlpha = Math.min(0.68, (1 - daylight) * 0.48 + eclipseStrength * 0.36);
    ctx.fillStyle = eclipseStrength > 0.05
      ? `rgba(14, 10, 34, ${nightAlpha.toFixed(3)})`
      : `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 星空与深海巨兽
    this.drawStars(ctx, daylight, elapsed, eclipseStrength);
    this.drawWhales(ctx, elapsed);

    // 星辰灵脉连线（连接已觉醒的远古遗迹）
    this.drawLeylines(ctx, elapsed);

    // 生态与遗迹层
    this.drawFlora(ctx, daylight, elapsed, eclipseStrength);
    this.drawStarShards(ctx, elapsed);
    this.drawObelisks(ctx, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawMeteors(ctx);
    this.drawPulses(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间天象层（极光缎带与双星日食日冕）
    if (auroraStrength > 0.02) {
      this.drawAurora(ctx, w, h, elapsed, auroraStrength, this.world.season);
    }
    if (eclipseStrength > 0.01) {
      this.drawEclipseCorona(ctx, w, h, elapsed, eclipseStrength);
    }

    ctx.restore();
  }

  drawStars(ctx, daylight, elapsed, eclipseStrength = 0) {
    const nightFactor = Math.max(0.14, Math.min(1, (1 - daylight) + eclipseStrength * 0.7));
    for (const s of this.world.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(218, 238, 255, ${(twinkle * nightFactor * 0.76).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAurora(ctx, w, h, elapsed, strength, season) {
    const palettes = [
      ["rgba(94, 230, 168,", "rgba(92, 225, 230,"],   // 萌芽季
      ["rgba(255, 190, 107,", "rgba(255, 118, 162,"], // 炽光季
      ["rgba(135, 218, 255,", "rgba(192, 160, 255,"], // 霜晶季
      ["rgba(168, 130, 255,", "rgba(255, 218, 138,"]  // 星寂季
    ];
    const [cA, cB] = palettes[season % 4] || palettes[0];
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.14 + band * 0.09);
      const amp = 22 + band * 12;
      const freq = 0.0042 + band * 0.0014;
      const grad = ctx.createLinearGradient(0, baseY - 38, 0, baseY + 115);
      grad.addColorStop(0, `${band === 0 ? cA : cB} 0)`);
      grad.addColorStop(0.45, `${band === 0 ? cA : cB} ${(0.12 * strength).toFixed(3)})`);
      grad.addColorStop(1, `${band === 0 ? cA : cB} 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + 120);
      for (let x = 0; x <= w; x += 28) {
        const y = baseY + Math.sin(x * freq + elapsed * (0.35 + band * 0.14) + band * 2.1) * amp
          + Math.cos(x * freq * 0.55 - elapsed * 0.22) * 14;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY + 120);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawEclipseCorona(ctx, w, h, elapsed, strength) {
    const cx = w * 0.5;
    const cy = Math.max(96, h * 0.19);
    const r = Math.min(w, h) * 0.052;
    ctx.save();
    ctx.globalAlpha = Math.min(1, strength);

    // 柔和外冕光晕
    const corona = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 3.8);
    corona.addColorStop(0, "rgba(255, 226, 150, 0.52)");
    corona.addColorStop(0.28, "rgba(182, 140, 255, 0.26)");
    corona.addColorStop(0.65, "rgba(92, 225, 230, 0.08)");
    corona.addColorStop(1, "rgba(92, 225, 230, 0)");
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 3.8, 0, Math.PI * 2);
    ctx.fill();

    // 琥珀阳金环与青冥月影
    ctx.strokeStyle = "rgba(255, 228, 165, 0.85)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const moonShift = (1 - strength) * r * 0.28;
    ctx.fillStyle = "rgba(12, 10, 28, 0.92)";
    ctx.beginPath();
    ctx.arc(cx + moonShift, cy, r * 0.94, 0, Math.PI * 2);
    ctx.fill();

    // 钻石环微闪
    const glint = 0.6 + 0.4 * Math.sin(elapsed * 4.5);
    const gx = cx - r * 0.96;
    const gy = cy - r * 0.22;
    const gg = ctx.createRadialGradient(gx, gy, 1, gx, gy, 16 * glint);
    gg.addColorStop(0, "rgba(255, 252, 230, 0.95)");
    gg.addColorStop(1, "rgba(255, 220, 140, 0)");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(gx, gy, 16 * glint, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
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

  drawWhales(ctx, elapsed) {
    for (const w of this.world.whales) {
      const heading = Math.atan2(w.vy || Math.sin(w.angle), w.vx || Math.cos(w.angle));
      const ripple = 1 + 0.08 * Math.sin(elapsed * 2.2 + w.phase);

      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(heading);

      // 尾迹荧光水波
      for (let i = 1; i <= 3; i++) {
        const wakeX = -32 - i * 24 - ((elapsed * 14) % 18);
        const wakeAlpha = Math.max(0, 0.16 - i * 0.042);
        ctx.strokeStyle = `rgba(110, 225, 240, ${wakeAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(wakeX, 0, 12 + i * 7, 8 + i * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 荧光涟漪光环
      ctx.strokeStyle = "rgba(155, 195, 255, 0.22)";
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
      ctx.fillStyle = "rgba(225, 240, 255, 0.88)";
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

  drawLeylines(ctx, elapsed) {
    const obelisks = this.world.obelisks || [];
    if (obelisks.length < 2) return;
    const byId = new Map();
    for (const o of obelisks) byId.set(o.id, o);

    const drawn = new Set();
    ctx.save();
    for (const a of obelisks) {
      if (!a.awakened || !a.links) continue;
      for (const targetId of a.links) {
        const key = a.id < targetId ? `${a.id}-${targetId}` : `${targetId}-${a.id}`;
        if (drawn.has(key)) continue;
        drawn.add(key);
        const b = byId.get(targetId);
        if (!b || !b.awakened) continue;

        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5 - 26;
        const pulse = 0.24 + 0.14 * Math.sin(elapsed * 2.0 + a.phase);

        ctx.strokeStyle = `rgba(255, 229, 153, ${pulse.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 8]);
        ctx.lineDashOffset = -elapsed * 18;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // 灵脉上往返流淌的光珠
        const t = (elapsed * 0.24 + a.phase * 0.3) % 1;
        const inv = 1 - t;
        const bx = inv * inv * a.x + 2 * inv * t * mx + t * t * b.x;
        const by = inv * inv * a.y + 2 * inv * t * my + t * t * b.y;
        ctx.fillStyle = "rgba(255, 244, 198, 0.9)";
        ctx.beginPath();
        ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawObelisks(ctx, elapsed) {
    const obelisks = this.world.obelisks || [];
    for (const o of obelisks) {
      const chargePct = Math.max(0, Math.min(1, (o.charge || 0) / 100));
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.4 + o.phase);

      ctx.save();
      ctx.translate(o.x, o.y);

      // 觉醒时柔和星辉光晕与垂直光柱
      if (o.awakened) {
        const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 56 * pulse);
        aura.addColorStop(0, "rgba(255, 232, 160, 0.44)");
        aura.addColorStop(0.5, "rgba(182, 140, 255, 0.22)");
        aura.addColorStop(1, "rgba(92, 225, 230, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 56 * pulse, 0, Math.PI * 2);
        ctx.fill();

        const beamGrad = ctx.createLinearGradient(0, -10, 0, -96);
        beamGrad.addColorStop(0, "rgba(255, 234, 168, 0.28)");
        beamGrad.addColorStop(1, "rgba(182, 140, 255, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-7, -8);
        ctx.lineTo(-16, -96);
        ctx.lineTo(16, -96);
        ctx.lineTo(7, -8);
        ctx.closePath();
        ctx.fill();

        // 旋转星盘外环
        ctx.save();
        ctx.rotate(elapsed * 0.45 + o.phase);
        ctx.strokeStyle = "rgba(255, 229, 153, 0.52)";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // 悬浮菱形符文
        for (let i = 0; i < 3; i++) {
          const ang = elapsed * 1.1 + o.phase + (i * Math.PI * 2) / 3;
          const fx = Math.cos(ang) * 19;
          const fy = Math.sin(ang) * 11 - 12;
          ctx.fillStyle = "rgba(255, 240, 185, 0.85)";
          ctx.beginPath();
          ctx.moveTo(fx, fy - 3);
          ctx.lineTo(fx + 2.5, fy);
          ctx.lineTo(fx, fy + 3);
          ctx.lineTo(fx - 2.5, fy);
          ctx.closePath();
          ctx.fill();
        }
      } else if (chargePct > 0.02) {
        const faintAura = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
        faintAura.addColorStop(0, `rgba(148, 220, 255, ${(0.18 + chargePct * 0.22).toFixed(3)})`);
        faintAura.addColorStop(1, "rgba(148, 220, 255, 0)");
        ctx.fillStyle = faintAura;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      // 六边形远古石基
      ctx.fillStyle = o.awakened ? "rgba(62, 58, 92, 0.92)" : "rgba(44, 52, 72, 0.88)";
      ctx.strokeStyle = o.awakened ? "rgba(255, 224, 140, 0.75)" : "rgba(140, 175, 210, 0.42)";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const rx = Math.cos(a) * 15;
        const ry = Math.sin(a) * 10;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 共鸣充能圆环进度条
      if (!o.awakened) {
        ctx.strokeStyle = "rgba(140, 185, 220, 0.22)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.stroke();

        if (chargePct > 0.01) {
          ctx.strokeStyle = "rgba(92, 225, 230, 0.86)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 19, -Math.PI / 2, -Math.PI / 2 + chargePct * Math.PI * 2);
          ctx.stroke();
        }
      }

      // 悬浮方尖碑碑身
      const bob = Math.sin(elapsed * 1.9 + o.phase) * (o.awakened ? 2.4 : 0.8);
      ctx.fillStyle = o.awakened ? "#2a2346" : "#222b3d";
      ctx.strokeStyle = o.awakened ? "#ffe599" : "rgba(160, 195, 230, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -24 + bob);
      ctx.lineTo(6, -10 + bob);
      ctx.lineTo(4.5, 2 + bob);
      ctx.lineTo(-4.5, 2 + bob);
      ctx.lineTo(-6, -10 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 碑面中央星纹刻痕
      ctx.strokeStyle = o.awakened ? "#fff2c2" : `rgba(120, 220, 240, ${(0.25 + chargePct * 0.65).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -18 + bob);
      ctx.lineTo(0, -3 + bob);
      ctx.stroke();

      // 碑名标签
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = o.awakened ? "rgba(255, 238, 194, 0.94)" : "rgba(190, 215, 240, 0.78)";
      ctx.textAlign = "center";
      ctx.fillText(o.name, 0, 28);

      ctx.restore();
    }
  }

  drawStarShards(ctx, elapsed) {
    const shards = this.world.starShards || [];
    for (const s of shards) {
      const pulse = 0.86 + 0.14 * Math.sin(elapsed * 4.2 + s.phase);
      const scale = 0.7 + (s.energy / (s.maxEnergy || 90)) * 0.6;
      const g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, 20 * scale);
      g.addColorStop(0, `hsla(${s.hue}, 95%, 84%, 0.62)`);
      g.addColorStop(0.5, `hsla(${s.hue}, 90%, 70%, 0.2)`);
      g.addColorStop(1, "rgba(92, 225, 230, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 20 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.sin(elapsed * 1.4 + s.phase) * 0.12);
      const r = 6.5 * scale * pulse;
      ctx.fillStyle = `hsla(${s.hue}, 95%, 88%, 0.95)`;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.65, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.65, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawMeteors(ctx) {
    const meteors = this.world.meteors || [];
    for (const m of meteors) {
      if (m.trail && m.trail.length > 1) {
        const tail = m.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, m.x, m.y);
        grad.addColorStop(0, `hsla(${m.hue}, 90%, 75%, 0)`);
        grad.addColorStop(0.65, `hsla(${m.hue}, 95%, 78%, 0.45)`);
        grad.addColorStop(1, "rgba(255, 250, 230, 0.95)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let i = 1; i < m.trail.length; i++) {
          ctx.lineTo(m.trail[i].x, m.trail[i].y);
        }
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
      }
      const head = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 12);
      head.addColorStop(0, "rgba(255, 255, 240, 1)");
      head.addColorStop(0.45, `hsla(${m.hue}, 95%, 78%, 0.72)`);
      head.addColorStop(1, "rgba(255, 220, 150, 0)");
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFlora(ctx, daylight, elapsed, eclipseStrength = 0) {
    const glowBoost = Math.min(1.18, 0.65 + (1 - daylight) * 0.35 + eclipseStrength * 0.35);
    for (const f of this.world.flora) {
      const r = 2 + (f.energy / 100) * 4.2;
      const p = 0.84 + 0.16 * Math.sin(elapsed * 2 + f.phase);
      if (f.energy > 72 || eclipseStrength > 0.2) {
        ctx.fillStyle = `hsla(${f.hue}, 88%, 76%, ${(0.18 * glowBoost).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 2.1 * p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${f.hue}, 82%, 70%, ${(Math.min(0.95, 0.75 * glowBoost)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSettlements(ctx, daylight, elapsed) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * 1.9);
      aura.addColorStop(0, "rgba(255, 206, 118, 0.38)");
      aura.addColorStop(1, "rgba(255, 206, 118, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 204, 108, 0.62)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // 2阶与3阶城邦显示环绕晶塔节点
      if (st.tier >= 2) {
        const towers = st.tier === 2 ? 3 : 5;
        for (let i = 0; i < towers; i++) {
          const a = elapsed * 0.35 + (i * Math.PI * 2) / towers + st.pulse * 0.2;
          const tx = st.x + Math.cos(a) * (r + 1);
          const ty = st.y + Math.sin(a) * (r + 1);
          ctx.fillStyle = st.tier === 3 ? "#ffe79e" : "#9cf0ff";
          ctx.beginPath();
          ctx.arc(tx, ty, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = "#ffd37a";
      ctx.beginPath();
      ctx.arc(st.x, st.y, 3.6 + st.tier * 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.92)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, st.x, st.y - r - 6);
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      ctx.fillStyle = k.carryingStar ? "#ffe599" : (k.carrying > 0 ? "#5ce1e6" : "#ffbe6b");
      ctx.beginPath();
      ctx.arc(k.x, k.y, k.carryingStar ? 2.9 : 2.3, 0, Math.PI * 2);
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
    const lanterns = this.world.lanterns || [];
    for (const l of lanterns) {
      const fade = Math.min(1, l.life / 2.2, (l.maxLife - l.life + 0.4) / 1.2);
      const glow = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 11);
      glow.addColorStop(0, `rgba(255, 224, 150, ${(0.8 * fade).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(255, 168, 92, ${(0.28 * fade).toFixed(3)})`);
      glow.addColorStop(1, "rgba(255, 168, 92, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 11, 0, Math.PI * 2);
      ctx.fill();

      const wobble = Math.sin(elapsed * 3.1 + l.phase) * 0.4;
      ctx.fillStyle = `rgba(255, 240, 198, ${(0.9 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(l.x + wobble, l.y, 2.1, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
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
      ctx.lineWidth = p.lineWidth || 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR =
      e.type === "whale" ? 56 :
      e.type === "obelisk" ? 34 :
      e.type === "settlement" ? 28 : 18;
    ctx.strokeStyle = e.type === "obelisk" || e.type === "starShard" ? "#ffe599" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;