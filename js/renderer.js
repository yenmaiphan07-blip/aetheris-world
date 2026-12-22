// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎（第 2 纪元 · 星碑觉醒与极光星脉）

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

    // 星空、极光、星脉与群岛生命层
    this.drawStars(ctx, daylight, elapsed);
    this.drawAurora(ctx, elapsed);
    this.drawRelicLinks(ctx, elapsed);
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawRelics(ctx, daylight, elapsed);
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

  drawAurora(ctx, elapsed) {
    const strength = this.world.getAuroraStrength();
    if (strength <= 0.02) return;
    const w = this.world.width;
    const h = this.world.height;
    const palettes = [
      ["rgba(92, 225, 230, ", "rgba(182, 140, 255, "], // 萌芽季
      ["rgba(255, 190, 107, ", "rgba(255, 110, 156, "], // 炽光季
      ["rgba(130, 215, 255, ", "rgba(94, 230, 168, "], // 霜晶季
      ["rgba(155, 122, 255, ", "rgba(92, 225, 230, "]  // 星寂季
    ];
    const [c1, c2] = palettes[this.world.season] || palettes[0];
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = h * (0.17 + band * 0.14);
      const grad = ctx.createLinearGradient(0, baseY - 60, w, baseY + 60);
      grad.addColorStop(0, `${c1}0)`);
      grad.addColorStop(0.28, `${c1}${(0.13 * strength).toFixed(3)})`);
      grad.addColorStop(0.68, `${c2}${(0.15 * strength).toFixed(3)})`);
      grad.addColorStop(1, `${c2}0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      const segs = 14;
      for (let i = 0; i <= segs; i++) {
        const px = (i / segs) * w;
        const wave = Math.sin(i * 0.55 + elapsed * (0.28 + band * 0.08) + band * 2.1) * 28;
        if (i === 0) ctx.moveTo(px, baseY - 46 + wave);
        else ctx.lineTo(px, baseY - 46 + wave);
      }
      for (let i = segs; i >= 0; i--) {
        const px = (i / segs) * w;
        const wave = Math.sin(i * 0.55 + elapsed * (0.28 + band * 0.08) + band * 2.1 + 0.9) * 26;
        ctx.lineTo(px, baseY + 52 + wave);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawRelicLinks(ctx, elapsed) {
    const awake = (this.world.relics || []).filter((r) => r.awakened);
    if (awake.length < 2) return;
    ctx.save();
    const drawn = new Set();
    for (let i = 0; i < awake.length; i++) {
      const a = awake[i];
      const neighbors = awake
        .filter((b) => b !== a)
        .map((b) => ({ b, d: Math.hypot(b.x - a.x, b.y - a.y) }))
        .sort((x, y) => x.d - y.d)
        .slice(0, 2);

      for (const { b } of neighbors) {
        const key = a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
        if (drawn.has(key)) continue;
        drawn.add(key);

        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - Math.min(54, Math.hypot(b.x - a.x, b.y - a.y) * 0.14);
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, a.color);
        grad.addColorStop(1, b.color);

        ctx.globalAlpha = 0.24 + 0.08 * Math.sin(elapsed * 2.0 + i);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -elapsed * 18;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // 沿星脉流转的光点
        const t = (elapsed * 0.24 + i * 0.31) % 1;
        const inv = 1 - t;
        const px = inv * inv * a.x + 2 * inv * t * mx + t * t * b.x;
        const py = inv * inv * a.y + 2 * inv * t * my + t * t * b.y;
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = "#fff6dc";
        ctx.beginPath();
        ctx.arc(px, py, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawRelics(ctx, daylight, elapsed) {
    const relics = this.world.relics || [];
    for (const r of relics) {
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 2.3 + r.phase);
      ctx.save();
      ctx.translate(r.x, r.y);

      if (r.awakened) {
        // 觉醒光晕与星纹地阵
        const auraR = 46 * pulse + (r.justAwakenedFlash || 0) * 16;
        const aura = ctx.createRadialGradient(0, -2, 3, 0, -2, auraR);
        aura.addColorStop(0, `${r.color}88`);
        aura.addColorStop(0.45, `${r.color}2e`);
        aura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -2, auraR, 0, Math.PI * 2);
        ctx.fill();

        // 旋转符文外环
        ctx.save();
        ctx.rotate(elapsed * 0.45 + r.phase);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const rr = i % 2 === 0 ? 18 : 13;
          if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

        // 环绕星屑
        for (let i = 0; i < 3; i++) {
          const ang = elapsed * 1.45 + r.phase + (i * Math.PI * 2) / 3;
          const ox = Math.cos(ang) * 21;
          const oy = Math.sin(ang) * 11 - 4;
          ctx.fillStyle = "#fff8e1";
          ctx.beginPath();
          ctx.arc(ox, oy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (r.resonance > 1) {
        // 共鸣进度环
        ctx.strokeStyle = "rgba(255,255,255,0.14)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = r.color;
        ctx.beginPath();
        ctx.arc(0, 0, 19, -Math.PI / 2, -Math.PI / 2 + (r.resonance / 100) * Math.PI * 2);
        ctx.stroke();
      } else {
        // 沉睡淡环
        ctx.strokeStyle = `rgba(185, 208, 245, ${(0.22 * pulse).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(0, 4, 15, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 阶梯石座
      ctx.fillStyle = r.awakened ? "rgba(218, 232, 255, 0.82)" : "rgba(102, 118, 152, 0.78)";
      ctx.beginPath();
      ctx.ellipse(0, 7, 11.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // 方尖碑主体
      ctx.fillStyle = r.awakened ? "#e9f3ff" : "#56668a";
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(5.8, -5);
      ctx.lineTo(7.2, 6);
      ctx.lineTo(-7.2, 6);
      ctx.lineTo(-5.8, -5);
      ctx.closePath();
      ctx.fill();

      // 碑面侧影增强立体感
      ctx.fillStyle = r.awakened ? `${r.color}55` : "rgba(26, 36, 62, 0.48)";
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(5.8, -5);
      ctx.lineTo(7.2, 6);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();

      // 碑心符纹线
      ctx.strokeStyle = r.awakened ? r.color : `rgba(190, 210, 245, ${(0.28 + r.resonance / 200).toFixed(2)})`;
      ctx.lineWidth = r.awakened ? 2.1 : 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(0, 4);
      ctx.stroke();

      // 顶冠悬浮符印
      const bob = Math.sin(elapsed * 2.8 + r.phase) * 2.2;
      ctx.font = r.awakened ? "12px sans-serif" : "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = r.awakened ? "#fff8df" : "rgba(180, 200, 230, 0.65)";
      ctx.fillText(r.rune, 0, -24 + bob);

      // 名称标签
      ctx.font = "10.5px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.fillStyle = r.awakened
        ? "rgba(255, 242, 204, 0.96)"
        : `rgba(195, 212, 238, ${(0.68 + (1 - daylight) * 0.2).toFixed(2)})`;
      ctx.fillText(r.awakened ? `✦ ${r.name}` : r.name, 0, 21);

      ctx.restore();
    }
  }

  drawLanterns(ctx, elapsed) {
    for (const l of this.world.lanterns) {
      const fade = Math.max(0, Math.min(1, l.life / 3));
      const sway = 0.85 + 0.15 * Math.sin(elapsed * 4 + l.phase);
      const r = (l.r || 2.8) * sway;
      const glow = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, r * 4.2);
      glow.addColorStop(0, `rgba(255, 238, 185, ${(0.72 * fade).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(255, 198, 110, ${(0.25 * fade).toFixed(3)})`);
      glow.addColorStop(1, "rgba(255, 198, 110, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(l.x, l.y, r * 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = fade;
      ctx.fillStyle = l.color || "#ffd37a";
      ctx.beginPath();
      ctx.arc(l.x, l.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawAmbientParticles(ctx, elapsed) {
    const list = this.world.ambientParticles || [];
    const s = this.world.season;
    for (const p of list) {
      const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.2 + p.phase);
      const a = (p.alpha * twinkle).toFixed(3);
      if (s === 0) {
        ctx.fillStyle = `rgba(255, 198, 224, ${a})`; // 萌芽落瓣
      } else if (s === 1) {
        ctx.fillStyle = `rgba(255, 212, 128, ${a})`; // 炽光萤火
      } else if (s === 2) {
        ctx.fillStyle = `rgba(220, 242, 255, ${a})`; // 霜晶雪屑
      } else {
        ctx.fillStyle = `rgba(182, 162, 255, ${a})`; // 星寂星尘
      }
      ctx.beginPath();
      if (s === 0) {
        ctx.ellipse(p.x, p.y, p.r * 1.4, p.r * 0.75, elapsed + p.phase, 0, Math.PI * 2);
      } else {
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  drawPulses(ctx) {
    for (const p of this.world.pulses) {
      ctx.save();
      ctx.globalAlpha = p.alpha * 0.85;
      ctx.strokeStyle = p.color || "#5ce1e6";
      ctx.lineWidth = p.color ? 2.1 : 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawSelection(ctx, e, elapsed) {
    const baseR = e.type === "whale" ? 56 : (e.type === "relic" ? 30 : (e.type === "settlement" ? 28 : 18));
    ctx.strokeStyle = e.type === "relic" ? (e.color || "#ffe49b") : "#5ce1e6";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, baseR + Math.sin(elapsed * 5) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;