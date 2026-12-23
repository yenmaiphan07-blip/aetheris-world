// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星陨遗迹 · 双星日食与极光天象）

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
            r = 32 + t * 26 + m * 10;
            g = 104 + t * 46 + m * 14;
            b = 88 + t * 20;
          } else if (s === 1) {
            r = 84 + t * 44 + m * 10;
            g = 122 + t * 42 + m * 12;
            b = 58 + t * 18;
          } else if (s === 2) {
            r = 92 + t * 38;
            g = 124 + t * 34;
            b = 154 + t * 30;
          } else {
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
    const eclipseIntensity = this.world.eclipse ? this.world.eclipse.intensity : 0;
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

    // 昼夜与双星日食天光遮罩
    const nightAlpha = Math.min(0.68, (1 - daylight) * 0.48 + eclipseIntensity * 0.24);
    ctx.fillStyle = eclipseIntensity > 0.1
      ? `rgba(12, 8, 28, ${nightAlpha.toFixed(3)})`
      : `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    this.drawStars(ctx, daylight, elapsed, eclipseIntensity);
    if (auroraStrength > 0.04) this.drawAurora(ctx, w, h, auroraStrength, elapsed);
    this.drawWhaleRipples(ctx);
    this.drawWhales(ctx, elapsed);
    this.drawLeyLines(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed, eclipseIntensity);
    this.drawStarShards(ctx, elapsed);
    this.drawObelisks(ctx, elapsed, daylight);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx, elapsed);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawMeteors(ctx);
    this.drawAmbientParticles(ctx, elapsed);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间双星与日食日冕 + 柔和暗角
    this.drawCelestialOrbs(ctx, w, h, elapsed);
    this.drawVignette(ctx, w, h, eclipseIntensity);

    ctx.restore();
  }

  drawStars(ctx, daylight, elapsed, eclipseIntensity) {
    const nightFactor = Math.min(1, Math.max(0.12, 1 - daylight) + eclipseIntensity * 0.35);
    for (const s of this.world.stars) {
      const twinkle = 0.42 + 0.58 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(218, 238, 255, ${(twinkle * nightFactor * 0.78).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAurora(ctx, w, h, strength, elapsed) {
    const s = this.world.season;
    const palettes = [
      ["rgba(92, 240, 198,", "rgba(122, 178, 255,"],
      ["rgba(255, 196, 112,", "rgba(255, 118, 168,"],
      ["rgba(146, 224, 255,", "rgba(196, 152, 255,"],
      ["rgba(176, 134, 255,", "rgba(92, 225, 230,"]
    ];
    const [cA, cB] = palettes[s] || palettes[0];

    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.16 + band * 0.14);
      const wave = Math.sin(elapsed * 0.38 + band * 2.1) * 28;
      const grad = ctx.createLinearGradient(0, baseY - 60, 0, baseY + 110);
      grad.addColorStop(0, `${cA} 0)`);
      grad.addColorStop(0.45, `${band === 0 ? cA : cB} ${(0.14 * strength).toFixed(3)})`);
      grad.addColorStop(1, `${cB} 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-40, baseY + 90);
      for (let x = -40; x <= w + 40; x += 64) {
        const y = baseY + Math.sin(x * 0.0055 + elapsed * (0.42 + band * 0.12) + band) * 32 + wave * 0.4;
        ctx.lineTo(x, y - 48);
      }
      for (let x = w + 40; x >= -40; x -= 64) {
        const y = baseY + Math.sin(x * 0.0055 + elapsed * (0.42 + band * 0.12) + band) * 32 + wave * 0.4;
        ctx.lineTo(x, y + 66);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawCelestialOrbs(ctx, w, h, elapsed) {
    const t = this.world.timeOfDay;
    const eclipse = this.world.eclipse || { active: false, intensity: 0, timer: 0, duration: 28 };
    const cx = w * 0.44;
    const cy = Math.max(108, h * 0.16);

    // 琥珀阳 Solis 沿上穹缓慢移动
    const solX = cx + Math.sin((t - 0.5) * Math.PI * 1.1) * Math.min(w * 0.14, 170);
    const solY = cy + Math.cos((t - 0.5) * Math.PI * 1.1) * -20;

    // 青冥月 Vela 平时错位，日食期间交叠至琥珀阳中心形成日全食星环
    const normalVelaX = solX + Math.sin(elapsed * 0.09 + 1.4) * 58;
    const normalVelaY = solY + 14 + Math.cos(elapsed * 0.09) * 10;
    const eInt = eclipse.intensity || 0;
    const velaX = normalVelaX + (solX - normalVelaX) * eInt;
    const velaY = normalVelaY + (solY - normalVelaY) * eInt;

    ctx.save();
    // 琥珀阳辉光
    const solR = 16;
    const sGrad = ctx.createRadialGradient(solX, solY, 2, solX, solY, solR * (eInt > 0.2 ? 4.4 : 3.2));
    if (eInt > 0.2) {
      sGrad.addColorStop(0, `rgba(255, 240, 210, ${(0.85 * eInt).toFixed(3)})`);
      sGrad.addColorStop(0.32, `rgba(186, 134, 255, ${(0.52 * eInt).toFixed(3)})`);
      sGrad.addColorStop(0.65, `rgba(92, 225, 230, ${(0.24 * eInt).toFixed(3)})`);
      sGrad.addColorStop(1, "rgba(92, 225, 230, 0)");
    } else {
      sGrad.addColorStop(0, "rgba(255, 236, 178, 0.55)");
      sGrad.addColorStop(0.5, "rgba(255, 176, 92, 0.16)");
      sGrad.addColorStop(1, "rgba(255, 176, 92, 0)");
    }
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(solX, solY, solR * (eInt > 0.2 ? 4.4 : 3.2), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 228, 168, 0.72)";
    ctx.beginPath();
    ctx.arc(solX, solY, solR * 0.76, 0, Math.PI * 2);
    ctx.fill();

    // 青冥月
    const vGrad = ctx.createRadialGradient(velaX, velaY, 2, velaX, velaY, 28);
    vGrad.addColorStop(0, "rgba(116, 232, 245, 0.34)");
    vGrad.addColorStop(1, "rgba(116, 232, 245, 0)");
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.arc(velaX, velaY, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = eInt > 0.35 ? "rgba(10, 14, 30, 0.94)" : "rgba(155, 238, 255, 0.62)";
    ctx.beginPath();
    ctx.arc(velaX, velaY, 12.2, 0, Math.PI * 2);
    ctx.fill();

    if (eInt > 0.25) {
      // 日食钻石环边光
      ctx.strokeStyle = `rgba(255, 234, 186, ${(0.92 * eInt).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(solX, solY, 12.8, 0, Math.PI * 2);
      ctx.stroke();

      const glintAngle = elapsed * 0.65;
      const gx = solX + Math.cos(glintAngle) * 12.8;
      const gy = solY + Math.sin(glintAngle) * 12.8;
      const gRad = ctx.createRadialGradient(gx, gy, 0.5, gx, gy, 18);
      gRad.addColorStop(0, `rgba(255, 255, 244, ${(0.95 * eInt).toFixed(3)})`);
      gRad.addColorStop(1, "rgba(255, 224, 160, 0)");
      ctx.fillStyle = gRad;
      ctx.beginPath();
      ctx.arc(gx, gy, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawVignette(ctx, w, h, eclipseIntensity) {
    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(4, 8, 20, ${(0.34 + eclipseIntensity * 0.22).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  drawClouds(ctx, daylight) {
    const alphaScale = 0.5 + daylight * 0.65;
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
      ctx.strokeStyle = `rgba(116, 228, 245, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r * 1.2, rp.r * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawWhales(ctx, elapsed) {
    for (const w of this.world.whales) {
      const heading = Math.atan2(w.vy || Math.sin(w.angle), w.vx || Math.cos(w.angle));
      const ripple = 1 + 0.08 * Math.sin(elapsed * 2.2 + w.phase);

      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(heading);

      ctx.strokeStyle = "rgba(155, 195, 255, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 88 * ripple, 34 * ripple, 0, 0, Math.PI * 2);
      ctx.stroke();

      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 84);
      g.addColorStop(0, "rgba(176, 152, 255, 0.62)");
      g.addColorStop(0.55, "rgba(92, 225, 230, 0.24)");
      g.addColorStop(1, "rgba(100, 200, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, 84, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      const tailWag = Math.sin(elapsed * 2.4 + w.phase) * 5;
      // 胸鳍
      ctx.fillStyle = "rgba(182, 224, 255, 0.65)";
      ctx.beginPath();
      ctx.moveTo(8, -7);
      ctx.lineTo(-4, -19);
      ctx.lineTo(-2, -6);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(8, 7);
      ctx.lineTo(-4, 19);
      ctx.lineTo(-2, 6);
      ctx.closePath();
      ctx.fill();

      // 鲸灵躯干与尾鳍
      ctx.fillStyle = "rgba(225, 240, 255, 0.9)";
      ctx.beginPath();
      ctx.ellipse(4, 0, 24, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(-35, -10.5 + tailWag);
      ctx.lineTo(-28, tailWag * 0.4);
      ctx.lineTo(-35, 10.5 + tailWag);
      ctx.closePath();
      ctx.fill();

      // 背部星纹
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = "rgba(116, 236, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(i * 6 + 4, 0, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  drawLeyLines(ctx, elapsed) {
    const obelisks = this.world.obelisks || [];
    if (obelisks.length < 2) return;
    ctx.save();
    for (let i = 0; i < obelisks.length; i++) {
      for (let j = i + 1; j < obelisks.length; j++) {
        const a = obelisks[i];
        const b = obelisks[j];
        if (a.awakened && b.awakened) {
          const pulse = 0.28 + 0.16 * Math.sin(elapsed * 2.4 + i + j);
          const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, `hsla(${a.hue}, 92%, 76%, ${pulse.toFixed(3)})`);
          grad.addColorStop(1, `hsla(${b.hue}, 92%, 76%, ${pulse.toFixed(3)})`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = this.world.convergence && this.world.convergence.active ? 2.6 : 1.7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          // 沿灵脉流动的星粒
          const t = (elapsed * 0.22 + i * 0.37 + j * 0.19) % 1;
          const px = a.x + (b.x - a.x) * t;
          const py = a.y + (b.y - a.y) * t;
          ctx.fillStyle = "rgba(255, 248, 224, 0.92)";
          ctx.beginPath();
          ctx.arc(px, py, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (a.awakened || b.awakened) {
          ctx.strokeStyle = "rgba(182, 160, 255, 0.08)";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 8]);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }
    ctx.restore();
  }

  drawObelisks(ctx, elapsed, daylight) {
    for (const ob of this.world.obelisks || []) {
      const pulse = 0.86 + 0.14 * Math.sin(elapsed * 2.5 + ob.pulse);
      const pct = Math.max(0, Math.min(1, ob.progress / (ob.maxProgress || 100)));

      ctx.save();
      ctx.translate(ob.x, ob.y);

      // 基座光晕
      const auraR = ob.awakened ? 42 * pulse : 20 + pct * 14;
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      aura.addColorStop(0, `hsla(${ob.hue}, 90%, 74%, ${(ob.awakened ? 0.5 : 0.16 + pct * 0.22).toFixed(3)})`);
      aura.addColorStop(1, `hsla(${ob.hue}, 90%, 74%, 0)`);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 觉醒后直冲天穹的光柱
      if (ob.awakened) {
        const pillarH = 128 + Math.sin(elapsed * 1.8 + ob.pulse) * 14;
        const pGrad = ctx.createLinearGradient(0, 0, 0, -pillarH);
        pGrad.addColorStop(0, `hsla(${ob.hue}, 96%, 80%, ${(0.34 * (1.15 - daylight * 0.3)).toFixed(3)})`);
        pGrad.addColorStop(1, `hsla(${ob.hue}, 96%, 80%, 0)`);
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(-2, -pillarH);
        ctx.lineTo(2, -pillarH);
        ctx.lineTo(7, 0);
        ctx.closePath();
        ctx.fill();
      }

      // 充能进度环
      ctx.strokeStyle = ob.awakened ? `hsla(${ob.hue}, 92%, 78%, 0.72)` : "rgba(180, 198, 255, 0.2)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.stroke();
      if (!ob.awakened && pct > 0.01) {
        ctx.strokeStyle = `hsla(${ob.hue}, 96%, 76%, 0.9)`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }

      // 方尖碑投影与碑体
      ctx.fillStyle = "rgba(4, 8, 20, 0.45)";
      ctx.beginPath();
      ctx.ellipse(2, 4, 9, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ob.awakened ? "#2a355d" : "#1c243d";
      ctx.strokeStyle = ob.awakened ? `hsla(${ob.hue}, 92%, 80%, 0.95)` : "rgba(166, 186, 224, 0.52)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5.5, 4);
      ctx.lineTo(-3.2, -16);
      ctx.lineTo(0, -23);
      ctx.lineTo(3.2, -16);
      ctx.lineTo(5.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 铭文光棱
      ctx.fillStyle = ob.awakened
        ? `hsla(${ob.hue}, 100%, 84%, 0.95)`
        : `hsla(${ob.hue}, 82%, 72%, ${(0.25 + pct * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(1.8, -8);
      ctx.lineTo(0, 0);
      ctx.lineTo(-1.8, -8);
      ctx.closePath();
      ctx.fill();

      // 悬浮名称
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = ob.awakened ? `hsla(${ob.hue}, 96%, 88%, 0.95)` : "rgba(202, 214, 240, 0.68)";
      ctx.textAlign = "center";
      ctx.fillText(ob.name, 0, 18);

      ctx.restore();
    }
  }

  drawStarShards(ctx, elapsed) {
    for (const ss of this.world.starShards || []) {
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.5 + ss.phase);
      const scale = 0.65 + 0.45 * Math.max(0, ss.energy / (ss.maxEnergy || 180));
      ctx.save();
      ctx.translate(ss.x, ss.y);

      const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 19 * scale * pulse);
      glow.addColorStop(0, `hsla(${ss.hue}, 98%, 82%, 0.72)`);
      glow.addColorStop(1, `hsla(${ss.hue}, 98%, 82%, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 19 * scale * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 菱形星晶
      ctx.fillStyle = `hsla(${ss.hue}, 100%, 88%, 0.95)`;
      ctx.beginPath();
      ctx.moveTo(0, -6.5 * scale);
      ctx.lineTo(4.2 * scale, 0);
      ctx.lineTo(0, 6.5 * scale);
      ctx.lineTo(-4.2 * scale, 0);
      ctx.closePath();
      ctx.fill();

      // 绕行微尘
      const a = elapsed * 2.4 + ss.phase;
      ctx.fillStyle = "#fff8dc";
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 9 * scale, Math.sin(a) * 6 * scale, 1.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawFlora(ctx, daylight, elapsed, eclipseIntensity) {
    const glowBoost = Math.min(1.2, 0.65 + (1 - daylight) * 0.35 + eclipseIntensity * 0.25);
    for (const f of this.world.flora) {
      const r = 2 + (f.energy / 100) * 4.2;
      const p = 0.84 + 0.16 * Math.sin(elapsed * 2 + f.phase);
      if (daylight < 0.55 || eclipseIntensity > 0.2) {
        ctx.fillStyle = `hsla(${f.hue}, 88%, 74%, ${(0.18 * glowBoost).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * p * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `hsla(${f.hue}, 82%, 70%, ${(Math.min(1, 0.78 * glowBoost)).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * p, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSettlements(ctx, daylight, elapsed) {
    for (const st of this.world.settlements) {
      const r = 11 + st.tier * 5;
      const pulse = 1 + 0.08 * Math.sin(elapsed * 2.6 + st.pulse);
      const aura = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, r * 2.0);
      aura.addColorStop(0, `rgba(255, 206, 118, ${(0.34 + (1 - daylight) * 0.14).toFixed(3)})`);
      aura.addColorStop(1, "rgba(255, 206, 118, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r * 2.0 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 204, 108, 0.65)";
      ctx.lineWidth = st.tier === 3 ? 2.1 : 1.7;
      ctx.beginPath();
      ctx.arc(st.x, st.y, r, 0, Math.PI * 2);
      ctx.stroke();

      if (st.tier >= 2) {
        ctx.strokeStyle = "rgba(130, 232, 255, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(st.x, st.y, r + 4.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (st.tier >= 3) {
        for (let k = 0; k < 4; k++) {
          const ang = elapsed * 0.45 + (k * Math.PI) / 2;
          ctx.fillStyle = "#88f0ff";
          ctx.beginPath();
          ctx.arc(st.x + Math.cos(ang) * (r + 4.5), st.y + Math.sin(ang) * (r + 4.5), 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = "#ffd37a";
      ctx.beginPath();
      ctx.arc(st.x, st.y, 3.6 + st.tier * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = "rgba(244, 249, 255, 0.94)";
      ctx.textAlign = "center";
      ctx.fillText(st.name, st.x, st.y - r - 8);
    }
  }

  drawKin(ctx, elapsed) {
    for (const k of this.world.kin) {
      if (k.carryingStar) {
        ctx.fillStyle = "rgba(218, 174, 255, 0.45)";
        ctx.beginPath();
        ctx.arc(k.x, k.y, 5.2 + Math.sin(elapsed * 5 + k.phase) * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f2c6ff";
      } else {
        ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : "#ffbe6b";
      }
      ctx.beginPath();
      ctx.arc(k.x, k.y, 2.4, 0, Math.PI * 2);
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
      ctx.fillStyle = `hsla(${w.hue}, 92%, 78%, 0.24)`;
      ctx.beginPath();
      ctx.arc(w.x, w.y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsla(${w.hue}, 92%, 86%, 0.9)`;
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
      ctx.moveTo(7.5, 0);
      ctx.lineTo(-5.2, -5.2 + flap);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5.2, 5.2 - flap);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns || []) {
      const alpha = Math.max(0, Math.min(1, l.life / 3));
      const glow = 0.78 + 0.22 * Math.sin(elapsed * 5 + l.phase);
      ctx.fillStyle = `hsla(${l.hue || 38}, 96%, 72%, ${(alpha * 0.28 * glow).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsla(${l.hue || 38}, 100%, 84%, ${(alpha * 0.92).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMeteors(ctx) {
    for (const m of this.world.meteors || []) {
      if (m.trail && m.trail.length > 1) {
        const tail = m.trail[0];
        const grad = ctx.createLinearGradient(tail.x, tail.y, m.x, m.y);
        grad.addColorStop(0, `hsla(${m.hue}, 96%, 74%, 0)`);
        grad.addColorStop(1, `hsla(${m.hue}, 100%, 88%, 0.95)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.r * 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        for (let i = 1; i < m.trail.length; i++) ctx.lineTo(m.trail[i].x, m.trail[i].y);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawAmbientParticles(ctx, elapsed) {
    const s = this.world.season;
    const color = s === 0
      ? "rgba(255, 198, 220,"
      : s === 1
        ? "rgba(255, 226, 134,"
        : s === 2
          ? "rgba(222, 240, 255,"
          : "rgba(186, 168, 255,";
    for (const pt of this.world.ambientParticles || []) {
      const shimmer = 0.65 + 0.35 * Math.sin(elapsed * 2 + pt.phase);
      ctx.fillStyle = `${color} ${(pt.alpha * shimmer * 0.65).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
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
      const prefix = p.color || "rgba(92, 225, 230,";
      ctx.strokeStyle = `${prefix} ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : e.type === "settlement" ? 28 : e.type === "obelisk" ? 25 : 18;
    ctx.strokeStyle = e.type === "obelisk" ? "#e5b8ff" : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;