// 《汐光浮界 · Aetheris》交互主控与 HUD 渲染逻辑（第 4 纪元 · 灵韵衍变 · 万象亚种）

(function () {
  const cfg = window.AETHERIS_CONFIG || {
    worldName: "汐光浮界 · Aetheris",
    version: "1.4.0",
    eraNumber: 4,
    eraName: "灵韵衍变 · 万象亚种",
    seed: 20261221,
    activeLaws: [],
    evolutions: []
  };

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, value) {
    const el = byId(id);
    if (el) el.textContent = value;
  }

  const canvas = byId("world-canvas");
  if (!canvas) return;

  const sparkCanvas = byId("sparkline-canvas");
  const sparkCtx = sparkCanvas ? sparkCanvas.getContext("2d") : null;

  const world = new window.AetherisWorld(window.innerWidth, window.innerHeight, cfg.seed);
  const renderer = new window.AetherisRenderer(canvas, world);
  const audio = new window.AetherAudio();

  let activeTool = "inspect";
  let isPanning = false;
  let isPainting = false;
  let dragDistance = 0;
  let lastPointer = { x: 0, y: 0 };
  let lastPaintTime = 0;
  let toastTimer = null;

  function showEventToast(title, subtitle = "") {
    const toast = byId("event-toast");
    if (!toast) return;
    toast.innerHTML = "";
    const tEl = document.createElement("div");
    tEl.className = "event-toast-title";
    tEl.textContent = title;
    toast.appendChild(tEl);
    if (subtitle) {
      const sEl = document.createElement("div");
      sEl.className = "event-toast-sub";
      sEl.textContent = subtitle;
      toast.appendChild(sEl);
    }
    toast.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("show");
    }, 4600);
  }

  // 填充顶部世界元信息
  setText("world-title", cfg.worldName || "汐光浮界 · Aetheris");
  setText("era-badge", `v${cfg.version} · 第 ${cfg.eraNumber} 纪元`);
  setText("era-name-text", cfg.eraName || "灵韵衍变 · 万象亚种");

  // 渲染演化史弹窗内容
  function renderEvolutionModal() {
    const lawList = byId("law-list");
    const evoTimeline = byId("evo-timeline");
    if (lawList) {
      lawList.innerHTML = "";
      for (const law of cfg.activeLaws || []) {
        const div = document.createElement("div");
        div.className = "law-chip";
        div.textContent = `✦ ${law}`;
        lawList.appendChild(div);
      }
    }
    if (evoTimeline) {
      evoTimeline.innerHTML = "";
      const evos = [...(cfg.evolutions || [])].reverse();
      for (const evo of evos) {
        const card = document.createElement("div");
        card.className = "evo-card";

        const head = document.createElement("div");
        head.className = "evo-card-head";

        const title = document.createElement("span");
        title.className = "evo-card-title";
        title.textContent = `第 ${evo.era} 纪元 · ${evo.title}`;

        const meta = document.createElement("span");
        meta.className = "evo-card-meta";
        meta.textContent = `v${evo.version} · ${evo.timestamp}`;

        const summary = document.createElement("div");
        summary.className = "evo-card-summary";
        summary.textContent = evo.summary;

        head.appendChild(title);
        head.appendChild(meta);
        card.appendChild(head);
        card.appendChild(summary);
        evoTimeline.appendChild(card);
      }
    }
  }
  renderEvolutionModal();

  // 响应式尺寸调整（初始化时必须立即调用以匹配视口分辨率）
  function handleResize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    world.resize(w, h);
    renderer.resize(w, h);
  }
  handleResize();
  window.addEventListener("resize", handleResize);

  // 屏幕坐标转世界坐标（适配相机缩放与平移）
  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const w = rect.width || window.innerWidth;
    const h = rect.height || window.innerHeight;
    return {
      x: (x - w / 2) / renderer.camera.zoom + w / 2 - renderer.camera.x,
      y: (y - h / 2) / renderer.camera.zoom + h / 2 - renderer.camera.y
    };
  }

  // 神之手工具执行
  function applyToolAt(clientX, clientY, continuous = false) {
    const now = performance.now();
    const minInterval = activeTool === "wisp" ? 200 : 100;
    if (continuous && now - lastPaintTime < minInterval) return;
    lastPaintTime = now;

    const pos = screenToWorld(clientX, clientY);
    switch (activeTool) {
      case "inspect": {
        if (continuous) return;
        const hitRadius = Math.max(24, 42 / renderer.camera.zoom);
        const hit = world.findEntityAt(pos.x, pos.y, hitRadius);
        world.selectedEntity = hit;
        updateInspectorUI();
        if (hit) audio.playSeedPluck();
        break;
      }
      case "seed": {
        for (let i = 0; i < 3; i++) {
          world.spawnFlora(pos.x + (Math.random() - 0.5) * 26, pos.y + (Math.random() - 0.5) * 26);
        }
        audio.playSeedPluck();
        break;
      }
      case "wisp": {
        world.spawnWisp(pos.x, pos.y);
        audio.playSeedPluck();
        break;
      }
      case "shardwing": {
        if (continuous) return;
        world.spawnShardwing(pos.x, pos.y);
        audio.playChime(369.99, 0.09, 1.2);
        break;
      }
      case "rain": {
        if (continuous) return;
        world.summonRain(pos.x, pos.y, 120, 14);
        audio.playChime(493.88, 0.09, 1.8);
        break;
      }
      case "pulse": {
        if (continuous) return;
        world.triggerTidePulse(pos.x, pos.y);
        audio.playPulseChord();
        break;
      }
    }
  }

  // 指针交互：右键/中键任意工具平移，左键在观察模式下拖拽平移、点击检视，其他工具直接施法
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  canvas.addEventListener("pointerdown", (e) => {
    dragDistance = 0;
    lastPointer = { x: e.clientX, y: e.clientY };

    if (e.button === 1 || e.button === 2 || (e.button === 0 && activeTool === "inspect")) {
      isPanning = true;
      isPainting = false;
    } else if (e.button === 0) {
      isPainting = true;
      isPanning = false;
      applyToolAt(e.clientX, e.clientY, false);
    }
  });

  window.addEventListener("pointermove", (e) => {
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    if (isPanning) {
      dragDistance += Math.hypot(dx, dy);
      renderer.camera.x += dx / renderer.camera.zoom;
      renderer.camera.y += dy / renderer.camera.zoom;
      lastPointer = { x: e.clientX, y: e.clientY };
    } else if (isPainting && (activeTool === "seed" || activeTool === "wisp")) {
      applyToolAt(e.clientX, e.clientY, true);
      lastPointer = { x: e.clientX, y: e.clientY };
    }
  });

  window.addEventListener("pointerup", (e) => {
    if (isPanning && e.button === 0 && activeTool === "inspect" && dragDistance < 6) {
      applyToolAt(e.clientX, e.clientY, false);
    }
    isPanning = false;
    isPainting = false;
  });

  // 滚轮缩放视角
  canvas.addEventListener(
    "wheel",
    (e) => {
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      renderer.camera.zoom = Math.max(0.5, Math.min(4.5, renderer.camera.zoom * factor));
      e.preventDefault();
    },
    { passive: false }
  );

  // 工具栏绑定
  const toolButtons = document.querySelectorAll(".tool-btn");
  toolButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTool = btn.dataset.tool || "inspect";
      toolButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      canvas.style.cursor = activeTool === "inspect" ? "grab" : "crosshair";
    });
  });

  // 时间流速与暂停绑定
  const speedButtons = document.querySelectorAll("[data-speed]");
  speedButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const sp = parseFloat(btn.dataset.speed);
      if (sp === 0) {
        world.paused = !world.paused;
        btn.classList.toggle("active", world.paused);
        btn.textContent = world.paused ? "▶ 继续" : "⏸ 暂停";
      } else {
        world.paused = false;
        world.timeScale = sp;
        speedButtons.forEach((b) => b.classList.remove("active"));
        const pauseBtn = document.querySelector('[data-speed="0"]');
        if (pauseBtn) pauseBtn.textContent = "⏸ 暂停";
        btn.classList.add("active");
      }
    });
  });

  // 派遣光帆飞艇 / 拓荒星帆 / 顺风灵潮
  const dispatchShipBtn = byId("btn-dispatch-ship");
  if (dispatchShipBtn) {
    dispatchShipBtn.addEventListener("click", () => {
      world.dispatchSkyship();
      processPendingEvents();
      updateHUD();
    });
  }

  // 天象奇观触发按钮（流星雨 / 双星日食交替召唤）
  const phenomenonBtn = byId("btn-phenomenon");
  if (phenomenonBtn) {
    phenomenonBtn.addEventListener("click", () => {
      world.triggerPhenomenon();
      processPendingEvents();
      updateHUD();
    });
  }

  // 灵韵进化潮催化按钮
  const evolveBloomBtn = byId("btn-evolve-bloom");
  if (evolveBloomBtn) {
    evolveBloomBtn.addEventListener("click", () => {
      world.triggerEvolutionBloom();
      processPendingEvents();
      updateHUD();
    });
  }

  // 音景开关绑定
  const audioBtn = byId("btn-audio");
  if (audioBtn) {
    audioBtn.addEventListener("click", () => {
      const on = audio.toggle();
      audioBtn.classList.toggle("active", on);
      audioBtn.textContent = on ? "🔊 灵籁已启" : "🔇 灵籁静音";
    });
  }

  // 侧边仪表盘折叠绑定
  const sidePanel = byId("side-panel");
  const togglePanelBtn = byId("btn-toggle-panel");
  if (sidePanel && togglePanelBtn) {
    togglePanelBtn.addEventListener("click", () => {
      sidePanel.classList.toggle("collapsed");
      togglePanelBtn.classList.toggle("active", !sidePanel.classList.contains("collapsed"));
    });
  }

  // 纯净观景模式绑定
  const hudLayer = byId("hud-layer");
  const zenBtn = byId("btn-zen");
  const exitZenBtn = byId("btn-exit-zen");
  if (hudLayer && zenBtn) {
    zenBtn.addEventListener("click", () => hudLayer.classList.add("zen-mode"));
  }
  if (hudLayer && exitZenBtn) {
    exitZenBtn.addEventListener("click", () => hudLayer.classList.remove("zen-mode"));
  }

  // 重塑新群岛种子绑定
  const reseedBtn = byId("btn-reseed");
  if (reseedBtn) {
    reseedBtn.addEventListener("click", () => {
      const prevScale = world.timeScale;
      const prevPaused = world.paused;
      const newSeed = Math.floor(Math.random() * 90000000) + 10000000;
      const fresh = new window.AetherisWorld(window.innerWidth, window.innerHeight, newSeed);
      fresh.timeScale = prevScale;
      fresh.paused = prevPaused;
      Object.assign(world, fresh);
      renderer.camera.x = 0;
      renderer.camera.y = 0;
      renderer.camera.zoom = 1;
      renderer.terrainDirty = true;
      renderer.lastSeason = -1;
      world.addChronicle(`时空重铸：新世界种子 #${newSeed} 正在浮空成形。`, true);
      showEventToast(`🎲 时空重铸 · 种子 #${newSeed}`, "新的浮空群岛、遗迹与始祖基因谱系正在成形");
      audio.playPulseChord();
      lastGeneKey = "";
      updateHUD();
    });
  }

  // 演化时间轴弹窗绑定
  const evoModal = byId("evo-modal");
  const evoBtn = byId("btn-evolutions");
  const closeModalBtn = byId("btn-close-modal");
  if (evoModal && evoBtn) {
    evoBtn.addEventListener("click", () => evoModal.classList.add("open"));
  }
  if (evoModal && closeModalBtn) {
    closeModalBtn.addEventListener("click", () => evoModal.classList.remove("open"));
  }
  if (evoModal) {
    evoModal.addEventListener("click", (e) => {
      if (e.target === evoModal) evoModal.classList.remove("open");
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (evoModal && evoModal.classList.contains("open")) {
        evoModal.classList.remove("open");
      } else if (hudLayer && hudLayer.classList.contains("zen-mode")) {
        hudLayer.classList.remove("zen-mode");
      }
    }
  });

  // 更新生灵检视面板
  function updateInspectorUI() {
    const box = byId("inspector-content");
    if (!box) return;
    const ent = world.selectedEntity;
    if (!ent) {
      box.innerHTML = `<div style="color:var(--text-muted)">点击世界中的汐灵、晶翼、光孢异株、光帆飞艇、远古方尖碑、星陨晶簇、沧溟鲸灵、微民或聚落，可检视基因性状与家谱世代。点击顶部「🧬 催化」可唤起灵韵进化潮。</div>`;
      return;
    }

    const shipKindLabels = {
      merchant: "光帆商艇",
      flagship: "星帆旗舰",
      colonizer: "拓荒星帆"
    };

    const typeLabels = {
      whale: "深海巨兽",
      skyship: shipKindLabels[ent.kind] || "光帆飞艇",
      obelisk: ent.awake ? "已觉醒遗迹" : "沉睡遗迹",
      starCrystal: "星陨矿脉",
      flora: ent.subspecies || "光孢藻",
      wisp: ent.subspecies || "浮游汐灵",
      shardwing: ent.subspecies || "晶翼掠影",
      kin: "筑光微民",
      settlement: `第 ${ent.tier} 阶聚落`
    };

    const pct =
      ent.type === "settlement"
        ? Math.min(100, (ent.lightStored / (ent.tier === 1 ? 85 : 210)) * 100)
        : ent.type === "obelisk"
        ? Math.max(0, Math.min(100, ent.resonance || 0))
        : ent.type === "skyship"
        ? Math.max(0, Math.min(100, (ent.direction === -1 && ent.kind !== "colonizer" ? 1 - ent.t : ent.t) * 100))
        : Math.max(0, Math.min(100, ((ent.energy || 0) / (ent.maxEnergy || 100)) * 100));

    let barLabel;
    if (ent.type === "settlement") {
      barLabel = `光晶储备：${Math.floor(ent.lightStored)}`;
    } else if (ent.type === "obelisk") {
      barLabel = ent.awake ? "古老赐福生效中" : `星穹共鸣度：${Math.floor(ent.resonance || 0)}%`;
    } else if (ent.type === "skyship") {
      barLabel = ent.dockTimer > 0 ? "泊港装卸货物中" : `航程进度 · 已航行 ${ent.trips || 0} 趟`;
    } else if (ent.type === "starCrystal") {
      barLabel = `星陨余能：${Math.floor(ent.energy || 0)} / ${ent.maxEnergy || 100}`;
    } else if (ent.type === "flora") {
      barLabel = `光合灵能：${Math.floor(ent.energy || 0)} / ${ent.maxEnergy || 100}`;
    } else {
      barLabel = `生命灵能：${Math.floor(ent.energy || 0)} / ${ent.maxEnergy || 100}`;
    }

    const biome = world.sampleBiome(ent.x, ent.y);
    let statusLine;
    if (ent.type === "settlement") {
      statusLine = `地貌：${biome} · 存续 ${Math.floor(ent.age || 0)} 秒 · 商贸 ${ent.tradeCount || 0} 次`;
    } else if (ent.type === "obelisk") {
      statusLine = `状态：${ent.state || "沉睡守望"} · 地貌：${biome}`;
    } else if (ent.type === "skyship") {
      const fromCity = world.settlements.find((s) => s.id === ent.fromId);
      const toCity = world.settlements.find((s) => s.id === ent.toId);
      const routeText = ent.kind === "colonizer"
        ? `${fromCity ? fromCity.baseName : "主港"} → 未知浮屿`
        : `${fromCity ? fromCity.baseName : "浮港"} → ${toCity ? toCity.baseName : "彼岸"}`;
      statusLine = `状态：${ent.state || "跨海巡航"} · 航线：${routeText}`;
    } else {
      statusLine = `行为：${ent.state || "深海巡游"} · 地貌：${biome}`;
    }

    let extraChipHtml = "";
    if (ent.type === "obelisk" && ent.blessing) {
      extraChipHtml = `<div class="blessing-chip" style="border-color:${ent.blessing.color};color:${ent.blessing.color}">✦ 赐福：${ent.blessing.label} · ${ent.blessing.desc}</div>`;
    } else if (ent.type === "skyship") {
      const c = ent.starBonus ? "#ffe58c" : (ent.color || "#ffcf7c");
      extraChipHtml = `<div class="blessing-chip" style="border-color:${c};color:${c}">⛵ 货舱：【${ent.cargoName}】· 价值 +${ent.cargoValue} 光晶${ent.starBonus ? "（星陨双倍）" : ""}</div>`;
    } else if (ent.type === "settlement" && ent.emblemLabel) {
      extraChipHtml = `<div class="blessing-chip" style="border-color:${ent.emblemColor};color:${ent.emblemColor}">⚑ ${ent.emblemLabel} · 航运进账 +${ent.tradeProfit || 0} 光晶</div>`;
    } else if ((ent.type === "wisp" || ent.type === "shardwing" || ent.type === "flora") && ent.genes) {
      const g = ent.genes;
      const subColor = ent.subspeciesColor || "#5ce1e6";
      const lineageText = ent.parentName
        ? `第 ${ent.generation || 1} 代 · 亲本「${ent.parentName}」${ent.offspringCount ? ` · 后代 ${ent.offspringCount}` : ""}`
        : `第 ${ent.generation || 1} 代 · 始祖血脉${ent.offspringCount ? ` · 后代 ${ent.offspringCount}` : ""}`;
      const mutLabel = ent.isRare ? " · ✦ 稀有异种" : (ent.isMutant ? ` · 🧬 ${ent.mutationSource || "基因突变"}` : "");
      const makeTrait = (label, val, min, max, color) => {
        const p = Math.max(8, Math.min(100, ((val - min) / (max - min)) * 100));
        return `<div class="trait-item"><div class="trait-head"><span>${label}</span><span>${Math.round(val * 100)}%</span></div><div class="trait-track"><div class="trait-fill" style="width:${p.toFixed(0)}%;background:${color}"></div></div></div>`;
      };
      const t3Label = ent.type === "flora" ? "产能" : "移速";
      const t3Val = ent.type === "flora" ? (g.efficiency || 1) : (g.speed || 1);
      extraChipHtml = `
        <div class="blessing-chip" style="border-color:${subColor};color:${subColor}">🧬 ${ent.subspecies || "原种"}${mutLabel}</div>
        <div class="lineage-line">${lineageText}</div>
        <div class="trait-grid">
          ${makeTrait(ent.type === "flora" ? "株径" : "体型", g.size || 1, 0.72, 1.55, subColor)}
          ${makeTrait("灵光", g.glow || 1, 0.75, 1.68, "#ffe49c")}
          ${makeTrait(t3Label, t3Val, 0.72, 1.52, "#5ee6a8")}
        </div>
      `;
    }

    const barStyle =
      ent.type === "obelisk" && ent.blessing
        ? `width:${pct.toFixed(1)}%;background:linear-gradient(90deg, ${ent.blessing.color}, #fff4c8)`
        : ent.type === "skyship"
        ? `width:${pct.toFixed(1)}%;background:linear-gradient(90deg, ${ent.color || "#ffcf7c"}, #5ce1e6)`
        : ent.type === "settlement" && ent.emblemColor
        ? `width:${pct.toFixed(1)}%;background:linear-gradient(90deg, ${ent.emblemColor}, #fff2c2)`
        : (ent.type === "wisp" || ent.type === "shardwing" || ent.type === "flora") && ent.subspeciesColor
        ? `width:${pct.toFixed(1)}%;background:linear-gradient(90deg, ${ent.subspeciesColor}, #fff6d6)`
        : `width:${pct.toFixed(1)}%`;

    box.innerHTML = `
      <div class="inspector-header">
        <span class="inspector-name">${ent.name}</span>
        <span class="inspector-tag">${typeLabels[ent.type] || ent.type}</span>
      </div>
      <div style="color:var(--text-secondary);font-size:11.5px">${statusLine}</div>
      ${extraChipHtml}
      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-top:6px">
        <span>${barLabel}</span>
        <span>${Math.floor(pct)}%</span>
      </div>
      <div class="energy-bar-track">
        <div class="energy-bar-fill" style="${barStyle}"></div>
      </div>
      <div class="whisper">“${ent.whisper || "……"}”</div>
    `;
  }

  // 处理世界涌现事件（音效与浮动提示）
  function processPendingEvents() {
    while (world.pendingEvents && world.pendingEvents.length > 0) {
      const evt = world.pendingEvents.shift();
      if (evt.type === "obelisk_awaken") {
        audio.playObeliskAwaken();
        showEventToast(evt.title, evt.subtitle);
      } else if (evt.type === "meteor_shower") {
        audio.playPulseChord();
        showEventToast(evt.title, evt.subtitle);
      } else if (evt.type === "eclipse_start") {
        audio.playEclipseChime();
        showEventToast(evt.title, evt.subtitle);
      } else if (evt.type === "meteor_impact") {
        audio.playMeteorWhoosh();
      } else if (evt.type === "route_opened" || evt.type === "ship_launch" || evt.type === "ship_boost") {
        audio.playShipLaunch();
        showEventToast(evt.title, evt.subtitle);
      } else if (evt.type === "settlement_founded") {
        audio.playObeliskAwaken();
        showEventToast(evt.title, evt.subtitle);
      } else if (evt.type === "skyship_trade") {
        audio.playTradeBell();
      } else if (evt.type === "mutation_birth") {
        audio.playMutationChime(!!evt.rare);
        if (evt.toast && evt.title) showEventToast(evt.title, evt.subtitle);
      } else if (evt.type === "evolution_bloom") {
        audio.playEvolutionWave();
        showEventToast(evt.title, evt.subtitle);
      }
    }
  }

  // 绘制实时生态种群曲线
  function drawSparklines() {
    if (!sparkCtx || !sparkCanvas || world.history.length < 2) return;
    const w = sparkCanvas.width;
    const h = sparkCanvas.height;
    sparkCtx.clearRect(0, 0, w, h);

    const series = [
      { key: "flora", color: "#5ee6a8", max: 240 },
      { key: "wisps", color: "#5ce1e6", max: 90 },
      { key: "shardwings", color: "#ff6e9c", max: 26 },
      { key: "kin", color: "#ffbe6b", max: 64 },
      { key: "ships", color: "#ffe58c", max: 10 }
    ];

    for (const s of series) {
      sparkCtx.strokeStyle = s.color;
      sparkCtx.lineWidth = s.key === "ships" ? 1.25 : 1.6;
      sparkCtx.beginPath();
      world.history.forEach((pt, idx) => {
        const x = (idx / Math.max(1, world.history.length - 1)) * (w - 8) + 4;
        const y = h - 6 - (Math.min(pt[s.key] || 0, s.max) / s.max) * (h - 12);
        if (idx === 0) sparkCtx.moveTo(x, y);
        else sparkCtx.lineTo(x, y);
      });
      sparkCtx.stroke();
    }
  }

  let uiTimer = 0;
  let lastChronicleLen = -1;
  let lastTopText = "";
  let lastGeneKey = "";

  function updateGeneHUD() {
    if (typeof world.getSubspeciesStats !== "function") return;
    const stats = world.getSubspeciesStats();
    setText("stat-max-gen", `G${stats.maxGeneration}`);
    setText("stat-mutations", stats.mutationCount);

    const key = `${stats.totalWisps}|${stats.wispGroups.map((g) => `${g.id}:${g.count}`).join(",")}`;
    if (key === lastGeneKey) return;
    lastGeneKey = key;

    const bar = byId("subspecies-bar");
    if (bar) {
      bar.innerHTML = "";
      const total = Math.max(1, stats.totalWisps);
      for (const grp of stats.wispGroups) {
        const seg = document.createElement("div");
        seg.className = "subspecies-seg";
        seg.style.width = `${((grp.count / total) * 100).toFixed(1)}%`;
        seg.style.background = grp.color;
        seg.title = `${grp.label} · ${grp.count}`;
        bar.appendChild(seg);
      }
    }

    const chips = byId("subspecies-chips");
    if (chips) {
      chips.innerHTML = "";
      for (const grp of stats.wispGroups.slice(0, 6)) {
        const chip = document.createElement("span");
        chip.className = "subspecies-chip";
        const dot = document.createElement("i");
        dot.style.background = grp.color;
        dot.style.boxShadow = `0 0 6px ${grp.color}`;
        chip.appendChild(dot);
        const shortName = grp.label.replace("汐灵", "");
        chip.appendChild(document.createTextNode(`${shortName} ${grp.count}`));
        chips.appendChild(chip);
      }
    }
  }

  function updateHUD() {
    setText("stat-day", `第 ${world.dayCount} 昼夜 · ${world.getSeasonName()} · ${world.getPhaseName()}`);
    setText("stat-flora", world.flora.length);
    setText("stat-wisp", world.wisps.length);
    setText("stat-shard", world.shardwings.length);
    setText("stat-kin", `${world.kin.length} (${world.settlements.length}城)`);
    setText("stat-whale", world.whales.length);
    const totalOb = (world.obelisks || []).length;
    const awakeOb = (world.obelisks || []).filter((o) => o.awake).length;
    setText("stat-obelisk", `${awakeOb}/${totalOb}`);
    setText("stat-ship", `${(world.skyships || []).length} (${(world.tradeRoutes || []).length}线)`);

    updateGeneHUD();
    updateInspectorUI();
    drawSparklines();

    const list = byId("chronicle-list");
    if (list) {
      const topText = world.chronicles[0] ? world.chronicles[0].text : "";
      if (world.chronicles.length !== lastChronicleLen || topText !== lastTopText) {
        lastChronicleLen = world.chronicles.length;
        lastTopText = topText;
        list.innerHTML = "";
        for (const item of world.chronicles.slice(0, 14)) {
          const div = document.createElement("div");
          div.className = `chronicle-item${item.highlight ? " era-highlight" : ""}`;
          const tag = document.createElement("span");
          tag.className = "time-tag";
          tag.textContent = `[${item.timeLabel}]`;
          div.appendChild(tag);
          div.appendChild(document.createTextNode(item.text));
          list.appendChild(div);
        }
      }
    }
  }

  // 主循环
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    world.step(dt);
    processPendingEvents();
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