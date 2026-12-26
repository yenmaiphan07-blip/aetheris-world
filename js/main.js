// 《汐光浮界 · Aetheris》交互主控与 HUD 渲染逻辑（第 4 纪元 · 星脉衍化 · 亚种纪年）

(function () {
  const cfg = window.AETHERIS_CONFIG || {
    worldName: "汐光浮界 · Aetheris",
    version: "1.4.0",
    eraNumber: 4,
    eraName: "星脉衍化 · 亚种纪年",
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
  setText("era-name-text", cfg.eraName || "星脉衍化 · 亚种纪年");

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
      case "mutate": {
        if (continuous) return;
        const res = world.triggerMutationWave(pos.x, pos.y);
        processPendingEvents();
        audio.playMutationChime(res && res.rareCount > 0);
        updateHUD();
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
      showEventToast(`🎲 时空重铸 · 种子 #${newSeed}`, "新的浮空群岛与五座远古方尖碑正在成形");
      audio.playPulseChord();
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
      box.innerHTML = `<div style="color:var(--text-muted)">点击世界中的汐灵、光孢、晶翼掠影、光帆飞艇、远古方尖碑、星陨晶簇、沧溟鲸灵、微民或聚落，可检视其基因图谱与家谱代数；使用底部「🧬 灵脉突变」可催化周边物种演化。</div>`;
      return;
    }

    const shipKindLabels = {
      merchant: "光帆商艇",
      flagship: "星帆旗舰",
      colonizer: "拓荒星帆"
    };

    const isGenetic = ent.type === "wisp" || ent.type === "shardwing" || ent.type === "flora";
    const typeLabels = {
      whale: "深海巨兽",
      skyship: shipKindLabels[ent.kind] || "光帆飞艇",
      obelisk: ent.awake ? "已觉醒遗迹" : "沉睡遗迹",
      starCrystal: "星陨矿脉",
      flora: ent.subspecies ? `${ent.subspecies} · G${ent.gen || 1}` : "光孢藻",
      wisp: ent.subspecies ? `${ent.subspecies} · G${ent.gen || 1}` : "浮游汐灵",
      shardwing: ent.subspecies ? `${ent.subspecies} · G${ent.gen || 1}` : "晶翼掠影",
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
      barLabel = `光孢蓄能：${Math.floor(ent.energy || 0)} / ${ent.maxEnergy || 100}`;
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
    } else if (isGenetic && ent.trait) {
      const tc = ent.rareVariant ? "#ffe58c" : (ent.trait.color || ent.spColor || "#5ce1e6");
      extraChipHtml = `<div class="blessing-chip" style="border-color:${tc};color:${tc}">${ent.rareVariant ? "✦ 稀有变种 · " : "🧬 性状："}${ent.trait.label} · ${ent.trait.desc}</div>`;
    }

    let genomeHtml = "";
    if (isGenetic) {
      const sizePct = Math.max(8, Math.min(100, (((ent.sizeGene || 1) - 0.7) / 0.9) * 100));
      const glowPct = Math.max(8, Math.min(100, (((ent.glowGene || 1) - 0.65) / 1.2) * 100));
      const thirdLabel = ent.type === "flora" ? "色相" : "移速";
      const thirdVal = ent.type === "flora"
        ? `${Math.round(ent.hue || 0)}°`
        : `${(ent.speedGene || 1).toFixed(2)}x`;
      const thirdPct = ent.type === "flora"
        ? Math.max(6, Math.min(100, ((ent.hue || 0) / 360) * 100))
        : Math.max(8, Math.min(100, (((ent.speedGene || 1) - 0.7) / 0.85) * 100));
      const thirdFill = ent.type === "flora"
        ? `hsl(${Math.round(ent.hue || 160)}, 90%, 72%)`
        : `linear-gradient(90deg, #5ce1e6, #b68cff)`;
      const lineageText = `家谱：${ent.lineageName || "初生系"} · 突变 ${ent.mutationCount || 0} 次${ent.parentSubspecies && ent.parentSubspecies !== ent.subspecies ? `（由「${ent.parentSubspecies}」演化）` : ""}`;
      genomeHtml = `
        <div class="gene-lineage">${lineageText}</div>
        <div class="gene-grid">
          <div class="gene-row"><span>体型</span><div class="gene-track"><div class="gene-fill" style="width:${sizePct.toFixed(0)}%;background:#5ee6a8"></div></div><span class="gene-val">${(ent.sizeGene || 1).toFixed(2)}x</span></div>
          <div class="gene-row"><span>灵辉</span><div class="gene-track"><div class="gene-fill" style="width:${glowPct.toFixed(0)}%;background:#ffe58c"></div></div><span class="gene-val">${(ent.glowGene || 1).toFixed(2)}x</span></div>
          <div class="gene-row"><span>${thirdLabel}</span><div class="gene-track"><div class="gene-fill" style="width:${thirdPct.toFixed(0)}%;background:${thirdFill}"></div></div><span class="gene-val">${thirdVal}</span></div>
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
        : isGenetic && ent.spColor
        ? `width:${pct.toFixed(1)}%;background:linear-gradient(90deg, ${ent.spColor}, #fff4d2)`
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
      ${genomeHtml}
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
      } else if (evt.type === "species_mutation" || evt.type === "mutation_wave") {
        audio.playMutationChime(Boolean(evt.isRare));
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

    const maxMutants = Math.max(24, ...world.history.map((pt) => pt.mutants || 0));
    const series = [
      { key: "flora", color: "#5ee6a8", max: 240 },
      { key: "wisps", color: "#5ce1e6", max: 90 },
      { key: "shardwings", color: "#ff6e9c", max: 26 },
      { key: "kin", color: "#ffbe6b", max: 64 },
      { key: "ships", color: "#ffe58c", max: 10 },
      { key: "mutants", color: "#d694ff", max: maxMutants }
    ];

    for (const s of series) {
      sparkCtx.strokeStyle = s.color;
      sparkCtx.lineWidth = s.key === "ships" || s.key === "mutants" ? 1.3 : 1.6;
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
  let lastSubspeciesSig = "";

  function updateSubspeciesStrip() {
    const strip = byId("subspecies-strip");
    if (!strip || typeof world.getSubspeciesCatalog !== "function") return;
    const catalog = world.getSubspeciesCatalog();
    setText("subspecies-summary", `${catalog.length}种 · 突变${world.totalMutations || 0}次`);
    const sig = catalog.map((c) => `${c.name}:${c.count}:${c.maxGen}`).join("|");
    if (sig === lastSubspeciesSig) return;
    lastSubspeciesSig = sig;
    strip.innerHTML = "";
    for (const sp of catalog) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `subspecies-chip${sp.rare ? " rare" : ""}`;
      chip.style.borderColor = sp.rare ? sp.color : "rgba(255,255,255,0.14)";
      chip.title = `点击追踪最高世代「${sp.name}」（最高第 ${sp.maxGen} 代，现存 ${sp.count}）`;

      const dot = document.createElement("span");
      dot.className = "sp-dot";
      dot.style.background = sp.color;
      dot.style.boxShadow = `0 0 6px ${sp.color}`;

      const name = document.createElement("span");
      name.textContent = sp.rare ? `✦ ${sp.name}` : sp.name;

      const meta = document.createElement("span");
      meta.className = "sp-meta";
      meta.textContent = `${sp.count}·G${sp.maxGen}`;

      chip.appendChild(dot);
      chip.appendChild(name);
      chip.appendChild(meta);
      chip.addEventListener("click", () => {
        const specimen = world.findSpecimenBySubspecies(sp.name);
        if (specimen) {
          world.selectedEntity = specimen;
          renderer.camera.x = world.width / 2 - specimen.x;
          renderer.camera.y = world.height / 2 - specimen.y;
          audio.playSeedPluck();
          updateInspectorUI();
        } else {
          showEventToast(`🧬 ${sp.name}`, "该亚种目前处于蛰伏状态，可使用「灵脉突变」再次唤醒");
        }
      });
      strip.appendChild(chip);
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
    const spCount = Object.keys(world.subspeciesRegistry || {}).length;
    setText("stat-gene", `${world.maxGen || 1}代·${spCount}种`);

    updateInspectorUI();
    updateSubspeciesStrip();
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