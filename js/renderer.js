// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星穹遗迹 · 极光觉醒）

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

    // 星空、巨兽、星脉与生态
    this.drawStars(ctx, daylight, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawLeylines(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawObelisks(ctx, daylight, elapsed);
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

    // 高空极光缎带与季节微粒（屏幕空间，无缩放边界裁切）
    if (aurora > 0.02) this.drawAurora(ctx, w, h, aurora, elapsed);
    this.drawSeasonalParticles(ctx, w, h, elapsed);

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
      ctx.strokeStyle = `rgba(92, 225, 230, ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawLeylines(ctx, elapsed) {
    const awakened = (this.world.obelisks || []).filter((ob) => ob.awakened);
    if (awakened.length < 2) return;

    let ordered = awakened.slice();
    if (ordered.length >= 3) {
      let cx = 0;
      let cy = 0;
      for (const ob of ordered) { cx += ob.x; cy += ob.y; }
      cx /= ordered.length;
      cy /= ordered.length;
      ordered.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    }

    const totalEdges = ordered.length >= 3 ? ordered.length : 1;
    const allLit = this.world.allObelisksAwakened;
    ctx.save();
    for (let i = 0; i < totalEdges; i++) {
      const a = ordered[i];
      const b = ordered[(i + 1) % ordered.length];
      if (!allLit && ordered.length >= 3 && i === totalEdges - 1 && ordered.length < 5) continue;

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const bend = Math.min(34, len * 0.14) * (i % 2 === 0 ? 1 : -1);
      const qx = mx - (dy / len) * bend;
      const qy = my + (dx / len) * bend;

      ctx.strokeStyle = allLit ? "rgba(255, 224, 148, 0.34)" : "rgba(92, 225, 230, 0.28)";
      ctx.lineWidth = allLit ? 2.1 : 1.5;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -elapsed * 22;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(qx, qy, b.x, b.y);
      ctx.stroke();

      // 沿星脉流动的微光粒子
      const t = (elapsed * 0.26 + i * 0.23) % 1;
      const inv = 1 - t;
      const px = inv * inv * a.x + 2 * inv * t * qx + t * t * b.x;
      const py = inv * inv * a.y + 2 * inv * t * qy + t * t * b.y;
      ctx.setLineDash([]);
      ctx.fillStyle = allLit ? "rgba(255, 238, 178, 0.92)" : "rgba(155, 244, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(px, py, allLit ? 3.2 : 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawObelisks(ctx, daylight, elapsed) {
    const obelisks = this.world.obelisks || [];
    for (const ob of obelisks) {
      const lit = ob.awakened;
      const pulseBoost = ob.pulseTimer > 0 ? Math.min(1, ob.pulseTimer / 2.5) : 0;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.5 + ob.phase);
      const glowScale = lit ? 1 + pulseBoost * 0.45 : 0.65;

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 觉醒祝福光晕或沉睡微光
      const auraR = (lit ? 48 : 26) * glowScale * breath;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      if (lit) {
        aura.addColorStop(0, `rgba(128, 242, 255, ${(0.42 + pulseBoost * 0.25).toFixed(3)})`);
        aura.addColorStop(0.55, `rgba(255, 206, 118, ${(0.18 + pulseBoost * 0.14).toFixed(3)})`);
        aura.addColorStop(1, "rgba(92, 225, 230, 0)");
      } else {
        aura.addColorStop(0, `rgba(130, 175, 235, ${(0.2 + (1 - daylight) * 0.1).toFixed(3)})`);
        aura.addColorStop(1, "rgba(100, 150, 220, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 旋转符文基环
      ctx.save();
      ctx.rotate(elapsed * (lit ? 0.55 : 0.12) + ob.phase);
      ctx.strokeStyle = lit ? "rgba(120, 238, 255, 0.68)" : "rgba(145, 175, 215, 0.35)";
      ctx.lineWidth = lit ? 1.5 : 1.1;
      ctx.setLineDash(lit ? [6, 5] : [3, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, lit ? 18 : 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 充能进度弧（未觉醒但已有进度时显示）
      if (!lit && ob.progress > 0) {
        ctx.strokeStyle = "rgba(92, 225, 230, 0.9)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + (ob.progress / 100) * Math.PI * 2);
        ctx.stroke();
      }

      // 觉醒时升起淡淡光柱
      if (lit) {
        const beamH = 44 + pulseBoost * 36;
        const beam = ctx.createLinearGradient(0, 0, 0, -beamH);
        beam.addColorStop(0, `rgba(140, 244, 255, ${(0.28 + pulseBoost * 0.25).toFixed(3)})`);
        beam.addColorStop(1, "rgba(140, 244, 255, 0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-7, -2);
        ctx.lineTo(7, -2);
        ctx.lineTo(3, -beamH);
        ctx.lineTo(-3, -beamH);
        ctx.closePath();
        ctx.fill();
      }

      // 方尖碑本体轮廓
      ctx.fillStyle = lit ? "#1e3a5f" : "#182438";
      ctx.strokeStyle = lit ? "rgba(165, 246, 255, 0.92)" : "rgba(140, 175, 215, 0.52)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6, 5);
      ctx.lineTo(6, 5);
      ctx.lineTo(3.5, -13);
      ctx.lineTo(0, -19);
      ctx.lineTo(-3.5, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 碑面垂直符文脉络
      ctx.strokeStyle = lit ? "#ffe39a" : "rgba(130, 190, 245, 0.42)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -11);
      ctx.stroke();

      // 顶端悬浮棱晶
      const gemY = -24 + Math.sin(elapsed * 3.2 + ob.phase) * (lit ? 2.6 : 1.0);
      ctx.fillStyle = lit ? "#8af7ff" : "#7a9ac4";
      ctx.beginPath();
      ctx.moveTo(0, gemY - 4);
      ctx.lineTo(3.2, gemY);
      ctx.lineTo(0, gemY + 4);
      ctx.lineTo(-3.2, gemY);
      ctx.closePath();
      ctx.fill();

      // 名称标签
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = lit ? "rgba(218, 250, 255, 0.95)" : "rgba(182, 206, 232, 0.72)";
      ctx.fillText(`${ob.rune} ${ob.name}`, 0, 29);

      ctx.restore();
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns || []) {
      const lifeRatio = Math.max(0, Math.min(1, l.life / (l.maxLife || 10)));
      const fade = Math.sin(Math.min(1, lifeRatio) * Math.PI);
      const r = l.size || 2.8;
      const flicker = 0.85 + 0.15 * Math.sin(elapsed * 6 + l.phase);

      const g = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, r * 4.2);
      g.addColorStop(0, `hsla(${l.hue}, 96%, 82%, ${(0.8 * fade * flicker).toFixed(3)})`);
      g.addColorStop(0.5, `hsla(${l.hue}, 92%, 68%, ${(0.24 * fade).toFixed(3)})`);
      g.addColorStop(1, `hsla(${l.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, r * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${l.hue}, 100%, 92%, ${(0.95 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, r * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAurora(ctx, w, h, strength, elapsed) {
    const palettes = [
      ["rgba(94, 230, 168,", "rgba(92, 225, 230,"],   // 萌芽季
      ["rgba(255, 190, 107,", "rgba(255, 110, 156,"],  // 炽光季
      ["rgba(139, 211, 255,", "rgba(182, 140, 255,"],  // 霜晶季
      ["rgba(77, 217, 232,", "rgba(155, 114, 255,"]    // 星寂季
    ];
    const [c1, c2] = palettes[this.world.season] || palettes[0];
    const alpha = Math.min(0.22, strength * 0.18);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.16 + band * 0.12);
      const waveAmp = 24 + band * 14;
      const grad = ctx.createLinearGradient(0, baseY - 60, 0, baseY + 120);
      grad.addColorStop(0, `${band === 0 ? c1 : c2} 0)`);
      grad.addColorStop(0.45, `${band === 0 ? c1 : c2} ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `${band === 0 ? c2 : c1} 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY - 60);
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const px = (i / steps) * w;
        const py = baseY + Math.sin(i * 0.55 + elapsed * (0.28 + band * 0.11) + band * 2.1) * waveAmp;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w, baseY + 135);
      ctx.lineTo(0, baseY + 135);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawSeasonalParticles(ctx, w, h, elapsed) {
    const s = this.world.season;
    const count = 26;
    const colors = [
      "rgba(255, 198, 224, 0.45)", // 萌芽季落樱
      "rgba(255, 214, 130, 0.42)", // 炽光季萤火
      "rgba(220, 240, 255, 0.48)", // 霜晶季晶雪
      "rgba(168, 232, 255, 0.38)"  // 星寂季星尘
    ];
    ctx.save();
    ctx.fillStyle = colors[s] || colors[0];
    for (let i = 0; i < count; i++) {
      const seedA = (i * 197.31) % 1;
      const seedB = (i * 313.77) % 1;
      const speedY = s === 1 ? -14 : (s === 3 ? -8 : 18);
      const speedX = s === 2 ? 10 : 16;
      let px = ((seedA * w + elapsed * speedX * (0.6 + (i % 3) * 0.25) + Math.sin(elapsed * 0.8 + i) * 18) % w);
      let py = ((seedB * h + elapsed * speedY * (0.65 + (i % 4) * 0.18)) % h);
      if (px < 0) px += w;
      if (py < 0) py += h;
      const r = s === 2 ? 1.6 + (i % 3) * 0.5 : 1.3 + (i % 2) * 0.7;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "settlement" ? 28 : (e.type === "obelisk" ? 28 : 18));
    ctx.strokeStyle = "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;