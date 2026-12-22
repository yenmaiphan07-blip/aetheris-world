// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星陨日蚀与双穹交响）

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
    const eclipse = this.world.eclipseIntensity || 0;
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

    // 昼夜天光与日食暗穹遮罩
    const nightAlpha = Math.min(0.62, (1 - daylight) * 0.46 + eclipse * 0.34);
    ctx.fillStyle = eclipse > 0.05
      ? `rgba(14, 8, 34, ${nightAlpha.toFixed(3)})`
      : `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 星空、巨兽、星陨矿脉、生态与文明
    this.drawStars(ctx, daylight, eclipse, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawStarfalls(ctx, elapsed);
    this.drawFlora(ctx, daylight, eclipse, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawLanterns(ctx, elapsed);
    this.drawMeteors(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 天幕氛围层（屏幕空间，保持极光、双星倒影与日冕光环优雅稳定）
    this.drawAurora(ctx, w, h, elapsed);
    this.drawCelestialBodies(ctx, w, h, daylight, eclipse, elapsed);
    this.drawAmbientParticles(ctx, elapsed);

    ctx.restore();
  }

  drawStars(ctx, daylight, eclipse, elapsed) {
    const nightFactor = Math.min(1, Math.max(0.14, 1 - daylight + eclipse * 0.72));
    for (const s of this.world.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(218, 240, 255, ${(twinkle * nightFactor * 0.78).toFixed(3)})`;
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

  drawStarfalls(ctx, elapsed) {
    for (const sf of this.world.starfalls || []) {
      const ratio = Math.max(0.25, sf.energy / Math.max(1, sf.maxEnergy));
      const pulse = 0.88 + 0.16 * Math.sin(elapsed * 3.4 + sf.phase);
      const r = 6.2 + ratio * 4.5;

      // 星陨光晕
      const aura = ctx.createRadialGradient(sf.x, sf.y, 1, sf.x, sf.y, r * 3.4);
      aura.addColorStop(0, `hsla(${sf.hue}, 96%, 78%, ${(0.55 * ratio).toFixed(2)})`);
      aura.addColorStop(0.5, `hsla(${sf.hue}, 88%, 68%, ${(0.18 * ratio).toFixed(2)})`);
      aura.addColorStop(1, `hsla(${sf.hue}, 88%, 68%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(sf.x, sf.y, r * 3.4 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 脉冲星环
      const ringR = r * (1.2 + ((elapsed * 0.9 + sf.phase) % 1) * 1.4);
      const ringA = 1 - ((elapsed * 0.9 + sf.phase) % 1);
      ctx.strokeStyle = `hsla(${sf.hue}, 95%, 80%, ${(ringA * 0.42).toFixed(2)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(sf.x, sf.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // 多面菱形星晶核
      ctx.save();
      ctx.translate(sf.x, sf.y);
      ctx.rotate(Math.sin(elapsed * 1.1 + sf.phase) * 0.12);
      ctx.fillStyle = `hsla(${sf.hue}, 96%, 84%, 0.94)`;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.15);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(0, r * 1.15);
      ctx.lineTo(-r * 0.72, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.6);
      ctx.lineTo(r * 0.34, 0);
      ctx.lineTo(0, r * 0.6);
      ctx.lineTo(-r * 0.34, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawFlora(ctx, daylight, eclipse, elapsed) {
    const glowBoost = 0.65 + (1 - daylight) * 0.35 + eclipse * 0.32;
    for (const f of this.world.flora) {
      const r = (2 + (f.energy / 100) * 4.2) * (1 + eclipse * 0.28);
      const p = 0.84 + 0.16 * Math.sin(elapsed * 2 + f.phase);
      if (eclipse > 0.15) {
        ctx.fillStyle = `hsla(${f.hue}, 92%, 78%, ${(eclipse * 0.28).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 2.1 * p, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${f.hue}, 82%, ${Math.min(88, 70 + eclipse * 16).toFixed(0)}%, ${Math.min(1, 0.75 * glowBoost).toFixed(2)})`;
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
      aura.addColorStop(0, "rgba(255, 206, 118, 0.42)");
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

      if (st.tier >= 2) {
        ctx.strokeStyle = "rgba(92, 225, 230, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(st.x, st.y, r + 4.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.92)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, st.x, st.y - r - 6);
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      const heavy = k.carrying > 14;
      ctx.fillStyle = heavy ? "#fff3a6" : (k.carrying > 0 ? "#5ce1e6" : "#ffbe6b");
      ctx.beginPath();
      ctx.arc(k.x, k.y, heavy ? 3.0 : 2.3, 0, Math.PI * 2);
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
      ctx.strokeStyle = p.hue != null
        ? `hsla(${p.hue}, 95%, 76%, ${(p.alpha * 0.88).toFixed(3)})`
        : `rgba(92, 225, 230, ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = p.hue != null ? 2.0 : 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns || []) {
      const fade = Math.max(0, Math.min(1, l.life / 2.2));
      const twinkle = 0.86 + 0.14 * Math.sin(elapsed * 5.2 + l.phase);
      const glow = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, 12);
      glow.addColorStop(0, `hsla(${l.hue || 42}, 100%, 84%, ${(0.88 * fade * twinkle).toFixed(3)})`);
      glow.addColorStop(0.45, `hsla(${l.hue || 42}, 96%, 64%, ${(0.34 * fade).toFixed(3)})`);
      glow.addColorStop(1, `hsla(${l.hue || 42}, 96%, 60%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${l.hue || 42}, 100%, 92%, ${(0.95 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMeteors(ctx) {
    for (const m of this.world.meteors || []) {
      if (m.trail && m.trail.length > 1) {
        for (let i = 1; i < m.trail.length; i++) {
          const t = i / m.trail.length;
          ctx.strokeStyle = `hsla(${m.hue}, 96%, ${70 + t * 25}%, ${(t * 0.82).toFixed(3)})`;
          ctx.lineWidth = 0.8 + t * 3.0;
          ctx.beginPath();
          ctx.moveTo(m.trail[i - 1].x, m.trail[i - 1].y);
          ctx.lineTo(m.trail[i].x, m.trail[i].y);
          ctx.stroke();
        }
      }
      // 流星核心光晕与星芒
      const g = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 18);
      g.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      g.addColorStop(0.35, `hsla(${m.hue}, 98%, 74%, 0.72)`);
      g.addColorStop(1, `hsla(${m.hue}, 98%, 68%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(m.x, m.y, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAurora(ctx, w, h, elapsed) {
    const strength = this.world.getAuroraStrength();
    if (strength <= 0.02) return;
    const seasonColors = [
      ["rgba(94, 230, 168,", "rgba(92, 225, 230,"],   // 萌芽季
      ["rgba(255, 190, 107,", "rgba(255, 110, 156,"], // 炽光季
      ["rgba(148, 225, 255,", "rgba(94, 230, 210,"],  // 霜晶季
      ["rgba(182, 140, 255,", "rgba(92, 225, 230,"]   // 星寂季
    ];
    const [c1, c2] = seasonColors[this.world.season] || seasonColors[0];
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const yBase = h * (0.14 + band * 0.11);
      const grad = ctx.createLinearGradient(0, yBase - 42, 0, yBase + 68);
      grad.addColorStop(0, `${band === 0 ? c1 : c2}0)`);
      grad.addColorStop(0.5, `${band === 0 ? c1 : c2}${(strength * (band === 0 ? 0.2 : 0.15)).toFixed(3)})`);
      grad.addColorStop(1, `${band === 0 ? c2 : c1}0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, yBase - 50);
      for (let x = 0; x <= w; x += Math.max(40, Math.floor(w / 18))) {
        const wave = Math.sin(x * 0.0055 + elapsed * (0.45 + band * 0.18) + band * 2.1) * 26;
        ctx.lineTo(x, yBase + wave - 16);
      }
      for (let x = w; x >= 0; x -= Math.max(40, Math.floor(w / 18))) {
        const wave = Math.sin(x * 0.005 + elapsed * (0.38 + band * 0.16) + band * 1.4) * 32;
        ctx.lineTo(x, yBase + wave + 56);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawCelestialBodies(ctx, w, h, daylight, eclipse, elapsed) {
    const cx = w * 0.5;
    const cy = h * 0.18;
    const arcRx = Math.min(w * 0.36, 440);
    const arcRy = Math.min(h * 0.1, 88);

    // 正常轨道与日食交汇平滑插值
    const sunAngle = Math.PI + (this.world.timeOfDay * Math.PI * 2);
    const moonAngle = sunAngle + Math.PI;
    const solisX = cx + Math.cos(sunAngle) * arcRx * (1 - eclipse) + 0;
    const solisY = cy + Math.sin(sunAngle) * arcRy * (1 - eclipse) * 0.45;
    const velaX = cx + Math.cos(moonAngle) * arcRx * (1 - eclipse) + 0;
    const velaY = cy + Math.sin(moonAngle) * arcRy * (1 - eclipse) * 0.45;

    // 琥珀阳 Solis 倒影光晕
    const sunAlpha = Math.min(0.68, daylight * 0.42 + eclipse * 0.35);
    const sg = ctx.createRadialGradient(solisX, solisY, 4, solisX, solisY, 54 + eclipse * 40);
    sg.addColorStop(0, `rgba(255, 224, 152, ${sunAlpha.toFixed(3)})`);
    sg.addColorStop(0.45, `rgba(255, 168, 92, ${(sunAlpha * 0.38).toFixed(3)})`);
    sg.addColorStop(1, "rgba(255, 168, 92, 0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(solisX, solisY, 54 + eclipse * 40, 0, Math.PI * 2);
    ctx.fill();

    // 青冥月 Vela 倒影光晕
    const moonAlpha = Math.min(0.65, (1 - daylight) * 0.42 + eclipse * 0.42);
    const mg = ctx.createRadialGradient(velaX, velaY, 3, velaX, velaY, 48 + eclipse * 34);
    mg.addColorStop(0, `rgba(170, 232, 255, ${moonAlpha.toFixed(3)})`);
    mg.addColorStop(0.45, `rgba(146, 128, 255, ${(moonAlpha * 0.35).toFixed(3)})`);
    mg.addColorStop(1, "rgba(146, 128, 255, 0)");
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(velaX, velaY, 48 + eclipse * 34, 0, Math.PI * 2);
    ctx.fill();

    // 双星交汇日冕光环（Eclipse Corona）
    if (eclipse > 0.04) {
      const coronaR = 32 + eclipse * 20;
      const pulse = 1 + 0.05 * Math.sin(elapsed * 4.2);
      ctx.save();
      ctx.translate(cx, cy);

      const halo = ctx.createRadialGradient(0, 0, coronaR * 0.72, 0, 0, coronaR * 2.9 * pulse);
      halo.addColorStop(0, `rgba(255, 244, 210, ${(eclipse * 0.9).toFixed(3)})`);
      halo.addColorStop(0.28, `rgba(182, 140, 255, ${(eclipse * 0.48).toFixed(3)})`);
      halo.addColorStop(0.62, `rgba(92, 225, 230, ${(eclipse * 0.18).toFixed(3)})`);
      halo.addColorStop(1, "rgba(92, 225, 230, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, coronaR * 2.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 日冕环与暗月核
      ctx.strokeStyle = `rgba(255, 236, 186, ${(eclipse * 0.95).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, coronaR * 0.86, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(8, 6, 22, ${(eclipse * 0.96).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, coronaR * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawAmbientParticles(ctx, elapsed) {
    const s = this.world.season;
    for (const ap of this.world.ambientParticles || []) {
      const shimmer = 0.7 + 0.3 * Math.sin(elapsed * 2.5 + ap.phase);
      let color;
      if (s === 0) color = `rgba(255, 196, 222, ${(ap.alpha * shimmer * 0.75).toFixed(3)})`;      // 萌芽落樱
      else if (s === 1) color = `rgba(255, 214, 128, ${(ap.alpha * shimmer * 0.72).toFixed(3)})`; // 炽光金尘
      else if (s === 2) color = `rgba(220, 242, 255, ${(ap.alpha * shimmer * 0.85).toFixed(3)})`; // 霜晶飞雪
      else color = `rgba(168, 198, 255, ${(ap.alpha * shimmer * 0.65).toFixed(3)})`;              // 星寂星砂
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, ap.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "settlement" ? 28 : (e.type === "starfall" ? 22 : 18));
    ctx.strokeStyle = e.type === "starfall" ? "#ffbe6b" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;