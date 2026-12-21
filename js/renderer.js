// 《汐光浮界 · Aetheris》高清 Canvas 渲染引擎

class AetherisRenderer {
  constructor(canvas, world) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d"); this.world = world;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.terrainCanvas = document.createElement("canvas");
    this.terrainCtx = this.terrainCanvas.getContext("2d");
    this.terrainDirty = true;
    this.camera = { x: 0, y: 0, zoom: 1 };
  }

  resize(width, height) {
    this.canvas.width = Math.floor(width * this.dpr); this.canvas.height = Math.floor(height * this.dpr);
    this.canvas.style.width = `${width}px`; this.canvas.style.height = `${height}px`;
    this.terrainDirty = true;
  }

  bakeTerrain() {
    const w = this.world.gridW, h = this.world.gridH;
    this.terrainCanvas.width = w; this.terrainCanvas.height = h;
    const img = this.terrainCtx.createImageData(w, h), data = img.data;
    const s = this.world.season;
    for (let y = 0; y < h; y++) {
      for (let gx = 0; gx < w; gx++) {
        const idx = y * w + gx, e = this.world.elevation[idx], p = idx * 4;
        let r, g, b;
        if (e < 0.28) { r = 10; g = 20; b = 45; } 
        else if (e < 0.44) { r = 40; g = 80; b = 120; }
        else if (e < 0.61) { 
          if (s === 0) { r = 40; g = 140; b = 80; } // 萌芽：翠绿
          else if (s === 1) { r = 100; g = 160; b = 60; } // 炽光：金绿
          else if (s === 2) { r = 100; g = 130; b = 160; } // 霜晶：蓝灰
          else { r = 30; g = 50; b = 80; } // 星寂：深蓝
        }
        else { r = 120; g = 120; b = 150; }
        data[p] = r; data[p+1] = g; data[p+2] = b; data[p+3] = 255;
      }
    }
    this.terrainCtx.putImageData(img, 0, 0); this.terrainDirty = false;
  }

  render() {
    if (this.terrainDirty) this.bakeTerrain();
    const ctx = this.ctx, w = this.world.width, h = this.world.height, daylight = this.world.getDaylight(), elapsed = this.world.elapsed;
    ctx.save(); ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = "#040812"; ctx.fillRect(0, 0, w, h);

    // 应用相机变换
    ctx.save();
    ctx.translate(w/2, h/2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-w/2 + this.camera.x, -h/2 + this.camera.y);

    ctx.imageSmoothingEnabled = true; ctx.drawImage(this.terrainCanvas, 0, 0, w, h);
    const nightAlpha = (1 - daylight) * 0.5;
    ctx.fillStyle = `rgba(4, 10, 26, ${nightAlpha})`; ctx.fillRect(0, 0, w, h);

    // 绘制生灵
    this.drawWhales(ctx, elapsed);
    this.drawFlora(ctx, daylight, elapsed);
    this.drawSettlements(ctx, daylight, elapsed);
    this.drawKin(ctx);
    this.drawWisps(ctx, elapsed);
    this.drawShardwings(ctx, elapsed);
    this.drawRain(ctx);
    if (this.world.selectedEntity) this.drawSelection(ctx, this.world.selectedEntity, elapsed);

    ctx.restore(); ctx.restore();
  }

  drawWhales(ctx, elapsed) {
    for (const w of this.world.whales) {
      ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(w.angle);
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 80);
      g.addColorStop(0, "rgba(160, 140, 255, 0.6)"); g.addColorStop(1, "rgba(100, 200, 255, 0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 80, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(230, 240, 255, 0.9)"; ctx.beginPath(); ctx.ellipse(0, 0, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  drawFlora(ctx, daylight, elapsed) {
    for (const f of this.world.flora) {
      const r = 2 + (f.energy/100)*4, p = 0.8 + 0.2 * Math.sin(elapsed*2 + f.phase);
      ctx.fillStyle = `hsla(${f.hue}, 80%, 70%, 0.8)`; ctx.beginPath(); ctx.arc(f.x, f.y, r*p, 0, Math.PI*2); ctx.fill();
    }
  }

  drawSettlements(ctx, daylight, elapsed) {
    for (const st of this.world.settlements) {
      const r = 10 + st.tier * 5;
      ctx.strokeStyle = "rgba(255, 200, 100, 0.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(st.x, st.y, r, 0, Math.PI*2); ctx.stroke();
      ctx.fillStyle = "#ffcc66"; ctx.beginPath(); ctx.arc(st.x, st.y, 4, 0, Math.PI*2); ctx.fill();
      ctx.font = "10px Arial"; ctx.fillStyle = "white"; ctx.textAlign = "center"; ctx.fillText(st.name, st.x, st.y - r - 5);
    }
  }

  drawKin(ctx) {
    for (const k of this.world.kin) {
      ctx.fillStyle = k.carrying > 0 ? "#5ce1e6" : "#ffbe6b";
      ctx.beginPath(); ctx.arc(k.x, k.y, 2, 0, Math.PI*2); ctx.fill();
    }
  }

  drawWisps(ctx, elapsed) {
    for (const w of this.world.wisps) {
      const r = 4 * (0.8 + 0.2*Math.sin(elapsed*4 + w.phase));
      ctx.fillStyle = `hsla(${w.hue}, 90%, 80%, 0.7)`; ctx.beginPath(); ctx.arc(w.x, w.y, r, 0, Math.PI*2); ctx.fill();
    }
  }

  drawShardwings(ctx, elapsed) {
    for (const s of this.world.shardwings) {
      ctx.fillStyle = "#ff6e9c"; ctx.beginPath(); ctx.moveTo(s.x+6, s.y); ctx.lineTo(s.x-4, s.y-4); ctx.lineTo(s.x-4, s.y+4); ctx.fill();
    }
  }

  drawRain(ctx) {
    ctx.strokeStyle = "rgba(150, 200, 255, 0.4)"; ctx.lineWidth = 1;
    for (const d of this.world.raindrops) { ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y + 4); ctx.stroke(); }
  }

  drawSelection(ctx, e, elapsed) {
    ctx.strokeStyle = "cyan"; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(e.x, e.y, 20 + Math.sin(elapsed*5)*2, 0, Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
  }
}

window.AetherisRenderer = AetherisRenderer;