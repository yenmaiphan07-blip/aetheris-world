// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星陨双蚀 · 穹光天象）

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
    const eclipse = this.world.getEclipseStrength ? this.world.getEclipseStrength() : 0;
    const aurora = this.world.getAuroraStrength ? this.world.getAuroraStrength() : 0;
    const elapsed = this.world.elapsed;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = "#040812";
    ctx.fillRect(0, 0, w, h);

    // 应用相机变换（世界层）
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-w / 2 + this.camera.x, -h / 2 + this.camera.y);

    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.terrainCanvas, 0, 0, w, h);

    // 昼夜天光与双星日食紫靛天幕遮罩
    const nightAlpha = (1 - daylight) * 0.48;
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    if (eclipse > 0.01) {
      ctx.fillStyle = `rgba(22, 8, 42, ${(eclipse * 0.56).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // 星空、巨兽、生态与星陨
    this.drawStars(ctx, daylight, elapsed, eclipse);
    this.drawWhales(ctx, elapsed, eclipse);
    this.drawFlora(ctx, daylight, elapsed, eclipse);
    this.drawStarfallShards(ctx, elapsed, eclipse);
    this.drawSettlements(ctx, daylight, elapsed, eclipse);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawImpactRings(ctx);
    this.drawMeteors(ctx);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 穹顶天象叠层（极光缎带与双星日食环冕，不受缩放影响）
    if (aurora > 0.02) {
      this.drawAurora(ctx, w, h, aurora, elapsed, eclipse);
    }
    this.drawTwinStars(ctx, w, h, daylight, elapsed, eclipse);

    ctx.restore();
  }

  drawStars(ctx, daylight, elapsed, eclipse = 0) {
    const nightFactor = Math.min(1, Math.max(0.12, 1 - daylight) + eclipse * 0.78);
    for (const s of this.world.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase);
      const radius = s.r * (1 + eclipse * 0.25);
      ctx.fillStyle = `rgba(218, 238, 255, ${(twinkle * nightFactor * 0.78).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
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

  drawAurora(ctx, w, h, strength, elapsed, eclipse = 0) {
    const s = this.world.season;
    const palettes = [
      [162, 192, 268], // 萌芽季：翠青与淡紫
      [34, 340, 282],  // 炽光季：琥珀与绯霞
      [194, 218, 264], // 霜晶季：冰青与银蓝
      [252, 284, 192]  // 星寂季：靛紫与幽青
    ];
    const pal = palettes[s] || palettes[0];
    const alphaBase = Math.min(0.32, strength * (0.16 + eclipse * 0.14));

    ctx.save();
    for (let band = 0; band < 3; band++) {
      const yBase = h * (0.09 + band * 0.085);
      const hue = pal[band % pal.length];
      ctx.beginPath();
      for (let x = -20; x <= w + 20; x += 36) {
        const wave = Math.sin(x * 0.006 + elapsed * (0.35 + band * 0.12) + band * 1.9) * (20 + band * 8);
        const wave2 = Math.cos(x * 0.011 - elapsed * 0.25 + band) * 10;
        const y = yBase + wave + wave2;
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(w + 20, yBase + 95);
      ctx.lineTo(-20, yBase + 95);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, yBase - 25, 0, yBase + 92);
      grad.addColorStop(0, `hsla(${hue}, 90%, 72%, 0)`);
      grad.addColorStop(0.35, `hsla(${hue}, 92%, 70%, ${alphaBase.toFixed(3)})`);
      grad.addColorStop(1, `hsla(${hue}, 88%, 62%, 0)`);
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();
  }

  drawTwinStars(ctx, w, h, daylight, elapsed, eclipse = 0) {
    const cx = w * 0.5;
    const cy = h * 0.19;
    const sepBase = Math.min(w * 0.18, 175);
    const orbitDrift = Math.sin(this.world.timeOfDay * Math.PI * 2) * 32;
    const sep = sepBase * (1 - eclipse * 0.99);

    const solisX = cx - sep + orbitDrift * (1 - eclipse);
    const solisY = cy + Math.sin(elapsed * 0.3) * 3 * (1 - eclipse);
    const velaX = cx + sep + orbitDrift * (1 - eclipse);
    const velaY = cy - Math.sin(elapsed * 0.3) * 3 * (1 - eclipse);

    // 琥珀阳 Solis 辉光
    const solisR = 20 + eclipse * 8;
    const solisAlpha = 0.24 + daylight * 0.22 + eclipse * 0.42;
    const sg = ctx.createRadialGradient(solisX, solisY, 4, solisX, solisY, solisR * 3.4);
    sg.addColorStop(0, `rgba(255, 226, 158, ${Math.min(0.85, solisAlpha).toFixed(3)})`);
    sg.addColorStop(0.32, `rgba(255, 178, 92, ${(solisAlpha * 0.48).toFixed(3)})`);
    sg.addColorStop(1, "rgba(255, 160, 72, 0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(solisX, solisY, solisR * 3.4, 0, Math.PI * 2);
    ctx.fill();

    // 青冥月 Vela 辉光
    const velaR = 17 + eclipse * 6;
    const velaAlpha = 0.2 + (1 - daylight) * 0.24 + eclipse * 0.35;
    const vg = ctx.createRadialGradient(velaX, velaY, 2, velaX, velaY, velaR * 3.0);
    vg.addColorStop(0, `rgba(148, 240, 255, ${Math.min(0.75, velaAlpha).toFixed(3)})`);
    vg.addColorStop(0.4, `rgba(92, 200, 245, ${(velaAlpha * 0.38).toFixed(3)})`);
    vg.addColorStop(1, "rgba(92, 200, 245, 0)");
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.arc(velaX, velaY, velaR * 3.0, 0, Math.PI * 2);
    ctx.fill();

    // 正常状态下的柔和天体核心
    if (eclipse < 0.95) {
      ctx.fillStyle = `rgba(255, 236, 190, ${((0.38 + daylight * 0.32) * (1 - eclipse * 0.4)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(solisX, solisY, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(182, 242, 255, ${((0.34 + (1 - daylight) * 0.34) * (1 - eclipse * 0.3)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(velaX, velaY, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 双星日食交汇时的日冕环食与钻石星芒
    if (eclipse > 0.08) {
      ctx.save();
      ctx.translate(cx, cy);

      // 日冕光芒
      ctx.strokeStyle = `rgba(255, 224, 152, ${(eclipse * 0.34).toFixed(3)})`;
      ctx.lineWidth = 1.4;
      const rays = 12;
      for (let i = 0; i < rays; i++) {
        const ang = (i / rays) * Math.PI * 2 + elapsed * 0.14;
        const inner = 25;
        const outer = 48 + Math.sin(elapsed * 2.6 + i * 1.7) * 14;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * inner, Math.sin(ang) * inner);
        ctx.lineTo(Math.cos(ang) * outer, Math.sin(ang) * outer);
        ctx.stroke();
      }

      // 外圈青紫交融日冕环
      ctx.strokeStyle = `rgba(255, 214, 128, ${(eclipse * 0.85).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(128, 232, 255, ${(eclipse * 0.7).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 25.5 + Math.sin(elapsed * 3) * 1.2, 0, Math.PI * 2);
      ctx.stroke();

      // 日食暗影核
      ctx.fillStyle = `rgba(12, 6, 26, ${(eclipse * 0.92).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
      ctx.fill();

      // 钻石环闪点
      const sparkAng = -Math.PI * 0.25 + Math.sin(elapsed * 0.9) * 0.18;
      const dx = Math.cos(sparkAng) * 21;
      const dy = Math.sin(sparkAng) * 21;
      const dg = ctx.createRadialGradient(dx, dy, 0, dx, dy, 12);
      dg.addColorStop(0, `rgba(255, 252, 232, ${(eclipse * 0.95).toFixed(3)})`);
      dg.addColorStop(1, "rgba(255, 220, 140, 0)");
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(dx, dy, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawWhales(ctx, elapsed, eclipse = 0) {
    for (const w of this.world.whales) {
      const heading = Math.atan2(w.vy || Math.sin(w.angle), w.vx || Math.cos(w.angle));
      const ripple = 1 + 0.08 * Math.sin(elapsed * 2.2 + w.phase);

      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(heading);

      // 荧光涟漪光环（日食之际泛起金紫共鸣）
      ctx.strokeStyle = eclipse > 0.2 ? `rgba(232, 192, 255, ${(0.28 + eclipse * 0.26).toFixed(3)})` : "rgba(155, 195, 255, 0.22)";
      ctx.lineWidth = 1.5 + eclipse * 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 88 * ripple, 34 * ripple, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 深海灵光辉光
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 84 + eclipse * 20);
      g.addColorStop(0, eclipse > 0.2 ? "rgba(218, 172, 255, 0.72)" : "rgba(176, 152, 255, 0.62)");
      g.addColorStop(0.55, eclipse > 0.2 ? "rgba(255, 196, 128, 0.26)" : "rgba(92, 225, 230, 0.24)");
      g.addColorStop(1, "rgba(100, 200, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, 84 + eclipse * 20, 34 + eclipse * 8, 0, 0, Math.PI * 2);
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

  drawFlora(ctx, daylight, elapsed, eclipse = 0) {
    const glowBoost = Math.min(1.2, 0.65 + (1 - daylight) * 0.35 + eclipse * 0.35);
    for (const f of this.world.flora) {
      const r = 2 + (f.energy / 100) * 4.2 + eclipse * 1.1;
      const p = 0.84 + 0.16 * Math.sin(elapsed * (2 + eclipse * 1.6) + f.phase);
      if (eclipse > 0.18 || (1 - daylight) > 0.55) {
        ctx.fillStyle = `hsla(${f.hue}, 88%, 74%, ${(0.18 + eclipse * 0.22).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * p * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${f.hue}, 82%, ${Math.min(86, 70 + eclipse * 12).toFixed(0)}%, ${(Math.min(1, 0.75 * glowBoost)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawStarfallShards(ctx, elapsed, eclipse = 0) {
    if (!this.world.starfallShards) return;
    for (const sh of this.world.starfallShards) {
      const ratio = Math.max(0.35, sh.energy / Math.max(1, sh.maxEnergy));
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 3.4 + sh.phase);
      const auraR = (20 + eclipse * 6) * ratio * pulse;

      // 柔和星辉光晕
      const g = ctx.createRadialGradient(sh.x, sh.y, 1, sh.x, sh.y, auraR);
      g.addColorStop(0, `hsla(${sh.hue}, 96%, 84%, 0.78)`);
      g.addColorStop(0.45, `hsla(${sh.hue}, 90%, 68%, 0.28)`);
      g.addColorStop(1, `hsla(${sh.hue}, 90%, 68%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 旋转菱形星陨晶体
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(elapsed * 0.45 + sh.phase);
      const s = 6.2 * ratio * pulse;
      ctx.fillStyle = `hsla(${sh.hue}, 94%, 82%, 0.95)`;
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.4);
      ctx.lineTo(s * 0.85, 0);
      ctx.lineTo(0, s * 1.4);
      ctx.lineTo(-s * 0.85, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 250, 232, 0.85)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // 绕行微尘
      const orbitA = elapsed * 2.1 + sh.phase;
      ctx.fillStyle = "rgba(255, 244, 210, 0.9)";
      ctx.beginPath();
      ctx.arc(Math.cos(orbitA) * (s + 4.5), Math.sin(orbitA) * (s + 4.5), 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawMeteors(ctx) {
    if (!this.world.meteors) return;
    for (const m of this.world.meteors) {
      if (m.trail && m.trail.length > 1) {
        const tail = m.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, m.x, m.y);
        grad.addColorStop(0, `hsla(${m.hue}, 95%, 78%, 0)`);
        grad.addColorStop(0.65, `hsla(${m.hue}, 95%, 76%, 0.55)`);
        grad.addColorStop(1, "rgba(255, 252, 238, 0.98)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let i = 1; i < m.trail.length; i++) {
          ctx.lineTo(m.trail[i].x, m.trail[i].y);
        }
        ctx.stroke();
      }
      // 彗核光晕
      const hg = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 14);
      hg.addColorStop(0, "rgba(255, 255, 245, 0.98)");
      hg.addColorStop(0.4, `hsla(${m.hue}, 95%, 78%, 0.55)`);
      hg.addColorStop(1, `hsla(${m.hue}, 95%, 72%, 0)`);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawImpactRings(ctx) {
    if (!this.world.impactRings) return;
    for (const r of this.world.impactRings) {
      ctx.strokeStyle = `hsla(${r.hue}, 96%, 80%, ${(r.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 246, 218, ${(r.alpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawLanterns(ctx, elapsed) {
    if (!this.world.lanterns) return;
    for (const l of this.world.lanterns) {
      const fade = Math.min(1, l.life / 2.5);
      const glow = 0.8 + 0.2 * Math.sin(elapsed * 5 + l.phase);
      const hue = l.hue || 40;
      const g = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, 9.5);
      g.addColorStop(0, `hsla(${hue}, 100%, 84%, ${(fade * glow * 0.9).toFixed(3)})`);
      g.addColorStop(1, `hsla(${hue}, 95%, 64%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 9.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${hue}, 100%, 88%, ${(fade * 0.95).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSettlements(ctx, daylight, elapsed, eclipse = 0) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * (1.9 + eclipse * 0.55));
      aura.addColorStop(0, eclipse > 0.2 ? "rgba(255, 218, 138, 0.56)" : "rgba(255, 206, 118, 0.38)");
      aura.addColorStop(1, "rgba(255, 206, 118, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * (1.9 + eclipse * 0.55) * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 204, 108, 0.62)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      // 根据城邦阶位绘制外环灯柱节点
      if (st.tier >= 2) {
        const nodes = st.tier === 3 ? 6 : 4;
        ctx.fillStyle = st.tier === 3 ? "#e8c4ff" : "#99f3ff";
        for (let i = 0; i < nodes; i++) {
          const ang = (i / nodes) * Math.PI * 2 + elapsed * 0.2;
          ctx.beginPath();
          ctx.arc(st.x + Math.cos(ang) * r, st.y + Math.sin(ang) * r, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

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
      ctx.fillStyle = k.carryingStarlight ? "#f3c1ff" : (k.carrying > 0 ? "#5ce1e6" : "#ffbe6b");
      ctx.beginPath();
      ctx.arc(k.x, k.y, k.carryingStarlight ? 2.8 : 2.3, 0, Math.PI * 2);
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

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "settlement" ? 28 : (e.type === "starfall" ? 18 : 16));
    ctx.strokeStyle = e.type === "starfall" ? "#f2c6ff" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;