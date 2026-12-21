// 《汐光浮界 · Aetheris》交互主控与 HUD 渲染逻辑

(function () {
  const cfg = window.AETHERIS_CONFIG || {
    worldName: "汐光浮界 · Aetheris",
    version: "1.0.0",
    eraNumber: 0,
    eraName: "创世纪 · 浮屿初生",
    seed: 20261221,
    activeLaws: [],
    evolutions: []
  };

  const canvas = document.getElementById("world-canvas");
  const sparkCanvas = document.getElementById("sparkline-canvas");
  const sparkCtx = sparkCanvas ? sparkCanvas.getContext("2d") : null;

  const world = new window.AetherisWorld(window.innerWidth, window.innerHeight, cfg.seed);
  const renderer = new window.AetherisRenderer(canvas, world);
  const audio = new window.AetherAudio();

  let activeTool = "inspect";
  let isPointerDown = false;
  let lastPaintTime = 0;

  // 填充顶部世界元信息
  document.getElementById("world-title").textContent = cfg.worldName;
  document.getElementById("era-badge").textContent = `v${cfg.version} · 第 ${cfg.eraNumber} 纪元`;
  document.getElementById("era-name-text").textContent = cfg.eraName;

  function renderEvolutionModal() {
    const lawList = document.getElementById("law-list");
    const evoTimeline = document.getElementById("evo-timeline");
    lawList.innerHTML = "";
    evoTimeline.innerHTML = "";

    for (const law of cfg.activeLaws || []) {
      const div = document.createElement("div");
      div.className = "law-chip";
      div.textContent = `✦ ${law}`;
      lawList.appendChild(div);
    }

    const evos = [...(cfg.evolutions || [])].reverse();
    for (const evo of evos) {
      const card = document.createElement("div");
      card.className = "evo-card";
      card.innerHTML = `
        <div class="evo-card-head">
          <span class="evo-card-title">第 ${evo.era} 纪元 · ${evo.title}</span>
          <span class="evo-card-meta">v${evo.version} · ${evo.timestamp}</span>
        </div>
        <div class="evo-card-summary">${evo.summary}</div>
      `;
      evoTimeline.appendChild(card);
    }
  }
  renderEvolutionModal();

  // 响应式尺寸调整
  function handleResize() {
    world.resize(window.innerWidth, window.innerHeight);
    renderer.resize(window.innerWidth, window.innerHeight);
  }
  handleResize();
  window.addEventListener("resize", handleResize);

  // 神之手交互执行
  function applyToolAt(x, y, continuous = false) {
    const now = performance.now();
    if (continuous && now - lastPaintTime < 110) return;
    lastPaintTime = now;

    switch (activeTool) {
      case "inspect": {
        if (continuous) return;
        const hit = world.findEntityAt(x, y, 42);
        world.selectedEntity = hit;
        updateInspectorUI();
        if (hit) audio.playSeedPluck();
        break;
      }
      case "seed": {
        for (let i = 0; i < 3; i++) {
          world.spawnFlora(x + (Math.random() - 0.5) * 26, y + (Math.random() - 0.5) * 26);
        }
        audio.playSeedPluck();
        break;
      }
      case "wisp": {
        if (continuous && now - lastPaintTime < 220) return;
        world.spawnWisp(x, y);
        audio.playSeedPluck();
        break;
      }
      case "shardwing": {
        if (continuous) return;
        world.spawnShardwing(x, y);
        audio.playChime(369.99, 0.09, 1.2);
        break;
      }
      case "rain": {
        if (continuous) return;
        world.summonRain(x, y, 120, 14);
        audio.playChime(493.88, 0.09, 1.8);
        break;
      }
      case "pulse": {
        if (continuous) return;
        world.triggerTidePulse(x, y);
        audio.playPulseChord();
        break;
      }
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    isPointerDown = true;
    applyToolAt(e.clientX, e.clientY, false);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!isPointerDown) return;
    if (activeTool === "seed" || activeTool === "wisp") {
      applyToolAt(e.clientX, e.clientY, true);
    }
  });

  window.addEventListener("pointerup", () => {
    isPointerDown = false;
  });

  // 工具栏绑定
  document.querySelectorAll(".tool-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTool = btn.dataset.tool;
      document.querySelectorAll(".tool-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  // 速度控制绑定
  document.querySelectorAll("[data-speed]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sp = parseFloat(btn.dataset.speed);
      if (sp === 0) {
        world.paused = !world.paused;
        btn.classList.toggle("active", world.paused);
        btn.textContent = world.paused ? "▶ 继续" : "⏸ 暂停";
      } else {
        world.paused = false;
        world.timeScale = sp;
        document.querySelectorAll("[data-speed]").forEach((b) => b.classList.remove("active"));
        const pauseBtn = document.querySelector('[data-speed="0"]');
        if (pauseBtn) pauseBtn.textContent = "⏸ 暂停";
        btn.classList.add("active");
      }
    });
  });

  // 音景切换
  const audioBtn = document.getElementById("btn-audio");
  audioBtn.addEventListener("click", () => {
    const on = audio.toggle();
    audioBtn.classList.toggle("active", on);
    audioBtn.textContent = on ? "🔊 灵籁已启" : "🔇 灵籁静音";
  });

  // 侧边栏折叠
  const sidePanel = document.getElementById("side-panel");
  document.getElementById("btn-toggle-panel").addEventListener("click", (e) => {
    sidePanel.classList.toggle("collapsed");
    e.currentTarget.classList.toggle("active", !sidePanel.classList.contains("collapsed"));
  });

  // 纯净观景模式
  const hudLayer = document.getElementById("hud-layer");
  document.getElementById("btn-zen").addEventListener("click", () => {
    hudLayer.classList.add("zen-mode");
  });
  document.getElementById("btn-exit-zen").addEventListener("click", () => {
    hudLayer.classList.remove("zen-mode");
  });

  // 重塑新世界种子
  document.getElementById("btn-reseed").addEventListener("click", () => {
    const newSeed = Math.floor(Math.random() * 90000000) + 10000000;
    const fresh = new window.AetherisWorld(window.innerWidth, window.innerHeight, newSeed);
    Object.assign(world, fresh);
    renderer.terrainDirty = true;
    world.addChronicle(`时空重铸：新世界种子 #${newSeed} 正在浮空成形。`, true);
    audio.playPulseChord();
  });

  // 演化时间轴弹窗
  const evoModal = document.getElementById("evo-modal");
  document.getElementById("btn-evolutions").addEventListener("click", () => {
    evoModal.classList.add("open");
  });
  document.getElementById("btn-close-modal").addEventListener("click", () => {
    evoModal.classList.remove("open");
  });
  evoModal.addEventListener("click", (e) => {
    if (e.target === evoModal) evoModal.classList.remove("open");
  });

  // 更新检视器
  function updateInspectorUI() {
    const box = document.getElementById("inspector-content");
    const ent = world.selectedEntity;
    if (!ent) {
      box.innerHTML = `<div style="color:var(--text-muted)">点击世界中的汐灵、晶翼掠影、筑光微民或聚落，倾听它们的生命脉动。</div>`;
      return;
    }

    const typeLabels = {
      wisp: "浮游汐灵",
      shardwing: "晶翼掠影",
      kin: "筑光微民",
      settlement: `第 ${ent.tier} 阶聚落`
    };

    const pct = ent.type === "settlement"
      ? Math.min(100, (ent.lightStored / (ent.tier === 1 ? 85 : 210)) * 100)
      : Math.max(0, Math.min(100, (ent.energy / ent.maxEnergy) * 100));

    const barLabel = ent.type === "settlement"
      ? `光晶储备：${Math.floor(ent.lightStored)}`
      : `生命灵能：${Math.floor(ent.energy)} / ${ent.maxEnergy}`;

    const biome = world.sampleBiome(ent.x, ent.y);
    const statusLine = ent.type === "settlement"
      ? `地貌：${biome} · 存续 ${Math.floor(ent.age)} 秒`
      : `行为：${ent.state} · 地貌：${biome}`;

    box.innerHTML = `
      <div class="inspector-header">
        <span class="inspector-name">${ent.name}</span>
        <span class="inspector-tag">${typeLabels[ent.type] || ent.type}</span>
      </div>
      <div style="color:var(--text-secondary);font-size:11.5px">${statusLine}</div>
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-top:6px">
        <span>${barLabel}</span>
        <span>${Math.floor(pct)}%</span>
      </div>
      <div class="energy-bar-track">
        <div class="energy-bar-fill" style="width:${pct.toFixed(1)}%"></div>
      </div>
      <div class="whisper">“${ent.whisper}”</div>
    `;
  }

  // 绘制实时生态趋势图
  function drawSparklines() {
    if (!sparkCtx || world.history.length < 2) return;
    const w = sparkCanvas.width;
    const h = sparkCanvas.height;
    sparkCtx.clearRect(0, 0, w, h);

    const series = [
      { key: "flora", color: "#5ee6a8", max: 240 },
      { key: "wisps", color: "#5ce1e6", max: 90 },
      { key: "shardwings", color: "#ff6e9c", max: 26 },
      { key: "kin", color: "#ffbe6b", max: 48 }
    ];

    for (const s of series) {
      sparkCtx.strokeStyle = s.color;
      sparkCtx.lineWidth = 1.6;
      sparkCtx.beginPath();
      world.history.forEach((pt, idx) => {
        const x = (idx / Math.max(1, world.history.length - 1)) * (w - 8) + 4;
        const y = h - 6 - (Math.min(pt[s.key], s.max) / s.max) * (h - 12);
        if (idx === 0) sparkCtx.moveTo(x, y);
        else sparkCtx.lineTo(x, y);
      });
      sparkCtx.stroke();
    }
  }

  let uiTimer = 0;
  let lastChronicleLen = -1;
  let lastTopText = "";

  function updateHUD() {
    document.getElementById("stat-day").textContent = `第 ${world.dayCount} 昼夜 · ${world.getPhaseName()}`;
    document.getElementById("stat-flora").textContent = world.flora.length;
    document.getElementById("stat-wisp").textContent = world.wisps.length;
    document.getElementById("stat-shard").textContent = world.shardwings.length;
    document.getElementById("stat-kin").textContent = `${world.kin.length} (${world.settlements.length}城)`;

    updateInspectorUI();
    drawSparklines();

    const topText = world.chronicles[0] ? world.chronicles[0].text : "";
    if (world.chronicles.length !== lastChronicleLen || topText !== lastTopText) {
      lastChronicleLen = world.chronicles.length;
      lastTopText = topText;
      const list = document.getElementById("chronicle-list");
      list.innerHTML = "";
      for (const item of world.chronicles.slice(0, 14)) {
        const div = document.createElement("div");
        div.className = `chronicle-item${item.highlight ? " era-highlight" : ""}`;
        div.innerHTML = `<span class="time-tag">[${item.timeLabel}]</span>${item.text}`;
        list.appendChild(div);
      }
    }
  }

  // 主循环
  let lastTime = performance.now();
  function loop(now) {
    const dt = (now - lastTime) / 1000;
    lastTime = now;

    world.step(dt);
    renderer.render();
    audio.updateAtmosphere(world.getDaylight(), world.getRainIntensity());

    uiTimer += dt;
    if (uiTimer >= 0.35) {
      uiTimer = 0;
      updateHUD();
    }

    requestAnimationFrame(loop);
  }

  updateHUD();
  requestAnimationFrame(loop);
})();
