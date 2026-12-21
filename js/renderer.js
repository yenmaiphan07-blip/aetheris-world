// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星碑初醒 · 穹光脉络）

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

    // 星空、巨兽、星脉与生态
    this.drawStars(ctx, daylight, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawLeylines(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawRelics(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawLanterns(ctx, elapsed);
    this.drawRelicSparks(ctx);
    this.drawRain(ctx);
    this.drawPulses(ctx);
    this.drawClouds(ctx, daylight);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore();

    // 屏幕空间大气光色、极光缎带与季节氛围微粒
    this.drawAtmosphereTint(ctx, w, h, daylight);
    this.drawAurora(ctx, w, h, elapsed);
    this.drawSeasonalMotes(ctx, w, h, elapsed);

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
      const outerRipple = 1 + ((elapsed * 0.45 + w.phase) % 1) * 0.55;

      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.rotate(heading);

      // 外扩荧光涟漪
      ctx.strokeStyle = `rgba(142, 206, 255, ${(0.22 * (1.55 - outerRipple)).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-8, 0, 92 * outerRipple, 36 * outerRipple, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 内圈涟漪光环
      ctx.strokeStyle = "rgba(155, 195, 255, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 88 * ripple, 34 * ripple, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 深海灵光辉光
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 86);
      g.addColorStop(0, "rgba(176, 152, 255, 0.62)");
      g.addColorStop(0.55, "rgba(92, 225, 230, 0.24)");
      g.addColorStop(1, "rgba(100, 200, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, 86, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // 鲸灵胸鳍、躯干与尾鳍
      const finWave = Math.sin(elapsed * 2.2 + w.phase) * 2.2;
      const tailWag = Math.sin(elapsed * 2.4 + w.phase) * 5;
      ctx.fillStyle = "rgba(170, 222, 255, 0.65)";
      ctx.beginPath();
      ctx.moveTo(8, -7);
      ctx.quadraticCurveTo(-2, -20 + finWave, -12, -13 + finWave);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, 7);
      ctx.quadraticCurveTo(-2, 20 - finWave, -12, 13 - finWave);
      ctx.closePath();
      ctx.fill();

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

      // 背部星斑
      ctx.fillStyle = "rgba(148, 250, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(10, 0, 2.1, 0, Math.PI * 2);
      ctx.arc(0, -1, 1.6, 0, Math.PI * 2);
      ctx.arc(-8, 0.5, 1.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  drawLeylines(ctx, elapsed) {
    const awake = this.world.relics.filter((r) => r.awakened);
    if (awake.length < 2) return;
    const boost = Math.min(1, this.world.resonanceGlow * 0.45);
    ctx.save();
    for (let i = 0; i < awake.length; i++) {
      for (let j = i + 1; j < awake.length; j++) {
        const a = awake[i];
        const b = awake[j];
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - Math.min(48, Math.hypot(b.x - a.x, b.y - a.y) * 0.14);

        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, `hsla(${a.hue}, 90%, 74%, ${(0.22 + boost * 0.24).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(255, 232, 168, ${(0.34 + boost * 0.28).toFixed(3)})`);
        grad.addColorStop(1, `hsla(${b.hue}, 90%, 74%, ${(0.22 + boost * 0.24).toFixed(3)})`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6 + boost * 1.4;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -elapsed * 18;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();

        // 沿星脉流淌的能量微粒
        ctx.setLineDash([]);
        const t = (elapsed * 0.22 + i * 0.31 + j * 0.17) % 1;
        const inv = 1 - t;
        const bx = inv * inv * a.x + 2 * inv * t * mx + t * t * b.x;
        const by = inv * inv * a.y + 2 * inv * t * my + t * t * b.y;
        const bead = ctx.createRadialGradient(bx, by, 1, bx, by, 7);
        bead.addColorStop(0, "rgba(255, 248, 214, 0.95)");
        bead.addColorStop(1, "rgba(182, 140, 255, 0)");
        ctx.fillStyle = bead;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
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

  drawRelics(ctx, daylight, elapsed) {
    for (const r of this.world.relics) {
      const bob = Math.sin(elapsed * 2.1 + r.phase) * 2.4;
      const glowFactor = r.awakened ? (0.85 + 0.25 * (1 - daylight) + r.blessingPulse * 0.5) : 0.35;

      ctx.save();
      ctx.translate(r.x, r.y);

      // 地面庇护光阵
      if (r.awakened) {
        const auraR = 46 + r.blessingPulse * 18 + Math.sin(elapsed * 1.8 + r.phase) * 4;
        const aura = ctx.createRadialGradient(0, 0, 3, 0, 0, auraR);
        aura.addColorStop(0, `hsla(${r.hue}, 95%, 78%, ${(0.42 * glowFactor).toFixed(3)})`);
        aura.addColorStop(0.55, `hsla(${r.hue}, 82%, 66%, 0.14)`);
        aura.addColorStop(1, `hsla(${r.hue}, 80%, 60%, 0)`);
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, auraR, 0, Math.PI * 2);
        ctx.fill();

        // 旋转符文环
        ctx.save();
        ctx.rotate(elapsed * 0.45 + r.phase);
        ctx.strokeStyle = `hsla(${r.hue}, 92%, 82%, 0.55)`;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else {
        // 沉睡态底环与充能进度弧
        ctx.strokeStyle = "rgba(155, 185, 220, 0.28)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.stroke();

        if (r.charge > 0) {
          const endAngle = -Math.PI / 2 + (Math.min(100, r.charge) / 100) * Math.PI * 2;
          ctx.strokeStyle = `hsla(${r.hue}, 90%, 76%, 0.85)`;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, 0, 17, -Math.PI / 2, endAngle);
          ctx.stroke();
        }
      }

      // 石质底座阴影
      ctx.fillStyle = "rgba(5, 10, 22, 0.55)";
      ctx.beginPath();
      ctx.ellipse(0, 7, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 基座与方尖碑轮廓
      ctx.fillStyle = r.awakened ? "#2a3554" : "#222b40";
      ctx.strokeStyle = r.awakened ? `hsla(${r.hue}, 90%, 82%, 0.92)` : "rgba(165, 190, 225, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(7, 4);
      ctx.lineTo(0, 8);
      ctx.lineTo(-7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 碑面发光符文竖线
      ctx.strokeStyle = r.awakened ? `hsla(${r.hue}, 100%, 86%, 0.95)` : `hsla(${r.hue}, 65%, 68%, ${(0.28 + (r.charge / 100) * 0.5).toFixed(2)})`;
      ctx.lineWidth = r.awakened ? 2.0 : 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 2);
      ctx.stroke();

      // 悬浮星晶顶点
      const apexY = -24 + bob;
      ctx.fillStyle = r.awakened ? `hsla(${r.hue}, 96%, 86%, 0.98)` : "rgba(160, 184, 218, 0.55)";
      ctx.beginPath();
      ctx.moveTo(0, apexY - 5);
      ctx.lineTo(4, apexY);
      ctx.lineTo(0, apexY + 5);
      ctx.lineTo(-4, apexY);
      ctx.closePath();
      ctx.fill();

      // 遗迹名称标签
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = r.awakened ? `hsla(${r.hue}, 100%, 89%, 0.95)` : "rgba(186, 206, 232, 0.72)";
      const label = r.awakened ? `✦ ${r.name}` : `◇ ${r.name}`;
      ctx.fillText(label, 0, -34 + bob * 0.35);

      ctx.restore();
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : (k.state === "探秘古碑" || k.state === "唤醒古碑" ? "#d8a6ff" : "#ffbe6b");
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
      const fade = Math.max(0, Math.min(1, l.life / (l.maxLife || 10)));
      const hue = l.hue || 42;
      const flicker = 0.85 + 0.15 * Math.sin(elapsed * 6 + l.phase);
      const g = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, 9);
      g.addColorStop(0, `hsla(${hue}, 100%, 88%, ${(0.85 * fade * flicker).toFixed(3)})`);
      g.addColorStop(1, `hsla(${hue}, 95%, 64%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `hsla(${hue}, 100%, 92%, ${(0.9 * fade).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRelicSparks(ctx) {
    for (const sp of this.world.relicSparks) {
      const fade = Math.max(0, Math.min(1, sp.life / (sp.maxLife || 1.4)));
      ctx.fillStyle = `hsla(${sp.hue}, 95%, 84%, ${(fade * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 1.2 + fade * 1.4, 0, Math.PI * 2);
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
      const prefix = p.color || "rgba(92, 225, 230, ";
      ctx.strokeStyle = `${prefix}${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawAtmosphereTint(ctx, w, h, daylight) {
    const t = this.world.timeOfDay;
    // 晨曦与暮色的柔和暖金/绯红天光边缘
    if (t >= 0.16 && t < 0.34) {
      const k = 1 - Math.abs(t - 0.25) / 0.09;
      const grad = ctx.createRadialGradient(w * 0.22, h * 0.18, 20, w * 0.22, h * 0.18, Math.max(w, h) * 0.72);
      grad.addColorStop(0, `rgba(255, 194, 118, ${(0.14 * Math.max(0, k)).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 194, 118, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (t >= 0.66 && t < 0.84) {
      const k = 1 - Math.abs(t - 0.75) / 0.09;
      const grad = ctx.createRadialGradient(w * 0.78, h * 0.22, 20, w * 0.78, h * 0.22, Math.max(w, h) * 0.72);
      grad.addColorStop(0, `rgba(255, 118, 152, ${(0.15 * Math.max(0, k)).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255, 118, 152, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else if (daylight < 0.4) {
      const k = (0.4 - daylight) / 0.4;
      const grad = ctx.createRadialGradient(w * 0.8, h * 0.12, 10, w * 0.8, h * 0.12, Math.max(w, h) * 0.6);
      grad.addColorStop(0, `rgba(110, 210, 255, ${(0.10 * k).toFixed(3)})`);
      grad.addColorStop(1, "rgba(110, 210, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawAurora(ctx, w, h, elapsed) {
    const base = this.world.getAuroraStrength();
    const strength = Math.min(1, base + this.world.resonanceGlow * 0.35 + (this.world.season === 3 ? 0.18 : 0));
    if (strength <= 0.04) return;

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const palettes = [
      ["rgba(92, 232, 204,", "rgba(162, 128, 255,"],
      ["rgba(255, 186, 122,", "rgba(255, 112, 168,"],
      ["rgba(130, 214, 255,", "rgba(202, 232, 255,"],
      ["rgba(104, 208, 255,", "rgba(182, 128, 255,"]
    ];
    const pal = palettes[this.world.season] || palettes[0];
    for (let band = 0; band < 2; band++) {
      const yBase = h * (0.14 + band * 0.11);
      const grad = ctx.createLinearGradient(0, yBase - 40, w, yBase + 60);
      grad.addColorStop(0, `${pal[0]}0)`);
      grad.addColorStop(0.32, `${pal[band]} ${(strength * 0.14).toFixed(3)})`);
      grad.addColorStop(0.68, `${pal[1 - band]} ${(strength * 0.12).toFixed(3)})`);
      grad.addColorStop(1, `${pal[1]}0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      for (let x = 0; x <= w; x += Math.max(40, Math.floor(w / 18))) {
        const y = yBase + Math.sin(x * 0.0045 + elapsed * (0.35 + band * 0.1) + band * 2.1) * 28;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, yBase + 110);
      ctx.lineTo(0, yBase + 110);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawSeasonalMotes(ctx, w, h, elapsed) {
    const s = this.world.season;
    const count = s === 2 ? 32 : 20;
    const colors = [
      "rgba(255, 198, 214, 0.34)",
      "rgba(255, 214, 134, 0.28)",
      "rgba(220, 240, 255, 0.42)",
      "rgba(164, 196, 255, 0.32)"
    ];
    ctx.fillStyle = colors[s] || colors[0];
    for (let i = 0; i < count; i++) {
      const seed = i * 97.31;
      const speedX = s === 2 ? 12 : (s === 0 ? 18 : 8);
      const speedY = s === 2 ? 26 : (s === 0 ? 14 : (s === 3 ? -6 : -4));
      const x = ((seed * 19.7 + elapsed * speedX) % (w + 40) + (w + 40)) % (w + 40) - 20;
      const y = ((seed * 31.3 + elapsed * speedY + Math.sin(elapsed * 0.9 + i) * 18) % (h + 40) + (h + 40)) % (h + 40) - 20;
      const r = s === 2 ? 1.8 : 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "relic" ? 32 : (e.type === "settlement" ? 28 : 18));
    ctx.strokeStyle = e.type === "relic" ? `hsla(${e.hue || 266}, 95%, 80%, 0.92)` : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;