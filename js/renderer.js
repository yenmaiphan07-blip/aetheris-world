// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 1 纪元 · 四季色彩与沧溟鲸灵）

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

    // 星空与极光
    this.drawStars(ctx, daylight, elapsed);
    this.drawAurora(ctx, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawLeyLines(ctx, elapsed);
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
    this.drawDualSuns(ctx, w, h, elapsed);
    ctx.restore();
  }

  drawDualSuns(ctx, w, h, elapsed) {
    const t = this.world.timeOfDay;
    const solisAngle = (t - 0.15) * Math.PI * 1.4;
    const velaAngle = (t + 0.35) * Math.PI * 1.4;

    const drawOrb = (ang, core, glow, radius) => {
      const s = Math.sin(ang);
      if (s < -0.1) return;
      const nx = 0.5 - Math.cos(ang) * 0.38;
      const ny = 0.22 - Math.max(0, s) * 0.13;
      const x = nx * w;
      const y = ny * h;
      const alpha = Math.min(1, (s + 0.1) * 1.8) * 0.55;
      const grad = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 3.8);
      grad.addColorStop(0, glow.replace("ALPHA", (alpha * 0.65).toFixed(3)));
      grad.addColorStop(1, glow.replace("ALPHA", "0"));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = core.replace("ALPHA", (alpha * 0.9).toFixed(3));
      ctx.beginPath();
      ctx.arc(x, y, radius * (0.96 + 0.04 * Math.sin(elapsed * 1.5)), 0, Math.PI * 2);
      ctx.fill();
    };

    drawOrb(solisAngle, "rgba(255, 224, 150, ALPHA)", "rgba(255, 184, 86, ALPHA)", 11);
    drawOrb(velaAngle, "rgba(182, 245, 255, ALPHA)", "rgba(92, 225, 230, ALPHA)", 8.5);
  }

  drawAurora(ctx, elapsed) {
    const strength = this.world.getAuroraStrength();
    if (strength <= 0.02) return;
    const w = this.world.width;
    const h = this.world.height;
    const s = this.world.season;
    const palettes = [
      ["92, 230, 168", "92, 225, 230", "168, 138, 255"],
      ["255, 190, 107", "255, 110, 156", "146, 200, 255"],
      ["155, 225, 255", "182, 140, 255", "92, 225, 230"],
      ["110, 160, 255", "182, 140, 255", "92, 225, 230"]
    ];
    const colors = palettes[s] || palettes[0];

    ctx.save();
    for (let r = 0; r < 3; r++) {
      const baseY = h * (0.14 + r * 0.12);
      const grad = ctx.createLinearGradient(0, baseY - 30, w, baseY + 45);
      grad.addColorStop(0, `rgba(${colors[r]}, 0)`);
      grad.addColorStop(0.35, `rgba(${colors[r]}, ${(0.075 * strength).toFixed(3)})`);
      grad.addColorStop(0.65, `rgba(${colors[(r + 1) % 3]}, ${(0.095 * strength).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${colors[r]}, 0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 28 + r * 8;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let x = -40; x <= w + 40; x += 48) {
        const y = baseY + Math.sin(x * 0.0045 + elapsed * (0.28 + r * 0.08) + r * 2.1) * (24 + r * 7);
        if (x === -40) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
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
    const awakened = (this.world.obelisks || []).filter((ob) => ob.awakened);
    if (awakened.length < 2) return;

    const pairs = [];
    for (let i = 0; i < awakened.length - 1; i++) {
      pairs.push([awakened[i], awakened[i + 1]]);
    }
    if (awakened.length >= 3) {
      pairs.push([awakened[awakened.length - 1], awakened[0]]);
    }

    const allLit = awakened.length === (this.world.obelisks || []).length;
    ctx.save();
    for (let i = 0; i < pairs.length; i++) {
      const [a, b] = pairs[i];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2 - Math.min(48, Math.hypot(b.x - a.x, b.y - a.y) * 0.14);

      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, `hsla(${a.hue}, 90%, 76%, ${allLit ? 0.48 : 0.34})`);
      grad.addColorStop(0.5, `rgba(255, 238, 178, ${allLit ? 0.56 : 0.32})`);
      grad.addColorStop(1, `hsla(${b.hue}, 90%, 76%, ${allLit ? 0.48 : 0.34})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = allLit ? 2.2 : 1.5;
      ctx.setLineDash([6, 6]);
      ctx.lineDashOffset = -elapsed * 18;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.stroke();

      // 沿着星脉流动的光点
      const t = (elapsed * 0.24 + i * 0.29) % 1;
      const inv = 1 - t;
      const px = inv * inv * a.x + 2 * inv * t * mx + t * t * b.x;
      const py = inv * inv * a.y + 2 * inv * t * my + t * t * b.y;
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255, 246, 210, 0.92)";
      ctx.beginPath();
      ctx.arc(px, py, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawObelisks(ctx, daylight, elapsed) {
    const obelisks = this.world.obelisks || [];
    for (const ob of obelisks) {
      const glow = ob.awakeGlow || 0;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.1 + ob.pulsePhase);
      const auraR = (ob.awakened ? 62 : 28 + ob.resonance * 0.2) * breath;

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 觉醒庇护光环与冲天光柱
      if (ob.awakened) {
        ctx.strokeStyle = `hsla(${ob.hue}, 88%, 74%, ${(0.18 + 0.08 * Math.sin(elapsed * 2 + ob.pulsePhase)).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 120, 0, Math.PI * 2);
        ctx.stroke();

        const beam = ctx.createLinearGradient(0, 4, 0, -110);
        beam.addColorStop(0, `hsla(${ob.hue}, 95%, 82%, 0.34)`);
        beam.addColorStop(0.6, `hsla(${ob.hue}, 90%, 76%, 0.12)`);
        beam.addColorStop(1, `hsla(${ob.hue}, 90%, 76%, 0)`);
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(-18, -110);
        ctx.lineTo(18, -110);
        ctx.lineTo(7, 0);
        ctx.closePath();
        ctx.fill();
      }

      // 底座辉光
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      aura.addColorStop(0, `hsla(${ob.hue}, 92%, 78%, ${(0.18 + glow * 0.38).toFixed(3)})`);
      aura.addColorStop(1, `hsla(${ob.hue}, 92%, 78%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 旋转符文基座环
      ctx.save();
      ctx.rotate(elapsed * (ob.awakened ? 0.45 : 0.12) + ob.pulsePhase);
      ctx.strokeStyle = ob.awakened
        ? `hsla(${ob.hue}, 92%, 82%, 0.72)`
        : `rgba(170, 200, 235, ${(0.28 + (ob.resonance / 100) * 0.38).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 共鸣进度弧
      if (!ob.awakened && ob.resonance > 0) {
        ctx.strokeStyle = `hsla(${ob.hue}, 95%, 76%, 0.92)`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 21, -Math.PI / 2, -Math.PI / 2 + (ob.resonance / 100) * Math.PI * 2);
        ctx.stroke();
      }

      // 晶体方尖碑本体（双切面受光）
      ctx.fillStyle = ob.awakened ? `hsla(${ob.hue}, 42%, 86%, 0.95)` : "rgba(130, 152, 185, 0.85)";
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-6.5, 4);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ob.awakened ? `hsla(${ob.hue}, 68%, 62%, 0.92)` : "rgba(74, 92, 128, 0.88)";
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(6.5, 4);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();

      // 悬浮菱形碑心
      const floatY = -30 + Math.sin(elapsed * 2.8 + ob.pulsePhase) * 2.5;
      ctx.fillStyle = ob.awakened ? "#fff4c7" : `hsla(${ob.hue}, 78%, 74%, ${(0.4 + (ob.resonance / 100) * 0.5).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(0, floatY - 4.2);
      ctx.lineTo(3.6, floatY);
      ctx.lineTo(0, floatY + 4.2);
      ctx.lineTo(-3.6, floatY);
      ctx.closePath();
      ctx.fill();

      // 碑名标签
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awakened ? "rgba(255, 244, 198, 0.95)" : `rgba(200, 222, 248, ${(0.58 + (1 - daylight) * 0.16).toFixed(2)})`;
      ctx.textAlign = "center";
      ctx.fillText(ob.name, 0, 29);

      ctx.restore();
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns || []) {
      const fade = Math.max(0, Math.min(1, l.life / 3));
      const twinkle = 0.84 + 0.16 * Math.sin(elapsed * 5 + l.phase);
      const r = (l.size || 3.2) * twinkle;
      const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, r * 4);
      g.addColorStop(0, `hsla(${l.hue || 42}, 100%, 82%, ${(0.72 * fade).toFixed(3)})`);
      g.addColorStop(1, `hsla(${l.hue || 42}, 100%, 70%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, r * 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${l.hue || 42}, 100%, 92%, ${(0.95 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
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
      const stroke = typeof p.hue === "number"
        ? `hsla(${p.hue}, 92%, 78%, ${(p.alpha * 0.88).toFixed(3)})`
        : `rgba(92, 225, 230, ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = typeof p.hue === "number" ? 3.0 : 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "obelisk" ? 30 : (e.type === "settlement" ? 28 : 18));
    ctx.strokeStyle = e.type === "obelisk" && e.awakened ? "#ffe89e" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;