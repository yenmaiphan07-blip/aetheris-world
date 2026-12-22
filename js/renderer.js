// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星陨遗碑与古铭共鸣）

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

    // 昼夜天光遮罩与极光
    const nightAlpha = (1 - daylight) * 0.48;
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha})`;
    ctx.fillRect(0, 0, w, h);

    this.drawAurora(ctx, elapsed);
    this.drawStars(ctx, daylight, elapsed);
    this.drawWhaleRipples(ctx);
    this.drawWhales(ctx, elapsed);
    this.drawLeyLines(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawObelisks(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawMotes(ctx);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawAmbientParticles(ctx, elapsed);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();
    ctx.restore();
  }

  drawAurora(ctx, elapsed) {
    const strength = this.world.getAuroraStrength();
    if (strength <= 0.02) return;
    const w = this.world.width;
    const h = this.world.height;
    const s = this.world.season;
    const hueA = s === 0 ? 158 : (s === 1 ? 42 : (s === 2 ? 196 : 268));
    const hueB = s === 0 ? 192 : (s === 1 ? 330 : (s === 2 ? 235 : 196));
    const ribbons = this.world.grandResonance ? 3 : 2;

    ctx.save();
    for (let r = 0; r < ribbons; r++) {
      const baseY = h * (0.14 + r * 0.08);
      const amp = 18 + r * 9;
      ctx.beginPath();
      const grad = ctx.createLinearGradient(0, baseY - 28, w, baseY + 56);
      grad.addColorStop(0, `hsla(${hueA}, 90%, 70%, 0)`);
      grad.addColorStop(0.28, `hsla(${hueA}, 92%, 68%, ${(0.12 * strength).toFixed(3)})`);
      grad.addColorStop(0.62, `hsla(${hueB}, 90%, 72%, ${(0.15 * strength).toFixed(3)})`);
      grad.addColorStop(1, `hsla(${hueB}, 88%, 70%, 0)`);
      ctx.fillStyle = grad;

      ctx.moveTo(0, baseY);
      for (let x = 0; x <= w; x += 64) {
        const y = baseY + Math.sin(x * 0.0055 + elapsed * (0.28 + r * 0.08) + r * 1.9) * amp;
        ctx.lineTo(x, y);
      }
      for (let x = w; x >= 0; x -= 64) {
        const y = baseY + 48 + Math.sin(x * 0.005 + elapsed * 0.22 + r * 2.4) * (amp * 0.7);
        ctx.lineTo(x, y);
      }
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

  drawWhaleRipples(ctx) {
    for (const rp of this.world.whaleRipples || []) {
      const alpha = Math.max(0, rp.life / rp.maxLife) * 0.24;
      ctx.save();
      ctx.translate(rp.x, rp.y);
      ctx.rotate(rp.angle);
      ctx.strokeStyle = `rgba(130, 228, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rp.rx, rp.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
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
    const lines = this.world.leyLines || [];
    if (lines.length === 0) return;
    const isGrand = Boolean(this.world.grandResonance);

    ctx.save();
    for (const ln of lines) {
      const { a, b, phase } = ln;
      const wave = 0.72 + 0.28 * Math.sin(elapsed * 1.8 + phase);

      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      if (isGrand) {
        grad.addColorStop(0, `rgba(255, 224, 138, ${(0.42 * wave).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(182, 140, 255, ${(0.55 * wave).toFixed(3)})`);
        grad.addColorStop(1, `rgba(92, 225, 230, ${(0.42 * wave).toFixed(3)})`);
      } else {
        grad.addColorStop(0, `rgba(182, 140, 255, ${(0.28 * wave).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(255, 224, 138, ${(0.34 * wave).toFixed(3)})`);
        grad.addColorStop(1, `rgba(182, 140, 255, ${(0.28 * wave).toFixed(3)})`);
      }

      // 外层柔光
      ctx.strokeStyle = grad;
      ctx.lineWidth = isGrand ? 5.5 : 3.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // 内芯细线
      ctx.strokeStyle = `rgba(255, 244, 210, ${(isGrand ? 0.58 : 0.35) * wave})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // 流动星脉光珠
      const t = (elapsed * 0.24 + phase * 0.3) % 1;
      const bx = a.x + (b.x - a.x) * t;
      const by = a.y + (b.y - a.y) * t;
      ctx.fillStyle = isGrand ? "#fff2c2" : "#e7d4ff";
      ctx.beginPath();
      ctx.arc(bx, by, isGrand ? 3.0 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawObelisks(ctx, daylight, elapsed) {
    const nightGlow = 0.72 + (1 - daylight) * 0.45;
    for (const ob of this.world.obelisks || []) {
      const ratio = Math.max(0, Math.min(1, (ob.resonance || 0) / 100));
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * (ob.awakened ? 3.1 : 1.6) + ob.pulse);

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 赐福光晕（已觉醒或正在共鸣）
      if (ob.awakened || ratio > 0.05) {
        const auraR = ob.awakened ? (this.world.grandResonance ? 74 : 58) : 28 + ratio * 18;
        const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR * pulse);
        if (ob.awakened) {
          aura.addColorStop(0, `rgba(255, 224, 138, ${(0.42 * nightGlow).toFixed(3)})`);
          aura.addColorStop(0.5, `rgba(182, 140, 255, ${(0.22 * nightGlow).toFixed(3)})`);
          aura.addColorStop(1, "rgba(182, 140, 255, 0)");
        } else {
          aura.addColorStop(0, `rgba(130, 195, 255, ${(0.2 * ratio * nightGlow).toFixed(3)})`);
          aura.addColorStop(1, "rgba(130, 195, 255, 0)");
        }
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, auraR * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // 地面基座影
      ctx.fillStyle = "rgba(3, 7, 16, 0.55)";
      ctx.beginPath();
      ctx.ellipse(0, 8, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // 石刻八角基台外环
      ctx.strokeStyle = ob.awakened
        ? "rgba(255, 224, 138, 0.72)"
        : "rgba(148, 178, 214, 0.42)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 5, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 共鸣进度符文弧
      if (!ob.awakened && ratio > 0.01) {
        ctx.strokeStyle = "rgba(182, 140, 255, 0.85)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 22, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
        ctx.stroke();
      } else if (ob.awakened) {
        ctx.strokeStyle = `rgba(255, 224, 138, ${(0.45 * pulse).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 24 + Math.sin(elapsed * 2 + ob.pulse) * 2, elapsed * 0.35, elapsed * 0.35 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 方尖碑双切面石体
      ctx.fillStyle = ob.awakened ? "#3a3560" : "#222f46";
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-7, 6);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ob.awakened ? "#695ca1" : "#3a4d6d";
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(7, 6);
      ctx.lineTo(0, 9);
      ctx.closePath();
      ctx.fill();

      // 碑面垂直能量脉络
      const veinH = 22 * (ob.awakened ? 1 : Math.max(0.18, ratio));
      ctx.strokeStyle = ob.awakened
        ? "#ffe6a3"
        : `rgba(128, 212, 255, ${(0.35 + ratio * 0.55) * pulse})`;
      ctx.lineWidth = ob.awakened ? 2.1 : 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(0, 6 - veinH);
      ctx.stroke();

      // 顶冠悬浮晶印
      const floatY = -30 + Math.sin(elapsed * 2.5 + ob.pulse) * (ob.awakened ? 3.2 : 1.0);
      ctx.save();
      ctx.translate(0, floatY);
      ctx.rotate(ob.awakened ? elapsed * 0.9 + ob.pulse : 0);
      ctx.fillStyle = ob.awakened ? "#ffe08a" : "rgba(155, 195, 235, 0.5)";
      const d = ob.awakened ? 4.4 : 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -d);
      ctx.lineTo(d * 0.85, 0);
      ctx.lineTo(0, d);
      ctx.lineTo(-d * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 碑铭标签
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ob.awakened ? "rgba(255, 238, 188, 0.96)" : "rgba(198, 218, 240, 0.78)";
      const labelY = ob.y < 52 ? 26 : -39;
      ctx.fillText(`${ob.glyph} ${ob.name}`, 0, labelY);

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
      ctx.fillStyle = k.state === "参拜星碑" ? "#d6b8ff" : (k.carrying > 0 ? "#5ce1e6" : "#ffbe6b");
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

  drawMotes(ctx) {
    for (const m of this.world.motes || []) {
      const alpha = Math.max(0, m.life / m.maxLife);
      ctx.fillStyle = `hsla(${m.hue}, 95%, 82%, ${(alpha * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns || []) {
      const fade = Math.max(0, Math.min(1, l.life / 3));
      const twinkle = 0.8 + 0.2 * Math.sin(elapsed * 4 + l.phase);
      const g = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, 9);
      g.addColorStop(0, `hsla(${l.hue}, 96%, 86%, ${(0.85 * fade * twinkle).toFixed(3)})`);
      g.addColorStop(1, `hsla(${l.hue}, 92%, 66%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${l.hue}, 100%, 92%, ${(0.95 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 1.9, 0, Math.PI * 2);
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
      const rgb =
        p.color === "gold"
          ? "255, 224, 138"
          : p.color === "violet"
            ? "182, 140, 255"
            : "92, 225, 230";
      ctx.strokeStyle = `rgba(${rgb}, ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = p.color === "gold" ? 2.8 : 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawAmbientParticles(ctx, elapsed) {
    const s = this.world.season;
    for (const pt of this.world.ambientParticles || []) {
      const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(elapsed * 2 + pt.phase));
      if (s === 0) ctx.fillStyle = `rgba(255, 206, 228, ${alpha.toFixed(3)})`; // 萌芽花孢
      else if (s === 1) ctx.fillStyle = `rgba(255, 214, 118, ${(alpha * 1.1).toFixed(3)})`; // 炽光流萤
      else if (s === 2) ctx.fillStyle = `rgba(218, 240, 255, ${(alpha * 1.15).toFixed(3)})`; // 霜晶雪沫
      else ctx.fillStyle = `rgba(196, 174, 255, ${(alpha * 1.05).toFixed(3)})`; // 星寂尘光
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR =
      e.type === "whale" ? 56 : (e.type === "obelisk" ? 31 : (e.type === "settlement" ? 28 : 18));
    ctx.strokeStyle = e.type === "obelisk" ? "#ffe08a" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;