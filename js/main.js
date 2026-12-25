// 《汐光浮界 · Aetheris》交互主控与 HUD 渲染逻辑（第 4 纪元 · 灵裔衍变 · 基因亚种）

(function () {
  const cfg = window.AETHERIS_CONFIG || {
    worldName: "汐光浮界 · Aetheris",
    version: "1.4.0",
    eraNumber: 4,
    eraName: "灵裔衍变 · 基因亚种",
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
  setText("era-name-text", cfg.eraName || "灵裔衍变 · 基因亚种");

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

  // 灵裔亚种图谱弹窗绑定
  const speciesModal = byId("species-modal");
  const speciesBtn = byId("btn-species");
  const closeSpeciesBtn = byId("btn-close-species");
  const speciesFilters = byId("species-filters");
  let activeSpeciesFilter = "all";

  function focusEntity(ent) {
    if (!ent) return;
    world.selectedEntity = ent;
    renderer.camera.zoom = Math.max(renderer.camera.zoom, 1.35);
    renderer.camera.x = world.width / 2 - ent.x;
    renderer.camera.y = world.height / 2 - ent.y;
    updateInspectorUI();
    audio.playSeedPluck();
  }

  function renderSpeciesModal() {
    const grid = byId("species-grid");
    const summaryEl = byId("species-summary");
    if (!grid) return;
    const all = typeof world.getSpeciesSummary === "function" ? world.getSpeciesSummary() : [];
    const aliveKinds = all.filter((s) => s.liveCount > 0).length;
    if (summaryEl) {
      summaryEl.textContent = `已发现 ${all.length} 种亚种（现存 ${aliveKinds}）· 最高第 ${world.maxGenerationSeen || 1} 代 · 累计突变 ${world.mutationEventCount || 0} 次`;
    }
    const items = activeSpeciesFilter === "all" ? all : all.filter((s) => s.species === activeSpeciesFilter);
    grid.innerHTML = "";
    if (items.length === 0) {
      const empty = document.createElement("div");
      empty.style.color = "var(--text-muted)";
      empty.textContent = "该类别暂未记录到亚种。";
      grid.appendChild(empty);
      return;
    }

    const spNames = { flora: "光孢藻", wisp: "汐灵", shardwing: "晶翼" };
    for (const sp of items) {
      const card = document.createElement("div");
      card.className = `species-card${sp.isCosmic ? " cosmic" : ""}${sp.liveCount === 0 ? " extinct" : ""}`;

      const head = document.createElement("div");
      head.className = "species-card-head";

      const titleWrap = document.createElement("div");
      titleWrap.className = "species-card-title";
      const swatch = document.createElement("span");
      swatch.className = "species-swatch";
      swatch.style.background = sp.color;
      swatch.style.boxShadow = `0 0 8px ${sp.color}`;
      const nameEl = document.createElement("span");
      nameEl.textContent = `${sp.isCosmic ? "✦ " : ""}${sp.name}`;
      titleWrap.appendChild(swatch);
      titleWrap.appendChild(nameEl);

      const tag = document.createElement("span");
      tag.className = "inspector-tag";
      tag.textContent = `${spNames[sp.species] || sp.species} · ${sp.liveCount > 0 ? `${sp.liveCount} 现存` : "已隐没"}`;
      head.appendChild(titleWrap);
      head.appendChild(tag);
      card.appendChild(head);

      const meta = document.createElement("div");
      meta.className = "species-card-meta";
      meta.textContent = `源自：${sp.originBiome} · 最高第 ${sp.liveMaxGen} 代 · 累计诞育 ${sp.totalBorn}`;
      card.appendChild(meta);

      if (sp.avgTraits) {
        const traitGrid = document.createElement("div");
        traitGrid.className = "trait-grid";
        const pairs = [
          ["体型", `${sp.avgTraits.size}x`],
          ["移速", `${sp.avgTraits.speed}x`],
          ["光晕", `${sp.avgTraits.glowRadius}x`],
          ["抗寒", `${sp.avgTraits.resilience}x`]
        ];
        for (const [label, val] of pairs) {
          const pill = document.createElement("div");
          pill.className = "trait-pill";
          const lSpan = document.createElement("span");
          lSpan.textContent = label;
          const vStrong = document.createElement("strong");
          vStrong.textContent = val;
          pill.appendChild(lSpan);
          pill.appendChild(vStrong);
          traitGrid.appendChild(pill);
        }
        card.appendChild(traitGrid);
      }

      if (sp.liveCount > 0 && sp.sampleId) {
        const hint = document.createElement("div");
        hint.className = "species-card-hint";
        hint.textContent = "点击聚焦并检视代表个体 →";
        card.appendChild(hint);
        card.addEventListener("click", () => {
          const ent = world.findEntityById(sp.sampleId);
          if (ent) {
            focusEntity(ent);
            if (speciesModal) speciesModal.classList.remove("open");
          }
        });
      }
      grid.appendChild(card);
    }
  }

  if (speciesModal && speciesBtn) {
    speciesBtn.addEventListener("click", () => {
      renderSpeciesModal();
      speciesModal.classList.add("open");
    });
  }
  if (speciesModal && closeSpeciesBtn) {
    closeSpeciesBtn.addEventListener("click", () => speciesModal.classList.remove("open"));
  }
  if (speciesModal) {
    speciesModal.addEventListener("click", (e) => {
      if (e.target === speciesModal) speciesModal.classList.remove("open");
    });
  }
  if (speciesFilters) {
    const fBtns = speciesFilters.querySelectorAll("[data-sp-filter]");
    fBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSpeciesFilter = btn.dataset.spFilter || "all";
        fBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderSpeciesModal();
      });
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (speciesModal && speciesModal.classList.contains("open")) {
        speciesModal.classList.remove("open");
      } else if (evoModal && evoModal.classList.contains("open")) {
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
      box.innerHTML = `<div style="color:var(--text-muted)">点击世界中的光孢藻、汐灵、晶翼掠影、光帆飞艇、远古方尖碑、星陨晶簇、沧溟鲸灵、微民或聚落，可查看基因性状与家谱代数；点击顶部「🧬 图谱」浏览全部演化亚种。</div>`;
      return;
    }

    const shipKindLabels = {
      merchant: "光帆商艇",
      flagship: "星帆旗舰",
      colonizer: "拓荒星帆"
    };

    const isGenetic = Boolean(ent.genome && (ent.type === "flora" || ent.type === "wisp" || ent.type === "shardwing"));

    const typeLabels = {
      whale: "深海巨兽",
      skyship: shipKindLabels[ent.kind] || "光帆飞艇",
      obelisk: ent.awake ? "已觉醒遗迹" : "沉睡遗迹",
      starCrystal: "星陨矿脉",
      flora: ent.isCosmic ? "星辐射光孢" : "光孢藻",
      wisp: ent.isCosmic ? "星辐射汐灵" : "浮游汐灵",
      shardwing: ent.isCosmic ? "星辐射晶翼" : "晶翼掠影",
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
    } else if (isGenetic) {
      statusLine = `第 ${ent.generation || 1} 代 · 行为：${ent.state || "自由演化"} · 栖息：${biome}`;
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
    } else if (isGenetic) {
      const hueColor = `hsl(${Math.round(ent.hue)}, 88%, 75%)`;
      const parentAlive = ent.parentId && typeof world.findEntityById === "function" && Boolean(world.findEntityById(ent.parentId));
      const pedigreeText = ent.parentName
        ? `亲代：「${ent.parentName}」${parentAlive ? "（仍在世 · 已以光丝牵引）" : "（已化作星尘）"} · 累计突变 ${ent.mutationCount || 0} 次`
        : `创世原初血脉 · 起源：${ent.originBiome || biome}`;
      extraChipHtml = `
        <div class="blessing-chip" style="border-color:${hueColor};color:${hueColor}">🧬 亚种：${ent.isCosmic ? "✦ " : ""}${ent.subspecies} · 色相 ${Math.round(ent.hue)}°</div>
        <div class="pedigree-line">${pedigreeText}</div>
        <div class="trait-grid">
          <div class="trait-pill"><span>体型</span><strong>${ent.genome.size.toFixed(2)}x</strong></div>
          <div class="trait-pill"><span>移速</span><strong>${ent.genome.speed.toFixed(2)}x</strong></div>
          <div class="trait-pill"><span>光晕</span><strong>${ent.genome.glowRadius.toFixed(2)}x</strong></div>
          <div class="trait-pill"><span>抗寒</span><strong>${ent.genome.resilience.toFixed(2)}x</strong></div>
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
        : isGenetic
        ? `width:${pct.toFixed(1)}%;background:linear-gradient(90deg, hsl(${Math.round(ent.hue)}, 86%, 68%), #eef6ff)`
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
      } else if (evt.type === "subspecies_evolved") {
        audio.playMutationChime();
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
    const speciesTotal = world.speciesCatalog ? Object.keys(world.speciesCatalog).length : 0;
    setText("stat-species", `${speciesTotal} (G${world.maxGenerationSeen || 1})`);

    if (speciesModal && speciesModal.classList.contains("open")) {
      renderSpeciesModal();
    }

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