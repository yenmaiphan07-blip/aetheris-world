// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 3 纪元 · 天帆通航 · 跨岛星贸）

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
    const eclipse = this.world.eclipseFactor || 0;
    const auroraStrength = this.world.getAuroraStrength();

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

    // 昼夜与双星日食天光遮罩
    const nightAlpha = Math.min(0.68, (1 - daylight) * 0.48 + eclipse * 0.36);
    ctx.fillStyle = eclipse > 0.1
      ? `rgba(10, 8, 30, ${nightAlpha.toFixed(3)})`
      : `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 极光缎带、星空与深海巨兽
    this.drawAurora(ctx, w, h, auroraStrength, elapsed);
    this.drawStars(ctx, daylight, elapsed, eclipse);
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed, eclipse);
    this.drawStarCrystals(ctx, elapsed);
    this.drawObelisks(ctx, daylight, elapsed, eclipse);
    this.drawTradeRoutes(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawAirships(ctx, daylight, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawAmbientParticles(ctx, daylight, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawWindGusts(ctx, elapsed);
    this.drawMeteors(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间双星日食日冕奇观
    if (eclipse > 0.03) {
      this.drawEclipseCorona(ctx, w, h, eclipse, elapsed);
    }

    ctx.restore();
  }

  drawAurora(ctx, w, h, strength, elapsed) {
    if (strength <= 0.02) return;
    const seasonPalettes = [
      ["rgba(94, 230, 168, ", "rgba(92, 225, 230, "],
      ["rgba(255, 190, 107, ", "rgba(255, 128, 160, "],
      ["rgba(145, 220, 255, ", "rgba(182, 140, 255, "],
      ["rgba(128, 150, 255, ", "rgba(92, 225, 230, "]
    ];
    const pal = seasonPalettes[this.world.season] || seasonPalettes[0];
    ctx.save();
    for (let b = 0; b < 3; b++) {
      const baseY = h * (0.14 + b * 0.14);
      const amp = 22 + b * 10;
      const bandH = 68 + b * 18;
      const grad = ctx.createLinearGradient(0, baseY - bandH * 0.6, 0, baseY + bandH);
      grad.addColorStop(0, `${pal[b % 2]}0)`);
      grad.addColorStop(0.45, `${pal[b % 2]}${(0.12 * strength).toFixed(3)})`);
      grad.addColorStop(1, `${pal[(b + 1) % 2]}0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + bandH);
      for (let x = 0; x <= w; x += 28) {
        const y = baseY + Math.sin(x * 0.0055 + elapsed * (0.4 + b * 0.12) + b * 1.9) * amp
          + Math.cos(x * 0.011 - elapsed * 0.25 + b) * (amp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY + bandH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawStars(ctx, daylight, elapsed, eclipse = 0) {
    const nightFactor = Math.max(0.14, 1 - daylight + eclipse * 0.8);
    for (const s of this.world.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(218, 240, 255, ${Math.min(0.95, twinkle * nightFactor * 0.68).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawClouds(ctx, daylight) {
    const alphaScale = 0.5 + daylight * 0.62;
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

      ctx.restore();
    }
  }

  drawFlora(ctx, daylight, elapsed, eclipse = 0) {
    const glowBoost = Math.min(1.25, 0.65 + (1 - daylight) * 0.35 + eclipse * 0.4);
    for (const f of this.world.flora) {
      const r = 2 + (f.energy / 100) * 4.2 + eclipse * 0.9;
      const p = 0.84 + 0.16 * Math.sin(elapsed * 2 + f.phase);
      if (eclipse > 0.25) {
        ctx.fillStyle = `hsla(${f.hue}, 95%, 78%, ${(0.18 * eclipse).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 2.1 * p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${f.hue}, 82%, 70%, ${Math.min(1, 0.75 * glowBoost).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStarCrystals(ctx, elapsed) {
    for (const sc of this.world.starCrystals || []) {
      const twinkle = 0.82 + 0.18 * Math.sin(elapsed * 5 + sc.phase);
      const scale = (0.65 + (sc.energy / sc.maxEnergy) * 0.55) * twinkle;
      ctx.save();
      ctx.translate(sc.x, sc.y);

      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 20 * scale);
      halo.addColorStop(0, `hsla(${sc.hue}, 96%, 80%, 0.65)`);
      halo.addColorStop(1, `hsla(${sc.hue}, 96%, 72%, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 20 * scale, 0, Math.PI * 2);
      ctx.fill();

      // 四芒星陨晶簇
      ctx.fillStyle = `hsla(${sc.hue}, 95%, 86%, 0.95)`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + elapsed * 0.4;
        const rad = i % 2 === 0 ? 7.5 * scale : 2.6 * scale;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawObelisks(ctx, daylight, elapsed, eclipse = 0) {
    for (const ob of this.world.obelisks || []) {
      const glow = ob.awake ? 1 : ob.glow;
      const rgb = ob.blessing.rgb;
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * (ob.awake ? 2.8 : 1.5) + ob.runePhase);

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 觉醒天柱光束
      if (ob.awake || glow > 0.25) {
        const beamH = ob.awake ? 118 : 34 + glow * 45;
        const beamAlpha = ob.awake ? 0.28 * pulse : glow * 0.16;
        const beamGrad = ctx.createLinearGradient(0, -beamH, 0, 6);
        beamGrad.addColorStop(0, `rgba(${rgb}, 0)`);
        beamGrad.addColorStop(0.7, `rgba(${rgb}, ${(beamAlpha * 0.8).toFixed(3)})`);
        beamGrad.addColorStop(1, `rgba(${rgb}, ${beamAlpha.toFixed(3)})`);
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-18 - (ob.awake ? 6 : 0), -beamH);
        ctx.lineTo(18 + (ob.awake ? 6 : 0), -beamH);
        ctx.lineTo(10, 0);
        ctx.closePath();
        ctx.fill();
      }

      // 基座星轨法阵
      const auraR = ob.awake ? 34 : 22 + glow * 10;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR * (1 + eclipse * 0.2));
      aura.addColorStop(0, `rgba(${rgb}, ${(0.18 + glow * 0.36).toFixed(3)})`);
      aura.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.scale(1, 0.52);
      ctx.rotate(elapsed * (ob.awake ? 0.55 : 0.18) + ob.runePhase);
      ctx.strokeStyle = `rgba(${rgb}, ${(0.28 + glow * 0.55).toFixed(3)})`;
      ctx.lineWidth = ob.awake ? 1.8 : 1.1;
      ctx.setLineDash(ob.awake ? [6, 5] : [3, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, ob.awake ? 24 : 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 投影阴影
      ctx.fillStyle = "rgba(4, 9, 20, 0.48)";
      ctx.beginPath();
      ctx.ellipse(2, 4, 11, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 方尖碑石柱（左明右暗双面立体感）
      const h = 28;
      ctx.fillStyle = ob.awake ? "#253658" : "#1f2a42";
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(-7, 2);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ob.awake ? "#36507d" : "#2c3c5c";
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(7, 2);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();

      // 符文刻线（随共鸣度自下而上点亮）
      const runeHeight = Math.max(4, (h - 6) * glow);
      ctx.strokeStyle = ob.awake
        ? `rgba(255, 255, 255, ${(0.82 * pulse).toFixed(2)})`
        : `rgba(${rgb}, ${(0.22 + glow * 0.72).toFixed(3)})`;
      ctx.lineWidth = ob.awake ? 1.9 : 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.lineTo(0, 1 - runeHeight);
      ctx.stroke();

      // 顶部悬浮星钻
      const bob = Math.sin(elapsed * 3.1 + ob.runePhase) * (ob.awake ? 3 : 1.2);
      const capY = -h - 8 + bob;
      ctx.fillStyle = ob.awake ? ob.blessing.color : `rgba(${rgb}, ${(0.35 + glow * 0.6).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(0, capY - 5.5);
      ctx.lineTo(4, capY);
      ctx.lineTo(0, capY + 5.5);
      ctx.lineTo(-4, capY);
      ctx.closePath();
      ctx.fill();

      // 碑名标注
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awake ? ob.blessing.color : "rgba(192, 214, 242, 0.78)";
      ctx.textAlign = "center";
      ctx.fillText(ob.awake ? `✦ ${ob.name}` : ob.name, 0, 19);

      ctx.restore();
    }
  }

  drawTradeRoutes(ctx, daylight, elapsed) {
    const routes = this.world.tradeRoutes || [];
    if (routes.length === 0) return;
    ctx.save();
    for (const r of routes) {
      const a = this.world.settlements.find((s) => s.id === r.fromId);
      const b = this.world.settlements.find((s) => s.id === r.toId);
      if (!a || !b) continue;
      const mid = this.world.getRoutePoint(a.x, a.y, b.x, b.y, r.bend, 0.5);
      const rgbA = (a.culture && a.culture.rgb) || "255, 206, 118";
      const rgbB = (b.culture && b.culture.rgb) || "92, 225, 230";

      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      const baseAlpha = 0.22 + (1 - daylight) * 0.14;
      grad.addColorStop(0, `rgba(${rgbA}, ${baseAlpha.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(255, 232, 168, ${(baseAlpha * 1.15).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgbB}, ${baseAlpha.toFixed(3)})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 7]);
      ctx.lineDashOffset = -elapsed * 14;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mid.cx, mid.cy, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Flowing starlight navigation beads along the route
      for (let i = 0; i < 3; i++) {
        const t = ((elapsed * 0.08 + i / 3 + (r.fromId * 0.17)) % 1);
        const pt = this.world.getRoutePoint(a.x, a.y, b.x, b.y, r.bend, t);
        ctx.fillStyle = `rgba(255, 238, 188, ${(0.42 + (1 - daylight) * 0.28).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawSettlements(ctx, daylight, elapsed) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const cRgb = (st.culture && st.culture.rgb) || "255, 206, 118";
      const cHex = (st.culture && st.culture.color) || "#ffcf7c";
      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * 1.9);
      aura.addColorStop(0, "rgba(255, 206, 118, 0.38)");
      aura.addColorStop(0.6, `rgba(${cRgb}, 0.16)`);
      aura.addColorStop(1, "rgba(255, 206, 118, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 文化学派外环徽章弧
      ctx.strokeStyle = `rgba(${cRgb}, 0.45)`;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(st.x, st.y, r + 4.5, elapsed * 0.2, elapsed * 0.2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = "rgba(255, 204, 108, 0.62)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // 阶数光塔卫星点
      for (let i = 0; i < st.tier; i++) {
        const ang = (i * Math.PI * 2) / st.tier + elapsed * 0.35;
        ctx.fillStyle = "rgba(255, 232, 175, 0.85)";
        ctx.beginPath();
        ctx.arc(st.x + Math.cos(ang) * (r * 0.65), st.y + Math.sin(ang) * (r * 0.65), 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#ffd37a";
      ctx.beginPath();
      ctx.arc(st.x, st.y, 3.6 + st.tier * 0.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.92)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, st.x, st.y - r - 9);

      // 徽章小菱标
      const tagX = st.x;
      const tagY = st.y + r + 8;
      ctx.fillStyle = cHex;
      ctx.beginPath();
      ctx.moveTo(tagX, tagY - 3);
      ctx.lineTo(tagX + 3, tagY);
      ctx.lineTo(tagX, tagY + 3);
      ctx.lineTo(tagX - 3, tagY);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : (k.state === "遗迹朝圣" ? "#d5b8ff" : "#ffbe6b");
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

  drawAirships(ctx, daylight, elapsed) {
    for (const s of this.world.airships || []) {
      const scale = s.scale || 1;
      const isBoosted = (s.boostTimer || 0) > 0;
      const bob = Math.sin(elapsed * 2.6 + s.id) * 1.4;
      const sailRgb = s.rgb || "255, 206, 118";
      const sailColor = s.color || "#ffcf7c";

      // 航迹尾流
      if (s.trail && s.trail.length > 1) {
        const tail = s.trail[0];
        const tGrad = ctx.createLinearGradient(tail.x, tail.y, s.x, s.y);
        tGrad.addColorStop(0, `rgba(${sailRgb}, 0)`);
        tGrad.addColorStop(1, isBoosted ? "rgba(130, 245, 255, 0.72)" : `rgba(${sailRgb}, 0.52)`);
        ctx.strokeStyle = tGrad;
        ctx.lineWidth = (isBoosted ? 3.2 : 2.0) * scale;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let i = 1; i < s.trail.length; i++) {
          ctx.lineTo(s.trail[i].x, s.trail[i].y);
        }
        ctx.stroke();
      }

      // 海面/地面投影，凸显高空浮游感
      ctx.save();
      ctx.translate(s.x + 8 * scale, s.y + 14 * scale);
      ctx.rotate(s.angle);
      ctx.fillStyle = "rgba(4, 9, 20, 0.3)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 12 * scale, 4.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(s.x, s.y + bob);
      ctx.rotate(s.angle);

      // 船周暖光与顺风加速环
      const haloR = (isBoosted ? 24 : 18) * scale;
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, haloR);
      halo.addColorStop(0, isBoosted ? "rgba(120, 245, 255, 0.42)" : `rgba(${sailRgb}, 0.28)`);
      halo.addColorStop(1, `rgba(${sailRgb}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, haloR, 0, Math.PI * 2);
      ctx.fill();

      if (isBoosted) {
        ctx.strokeStyle = "rgba(140, 248, 255, 0.58)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(2 * scale, 0, 11 * scale, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }

      // 浮空光帆（1~3 层半透明羽翼光帆）
      const sailCount = s.sailCount || 1;
      for (let i = 0; i < sailCount; i++) {
        const offsetX = (i - (sailCount - 1) * 0.5) * 5.2 * scale;
        const wingLen = (11.5 - i * 1.1) * scale;
        const billow = Math.sin(elapsed * 4.5 + s.id + i) * 1.1;
        ctx.fillStyle = s.shipClass === "pioneer"
          ? `rgba(255, 232, 168, ${(0.82 - i * 0.12).toFixed(2)})`
          : `rgba(${sailRgb}, ${(0.76 - i * 0.1).toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(offsetX + 3.5 * scale, 0);
        ctx.quadraticCurveTo(offsetX + billow, -wingLen, offsetX - 4.5 * scale, -wingLen * 0.65);
        ctx.lineTo(offsetX - 2.5 * scale, 0);
        ctx.lineTo(offsetX - 4.5 * scale, wingLen * 0.65);
        ctx.quadraticCurveTo(offsetX + billow, wingLen, offsetX + 3.5 * scale, 0);
        ctx.closePath();
        ctx.fill();
      }

      // 飞艇船体龙骨
      ctx.fillStyle = "#eef6ff";
      ctx.beginPath();
      ctx.moveTo(11 * scale, 0);
      ctx.quadraticCurveTo(2 * scale, -4.2 * scale, -10 * scale, -1.8 * scale);
      ctx.lineTo(-10 * scale, 1.8 * scale);
      ctx.quadraticCurveTo(2 * scale, 4.2 * scale, 11 * scale, 0);
      ctx.closePath();
      ctx.fill();

      // 舷侧文化徽色条纹
      ctx.strokeStyle = sailColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-7 * scale, 0);
      ctx.lineTo(6.5 * scale, 0);
      ctx.stroke();

      // 船首航灯（夜间与日食分外明亮）
      const lampAlpha = Math.min(1, 0.72 + (1 - daylight) * 0.28);
      ctx.fillStyle = `rgba(255, 246, 198, ${lampAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(10.5 * scale, 0, 2.0 * scale, 0, Math.PI * 2);
      ctx.fill();

      // 旗舰与拓荒舟尾灯
      if (s.shipClass === "flagship" || s.shipClass === "pioneer") {
        ctx.fillStyle = sailColor;
        ctx.beginPath();
        ctx.arc(-10.5 * scale, 0, 2.1 * scale, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // 放大视角或选中时显示船名
      if (this.camera.zoom >= 1.2 || this.world.selectedEntity === s || s.shipClass === "pioneer") {
        ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
        ctx.fillStyle = s.shipClass === "pioneer" ? "#ffe49c" : "rgba(232, 244, 255, 0.88)";
        ctx.textAlign = "center";
        ctx.fillText(s.name, s.x, s.y - 16 * scale + bob);
      }
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns) {
      const fade = Math.max(0, Math.min(1, l.life / 3));
      const sway = Math.sin(elapsed * 2 + l.phase) * 0.4;
      const halo = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, 12);
      halo.addColorStop(0, `rgba(255, 224, 150, ${(0.55 * fade).toFixed(3)})`);
      halo.addColorStop(1, "rgba(255, 190, 107, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = l.color || "#ffcf7c";
      ctx.globalAlpha = fade * 0.92;
      ctx.beginPath();
      ctx.ellipse(l.x + sway, l.y, 2.3, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawAmbientParticles(ctx, daylight, elapsed) {
    const seasonColors = [
      "rgba(255, 196, 220, ", // 萌芽季：落樱/光瓣
      "rgba(255, 222, 138, ", // 炽光季：暖金浮萤
      "rgba(218, 240, 255, ", // 霜晶季：银雪晶尘
      "rgba(182, 156, 255, "  // 星寂季：紫幽星屑
    ];
    const baseCol = seasonColors[this.world.season] || seasonColors[0];
    const vis = this.world.season === 2 ? 0.85 : (0.45 + (1 - daylight) * 0.35);
    for (const p of this.world.ambientParticles || []) {
      const twinkle = 0.6 + 0.4 * Math.sin(elapsed * 2.2 + p.phase);
      ctx.fillStyle = `${baseCol}${(p.alpha * vis * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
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
    }
  }

  drawWindGusts(ctx, elapsed) {
    for (const g of this.world.windGusts || []) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(elapsed * 1.4 + g.phase);
      ctx.strokeStyle = `rgba(170, 245, 255, ${(g.alpha * 0.72).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 3; i++) {
        const startA = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.arc(0, 0, g.radius * (0.65 + i * 0.14), startA, startA + Math.PI * 0.55);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawMeteors(ctx) {
    for (const m of this.world.meteors || []) {
      if (m.trail && m.trail.length > 1) {
        const tail = m.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, m.x, m.y);
        grad.addColorStop(0, `hsla(${m.hue}, 95%, 80%, 0)`);
        grad.addColorStop(1, `hsla(${m.hue}, 98%, 88%, 0.92)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.isAmbient ? 1.8 : 3.2;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let i = 1; i < m.trail.length; i++) ctx.lineTo(m.trail[i].x, m.trail[i].y);
        ctx.stroke();
      }
      ctx.fillStyle = `hsla(${m.hue}, 100%, 94%, 0.98)`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.isAmbient ? 2.1 : 3.6, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const imp of this.world.meteorImpacts || []) {
      ctx.strokeStyle = `hsla(${imp.hue}, 95%, 78%, ${(imp.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(imp.x, imp.y, imp.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `hsla(${imp.hue}, 95%, 90%, ${(imp.alpha * 0.45).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(imp.x, imp.y, imp.radius * 0.58, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawEclipseCorona(ctx, w, h, eclipse, elapsed) {
    const cx = w * 0.5;
    const cy = h * 0.19;
    const r = Math.min(w, h) * 0.055;

    ctx.save();
    // 日冕金青光晕
    const corona = ctx.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 4.2);
    corona.addColorStop(0, `rgba(255, 224, 158, ${(0.72 * eclipse).toFixed(3)})`);
    corona.addColorStop(0.28, `rgba(92, 225, 230, ${(0.34 * eclipse).toFixed(3)})`);
    corona.addColorStop(0.65, `rgba(145, 110, 255, ${(0.14 * eclipse).toFixed(3)})`);
    corona.addColorStop(1, "rgba(10, 12, 32, 0)");
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 4.2, 0, Math.PI * 2);
    ctx.fill();

    // 放射日冕丝
    ctx.strokeStyle = `rgba(255, 230, 180, ${(0.22 * eclipse).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 + elapsed * 0.08;
      const len = r * (2.2 + 0.45 * Math.sin(elapsed * 2 + i * 1.7));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }

    // 琥珀阳金边环
    ctx.strokeStyle = `rgba(255, 222, 138, ${(0.95 * eclipse).toFixed(3)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // 青冥月遮蔽暗盘
    ctx.fillStyle = `rgba(8, 11, 26, ${(0.92 * eclipse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
    ctx.fill();

    // 钻石环闪光
    const glintA = -Math.PI * 0.25 + Math.sin(elapsed * 0.7) * 0.1;
    const gx = cx + Math.cos(glintA) * r;
    const gy = cy + Math.sin(glintA) * r;
    const glint = ctx.createRadialGradient(gx, gy, 1, gx, gy, r * 0.75);
    glint.addColorStop(0, `rgba(255, 255, 240, ${(0.95 * eclipse).toFixed(3)})`);
    glint.addColorStop(1, "rgba(255, 210, 140, 0)");
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 0.75, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "obelisk" ? 34 : (e.type === "settlement" ? 28 : (e.type === "airship" ? 24 * (e.scale || 1) : 18)));
    ctx.strokeStyle = e.type === "obelisk" && e.blessing
      ? e.blessing.color
      : (e.type === "airship" && e.color ? e.color : (e.type === "starCrystal" ? "#ffcf7c" : "#5ce1e6"));
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;