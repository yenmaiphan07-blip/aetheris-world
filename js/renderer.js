// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星穹遗迹与落星航仪）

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

    // 昼夜天光遮罩（融入晨曦琥珀与暮色绯红）
    const nightAlpha = (1 - daylight) * 0.48;
    const t = this.world.timeOfDay;
    if (t >= 0.18 && t < 0.32) {
      const k = 1 - Math.abs(t - 0.25) / 0.07;
      ctx.fillStyle = `rgba(18, 12, 34, ${nightAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(255, 168, 88, ${(k * 0.08).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (t >= 0.68 && t < 0.82) {
      const k = 1 - Math.abs(t - 0.75) / 0.07;
      ctx.fillStyle = `rgba(20, 10, 32, ${nightAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(235, 92, 136, ${(k * 0.09).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 星空、灵海鲸影与跨岛星脉
    this.drawStars(ctx, daylight, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawLeyLines(ctx, elapsed);
    this.drawStarfalls(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawObelisks(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawMeteors(ctx);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawClouds(ctx, daylight);
    this.drawAmbientMotes(ctx, elapsed);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间氛围天象：双星辉映与夜间极光缎带
    this.drawCelestialGlow(ctx, w, h, daylight, elapsed);
    this.drawAurora(ctx, w, h, elapsed);

    ctx.restore();
  }

  drawStars(ctx, daylight, elapsed) {
    const nightFactor = Math.max(0.12, 1 - daylight);
    for (const s of this.world.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(210, 236, 255, ${(twinkle * nightFactor * 0.7).toFixed(3)})`;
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

  drawWhales(ctx, elapsed) {
    for (const w of this.world.whales) {
      const heading = Math.atan2(w.vy || Math.sin(w.angle), w.vx || Math.cos(w.angle));
      const ripple = 1 + 0.08 * Math.sin(elapsed * 2.2 + w.phase);

      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(heading);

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

  drawFlora(ctx, daylight, elapsed) {
    const glowBoost = 0.65 + (1 - daylight) * 0.35;
    for (const f of this.world.flora) {
      const r = 2 + (f.energy / 100) * 4.2;
      const p = 0.84 + 0.16 * Math.sin(elapsed * 2 + f.phase);
      ctx.fillStyle = `hsla(${f.hue}, 82%, 70%, ${(0.75 * glowBoost).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawLeyLines(ctx, elapsed) {
    const awakened = (this.world.obelisks || []).filter((o) => o.awakened);
    if (awakened.length < 2) return;
    const isResonance = Boolean(this.world.resonanceActive);
    ctx.save();
    for (let i = 0; i < awakened.length; i++) {
      const a = awakened[i];
      const nextList = isResonance ? awakened.slice(i + 1) : [awakened[(i + 1) % awakened.length]];
      for (const b of nextList) {
        if (!b || a === b) continue;
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        if (isResonance) {
          grad.addColorStop(0, "rgba(255, 214, 128, 0.34)");
          grad.addColorStop(0.5, "rgba(92, 225, 230, 0.42)");
          grad.addColorStop(1, "rgba(182, 140, 255, 0.34)");
        } else {
          grad.addColorStop(0, "rgba(92, 225, 230, 0.24)");
          grad.addColorStop(1, "rgba(182, 140, 255, 0.24)");
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = isResonance ? 1.8 : 1.25;
        ctx.setLineDash([6, 8]);
        ctx.lineDashOffset = -elapsed * (isResonance ? 28 : 16);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // 流动光珠
        const t = ((elapsed * (isResonance ? 0.36 : 0.22) + i * 0.27) % 1);
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + (b.y - a.y) * t;
        ctx.setLineDash([]);
        ctx.fillStyle = isResonance ? "rgba(255, 236, 170, 0.9)" : "rgba(130, 240, 255, 0.8)";
        ctx.beginPath();
        ctx.arc(px, py, isResonance ? 2.8 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawStarfalls(ctx, elapsed) {
    for (const sf of this.world.starfalls || []) {
      const lifeRatio = Math.max(0.15, sf.energy / sf.maxEnergy);
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 3.4 + sf.phase);
      const r = 16 * lifeRatio * pulse;

      // 星陨晶脉辐射光晕
      const aura = ctx.createRadialGradient(sf.x, sf.y, 1, sf.x, sf.y, r * 2.8);
      aura.addColorStop(0, `hsla(${sf.hue}, 95%, 82%, ${(0.52 * lifeRatio).toFixed(3)})`);
      aura.addColorStop(0.45, `hsla(${sf.hue}, 90%, 66%, ${(0.22 * lifeRatio).toFixed(3)})`);
      aura.addColorStop(1, `hsla(${sf.hue}, 90%, 66%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(sf.x, sf.y, r * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // 晶簇棱角
      ctx.save();
      ctx.translate(sf.x, sf.y);
      ctx.rotate(sf.phase);
      ctx.fillStyle = `hsla(${sf.hue}, 95%, 86%, ${(0.88 * lifeRatio).toFixed(3)})`;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, -1.6);
        ctx.lineTo(8.5 * lifeRatio * pulse, 0);
        ctx.lineTo(0, 1.6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 2.4 * lifeRatio, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawObelisks(ctx, daylight, elapsed) {
    for (const ob of this.world.obelisks || []) {
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 2.2 + ob.pulsePhase);
      const pct = Math.max(0, Math.min(1, ob.progress / ob.maxProgress));
      const baseAlpha = ob.awakened ? 0.95 : 0.65 + (1 - daylight) * 0.25;

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 觉醒时柔和的垂直星光光柱
      if (ob.awakened || ob.awakenGlow > 0.02) {
        const beamH = 68 + ob.awakenGlow * 55;
        const beamGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
        const col = this.world.resonanceActive ? "255, 224, 148" : "104, 232, 255";
        beamGrad.addColorStop(0, `rgba(${col}, ${(0.28 + ob.awakenGlow * 0.35).toFixed(3)})`);
        beamGrad.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-4, -beamH);
        ctx.lineTo(4, -beamH);
        ctx.lineTo(10, 0);
        ctx.closePath();
        ctx.fill();
      }

      // 底座灵光晕
      const auraR = ob.awakened ? 36 * pulse : 24 + pct * 8;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      if (ob.awakened) {
        aura.addColorStop(0, this.world.resonanceActive ? "rgba(255, 218, 128, 0.55)" : "rgba(104, 235, 255, 0.48)");
        aura.addColorStop(0.55, "rgba(162, 134, 255, 0.2)");
        aura.addColorStop(1, "rgba(92, 225, 230, 0)");
      } else {
        aura.addColorStop(0, `rgba(140, 185, 235, ${(0.22 + pct * 0.2).toFixed(3)})`);
        aura.addColorStop(1, "rgba(92, 140, 220, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 石台基座
      ctx.fillStyle = ob.awakened ? "rgba(44, 62, 92, 0.94)" : "rgba(30, 40, 58, 0.9)";
      ctx.strokeStyle = ob.awakened ? "rgba(130, 236, 255, 0.72)" : "rgba(154, 182, 214, 0.36)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 3, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 共鸣进度环
      if (!ob.awakened && pct > 0.01) {
        ctx.strokeStyle = "rgba(92, 225, 230, 0.78)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 1, 16, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
      } else if (ob.awakened) {
        ctx.strokeStyle = this.world.resonanceActive ? "rgba(255, 216, 128, 0.65)" : "rgba(92, 225, 230, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, -10, 17 * pulse, 6.5, Math.sin(elapsed * 0.9 + ob.pulsePhase) * 0.16, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 方尖碑塔身
      ctx.fillStyle = ob.awakened ? "rgba(214, 244, 255, 0.94)" : `rgba(128, 146, 174, ${baseAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(5.5, 2);
      ctx.lineTo(-5.5, 2);
      ctx.closePath();
      ctx.fill();

      // 碑面阴刻棱线
      ctx.fillStyle = ob.awakened ? "rgba(92, 225, 230, 0.85)" : "rgba(62, 78, 106, 0.78)";
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(5.5, 2);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fill();

      // 悬浮符文印记
      const bob = Math.sin(elapsed * 2.8 + ob.pulsePhase) * 2.2;
      ctx.font = "11px 'PingFang SC', 'Segoe UI Symbol', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ob.awakened ? (this.world.resonanceActive ? "#ffe39a" : "#9cf6ff") : "rgba(176, 206, 238, 0.55)";
      ctx.fillText(ob.glyph || "◈", 0, -25 + bob);

      // 名称标签
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awakened ? "rgba(235, 250, 255, 0.94)" : "rgba(182, 202, 228, 0.74)";
      ctx.fillText(ob.name, 0, 20);

      ctx.restore();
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

      // 进阶城邦环绕光塔节点
      if (st.tier >= 2) {
        const nodes = st.tier === 3 ? 3 : 2;
        ctx.strokeStyle = "rgba(92, 225, 230, 0.38)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(st.x, st.y, r * 0.62, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < nodes; i++) {
          const a = elapsed * (st.tier === 3 ? 0.55 : 0.35) + (i * Math.PI * 2) / nodes + st.pulse;
          const nx = st.x + Math.cos(a) * r;
          const ny = st.y + Math.sin(a) * r;
          ctx.fillStyle = "#9cf4ff";
          ctx.beginPath();
          ctx.arc(nx, ny, 2.2, 0, Math.PI * 2);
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
      ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : "#ffbe6b";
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
    for (const l of this.world.lanterns || []) {
      const alpha = Math.max(0, Math.min(1, l.life / 2.2));
      const hue = l.hue || 38;
      const g = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, 11);
      g.addColorStop(0, `hsla(${hue}, 100%, 82%, ${(0.8 * alpha).toFixed(3)})`);
      g.addColorStop(1, `hsla(${hue}, 95%, 65%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${hue}, 100%, 92%, ${(0.9 * alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 1.9 + 0.3 * Math.sin(elapsed * 5 + l.phase), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMeteors(ctx) {
    for (const m of this.world.meteors || []) {
      if (m.trail && m.trail.length > 1) {
        const tail = m.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, m.x, m.y);
        grad.addColorStop(0, `hsla(${m.hue}, 95%, 72%, 0)`);
        grad.addColorStop(0.65, `hsla(${m.hue}, 95%, 76%, 0.48)`);
        grad.addColorStop(1, `hsla(${m.hue}, 100%, 94%, 0.96)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.size * 1.15;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let i = 1; i < m.trail.length; i++) {
          ctx.lineTo(m.trail[i].x, m.trail[i].y);
        }
        ctx.stroke();
      }
      const glow = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, m.size * 5);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      glow.addColorStop(0.35, `hsla(${m.hue}, 95%, 78%, 0.65)`);
      glow.addColorStop(1, `hsla(${m.hue}, 95%, 78%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size * 5, 0, Math.PI * 2);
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
      const hue = p.hue !== undefined ? p.hue : 182;
      ctx.strokeStyle = `hsla(${hue}, 88%, 74%, ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawAmbientMotes(ctx, elapsed) {
    const s = this.world.season;
    const palette = s === 0
      ? "rgba(255, 206, 224," // 萌芽：落樱浅粉
      : s === 1
      ? "rgba(255, 220, 132," // 炽光：暖金光尘
      : s === 2
      ? "rgba(216, 240, 255," // 霜晶：冰蓝雪絮
      : "rgba(176, 168, 255,"; // 星寂：星辉微尘
    for (const m of this.world.ambientMotes || []) {
      const tw = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + m.phase);
      ctx.fillStyle = `${palette} ${(m.alpha * tw * 0.55).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCelestialGlow(ctx, w, h, daylight, elapsed) {
    const t = this.world.timeOfDay;
    const solisAngle = (t - 0.15) * Math.PI * 2;
    const sx = w * (0.5 + 0.42 * Math.cos(solisAngle + Math.PI));
    const sy = h * (0.04 + 0.1 * (1 - Math.sin(solisAngle)));
    const solisAlpha = Math.max(0, daylight * 0.16);
    if (solisAlpha > 0.01) {
      const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, w * 0.24);
      g.addColorStop(0, `rgba(255, 212, 136, ${solisAlpha.toFixed(3)})`);
      g.addColorStop(1, "rgba(255, 190, 100, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h * 0.55);
    }

    const velaAlpha = Math.max(0, (1 - daylight) * 0.18);
    if (velaAlpha > 0.01) {
      const vx = w * (0.5 - 0.38 * Math.cos(solisAngle + Math.PI));
      const vy = h * (0.06 + 0.04 * Math.sin(elapsed * 0.15));
      const g = ctx.createRadialGradient(vx, vy, 8, vx, vy, w * 0.22);
      g.addColorStop(0, `rgba(116, 224, 255, ${velaAlpha.toFixed(3)})`);
      g.addColorStop(1, "rgba(116, 224, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h * 0.5);
    }
  }

  drawAurora(ctx, w, h, elapsed) {
    const strength = this.world.getAuroraStrength();
    if (strength <= 0.02) return;
    const s = this.world.season;
    const colors = s === 0
      ? ["94, 230, 168", "92, 225, 230"]
      : s === 1
      ? ["255, 168, 128", "255, 214, 126"]
      : s === 2
      ? ["148, 224, 255", "182, 140, 255"]
      : ["156, 126, 255", "92, 225, 230"];

    ctx.save();
    for (let r = 0; r < 2; r++) {
      ctx.beginPath();
      const baseY = h * (0.14 + r * 0.08);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= w; x += 48) {
        const y = baseY + Math.sin(x * 0.0045 + elapsed * 0.28 + r * 1.9) * 26 + Math.cos(x * 0.009 - elapsed * 0.18) * 12;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY + 120);
      ctx.lineTo(0, baseY + 120);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - 24, 0, baseY + 115);
      grad.addColorStop(0, `rgba(${colors[r]}, 0)`);
      grad.addColorStop(0.35, `rgba(${colors[r]}, ${(0.11 * strength).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${colors[r]}, 0)`);
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  drawSelection(ctx, e, elapsed) {
    const baseR =
      e.type === "whale" ? 56 :
      e.type === "obelisk" ? 34 :
      e.type === "starfall" ? 24 :
      e.type === "settlement" ? 28 : 18;
    ctx.strokeStyle = e.type === "obelisk" && e.awakened ? "#ffd884" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;