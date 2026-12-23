// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星碑苏醒与穹音星阵）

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

    // 昼夜天光遮罩
    const nightAlpha = (1 - daylight) * 0.48;
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha})`;
    ctx.fillRect(0, 0, w, h);

    // 星空、极光与星阵连脉
    this.drawStars(ctx, daylight, elapsed);
    this.drawAurora(ctx, elapsed);
    this.drawLeyLines(ctx, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawRelics(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();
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

  drawAurora(ctx, elapsed) {
    const base = this.world.getAuroraStrength();
    const strength = Math.min(1, base + (this.world.constellationAligned ? 0.28 : 0));
    if (strength <= 0.03) return;
    const w = this.world.width;
    const h = this.world.height;
    const seasonHues = [
      [158, 192], // 萌芽季：翠青
      [34, 326],  // 炽光季：金绯
      [194, 248], // 霜晶季：冰蓝紫
      [252, 294]  // 星寂季：幽靛紫
    ];
    const [h1, h2] = seasonHues[this.world.season] || seasonHues[0];

    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.17 + band * 0.14);
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * w;
        const wave = Math.sin(elapsed * 0.42 + i * 0.55 + band * 2.1) * 24 + Math.cos(elapsed * 0.25 + i * 0.9) * 10;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(w, baseY + 110);
      ctx.lineTo(0, baseY + 110);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - 26, 0, baseY + 92);
      grad.addColorStop(0, `hsla(${band === 0 ? h1 : h2}, 85%, 68%, 0)`);
      grad.addColorStop(0.4, `hsla(${band === 0 ? h1 : h2}, 88%, 70%, ${(strength * 0.11).toFixed(3)})`);
      grad.addColorStop(1, `hsla(${band === 0 ? h2 : h1}, 82%, 62%, 0)`);
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  drawLeyLines(ctx, elapsed) {
    const relics = this.world.relics || [];
    if (relics.length < 2) return;
    ctx.save();
    for (let i = 0; i < relics.length; i++) {
      const a = relics[i];
      for (let j = i + 1; j < relics.length; j++) {
        const b = relics[j];
        const bothAwake = a.awakened && b.awakened;
        const partial = !bothAwake && (a.awakened || b.awakened) && Math.max(a.resonance, b.resonance) >= 50 && Math.min(a.resonance, b.resonance) >= 35;
        if (!bothAwake && !partial) continue;

        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const bend = Math.sin(elapsed * 0.4 + i + j) * 14 + 22;
        const cx = mx - (dy / dist) * bend;
        const cy = my + (dx / dist) * bend;

        if (bothAwake) {
          const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, `hsla(${a.hue}, 95%, 76%, 0.46)`);
          grad.addColorStop(0.5, this.world.constellationAligned ? "rgba(255, 240, 178, 0.7)" : "rgba(180, 232, 255, 0.38)");
          grad.addColorStop(1, `hsla(${b.hue}, 95%, 76%, 0.46)`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = this.world.constellationAligned ? 2.4 : 1.7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(cx, cy, b.x, b.y);
          ctx.stroke();

          // 沿星脉穿梭的光点
          const t = (elapsed * 0.28 + (i * 0.31 + j * 0.19)) % 1;
          const u = 1 - t;
          const px = u * u * a.x + 2 * u * t * cx + t * t * b.x;
          const py = u * u * a.y + 2 * u * t * cy + t * t * b.y;
          ctx.fillStyle = "rgba(255, 248, 214, 0.92)";
          ctx.beginPath();
          ctx.arc(px, py, this.world.constellationAligned ? 3.2 : 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = "rgba(180, 224, 255, 0.16)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(cx, cy, b.x, b.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    // 沧溟鲸灵与远古星碑的共振声波弧线
    for (const r of relics) {
      if (!r.whaleLinked) continue;
      for (const w of this.world.whales) {
        const d = Math.hypot(w.x - r.x, w.y - r.y);
        if (d >= 195) continue;
        const alpha = Math.max(0.08, (1 - d / 195) * 0.55);
        ctx.strokeStyle = `hsla(${r.hue}, 90%, 78%, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(w.x, w.y);
        ctx.quadraticCurveTo((w.x + r.x) / 2, (w.y + r.y) / 2 - 20 * Math.sin(elapsed * 2), r.x, r.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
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

  drawRelics(ctx, daylight, elapsed) {
    for (const r of this.world.relics || []) {
      const ratio = Math.max(0, Math.min(1, r.resonance / r.maxResonance));
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * (r.awakened ? 2.6 : 1.5) + r.phase);
      const hitFlash = Math.max(0, 1 - (elapsed - (r.lastPulseHit ?? -999)) / 1.4);
      const nightBoost = 0.72 + (1 - daylight) * 0.38;
      const hover = Math.sin(elapsed * 1.9 + r.phase) * (r.awakened ? 3.2 : 1.2);

      ctx.save();
      ctx.translate(r.x, r.y);

      // 地面星辉光晕
      const auraR = (r.awakened ? 52 : 28 + ratio * 18) + pulse * 6 + hitFlash * 20;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      aura.addColorStop(0, `hsla(${r.hue}, 92%, ${r.awakened ? 78 : 66}%, ${((r.awakened ? 0.36 : 0.14 + ratio * 0.16) * nightBoost + hitFlash * 0.25).toFixed(3)})`);
      aura.addColorStop(1, `hsla(${r.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 觉醒时的垂直星光光柱
      if (r.awakened || hitFlash > 0.1) {
        const beamH = r.awakened ? 46 + pulse * 10 : 28 * hitFlash;
        const beamAlpha = r.awakened ? 0.18 + pulse * 0.08 : hitFlash * 0.28;
        const beam = ctx.createLinearGradient(0, -beamH, 0, 4);
        beam.addColorStop(0, `hsla(${r.hue}, 95%, 85%, 0)`);
        beam.addColorStop(1, `hsla(${r.hue}, 95%, 80%, ${beamAlpha.toFixed(3)})`);
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-7, 2);
        ctx.lineTo(-3, -beamH);
        ctx.lineTo(3, -beamH);
        ctx.lineTo(7, 2);
        ctx.closePath();
        ctx.fill();
      }

      // 底层八角星台底座
      ctx.fillStyle = r.awakened ? "rgba(28, 38, 64, 0.9)" : "rgba(20, 28, 46, 0.78)";
      ctx.strokeStyle = `hsla(${r.hue}, 70%, ${r.awakened ? 74 : 58}%, ${(r.awakened ? 0.72 : 0.35 + ratio * 0.28).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.cos(a) * 14;
        const py = Math.sin(a) * 10.5;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 共鸣进度环 / 觉醒星轨环
      ctx.lineWidth = r.awakened ? 1.8 : 2.1;
      ctx.strokeStyle = "rgba(180, 210, 255, 0.16)";
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, Math.PI * 2);
      ctx.stroke();

      if (ratio > 0) {
        ctx.strokeStyle = `hsla(${r.hue}, 95%, 76%, ${(r.awakened ? 0.82 : 0.7).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, 0, 21, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      }

      if (r.awakened) {
        ctx.save();
        ctx.rotate(elapsed * 0.55 + r.phase);
        ctx.strokeStyle = `hsla(${r.hue}, 90%, 80%, 0.36)`;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 27, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < r.runeCount; i++) {
          const a = (i / r.runeCount) * Math.PI * 2;
          ctx.fillStyle = `hsla(${r.hue}, 95%, 86%, 0.92)`;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 27, Math.sin(a) * 27, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 悬浮晶石方尖碑
      ctx.save();
      ctx.translate(0, -hover);
      const spireGrad = ctx.createLinearGradient(0, -24, 0, 4);
      spireGrad.addColorStop(0, r.awakened ? "#fff8d8" : `hsla(${r.hue}, 55%, 72%, 0.82)`);
      spireGrad.addColorStop(0.5, r.awakened ? `hsl(${r.hue}, 92%, 72%)` : `hsla(${r.hue}, 38%, 48%, 0.88)`);
      spireGrad.addColorStop(1, "rgba(26, 36, 58, 0.95)");
      ctx.fillStyle = spireGrad;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(6.2, -5);
      ctx.lineTo(0, 4);
      ctx.lineTo(-6.2, -5);
      ctx.closePath();
      ctx.fill();

      // 碑面符文核心
      ctx.fillStyle = r.awakened ? "#ffffff" : `hsla(${r.hue}, 90%, 78%, ${(0.25 + ratio * 0.65).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, -10, r.awakened ? 2.8 + pulse * 0.7 : 1.7 + ratio * 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 铭牌名称
      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = r.awakened ? `hsla(${r.hue}, 95%, 90%, 0.96)` : "rgba(210, 226, 245, 0.78)";
      ctx.fillText(r.awakened ? `✦ ${r.name}` : r.name, 0, 32);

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
      if (k.state === "参悟星碑" && k.targetRelicId) {
        const relic = (this.world.relics || []).find((r) => r.id === k.targetRelicId);
        if (relic && Math.hypot(relic.x - k.x, relic.y - k.y) < 46) {
          ctx.strokeStyle = `hsla(${relic.hue}, 95%, 78%, 0.45)`;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(k.x, k.y);
          ctx.lineTo(relic.x, relic.y - 6);
          ctx.stroke();
        }
      }
      ctx.fillStyle = k.state === "参悟星碑" ? "#ffe38c" : (k.carrying > 0 ? "#5ce1e6" : "#ffbe6b");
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
      const fade = Math.max(0, Math.min(1, l.life / Math.min(3, l.maxLife || 10)));
      const flicker = 0.82 + 0.18 * Math.sin(elapsed * 6 + l.phase);
      const hue = l.hue ?? 40;
      const r = l.size || 2.8;
      const glow = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, r * 4.5);
      glow.addColorStop(0, `hsla(${hue}, 98%, 82%, ${(0.75 * fade * flicker).toFixed(3)})`);
      glow.addColorStop(1, `hsla(${hue}, 95%, 65%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, r * 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${hue}, 100%, 92%, ${(0.95 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(l.x, l.y, r * 0.72, r, 0, 0, Math.PI * 2);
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
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * 0.88));
      ctx.strokeStyle = p.color || "#5ce1e6";
      ctx.lineWidth = p.maxRadius > 260 ? 3.0 : 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "relic" ? 34 : (e.type === "settlement" ? 28 : 18));
    ctx.strokeStyle = e.type === "relic" ? `hsl(${e.hue}, 95%, 78%)` : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (e.type === "relic") {
      ctx.strokeStyle = "rgba(255, 240, 185, 0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(e.x, e.y, baseR + 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

window.AetherisRenderer = AetherisRenderer;