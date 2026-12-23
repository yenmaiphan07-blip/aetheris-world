// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星碑觉醒 · 流光陨夜）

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
            r = 32 + t * 26 + m * 10;
            g = 104 + t * 46 + m * 14;
            b = 88 + t * 20;
          } else if (s === 1) {
            r = 84 + t * 44 + m * 10;
            g = 122 + t * 42 + m * 12;
            b = 58 + t * 18;
          } else if (s === 2) {
            r = 92 + t * 38;
            g = 124 + t * 34;
            b = 154 + t * 30;
          } else {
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

    // 昼夜天光与晨昏暖晕遮罩
    const nightAlpha = (1 - daylight) * 0.46;
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha})`;
    ctx.fillRect(0, 0, w, h);

    const tod = this.world.timeOfDay;
    if ((tod >= 0.16 && tod <= 0.34) || (tod >= 0.66 && tod <= 0.84)) {
      const dist = tod < 0.5 ? Math.abs(tod - 0.25) / 0.09 : Math.abs(tod - 0.75) / 0.09;
      const twilight = Math.max(0, 1 - dist);
      const wash = ctx.createRadialGradient(w * 0.5, h * 0.12, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      wash.addColorStop(0, tod < 0.5 ? `rgba(255, 198, 118, ${(0.16 * twilight).toFixed(3)})` : `rgba(255, 118, 142, ${(0.17 * twilight).toFixed(3)})`);
      wash.addColorStop(1, "rgba(255, 140, 120, 0)");
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);
    }

    this.drawStars(ctx, daylight, elapsed);
    this.drawConstellationLines(ctx, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawStarShards(ctx, elapsed);
    this.drawObelisks(ctx, daylight, elapsed);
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

    // 屏幕空间极光缎带（晨昏与灵夜降临）
    this.drawAurora(ctx, w, h, elapsed);

    ctx.restore();
  }

  drawAurora(ctx, w, h, elapsed) {
    const strength = this.world.getAuroraStrength();
    if (strength <= 0.02) return;

    const palettes = [
      ["rgba(92, 225, 230, ", "rgba(94, 230, 168, "],
      ["rgba(255, 190, 107, ", "rgba(92, 225, 230, "],
      ["rgba(165, 210, 255, ", "rgba(182, 140, 255, "],
      ["rgba(182, 140, 255, ", "rgba(92, 225, 230, "]
    ];
    const [c1, c2] = palettes[this.world.season] || palettes[0];

    ctx.save();
    for (let band = 0; band < 2; band++) {
      const yBase = h * (0.14 + band * 0.11);
      const amp = 24 + band * 14;
      const grad = ctx.createLinearGradient(0, yBase - 42, 0, yBase + 64);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.5, `${band === 0 ? c1 : c2}${(strength * (band === 0 ? 0.16 : 0.11)).toFixed(3)})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, yBase + 64);
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const px = (i / steps) * w;
        const wave = Math.sin(i * 0.42 + elapsed * 0.35 + band * 2.1) * amp
          + Math.sin(i * 0.21 - elapsed * 0.22) * 14;
        ctx.lineTo(px, yBase + wave);
      }
      ctx.lineTo(w, yBase + 64);
      ctx.closePath();
      ctx.fill();
    }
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

  drawConstellationLines(ctx, elapsed) {
    const awakened = (this.world.obelisks || []).filter((o) => o.awakened);
    if (awakened.length < 2) return;

    ctx.save();
    const pulse = 0.22 + 0.12 * Math.sin(elapsed * 1.6);
    const strong = this.world.allObelisksAwakened;
    ctx.strokeStyle = strong
      ? `rgba(255, 224, 150, ${(pulse + 0.16).toFixed(3)})`
      : `rgba(128, 232, 255, ${pulse.toFixed(3)})`;
    ctx.lineWidth = strong ? 1.8 : 1.2;
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -elapsed * 14;

    for (let i = 0; i < awakened.length; i++) {
      const a = awakened[i];
      for (let j = i + 1; j < awakened.length; j++) {
        const b = awakened[j];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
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
      // 荧光尾迹涟漪
      if (Array.isArray(w.wake)) {
        for (const pt of w.wake) {
          const ratio = Math.max(0, pt.life / pt.maxLife);
          const rad = 10 + (1 - ratio) * 32;
          ctx.strokeStyle = `rgba(120, 215, 255, ${(ratio * 0.24).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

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

      // 胸鳍
      const finWave = Math.sin(elapsed * 1.8 + w.phase) * 2.5;
      ctx.fillStyle = "rgba(195, 226, 255, 0.62)";
      ctx.beginPath();
      ctx.moveTo(8, -7);
      ctx.quadraticCurveTo(0, -21 + finWave, -10, -14 + finWave);
      ctx.quadraticCurveTo(-2, -9, 2, -6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(8, 7);
      ctx.quadraticCurveTo(0, 21 - finWave, -10, 14 - finWave);
      ctx.quadraticCurveTo(-2, 9, 2, 6);
      ctx.closePath();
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

      // 背部星斑
      ctx.fillStyle = "rgba(142, 246, 255, 0.9)";
      for (const sx of [13, 5, -3, -10]) {
        ctx.beginPath();
        ctx.arc(sx, Math.sin(sx + elapsed * 1.5) * 1.2, 1.35, 0, Math.PI * 2);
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
      if (f.energy > 65) {
        ctx.fillStyle = `hsla(${f.hue}, 85%, 72%, ${(0.18 * glowBoost).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 2.1 * p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${f.hue}, 82%, 70%, ${(0.75 * glowBoost).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStarShards(ctx, elapsed) {
    for (const sh of this.world.starShards || []) {
      const twinkle = 0.78 + 0.22 * Math.sin(elapsed * 5.2 + sh.phase);
      const fade = Math.min(1, sh.life / 12);
      const sz = (4.2 + (sh.energy / sh.maxEnergy) * 2.8) * twinkle;

      ctx.save();
      ctx.translate(sh.x, sh.y);

      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, sz * 3.2);
      halo.addColorStop(0, `hsla(${sh.hue}, 95%, 82%, ${(0.45 * fade).toFixed(3)})`);
      halo.addColorStop(1, `hsla(${sh.hue}, 95%, 72%, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, sz * 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${sh.hue}, 95%, 90%, ${(0.95 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, -sz);
      ctx.lineTo(sz * 0.36, -sz * 0.36);
      ctx.lineTo(sz, 0);
      ctx.lineTo(sz * 0.36, sz * 0.36);
      ctx.lineTo(0, sz);
      ctx.lineTo(-sz * 0.36, sz * 0.36);
      ctx.lineTo(-sz, 0);
      ctx.lineTo(-sz * 0.36, -sz * 0.36);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  drawObelisks(ctx, daylight, elapsed) {
    for (const ob of this.world.obelisks || []) {
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 2.6 + ob.phase);
      const chargeFrac = Math.max(0, Math.min(1, ob.charge / 100));

      ctx.save();
      ctx.translate(ob.x, ob.y);

      if (ob.awakened) {
        // 赐福光环
        const auraR = 46 * pulse;
        const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR);
        aura.addColorStop(0, "rgba(130, 245, 255, 0.42)");
        aura.addColorStop(0.45, "rgba(182, 140, 255, 0.18)");
        aura.addColorStop(1, "rgba(92, 225, 230, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();

        // 垂直天穹光柱
        const beamGrad = ctx.createLinearGradient(0, 0, 0, -68);
        beamGrad.addColorStop(0, "rgba(155, 245, 255, 0.32)");
        beamGrad.addColorStop(0.6, "rgba(255, 226, 152, 0.14)");
        beamGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(-14, -68);
        ctx.lineTo(14, -68);
        ctx.lineTo(6, -4);
        ctx.closePath();
        ctx.fill();

        // 旋转符文环
        ctx.save();
        ctx.rotate(elapsed * 0.55 + ob.phase);
        ctx.strokeStyle = "rgba(255, 226, 148, 0.62)";
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        // 沉睡时的微弱底辉与充能弧
        const dim = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        dim.addColorStop(0, "rgba(168, 138, 255, 0.24)");
        dim.addColorStop(1, "rgba(168, 138, 255, 0)");
        ctx.fillStyle = dim;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();

        if (chargeFrac > 0.02) {
          ctx.strokeStyle = "rgba(130, 232, 255, 0.65)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 16, -Math.PI / 2, -Math.PI / 2 + chargeFrac * Math.PI * 2);
          ctx.stroke();
        }
      }

      // 石质基座
      ctx.fillStyle = ob.awakened ? "rgba(62, 82, 118, 0.92)" : "rgba(44, 56, 82, 0.88)";
      ctx.strokeStyle = ob.awakened ? "rgba(160, 242, 255, 0.8)" : "rgba(160, 180, 220, 0.4)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(11, -3);
      ctx.lineTo(11, 5);
      ctx.lineTo(0, 10);
      ctx.lineTo(-11, 5);
      ctx.lineTo(-11, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 方尖晶碑塔身
      const spireGrad = ctx.createLinearGradient(0, -24, 0, 4);
      if (ob.awakened) {
        spireGrad.addColorStop(0, "#fff2c2");
        spireGrad.addColorStop(0.55, "#74f0ff");
        spireGrad.addColorStop(1, "#6f5ce6");
      } else {
        spireGrad.addColorStop(0, "#9ab0d8");
        spireGrad.addColorStop(0.6, "#5d6a96");
        spireGrad.addColorStop(1, "#2f3a59");
      }
      ctx.fillStyle = spireGrad;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(5.5, -4);
      ctx.lineTo(0, 4);
      ctx.lineTo(-5.5, -4);
      ctx.closePath();
      ctx.fill();

      // 碑面微光核心
      ctx.fillStyle = ob.awakened ? "#ffffff" : "rgba(160, 225, 255, 0.5)";
      ctx.beginPath();
      ctx.arc(0, -11, ob.awakened ? 2.6 : 1.5, 0, Math.PI * 2);
      ctx.fill();

      // 标题标签
      const labelAlpha = ob.awakened ? 0.94 : (0.58 + (1 - daylight) * 0.22);
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awakened
        ? `rgba(255, 236, 178, ${labelAlpha.toFixed(2)})`
        : `rgba(198, 212, 240, ${labelAlpha.toFixed(2)})`;
      ctx.textAlign = "center";
      ctx.fillText(ob.awakened ? `✦ ${ob.name}` : ob.name, 0, 22);

      ctx.restore();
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

      ctx.strokeStyle = st.tier >= 3 ? "rgba(130, 240, 255, 0.72)" : "rgba(255, 204, 108, 0.65)";
      ctx.lineWidth = st.tier >= 2 ? 2.1 : 1.7;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      if (st.tier >= 2) {
        ctx.strokeStyle = "rgba(255, 220, 145, 0.36)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(st.x, st.y, r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 中心晶塔菱形核心
      const core = 4.2 + st.tier * 1.4;
      ctx.fillStyle = st.tier >= 3 ? "#b8f7ff" : "#ffd37a";
      ctx.beginPath();
      ctx.moveTo(st.x, st.y - core);
      ctx.lineTo(st.x + core * 0.72, st.y);
      ctx.lineTo(st.x, st.y + core);
      ctx.lineTo(st.x - core * 0.72, st.y);
      ctx.closePath();
      ctx.fill();

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.94)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, st.x, st.y - r - 6);
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      if (k.carryingStar) {
        ctx.fillStyle = "rgba(142, 246, 255, 0.38)";
        ctx.beginPath();
        ctx.arc(k.x, k.y, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e2fcff";
      } else {
        ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : "#ffbe6b";
      }
      ctx.beginPath();
      ctx.arc(k.x, k.y, k.carryingStar ? 2.8 : 2.3, 0, Math.PI * 2);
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
      const fade = Math.max(0, Math.min(1, l.life / (l.maxLife || 8)));
      const flicker = 0.8 + 0.2 * Math.sin(elapsed * 5 + l.phase);
      const r = (l.size || 2.4) * flicker;
      ctx.save();
      ctx.globalAlpha = fade * 0.88;
      ctx.fillStyle = "rgba(255, 206, 128, 0.28)";
      ctx.beginPath();
      ctx.arc(l.x, l.y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = l.color || "#ffcf7a";
      ctx.beginPath();
      ctx.arc(l.x, l.y, r, 0, Math.PI * 2);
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

  drawMeteors(ctx) {
    for (const m of this.world.meteors || []) {
      const dx = m.tx - m.sx;
      const dy = m.ty - m.sy;
      const len = Math.max(1, Math.hypot(dx, dy));
      const tailLen = Math.min(82, len * 0.36);
      const tailX = m.x - (dx / len) * tailLen;
      const tailY = m.y - (dy / len) * tailLen;

      const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
      grad.addColorStop(0, "rgba(110, 210, 255, 0)");
      grad.addColorStop(0.55, "rgba(145, 232, 255, 0.58)");
      grad.addColorStop(1, "rgba(255, 244, 210, 0.96)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = m.manual ? 3.2 : 2.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();

      ctx.fillStyle = "#fff8e0";
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.manual ? 3.4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPulses(ctx) {
    for (const p of this.world.pulses) {
      if (p.color === "obelisk") {
        ctx.strokeStyle = `rgba(255, 224, 150, ${(p.alpha * 0.9).toFixed(3)})`;
        ctx.lineWidth = 3.0;
      } else if (p.color === "meteor") {
        ctx.strokeStyle = `rgba(195, 245, 255, ${(p.alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 2.0;
      } else {
        ctx.strokeStyle = `rgba(92, 225, 230, ${(p.alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = 2.4;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "obelisk" ? 30 : (e.type === "settlement" ? 28 : (e.type === "starShard" ? 14 : 18)));
    ctx.strokeStyle = e.type === "obelisk" && e.awakened ? "#ffe4a0" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;