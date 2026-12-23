// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星陨天象与远古遗迹）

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
    const aurora = this.world.getAuroraStrength();
    const eclipse = this.world.eclipseStrength || 0;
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

    // 昼夜天光与双星日食天幕遮罩
    const phase = this.world.timeOfDay;
    const duskGlow =
      phase >= 0.17 && phase < 0.31
        ? 1 - Math.abs(phase - 0.24) / 0.07
        : phase >= 0.68 && phase < 0.82
        ? 1 - Math.abs(phase - 0.75) / 0.07
        : 0;
    if (duskGlow > 0.01) {
      ctx.fillStyle = `rgba(255, 146, 92, ${(duskGlow * 0.13 * (1 - eclipse * 0.7)).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    const nightAlpha = (1 - daylight) * 0.46 + eclipse * 0.34;
    ctx.fillStyle = eclipse > 0.05
      ? `rgba(14, 8, 34, ${Math.min(0.72, nightAlpha).toFixed(3)})`
      : `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 星空、极光与双星日食日冕
    this.drawStars(ctx, daylight, eclipse, elapsed);
    if (aurora > 0.02 || eclipse > 0.05) {
      this.drawAurora(ctx, Math.max(aurora, eclipse * 0.9), elapsed, w, h);
    }
    if (eclipse > 0.02) {
      this.drawEclipseCorona(ctx, eclipse, elapsed, w, h);
    }

    this.drawWhales(ctx, elapsed);
    this.drawLeyLines(ctx, elapsed);
    this.drawFlora(ctx, daylight, eclipse, elapsed);
    this.drawStarfalls(ctx, elapsed);
    this.drawObelisks(ctx, daylight, eclipse, elapsed);
    this.drawSettlements(ctx, daylight, eclipse, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, eclipse, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawMeteors(ctx);
    this.drawClouds(ctx, daylight);
    this.drawParticles(ctx, elapsed);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();
    ctx.restore();
  }

  drawStars(ctx, daylight, eclipse, elapsed) {
    const nightFactor = Math.min(1, Math.max(0.12, 1 - daylight + eclipse * 0.85));
    for (const s of this.world.stars) {
      const twinkle = 0.42 + 0.58 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(218, 240, 255, ${(twinkle * nightFactor * 0.78).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * (1 + eclipse * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAurora(ctx, strength, elapsed, w, h) {
    const s = this.world.season;
    const palettes = [
      ["rgba(94, 230, 168, ", "rgba(92, 225, 230, "],
      ["rgba(255, 190, 107, ", "rgba(255, 110, 156, "],
      ["rgba(138, 210, 255, ", "rgba(182, 140, 255, "],
      ["rgba(150, 130, 255, ", "rgba(92, 225, 230, "]
    ];
    const [c1, c2] = palettes[s] || palettes[0];
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.14 + band * 0.11);
      const grad = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 65);
      const alpha = (band === 0 ? 0.18 : 0.12) * strength;
      grad.addColorStop(0, `${band === 0 ? c1 : c2}0)`);
      grad.addColorStop(0.5, `${band === 0 ? c1 : c2}${alpha.toFixed(3)})`);
      grad.addColorStop(1, `${band === 0 ? c1 : c2}0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + 55);
      for (let x = 0; x <= w + 40; x += 48) {
        const y = baseY + Math.sin(x * 0.0045 + elapsed * 0.38 + band * 2.1) * 26 + Math.cos(x * 0.009 - elapsed * 0.25) * 12;
        ctx.lineTo(x, y - 28);
      }
      ctx.lineTo(w + 40, baseY + 78);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawEclipseCorona(ctx, eclipse, elapsed, w, h) {
    const cx = w * 0.5;
    const cy = h * 0.17;
    const r = Math.min(w, h) * 0.055;
    const pulse = 1 + 0.05 * Math.sin(elapsed * 2.8);

    ctx.save();
    const outer = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 4.2 * pulse);
    outer.addColorStop(0, `rgba(255, 224, 150, ${(0.52 * eclipse).toFixed(3)})`);
    outer.addColorStop(0.28, `rgba(116, 228, 245, ${(0.28 * eclipse).toFixed(3)})`);
    outer.addColorStop(0.6, `rgba(156, 108, 255, ${(0.12 * eclipse).toFixed(3)})`);
    outer.addColorStop(1, "rgba(12, 8, 30, 0)");
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 4.2 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // 金环日冕与青冥月剪影
    ctx.strokeStyle = `rgba(255, 232, 174, ${(0.88 * eclipse).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.04, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(8, 12, 28, ${(0.95 * eclipse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(elapsed * 0.3) * 1.5, cy, r * 0.96, 0, Math.PI * 2);
    ctx.fill();

    // 钻石环星芒
    const fx = cx + r * 0.74;
    const fy = cy - r * 0.72;
    ctx.strokeStyle = `rgba(255, 250, 220, ${(0.7 * eclipse).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(fx - 12, fy); ctx.lineTo(fx + 12, fy);
    ctx.moveTo(fx, fy - 12); ctx.lineTo(fx, fy + 12);
    ctx.stroke();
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

  drawParticles(ctx, elapsed) {
    const s = this.world.season;
    for (const p of this.world.particles || []) {
      const twinkle = 0.6 + 0.4 * Math.sin(elapsed * p.speed * 2 + p.phase);
      const a = (p.alpha * twinkle).toFixed(3);
      if (s === 0) ctx.fillStyle = `rgba(166, 250, 212, ${a})`;
      else if (s === 1) ctx.fillStyle = `rgba(255, 218, 134, ${a})`;
      else if (s === 2) ctx.fillStyle = `rgba(222, 240, 255, ${a})`;
      else ctx.fillStyle = `rgba(192, 168, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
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

  drawLeyLines(ctx, elapsed) {
    const awake = (this.world.obelisks || []).filter((o) => o.awakened);
    if (awake.length < 2) return;
    const allDone = this.world.allAwakenedAnnounced;
    ctx.save();
    ctx.setLineDash([7, 9]);
    ctx.lineDashOffset = -elapsed * (allDone ? 34 : 20);
    for (let i = 0; i < awake.length; i++) {
      for (let j = i + 1; j < awake.length; j++) {
        const a = awake[i], b = awake[j];
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        const alpha = allDone ? 0.56 : 0.3;
        grad.addColorStop(0, `hsla(${a.hue}, 92%, 76%, ${alpha})`);
        grad.addColorStop(0.5, allDone ? "rgba(255, 224, 148, 0.62)" : "rgba(180, 242, 255, 0.25)");
        grad.addColorStop(1, `hsla(${b.hue}, 92%, 76%, ${alpha})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = allDone ? 2.0 : 1.3;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawFlora(ctx, daylight, eclipse, elapsed) {
    const glowBoost = Math.min(1.25, 0.65 + (1 - daylight) * 0.35 + eclipse * 0.45);
    for (const f of this.world.flora) {
      const r = (2 + (f.energy / 100) * 4.2) * (1 + eclipse * 0.25);
      const p = 0.84 + 0.16 * Math.sin(elapsed * 2 + f.phase);
      if (eclipse > 0.2 || f.energy > 78) {
        ctx.fillStyle = `hsla(${f.hue}, 88%, 74%, ${(0.18 * glowBoost).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * p * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${f.hue}, 82%, ${Math.min(88, 70 + eclipse * 14).toFixed(0)}%, ${(Math.min(1, 0.76 * glowBoost)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStarfalls(ctx, elapsed) {
    for (const sf of this.world.starfalls || []) {
      const pulse = 0.86 + 0.14 * Math.sin(elapsed * 3.8 + sf.phase);
      const scale = Math.max(0.55, sf.energy / sf.maxEnergy);
      const aura = ctx.createRadialGradient(sf.x, sf.y, 1, sf.x, sf.y, 24 * pulse);
      aura.addColorStop(0, `hsla(${sf.hue}, 96%, 78%, 0.45)`);
      aura.addColorStop(1, `hsla(${sf.hue}, 96%, 78%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(sf.x, sf.y, 24 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sf.x, sf.y);
      ctx.fillStyle = `hsla(${sf.hue}, 92%, 82%, 0.94)`;
      ctx.beginPath();
      ctx.moveTo(0, -10 * scale);
      ctx.lineTo(6 * scale, 0);
      ctx.lineTo(0, 5 * scale);
      ctx.lineTo(-6 * scale, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      ctx.beginPath();
      ctx.moveTo(0, -7 * scale);
      ctx.lineTo(2.5 * scale, -1);
      ctx.lineTo(0, 1.5);
      ctx.lineTo(-2.5 * scale, -1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawObelisks(ctx, daylight, eclipse, elapsed) {
    for (const ob of this.world.obelisks || []) {
      const pulse = 1 + 0.08 * Math.sin(elapsed * (ob.awakened ? 3.2 : 1.5) + ob.pulse);
      const ratio = ob.awakened ? 1 : Math.max(0, ob.progress / ob.maxProgress);
      const hover = Math.sin(elapsed * 1.9 + ob.pulse) * 2.2;

      // 底部灵能光阵
      const auraR = (ob.awakened ? 46 : 28) * pulse;
      const aura = ctx.createRadialGradient(ob.x, ob.y, 3, ob.x, ob.y, auraR);
      aura.addColorStop(0, `hsla(${ob.hue}, 90%, 72%, ${(ob.awakened ? 0.42 : 0.14 + ratio * 0.22 + eclipse * 0.15).toFixed(3)})`);
      aura.addColorStop(1, `hsla(${ob.hue}, 90%, 72%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(ob.x, ob.y, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 进度弧环 / 觉醒光环
      ctx.strokeStyle = ob.awakened
        ? `hsla(${ob.hue}, 92%, 78%, 0.7)`
        : `hsla(${ob.hue}, 70%, 72%, 0.25)`;
      ctx.lineWidth = ob.awakened ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.ellipse(ob.x, ob.y + 5, ob.awakened ? 19 * pulse : 15, ob.awakened ? 7.5 : 6, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (!ob.awakened && ratio > 0.02) {
        ctx.strokeStyle = `hsla(${ob.hue}, 94%, 76%, 0.85)`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(ob.x, ob.y - 6, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      }

      // 碑体阴影与立体石柱
      ctx.fillStyle = "rgba(4, 8, 18, 0.45)";
      ctx.beginPath();
      ctx.ellipse(ob.x, ob.y + 7, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ob.awakened ? "#273b5e" : "#222e46";
      ctx.beginPath();
      ctx.moveTo(ob.x, ob.y - 26 + hover * 0.4);
      ctx.lineTo(ob.x + 8, ob.y - 16 + hover * 0.3);
      ctx.lineTo(ob.x + 6, ob.y + 6);
      ctx.lineTo(ob.x - 6, ob.y + 6);
      ctx.lineTo(ob.x - 8, ob.y - 16 + hover * 0.3);
      ctx.closePath();
      ctx.fill();

      // 右侧高光切面
      ctx.fillStyle = ob.awakened ? "rgba(155, 222, 255, 0.25)" : "rgba(140, 175, 215, 0.14)";
      ctx.beginPath();
      ctx.moveTo(ob.x, ob.y - 26 + hover * 0.4);
      ctx.lineTo(ob.x + 8, ob.y - 16 + hover * 0.3);
      ctx.lineTo(ob.x + 6, ob.y + 6);
      ctx.lineTo(ob.x, ob.y + 6);
      ctx.closePath();
      ctx.fill();

      // 符文光隙
      ctx.strokeStyle = `hsla(${ob.hue}, 96%, ${ob.awakened ? 84 : 68}%, ${(ob.awakened ? 0.96 : 0.32 + ratio * 0.5).toFixed(2)})`;
      ctx.lineWidth = ob.awakened ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(ob.x, ob.y - 19 + hover * 0.35);
      ctx.lineTo(ob.x, ob.y + 1);
      ctx.stroke();

      // 悬浮冠晶
      const cy = ob.y - 32 + hover;
      ctx.fillStyle = `hsla(${ob.hue}, 96%, ${ob.awakened ? 88 : 65}%, ${(ob.awakened ? 0.95 : 0.42 + ratio * 0.4).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(ob.x, cy - 4.5);
      ctx.lineTo(ob.x + 3.5, cy);
      ctx.lineTo(ob.x, cy + 4.5);
      ctx.lineTo(ob.x - 3.5, cy);
      ctx.closePath();
      ctx.fill();

      // 名称标识
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awakened
        ? `hsla(${ob.hue}, 92%, 88%, 0.95)`
        : "rgba(182, 204, 232, 0.78)";
      ctx.textAlign = "center";
      ctx.fillText(ob.awakened ? `✦ ${ob.name}` : ob.name, ob.x, ob.y + 20);
    }
  }

  drawSettlements(ctx, daylight, eclipse, elapsed) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const auraBoost = 0.38 + (1 - daylight) * 0.16 + eclipse * 0.22;
      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * 2.1);
      aura.addColorStop(0, `rgba(255, 206, 118, ${auraBoost.toFixed(2)})`);
      aura.addColorStop(1, "rgba(255, 206, 118, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 聚落环墙
      ctx.strokeStyle = "rgba(255, 204, 108, 0.62)";
      ctx.lineWidth = st.tier >= 3 ? 2.1 : 1.6;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // 周边小屋灯火（阶位越高越多）
      const hutCount = st.tier === 1 ? 3 : st.tier === 2 ? 5 : 7;
      for (let i = 0; i < hutCount; i++) {
        const ang = (i / hutCount) * Math.PI * 2 + st.pulse * 0.02;
        const hx = st.x + Math.cos(ang) * (r * 0.68);
        const hy = st.y + Math.sin(ang) * (r * 0.68);
        ctx.fillStyle = "rgba(255, 224, 152, 0.82)";
        ctx.beginPath();
        ctx.arc(hx, hy, st.tier >= 3 ? 2.1 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // 中心炉火 / 晶塔尖顶
      if (st.tier >= 3) {
        ctx.fillStyle = "#ffe5a3";
        ctx.beginPath();
        ctx.moveTo(st.x, st.y - 12);
        ctx.lineTo(st.x + 5, st.y + 3);
        ctx.lineTo(st.x - 5, st.y + 3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(92, 225, 230, 0.72)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(st.x, st.y - 5, 8.5 * pulse, 3.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = "#ffd37a";
        ctx.beginPath();
        ctx.arc(st.x, st.y, 3.6 + st.tier * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.92)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, st.x, st.y - r - 6);
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      if (k.carryingStarfall) {
        ctx.fillStyle = "#ffe07a";
        ctx.beginPath();
        ctx.arc(k.x, k.y, 3.1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : "#ffbe6b";
        ctx.beginPath();
        ctx.arc(k.x, k.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawWisps(ctx, eclipse, elapsed) {
    for (const w of this.world.wisps) {
      if (w.trail && w.trail.length > 1) {
        ctx.strokeStyle = `hsla(${w.hue}, 90%, 76%, ${(0.28 + eclipse * 0.22).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(w.trail[0].x, w.trail[0].y);
        for (let i = 1; i < w.trail.length; i++) {
          ctx.lineTo(w.trail[i].x, w.trail[i].y);
        }
        ctx.stroke();
      }
      const r = 4 * (0.84 + 0.16 * Math.sin(elapsed * 4 + w.phase));
      ctx.fillStyle = `hsla(${w.hue}, 92%, 78%, 0.22)`;
      ctx.beginPath();
      ctx.arc(w.x, w.y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsla(${w.hue}, 92%, 84%, 0.9)`;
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
      const alpha = Math.min(1, l.life / 3);
      const flicker = 0.85 + 0.15 * Math.sin(elapsed * 7 + l.phase);
      const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 14);
      g.addColorStop(0, `hsla(${l.hue || 40}, 100%, 78%, ${(0.65 * alpha * flicker).toFixed(3)})`);
      g.addColorStop(1, `hsla(${l.hue || 40}, 100%, 70%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 240, 198, ${(0.95 * alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(l.x, l.y, 2.3, 3.0, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMeteors(ctx) {
    for (const m of this.world.meteors || []) {
      if (m.trail && m.trail.length > 1) {
        const tail = m.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, m.x, m.y);
        grad.addColorStop(0, `hsla(${m.hue}, 96%, 72%, 0)`);
        grad.addColorStop(0.65, `hsla(${m.hue}, 96%, 76%, 0.55)`);
        grad.addColorStop(1, "rgba(255, 255, 255, 0.96)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let i = 1; i < m.trail.length; i++) ctx.lineTo(m.trail[i].x, m.trail[i].y);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
      }
      const glow = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 18);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      glow.addColorStop(0.4, `hsla(${m.hue}, 96%, 74%, 0.65)`);
      glow.addColorStop(1, `hsla(${m.hue}, 96%, 74%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 18, 0, Math.PI * 2);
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
      const prefix = p.color || "rgba(92, 225, 230, ";
      ctx.strokeStyle = `${prefix}${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR =
      e.type === "whale" ? 56
        : e.type === "settlement" ? 28
        : e.type === "obelisk" ? 30
        : e.type === "starfall" ? 20
        : 18;
    ctx.strokeStyle = e.type === "obelisk" ? "#ffd37a" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;