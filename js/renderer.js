// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星碑苏醒 · 极光浮灯）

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
    const auroraStrength = this.world.getAuroraStrength();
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

    // 星空、星脉与世界实体
    this.drawStars(ctx, daylight, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawLeyLines(ctx, elapsed);
    this.drawResonanceBeams(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawObelisks(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawAmbientParticles(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间双星辉光与极光缎带
    this.drawCelestialGlow(ctx, w, h, daylight, elapsed);
    this.drawAurora(ctx, w, h, Math.max(0.16, auroraStrength), elapsed);

    ctx.restore();
  }

  drawCelestialGlow(ctx, w, h, daylight, elapsed) {
    const breath = 0.94 + 0.06 * Math.sin(elapsed * 0.6);
    // 琥珀阳 (Solis) 暖辉
    if (daylight > 0.12) {
      const sunGrad = ctx.createRadialGradient(w * 0.18, h * 0.06, 12, w * 0.18, h * 0.06, w * 0.46);
      sunGrad.addColorStop(0, `rgba(255, 206, 128, ${(daylight * 0.2 * breath).toFixed(3)})`);
      sunGrad.addColorStop(0.55, `rgba(255, 162, 108, ${(daylight * 0.06).toFixed(3)})`);
      sunGrad.addColorStop(1, "rgba(255, 162, 108, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);
    }
    // 青冥月 (Vela) 冷辉
    const night = 1 - daylight;
    if (night > 0.15) {
      const moonGrad = ctx.createRadialGradient(w * 0.84, h * 0.1, 10, w * 0.84, h * 0.1, w * 0.42);
      moonGrad.addColorStop(0, `rgba(116, 224, 255, ${(night * 0.17 * breath).toFixed(3)})`);
      moonGrad.addColorStop(0.55, `rgba(148, 122, 255, ${(night * 0.08).toFixed(3)})`);
      moonGrad.addColorStop(1, "rgba(116, 224, 255, 0)");
      ctx.fillStyle = moonGrad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawAurora(ctx, w, h, strength, elapsed) {
    const palettes = [
      ["92, 225, 230", "94, 230, 168"],   // 萌芽季
      ["255, 190, 107", "255, 110, 156"], // 炽光季
      ["125, 206, 255", "182, 140, 255"], // 霜晶季
      ["160, 122, 255", "92, 225, 230"]   // 星寂季
    ];
    const [c1, c2] = palettes[this.world.season] || palettes[0];
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let r = 0; r < 2; r++) {
      const baseY = h * (0.14 + r * 0.11);
      const amp = 26 + r * 14;
      const grad = ctx.createLinearGradient(0, baseY - 50, w, baseY + 60);
      const a = (strength * (r === 0 ? 0.2 : 0.13)).toFixed(3);
      grad.addColorStop(0, `rgba(${c1}, 0)`);
      grad.addColorStop(0.28, `rgba(${r === 0 ? c1 : c2}, ${a})`);
      grad.addColorStop(0.68, `rgba(${r === 0 ? c2 : c1}, ${a})`);
      grad.addColorStop(1, `rgba(${c2}, 0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 42 - r * 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 36) {
        const y = baseY + Math.sin(x * 0.0045 + elapsed * (0.35 + r * 0.12) + r * 1.9) * amp + Math.cos(x * 0.009 - elapsed * 0.22) * 10;
        if (x === -20) ctx.moveTo(x, y);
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
    const awake = this.world.obelisks.filter((o) => o.awakened);
    if (awake.length < 2) return;
    ctx.save();
    for (let i = 0; i < awake.length; i++) {
      for (let j = i + 1; j < awake.length; j++) {
        const a = awake[i];
        const b = awake[j];
        const lineGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        if (this.world.constellationActive) {
          lineGrad.addColorStop(0, "rgba(255, 214, 128, 0.48)");
          lineGrad.addColorStop(0.5, "rgba(182, 140, 255, 0.42)");
          lineGrad.addColorStop(1, "rgba(92, 225, 230, 0.48)");
        } else {
          lineGrad.addColorStop(0, "rgba(255, 214, 128, 0.28)");
          lineGrad.addColorStop(1, "rgba(130, 215, 255, 0.28)");
        }
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = this.world.constellationActive ? 2.0 : 1.3;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -elapsed * 18;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // 沿星脉穿梭的微光粒子
        const t = ((elapsed * 0.24 + i * 0.37 + j * 0.19) % 1);
        const mx = a.x + (b.x - a.x) * t;
        const my = a.y + (b.y - a.y) * t;
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(255, 240, 198, 0.92)";
        ctx.beginPath();
        ctx.arc(mx, my, this.world.constellationActive ? 2.6 : 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawResonanceBeams(ctx, elapsed) {
    if (!this.world.resonanceBeams || this.world.resonanceBeams.length === 0) return;
    ctx.save();
    for (const bm of this.world.resonanceBeams) {
      const pulse = 0.72 + 0.28 * Math.sin(elapsed * 6);
      ctx.strokeStyle = `rgba(${bm.color}, ${(bm.alpha * pulse).toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = -elapsed * 24;
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawObelisks(ctx, daylight, elapsed) {
    for (const ob of this.world.obelisks) {
      const ratio = Math.max(0, Math.min(1, ob.resonance / 100));
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * (ob.awakened ? 3.2 : 1.7) + ob.pulsePhase);
      const glowRadius = ob.awakened ? 46 : 22 + ratio * 16;

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 外圈星辉光晕
      const aura = ctx.createRadialGradient(0, -6, 3, 0, -6, glowRadius * pulse);
      if (ob.awakened) {
        aura.addColorStop(0, "rgba(255, 224, 148, 0.56)");
        aura.addColorStop(0.5, "rgba(172, 138, 255, 0.26)");
        aura.addColorStop(1, "rgba(92, 225, 230, 0)");
      } else {
        aura.addColorStop(0, `rgba(116, 206, 255, ${(0.18 + ratio * 0.24).toFixed(3)})`);
        aura.addColorStop(1, "rgba(116, 206, 255, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -6, glowRadius * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 底座石环与充能进度弧
      ctx.strokeStyle = ob.awakened ? "rgba(255, 214, 122, 0.65)" : "rgba(155, 202, 240, 0.34)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 6, 13, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (!ob.awakened && ratio > 0.01) {
        ctx.strokeStyle = "rgba(92, 225, 230, 0.85)";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, -6, 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
        ctx.stroke();
      } else if (ob.awakened) {
        // 觉醒旋转符文环
        ctx.save();
        ctx.translate(0, -8);
        ctx.rotate(elapsed * 0.65 + ob.pulsePhase);
        ctx.strokeStyle = "rgba(255, 226, 152, 0.55)";
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-12, -12, 24, 24);
        ctx.restore();
      }

      // 方尖碑玄石切面
      ctx.fillStyle = ob.awakened ? "#2a3558" : "#1d2740";
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(7, -8);
      ctx.lineTo(5.5, 7);
      ctx.lineTo(-5.5, 7);
      ctx.lineTo(-7, -8);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ob.awakened ? "rgba(255, 222, 148, 0.85)" : "rgba(148, 198, 236, 0.45)";
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 中央高光棱线（随共鸣充能自下而上点亮）
      const coreH = 6 + ratio * 20;
      ctx.fillStyle = ob.awakened
        ? `rgba(255, 232, 168, ${(0.82 + 0.18 * pulse).toFixed(2)})`
        : `rgba(92, 225, 230, ${(0.35 + ratio * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(0, 4 - coreH);
      ctx.lineTo(2.4, 4 - coreH * 0.35);
      ctx.lineTo(0, 5);
      ctx.lineTo(-2.4, 4 - coreH * 0.35);
      ctx.closePath();
      ctx.fill();

      // 觉醒顶冠光钻
      if (ob.awakened) {
        const floatY = -31 + Math.sin(elapsed * 2.8 + ob.pulsePhase) * 2.5;
        ctx.fillStyle = "#ffe596";
        ctx.beginPath();
        ctx.moveTo(0, floatY - 4);
        ctx.lineTo(3.5, floatY);
        ctx.lineTo(0, floatY + 4);
        ctx.lineTo(-3.5, floatY);
        ctx.closePath();
        ctx.fill();
      }

      // 名称标注
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awakened ? "rgba(255, 236, 186, 0.96)" : "rgba(196, 224, 248, 0.78)";
      ctx.textAlign = "center";
      const suffix = ob.awakened ? " ✦" : ` · ${Math.floor(ob.resonance)}%`;
      ctx.fillText(`${ob.name}${suffix}`, 0, 21);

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
      ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : (k.state === "瞻仰星碑" ? "#ffe394" : "#ffbe6b");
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
    for (const l of this.world.lanterns) {
      const lifeRatio = Math.max(0, Math.min(1, l.life / Math.max(0.1, l.maxLife || 10)));
      const fade = Math.sin(lifeRatio * Math.PI);
      const sz = l.size || 3.2;
      const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, sz * 4.2);
      g.addColorStop(0, `hsla(${l.hue || 38}, 95%, 82%, ${(0.55 * fade).toFixed(3)})`);
      g.addColorStop(1, `hsla(${l.hue || 38}, 95%, 70%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, sz * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${l.hue || 38}, 96%, 88%, ${(0.9 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(l.x, l.y + Math.sin(elapsed * 3 + l.phase) * 0.6, sz * 0.72, sz, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAmbientParticles(ctx, elapsed) {
    const colors = [
      "136, 240, 206", // 萌芽季：翠绿光孢
      "255, 208, 128", // 炽光季：暖金流萤
      "210, 236, 255", // 霜晶季：晶雪
      "192, 160, 255"  // 星寂季：紫曜星尘
    ];
    const col = colors[this.world.season] || colors[0];
    for (const pt of this.world.ambientParticles || []) {
      const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 2.1 + pt.phase);
      ctx.fillStyle = `rgba(${col}, ${(pt.alpha * twinkle * 0.75).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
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
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();

      if (p.radius > 28) {
        ctx.strokeStyle = `rgba(${rgb}, ${(p.alpha * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius - 16, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "settlement" ? 28 : (e.type === "obelisk" ? 30 : 18));
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.type === "obelisk") {
      ctx.rotate(elapsed * 0.5);
      ctx.strokeStyle = e.awakened ? "#ffe394" : "#5ce1e6";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      const r = baseR * 0.85 + Math.sin(elapsed * 4) * 2;
      ctx.strokeRect(-r, -r, r * 2, r * 2);
    } else {
      ctx.strokeStyle = "#5ce1e6";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
}

window.AetherisRenderer = AetherisRenderer;