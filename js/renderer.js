// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎

class AetherisRenderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.world = world;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.terrainCanvas = document.createElement("canvas");
    this.terrainCtx = this.terrainCanvas.getContext("2d");
    this.terrainDirty = true;
  }

  resize(width, height) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.terrainDirty = true;
  }

  // 预渲染程序化浮空群岛底图（六层地貌 + 等高海岸光边）
  bakeTerrain() {
    const w = this.world.gridW;
    const h = this.world.gridH;
    this.terrainCanvas.width = w;
    this.terrainCanvas.height = h;
    const img = this.terrainCtx.createImageData(w, h);
    const data = img.data;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const e = this.world.elevation[idx];
        const m = this.world.moisture[idx];
        const p = idx * 4;

        // 简易浮雕光照（西北方向光源）
        const eL = this.world.elevation[y * w + Math.max(0, x - 1)];
        const eU = this.world.elevation[Math.max(0, y - 1) * w + x];
        const shade = (e - eL) * 1.9 + (e - eU) * 1.9;

        let r, g, b;
        if (e < 0.28) {
          // 深空灵海
          const t = e / 0.28;
          r = 7 + t * 9;
          g = 15 + t * 24;
          b = 34 + t * 40;
        } else if (e < 0.39) {
          // 晶簇浅海
          const t = (e - 0.28) / 0.11;
          r = 16 + t * 22;
          g = 42 + t * 56;
          b = 78 + t * 62;
        } else if (e < 0.44) {
          // 星尘浅滩（带微弱海岸晶光）
          const t = (e - 0.39) / 0.05;
          r = 56 + t * 64;
          g = 118 + t * 44;
          b = 148 + t * 22;
        } else if (e < 0.61) {
          // 浮光苔原
          const t = (e - 0.44) / 0.17;
          r = 34 + t * 28 + m * 10;
          g = 96 + t * 44 + m * 16;
          b = 98 + t * 18;
        } else if (e < 0.77) {
          // 绯红林冠 / 晶木高地
          const t = (e - 0.61) / 0.16;
          r = 76 + t * 58;
          g = 62 + t * 18;
          b = 104 + t * 24;
        } else {
          // 灰烬玄武峰与雪冠
          const t = (e - 0.77) / 0.23;
          r = 98 + t * 96;
          g = 108 + t * 102;
          b = 132 + t * 96;
        }

        const lightFactor = e >= 0.42 ? 1 + shade * 2.1 : 1;
        data[p] = Math.max(0, Math.min(255, r * lightFactor));
        data[p + 1] = Math.max(0, Math.min(255, g * lightFactor));
        data[p + 2] = Math.max(0, Math.min(255, b * lightFactor));
        data[p + 3] = 255;
      }
    }

    this.terrainCtx.putImageData(img, 0, 0);
    this.terrainDirty = false;
  }

  render() {
    if (this.terrainDirty) this.bakeTerrain();

    const ctx = this.ctx;
    const w = this.world.width;
    const h = this.world.height;
    const daylight = this.world.getDaylight();
    const aurora = this.world.getAuroraStrength();
    const elapsed = this.world.elapsed;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. 地形底图平滑放大绘制
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.terrainCanvas, 0, 0, w, h);

    // 2. 昼夜光照滤色层（晨曦琥珀、正午清透、暮色绯红、夜晚青冥深蓝）
    const nightAlpha = (1 - daylight) * 0.46;
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 晨昏暖霞光晕
    const twilight = Math.max(0, 1 - Math.abs(daylight - 0.46) * 3.4);
    if (twilight > 0.01) {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.15, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      grad.addColorStop(0, `rgba(255, 166, 98, ${(twilight * 0.22).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(218, 92, 148, ${(twilight * 0.1).toFixed(3)})`);
      grad.addColorStop(1, "rgba(18, 12, 42, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // 3. 灵海细波与深空星影倒影
    this.drawStarsAndWaterShimmer(ctx, w, h, daylight, elapsed);

    // 4. 青冥灵夜高空极光缎带
    if (aurora > 0.02) {
      this.drawAurora(ctx, w, h, aurora, elapsed);
    }

    // 5. 双星天体（琥珀阳 Solis & 青冥月 Vela）轨迹光辉
    this.drawTwinCelestials(ctx, w, h);

    // 6. 光孢藻群落
    this.drawFlora(ctx, daylight, elapsed);

    // 7. 筑光微民聚落（穹顶、晶塔、灯火光环）
    this.drawSettlements(ctx, daylight, elapsed);

    // 8. 筑光微民个体
    this.drawKin(ctx, daylight);

    // 9. 汐灵水母群
    this.drawWisps(ctx, elapsed);

    // 10. 晶翼掠影
    this.drawShardwings(ctx, elapsed);

    // 11. 夜间浮光灯笼
    this.drawLanterns(ctx);

    // 12. 漂浮流云与灵雨
    this.drawCloudsAndRain(ctx, daylight);

    // 13. 星潮脉动冲击波
    this.drawPulses(ctx);

    // 14. 选中实体定位光环
    if (this.world.selectedEntity) {
      this.drawSelectionRing(ctx, this.world.selectedEntity, elapsed);
    }

    ctx.restore();
  }

  drawStarsAndWaterShimmer(ctx, w, h, daylight, elapsed) {
    const starVis = Math.max(0.08, 1 - daylight * 0.88);
    for (const st of this.world.stars) {
      const elev = this.world.sampleElevation(st.x, st.y);
      if (elev > 0.37) continue; // 仅映照在灵海之上
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * st.speed + st.phase);
      ctx.fillStyle = `rgba(195, 236, 255, ${(starVis * twinkle * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 细微潮汐海波丝线
    ctx.strokeStyle = `rgba(116, 218, 255, ${(0.045 + daylight * 0.04).toFixed(3)})`;
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      const y = ((i + 0.5) / 12) * h;
      const offset = Math.sin(elapsed * 0.45 + i * 1.2) * 28;
      ctx.beginPath();
      ctx.moveTo(w * 0.04 + offset, y);
      ctx.quadraticCurveTo(w * 0.25 + offset, y - 6, w * 0.42 + offset, y + 2);
      ctx.stroke();
    }
  }

  drawAurora(ctx, w, h, strength, elapsed) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let band = 0; band < 3; band++) {
      const grad = ctx.createLinearGradient(0, h * 0.04, w, h * 0.34);
      grad.addColorStop(0, `rgba(92, 225, 230, 0)`);
      grad.addColorStop(0.28, `rgba(94, 230, 168, ${(strength * 0.14).toFixed(3)})`);
      grad.addColorStop(0.58, `rgba(92, 225, 230, ${(strength * 0.18).toFixed(3)})`);
      grad.addColorStop(0.82, `rgba(182, 140, 255, ${(strength * 0.15).toFixed(3)})`);
      grad.addColorStop(1, `rgba(182, 140, 255, 0)`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 26 + band * 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      const baseY = h * (0.11 + band * 0.065);
      for (let x = 0; x <= w; x += 48) {
        const wave = Math.sin(x * 0.0042 + elapsed * (0.35 + band * 0.12) + band) * (24 + band * 8);
        const y = baseY + wave;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTwinCelestials(ctx, w, h) {
    const t = this.world.timeOfDay;
    // 琥珀阳 Solis：白昼高挂天穹
    const solisX = w * ((t - 0.15 + 1) % 1);
    const solisArc = Math.sin(((t - 0.18) / 0.64) * Math.PI);
    if (solisArc > -0.15) {
      const sy = h * 0.22 - solisArc * h * 0.14;
      const g = ctx.createRadialGradient(solisX, sy, 4, solisX, sy, 86);
      g.addColorStop(0, "rgba(255, 245, 212, 0.92)");
      g.addColorStop(0.22, "rgba(255, 194, 102, 0.45)");
      g.addColorStop(1, "rgba(255, 170, 80, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(solisX, sy, 86, 0, Math.PI * 2);
      ctx.fill();
    }

    // 青冥月 Vela：与琥珀阳相位错开 0.5
    const vt = (t + 0.5) % 1;
    const velaX = w * ((vt - 0.15 + 1) % 1);
    const velaArc = Math.sin(((vt - 0.18) / 0.64) * Math.PI);
    if (velaArc > -0.15) {
      const vy = h * 0.24 - velaArc * h * 0.15;
      const g = ctx.createRadialGradient(velaX, vy, 3, velaX, vy, 72);
      g.addColorStop(0, "rgba(225, 252, 255, 0.9)");
      g.addColorStop(0.26, "rgba(92, 225, 230, 0.42)");
      g.addColorStop(1, "rgba(116, 110, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(velaX, vy, 72, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFlora(ctx, daylight, elapsed) {
    const nightBoost = 1 + (1 - daylight) * 0.6;
    for (const f of this.world.flora) {
      const size = 2.2 + (f.energy / f.maxEnergy) * 3.8;
      const pulse = 0.75 + 0.25 * Math.sin(elapsed * 2.2 + f.phase);
      const r = size * pulse;

      // 夜间生物荧光晕
      const glowR = r * (2.6 * nightBoost);
      const grad = ctx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, glowR);
      grad.addColorStop(0, `hsla(${f.hue}, 92%, 72%, ${(0.42 * nightBoost).toFixed(2)})`);
      grad.addColorStop(1, `hsla(${f.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `hsla(${f.hue}, 95%, 80%, 0.92)`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSettlements(ctx, daylight, elapsed) {
    const glowScale = 1 + (1 - daylight) * 0.75;
    for (const st of this.world.settlements) {
      const baseR = 9 + st.tier * 4.5;
      const haloR = baseR * 3.2 * glowScale;
      const breath = 0.88 + 0.12 * Math.sin(elapsed * 2.4 + st.pulse);

      // 温暖灯火光晕
      const g = ctx.createRadialGradient(st.x, st.y, 2, st.x, st.y, haloR * breath);
      g.addColorStop(0, "rgba(255, 218, 138, 0.55)");
      g.addColorStop(0.45, "rgba(255, 174, 92, 0.2)");
      g.addColorStop(1, "rgba(255, 160, 80, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(st.x, st.y, haloR * breath, 0, Math.PI * 2);
      ctx.fill();

      // 聚落环城底座
      ctx.strokeStyle = "rgba(255, 224, 155, 0.7)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(st.x, st.y, baseR, 0, Math.PI * 2);
      ctx.stroke();

      // 中央光晶穹顶 / 尖塔
      ctx.fillStyle = "#fff1cc";
      ctx.beginPath();
      ctx.arc(st.x, st.y, 3.6 + st.tier * 1.4, 0, Math.PI * 2);
      ctx.fill();

      // 卫星微缩屋舍（根据阶数增加）
      const huts = st.tier * 3;
      for (let i = 0; i < huts; i++) {
        const a = (i / huts) * Math.PI * 2 + 0.4;
        const hx = st.x + Math.cos(a) * (baseR - 2);
        const hy = st.y + Math.sin(a) * (baseR - 2);
        ctx.fillStyle = "#ffbe6b";
        ctx.beginPath();
        ctx.arc(hx, hy, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 聚落名称浮标
      ctx.font = "600 11px 'PingFang SC', 'Microsoft YaHei', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255, 244, 218, 0.9)";
      ctx.fillText(st.name, st.x, st.y - baseR - 6);
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      ctx.fillStyle = k.carrying > 0 ? "#99fff5" : "#ffd28a";
      ctx.beginPath();
      ctx.arc(k.x, k.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWisps(ctx, elapsed) {
    for (const w of this.world.wisps) {
      // 荧光尾迹
      if (w.trail.length > 1) {
        ctx.strokeStyle = `hsla(${w.hue}, 95%, 72%, 0.34)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < w.trail.length; i++) {
          const pt = w.trail[i];
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      // 柔软发光水母伞体
      const pulse = 0.85 + 0.15 * Math.sin(elapsed * 5 + w.phase);
      const r = (4.2 + (w.energy / w.maxEnergy) * 2.2) * pulse;
      const g = ctx.createRadialGradient(w.x, w.y, 0.5, w.x, w.y, r * 2.8);
      g.addColorStop(0, `hsla(${w.hue}, 100%, 84%, 0.85)`);
      g.addColorStop(0.5, `hsla(${w.hue}, 95%, 64%, 0.3)`);
      g.addColorStop(1, `hsla(${w.hue}, 95%, 60%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(w.x, w.y, r * 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e8ffff";
      ctx.beginPath();
      ctx.arc(w.x, w.y, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawShardwings(ctx, elapsed) {
    for (const s of this.world.shardwings) {
      const angle = Math.atan2(s.vy, s.vx);
      const flap = Math.sin(elapsed * 11 + s.phase) * 0.45;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(angle);

      // 尾光
      const g = ctx.createRadialGradient(-4, 0, 1, 0, 0, 18);
      g.addColorStop(0, "rgba(255, 110, 156, 0.42)");
      g.addColorStop(1, "rgba(255, 110, 156, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();

      // 晶翼折纸几何身形
      ctx.fillStyle = "#ff85ad";
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-5, -8 + flap * 4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 8 - flap * 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ffe0eb";
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(0, -2);
      ctx.lineTo(-3, 0);
      ctx.lineTo(0, 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  drawLanterns(ctx) {
    for (const l of this.world.lanterns) {
      const a = Math.min(1, l.life / 2);
      const g = ctx.createRadialGradient(l.x, l.y, 0.5, l.x, l.y, 9);
      g.addColorStop(0, `rgba(255, 224, 140, ${(0.9 * a).toFixed(2)})`);
      g.addColorStop(1, "rgba(255, 168, 82, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCloudsAndRain(ctx, daylight) {
    // 柔雾流云
    for (const c of this.world.clouds) {
      const g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.rx);
      const tint = daylight > 0.4 ? "225, 240, 255" : "130, 170, 220";
      g.addColorStop(0, `rgba(${tint}, ${c.alpha.toFixed(3)})`);
      g.addColorStop(1, `rgba(${tint}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 降雨云影与雨丝涟漪
    for (const z of this.world.rainZones) {
      const fade = Math.min(1, z.life / 2.5);
      const g = ctx.createRadialGradient(z.x, z.y, 12, z.x, z.y, z.radius);
      g.addColorStop(0, `rgba(92, 198, 255, ${(0.18 * fade).toFixed(3)})`);
      g.addColorStop(1, "rgba(92, 198, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const d of this.world.raindrops) {
      const t = 1 - d.life / d.maxLife;
      const alpha = (1 - t) * 0.65;
      // 雨丝落下后化为细微涟漪
      if (t < 0.45) {
        ctx.strokeStyle = `rgba(175, 236, 255, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(d.x + 3, d.y - 12 * (1 - t));
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(150, 232, 255, ${(alpha * 0.7).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(d.x, d.y, (t - 0.45) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawPulses(ctx) {
    for (const p of this.world.pulses) {
      ctx.strokeStyle = `rgba(122, 240, 255, ${(p.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(195, 160, 255, ${(p.alpha * 0.45).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.76, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSelectionRing(ctx, entity, elapsed) {
    const r = entity.type === "settlement" ? 26 : 16;
    ctx.save();
    ctx.translate(entity.x, entity.y);
    ctx.rotate(elapsed * 0.9);
    ctx.strokeStyle = "rgba(92, 225, 230, 0.9)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

window.AetherisRenderer = AetherisRenderer;
