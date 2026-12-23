// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星碑觉醒 · 遗迹回响）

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

    // 昼夜天光与双星余晖遮罩
    const nightAlpha = (1 - daylight) * 0.48;
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha})`;
    ctx.fillRect(0, 0, w, h);
    this.drawTwinStars(ctx, w, h, daylight);

    // 星空、极光、灵海巨兽与远古星脉
    this.drawStars(ctx, daylight, elapsed);
    this.drawAurora(ctx, w, h, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawLeylines(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawObelisks(ctx, daylight, elapsed);
    this.drawResonanceBeams(ctx);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawAmbientParticles(ctx, elapsed);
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

  drawTwinStars(ctx, w, h, daylight) {
    // 琥珀阳 Solis 与青冥月 Vela 柔和天穹余晖
    const solisAlpha = Math.max(0, (daylight - 0.15) * 0.22);
    if (solisAlpha > 0.01) {
      const gx = w * (0.2 + this.world.timeOfDay * 0.6);
      const gy = h * 0.16;
      const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.max(w, h) * 0.42);
      g.addColorStop(0, `rgba(255, 204, 128, ${solisAlpha.toFixed(3)})`);
      g.addColorStop(1, "rgba(255, 190, 107, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    const velaAlpha = Math.max(0, (1 - daylight - 0.2) * 0.24);
    if (velaAlpha > 0.01) {
      const gx = w * 0.78;
      const gy = h * 0.2;
      const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.max(w, h) * 0.36);
      g.addColorStop(0, `rgba(116, 210, 255, ${velaAlpha.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(155, 128, 255, ${(velaAlpha * 0.35).toFixed(3)})`);
      g.addColorStop(1, "rgba(116, 210, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawAurora(ctx, w, h, elapsed) {
    const strength = this.world.getAuroraStrength();
    if (strength <= 0.02) return;
    const seasonColors = [
      ["94, 230, 168", "92, 225, 230"],
      ["255, 180, 110", "255, 110, 156"],
      ["155, 222, 255", "182, 140, 255"],
      ["130, 150, 255", "202, 122, 255"]
    ];
    const [c1, c2] = seasonColors[this.world.season] || seasonColors[0];
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let band = 0; band < 2; band++) {
      const yBase = h * (0.16 + band * 0.11);
      const grad = ctx.createLinearGradient(0, yBase - 40, w, yBase + 60);
      grad.addColorStop(0, `rgba(${c1}, 0)`);
      grad.addColorStop(0.32, `rgba(${c1}, ${(strength * 0.16).toFixed(3)})`);
      grad.addColorStop(0.68, `rgba(${c2}, ${(strength * 0.15).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${c2}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, yBase + 70);
      for (let x = 0; x <= w; x += 64) {
        const wave = Math.sin(x * 0.006 + elapsed * 0.38 + band * 1.9) * 28 + Math.cos(x * 0.011 - elapsed * 0.25) * 14;
        ctx.lineTo(x, yBase + wave);
      }
      ctx.lineTo(w, yBase + 85);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawLeylines(ctx, elapsed) {
    const leylines = this.world.leylines || [];
    if (leylines.length === 0) return;

    ctx.save();
    for (let i = 0; i < leylines.length; i++) {
      const link = leylines[i];
      const { a, b, kind } = link;
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const bend = kind === "star" ? 0 : Math.min(36, len * 0.08);
      const cx = mx + nx * bend;
      const cy = my + ny * bend;

      const avgHue = (a.hue + b.hue) * 0.5;
      const isComplete = this.world.constellationComplete;
      const alphaOuter = kind === "star" ? (0.14 + 0.06 * Math.sin(elapsed * 2 + i)) : (isComplete ? 0.34 : 0.22);
      const alphaCore = kind === "star" ? 0.32 : (isComplete ? 0.68 : 0.48);

      // 外层柔光
      ctx.strokeStyle = `hsla(${avgHue}, 90%, 72%, ${alphaOuter.toFixed(3)})`;
      ctx.lineWidth = kind === "star" ? 3.0 : 5.2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();

      // 内层星脉丝线
      ctx.strokeStyle = `hsla(${avgHue}, 95%, 88%, ${alphaCore.toFixed(3)})`;
      ctx.lineWidth = kind === "star" ? 0.9 : 1.5;
      ctx.setLineDash(kind === "star" ? [5, 7] : []);
      ctx.lineDashOffset = -elapsed * 18;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(cx, cy, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // 沿星脉滑行的流光星粒
      const t = (elapsed * (kind === "star" ? 0.22 : 0.28) + i * 0.37) % 1;
      const inv = 1 - t;
      const px = inv * inv * a.x + 2 * inv * t * cx + t * t * b.x;
      const py = inv * inv * a.y + 2 * inv * t * cy + t * t * b.y;
      ctx.fillStyle = `hsla(${avgHue}, 100%, 92%, 0.92)`;
      ctx.beginPath();
      ctx.arc(px, py, kind === "star" ? 1.8 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawObelisks(ctx, daylight, elapsed) {
    const obelisks = this.world.obelisks || [];
    for (const ob of obelisks) {
      const awake = ob.awake;
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * (awake ? 2.8 : 1.4) + ob.phase);
      const glowAlpha = awake ? (0.48 + (1 - daylight) * 0.25) : (0.14 + (ob.resonance / 100) * 0.28);

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 地面柔影与灵能光环
      const auraR = awake ? 56 * pulse : 30 + (ob.resonance / 100) * 18;
      const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, auraR);
      aura.addColorStop(0, `hsla(${ob.hue}, 92%, ${awake ? 74 : 62}%, ${glowAlpha.toFixed(3)})`);
      aura.addColorStop(0.55, `hsla(${ob.hue}, 82%, 58%, ${(glowAlpha * 0.32).toFixed(3)})`);
      aura.addColorStop(1, `hsla(${ob.hue}, 82%, 58%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 觉醒状态通天光柱
      if (awake) {
        const beamGrad = ctx.createLinearGradient(0, -10, 0, -96);
        beamGrad.addColorStop(0, `hsla(${ob.hue}, 95%, 86%, 0.42)`);
        beamGrad.addColorStop(1, `hsla(${ob.hue}, 95%, 86%, 0)`);
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-7, -10);
        ctx.lineTo(-15, -96);
        ctx.lineTo(15, -96);
        ctx.lineTo(7, -10);
        ctx.closePath();
        ctx.fill();
      }

      // 悬停断环
      ctx.save();
      ctx.rotate(elapsed * (awake ? 0.55 : 0.18) + ob.phase);
      ctx.strokeStyle = awake
        ? `hsla(${ob.hue}, 95%, 84%, 0.72)`
        : `rgba(170, 200, 228, ${(0.28 + (ob.resonance / 100) * 0.35).toFixed(2)})`;
      ctx.lineWidth = awake ? 1.8 : 1.2;
      for (let seg = 0; seg < 3; seg++) {
        const start = seg * ((Math.PI * 2) / 3) + 0.18;
        ctx.beginPath();
        ctx.arc(0, -2, awake ? 20 : 16, start, start + 1.35);
        ctx.stroke();
      }
      ctx.restore();

      // 沉眠时显示蓄能进度弧
      if (!awake && ob.resonance > 0) {
        const frac = ob.resonance / 100;
        ctx.strokeStyle = `hsla(${ob.hue}, 95%, 74%, 0.88)`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.stroke();
      }

      // 基座与方尖碑石身
      ctx.fillStyle = "rgba(8, 14, 28, 0.45)";
      ctx.beginPath();
      ctx.ellipse(0, 9, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = awake ? "#2c3c5c" : "#1e2a3f";
      ctx.strokeStyle = awake ? `hsla(${ob.hue}, 85%, 78%, 0.8)` : "rgba(150, 185, 220, 0.38)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 7, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const bob = awake ? Math.sin(elapsed * 2.2 + ob.phase) * 2.2 : 0;
      const bodyGrad = ctx.createLinearGradient(-5, -24 + bob, 6, 6 + bob);
      if (awake) {
        bodyGrad.addColorStop(0, `hsla(${ob.hue}, 92%, 90%, 0.96)`);
        bodyGrad.addColorStop(0.55, `hsla(${ob.hue}, 64%, 48%, 0.95)`);
        bodyGrad.addColorStop(1, "#1e2944");
      } else {
        bodyGrad.addColorStop(0, "#62789a");
        bodyGrad.addColorStop(1, "#1b2538");
      }
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(0, -25 + bob);
      ctx.lineTo(6.5, -6 + bob);
      ctx.lineTo(5, 6 + bob);
      ctx.lineTo(-5, 6 + bob);
      ctx.lineTo(-6.5, -6 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 碑面符文槽线
      ctx.strokeStyle = awake
        ? `rgba(255, 255, 255, ${(0.72 + 0.25 * Math.sin(elapsed * 4 + ob.phase)).toFixed(2)})`
        : `hsla(${ob.hue}, 78%, 70%, ${(0.22 + (ob.resonance / 100) * 0.55).toFixed(2)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -16 + bob);
      ctx.lineTo(0, 1 + bob);
      ctx.moveTo(-2.6, -9 + bob);
      ctx.lineTo(2.6, -9 + bob);
      ctx.stroke();

      // 顶冠星芒
      if (awake) {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, -28 + bob, 2.3 + Math.sin(elapsed * 5 + ob.phase) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 碑名标注
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = awake ? `hsla(${ob.hue}, 95%, 88%, 0.96)` : "rgba(182, 206, 232, 0.72)";
      ctx.fillText(ob.name, 0, 22);

      ctx.restore();
    }
  }

  drawResonanceBeams(ctx) {
    const beams = this.world.resonanceBeams || [];
    for (const b of beams) {
      const t = Math.max(0, b.life / b.maxLife);
      ctx.strokeStyle = `hsla(${b.hue}, 92%, 78%, ${(t * 0.65).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns) {
      const fade = Math.max(0, Math.min(1, l.life / Math.max(1, l.maxLife || 10)));
      const hue = l.hue || 38;
      const flicker = 0.85 + 0.15 * Math.sin(elapsed * 6 + l.phase);
      const glow = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, 11);
      glow.addColorStop(0, `hsla(${hue}, 100%, 88%, ${(0.8 * fade * flicker).toFixed(3)})`);
      glow.addColorStop(1, `hsla(${hue}, 100%, 65%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${hue}, 100%, 92%, ${(0.92 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAmbientParticles(ctx, elapsed) {
    const season = this.world.season;
    const color =
      season === 0 ? "255, 198, 224" :
      season === 1 ? "255, 224, 148" :
      season === 2 ? "226, 244, 255" :
      "184, 198, 255";
    for (const p of this.world.ambientParticles || []) {
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 2.2 + p.phase);
      ctx.fillStyle = `rgba(${color}, ${(p.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPulses(ctx) {
    for (const p of this.world.pulses) {
      const hue = typeof p.hue === "number" ? p.hue : 184;
      ctx.strokeStyle = `hsla(${hue}, 90%, 72%, ${(p.alpha * 0.88).toFixed(3)})`;
      ctx.lineWidth = p.lineWidth || 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR =
      e.type === "whale" ? 56 :
      e.type === "obelisk" ? 32 :
      e.type === "settlement" ? 28 : 18;
    ctx.strokeStyle = e.type === "obelisk" ? `hsla(${e.hue || 184}, 95%, 78%, 0.95)` : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;