// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星碑觉醒与穹光回响）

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

    // 昼夜天光与晨昏余晖遮罩
    const nightAlpha = (1 - daylight) * 0.48;
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha})`;
    ctx.fillRect(0, 0, w, h);
    const duskFactor = Math.max(0, 1 - Math.abs(daylight - 0.5) * 4.5);
    if (duskFactor > 0.02) {
      ctx.fillStyle = `rgba(255, 146, 86, ${(duskFactor * 0.08).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 星空、海面涟漪、巨兽与生态文明
    this.drawStars(ctx, daylight, elapsed);
    this.drawRipples(ctx);
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawConstellation(ctx, elapsed);
    this.drawRelics(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawClouds(ctx, daylight);
    this.drawAmbientMotes(ctx, elapsed);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间天穹：四季极光缎带与双星轨迹
    this.drawAurora(ctx, w, h, elapsed);
    this.drawCelestialBodies(ctx, w, h, elapsed);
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

  drawSettlements(ctx, daylight, elapsed) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * 2.0);
      aura.addColorStop(0, "rgba(255, 206, 118, 0.42)");
      aura.addColorStop(1, "rgba(255, 206, 118, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * 2.0 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 204, 108, 0.62)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      if (st.tier >= 2) {
        ctx.strokeStyle = "rgba(92, 225, 230, 0.45)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(st.x, st.y, r * 0.64, 0, Math.PI * 2);
        ctx.stroke();
        // 双翼辅助晶塔
        ctx.fillStyle = "rgba(180, 240, 255, 0.85)";
        ctx.fillRect(st.x - r * 0.52 - 1.5, st.y - 7, 3, 9);
        ctx.fillRect(st.x + r * 0.52 - 1.5, st.y - 7, 3, 9);
      }

      if (st.tier >= 3) {
        // 3阶晶塔城：旋转符文外环与中央光塔尖
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(elapsed * 0.35 + st.pulse);
        ctx.strokeStyle = "rgba(255, 226, 138, 0.48)";
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        ctx.fillStyle = "#ffe89e";
        ctx.beginPath();
        ctx.moveTo(st.x, st.y - 16);
        ctx.lineTo(st.x + 4, st.y - 2);
        ctx.lineTo(st.x, st.y + 4);
        ctx.lineTo(st.x - 4, st.y - 2);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = "#ffd37a";
      ctx.beginPath();
      ctx.arc(st.x, st.y, 3.6 + st.tier * 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.92)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, st.x, st.y - r - 8);
    }
  }

  drawRipples(ctx) {
    for (const rp of this.world.ripples || []) {
      ctx.strokeStyle = `rgba(128, 220, 255, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.radius, rp.radius * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawConstellation(ctx, elapsed) {
    const awakened = (this.world.relics || []).filter((r) => r.awakened);
    if (awakened.length < 2) return;
    const isFull = this.world.constellationActive;

    // 按质心极角排序连成优美星环
    const cx = awakened.reduce((a, r) => a + r.x, 0) / awakened.length;
    const cy = awakened.reduce((a, r) => a + r.y, 0) / awakened.length;
    const ordered = [...awakened].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    const count = isFull ? ordered.length : ordered.length - 1;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const a = ordered[i];
      const b = ordered[(i + 1) % ordered.length];
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      const baseAlpha = isFull ? 0.56 : 0.24;
      grad.addColorStop(0, `rgba(255, 226, 138, ${baseAlpha})`);
      grad.addColorStop(0.5, `rgba(92, 225, 230, ${(baseAlpha * 1.1).toFixed(3)})`);
      grad.addColorStop(1, `rgba(182, 140, 255, ${baseAlpha})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = isFull ? 2.1 : 1.15;
      ctx.setLineDash(isFull ? [] : [6, 7]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // 沿星阵连线缓缓游动的流光星珠
      const t = (elapsed * (isFull ? 0.28 : 0.14) + i * 0.27) % 1;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      ctx.fillStyle = isFull ? "rgba(255, 240, 178, 0.92)" : "rgba(155, 235, 255, 0.72)";
      ctx.beginPath();
      ctx.arc(px, py, isFull ? 2.8 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawRelics(ctx, daylight, elapsed) {
    for (const r of this.world.relics || []) {
      const pulse = 0.88 + 0.12 * Math.sin(r.pulsePhase);
      ctx.save();
      ctx.translate(r.x, r.y);

      // 底座：玄武石阵或晶簇浅海星坛
      if (r.style === "sanctum") {
        ctx.strokeStyle = r.awakened ? "rgba(92, 225, 230, 0.55)" : "rgba(120, 175, 215, 0.3)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(42, 46, 72, 0.85)";
        ctx.strokeStyle = r.awakened ? "rgba(255, 214, 102, 0.52)" : "rgba(145, 165, 200, 0.28)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 4, 14, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (r.awakened) {
        // 冲天星光柱
        const beamH = 110 + Math.sin(elapsed * 2 + r.pulsePhase) * 8;
        const beamGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
        beamGrad.addColorStop(0, `rgba(255, 228, 148, ${(r.beamAlpha * 0.55).toFixed(3)})`);
        beamGrad.addColorStop(0.45, `rgba(92, 225, 230, ${(r.beamAlpha * 0.26).toFixed(3)})`);
        beamGrad.addColorStop(1, "rgba(182, 140, 255, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(-19, -beamH);
        ctx.lineTo(19, -beamH);
        ctx.lineTo(7, 0);
        ctx.closePath();
        ctx.fill();

        // 柔和地面星辉
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 36 * pulse);
        glow.addColorStop(0, "rgba(255, 224, 130, 0.45)");
        glow.addColorStop(0.5, "rgba(92, 225, 230, 0.22)");
        glow.addColorStop(1, "rgba(92, 225, 230, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 36 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // 旋转符文外环
        ctx.save();
        ctx.rotate(elapsed * 0.65 + r.pulsePhase);
        ctx.strokeStyle = "rgba(255, 226, 138, 0.62)";
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 21, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        // 沉睡时的弱脉络光晕与共鸣进度弧
        const dimGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        dimGlow.addColorStop(0, `rgba(130, 145, 235, ${(0.18 * pulse).toFixed(3)})`);
        dimGlow.addColorStop(1, "rgba(130, 145, 235, 0)");
        ctx.fillStyle = dimGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        if (r.resonance > 0.5) {
          ctx.strokeStyle = "rgba(92, 225, 230, 0.85)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 19, -Math.PI / 2, -Math.PI / 2 + (Math.min(100, r.resonance) / 100) * Math.PI * 2);
          ctx.stroke();
        }
      }

      // 尖碑石身
      ctx.fillStyle = r.awakened ? "#dde8fa" : "#515f82";
      ctx.strokeStyle = r.awakened ? "#ffe28a" : "rgba(155, 180, 220, 0.45)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(5.8, -5);
      ctx.lineTo(7, 5);
      ctx.lineTo(-7, 5);
      ctx.lineTo(-5.8, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 碑面星纹符线
      ctx.strokeStyle = r.awakened ? "#ffe28a" : `rgba(128, 196, 255, ${(0.35 + 0.35 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(0, 2);
      ctx.stroke();

      // 碑顶晶核
      ctx.fillStyle = r.awakened ? "#fff4be" : "#8ab4ff";
      ctx.beginPath();
      ctx.arc(0, -21, r.awakened ? 2.6 : 1.7, 0, Math.PI * 2);
      ctx.fill();

      // 铭牌
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = r.awakened
        ? "rgba(255, 241, 196, 0.96)"
        : `rgba(195, 215, 245, ${(0.68 + (1 - daylight) * 0.24).toFixed(2)})`;
      ctx.fillText(r.awakened ? `✦ ${r.name}` : r.name, 0, 19);

      ctx.restore();
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns || []) {
      const fade = Math.max(0, Math.min(1, l.life / (l.maxLife || 12)));
      const hue = l.hue || 42;
      const flicker = 0.86 + 0.14 * Math.sin(elapsed * 6 + l.phase);
      const glow = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 12);
      glow.addColorStop(0, `hsla(${hue}, 100%, 78%, ${(0.72 * fade * flicker).toFixed(3)})`);
      glow.addColorStop(1, `hsla(${hue}, 100%, 60%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${hue}, 96%, 88%, ${(0.95 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(l.x, l.y, 2.2, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAmbientMotes(ctx, elapsed) {
    const s = this.world.season;
    for (const m of this.world.ambientMotes || []) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * 2.2 + m.phase);
      if (s === 0) ctx.fillStyle = `rgba(170, 250, 210, ${(twinkle * 0.42).toFixed(3)})`;
      else if (s === 1) ctx.fillStyle = `rgba(255, 212, 118, ${(twinkle * 0.55).toFixed(3)})`;
      else if (s === 2) ctx.fillStyle = `rgba(220, 240, 255, ${(twinkle * 0.58).toFixed(3)})`;
      else ctx.fillStyle = `rgba(192, 165, 255, ${(twinkle * 0.46).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAurora(ctx, w, h, elapsed) {
    const strength = this.world.getAuroraStrength();
    if (strength <= 0.02) return;
    const palettes = [
      ["rgba(94, 230, 168,", "rgba(92, 225, 230,"],   // 萌芽季
      ["rgba(255, 190, 107,", "rgba(255, 128, 168,"], // 炽光季
      ["rgba(128, 225, 255,", "rgba(182, 175, 255,"], // 霜晶季
      ["rgba(182, 140, 255,", "rgba(92, 225, 230,"]   // 星寂季
    ];
    const [c1, c2] = palettes[this.world.season] || palettes[0];
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.14 + band * 0.09);
      const grad = ctx.createLinearGradient(0, baseY - 38, 0, baseY + 56);
      grad.addColorStop(0, `${band === 0 ? c1 : c2} 0)`);
      grad.addColorStop(0.45, `${band === 0 ? c1 : c2} ${(0.12 * strength).toFixed(3)})`);
      grad.addColorStop(1, `${band === 0 ? c1 : c2} 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + 46);
      for (let x = 0; x <= w; x += 64) {
        const wave = Math.sin(x * 0.0045 + elapsed * 0.45 + band * 2.1) * 26 + Math.cos(x * 0.002 + elapsed * 0.25) * 14;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(w, baseY + 64);
      ctx.lineTo(0, baseY + 64);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawCelestialBodies(ctx, w, h) {
    const t = this.world.timeOfDay;
    const drawOrb = (phase, coreColor, glowColor, radius) => {
      const angle = (phase - 0.5) * Math.PI;
      const x = w * 0.5 + Math.sin(angle) * w * 0.38;
      const y = h * 0.16 - Math.cos(angle) * h * 0.08 + 26;
      const vis = Math.max(0, Math.cos(angle));
      if (vis < 0.08) return;
      const grad = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 3.2);
      grad.addColorStop(0, glowColor.replace("ALPHA", (vis * 0.42).toFixed(3)));
      grad.addColorStop(1, glowColor.replace("ALPHA", "0"));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = coreColor;
      ctx.globalAlpha = vis * 0.58;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    drawOrb(t, "#ffe9b0", "rgba(255, 198, 108, ALPHA)", 11);
    drawOrb((t + 0.5) % 1, "#bff6ff", "rgba(108, 224, 255, ALPHA)", 9);
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      ctx.fillStyle = k.state === "朝圣星碑" ? "#ffe28a" : (k.carrying > 0 ? "#5ce1e6" : "#ffbe6b");
      ctx.beginPath();
      ctx.arc(k.x, k.y, k.state === "朝圣星碑" ? 2.7 : 2.3, 0, Math.PI * 2);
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
      if (p.color === "gold") ctx.strokeStyle = `rgba(255, 224, 130, ${(p.alpha * 0.92).toFixed(3)})`;
      else if (p.color === "violet") ctx.strokeStyle = `rgba(182, 140, 255, ${(p.alpha * 0.85).toFixed(3)})`;
      else ctx.strokeStyle = `rgba(92, 225, 230, ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = p.color === "gold" ? 2.8 : 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "relic" ? 30 : (e.type === "settlement" ? 28 : 18));
    ctx.strokeStyle = e.type === "relic" ? "#ffe28a" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;