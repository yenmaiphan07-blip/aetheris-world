// 《汐光浮界 · Aetheris》交互主控与 HUD 渲染逻辑（第 2 纪元 · 星碑觉醒 · 遗迹回响）

(function () {
  const cfg = window.AETHERIS_CONFIG || {
    worldName: "汐光浮界 · Aetheris",
    version: "1.2.0",
    eraNumber: 2,
    eraName: "星碑觉醒 · 遗迹回响",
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
  let lastInspectorKey = "";
  let toastTimeout = null;

  function showEventToast(title, subtitle) {
    const toast = byId("event-toast");
    if (!toast) return;
    toast.innerHTML = "";
    const titleEl = document.createElement("div");
    titleEl.className = "event-toast-title";
    titleEl.textContent = title || "";
    const subEl = document.createElement("div");
    subEl.className = "event-toast-sub";
    subEl.textContent = subtitle || "";
    toast.appendChild(titleEl);
    if (subtitle) toast.appendChild(subEl);
    toast.classList.add("visible");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove("visible");
    }, 5200);
  }

  // 填充顶部世界元信息
  setText("world-title", cfg.worldName || "汐光浮界 · Aetheris");
  setText("era-badge", `v${cfg.version} · 第 ${cfg.eraNumber} 纪元`);
  setText("era-name-text", cfg.eraName || "星碑觉醒 · 遗迹回响");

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

  // 双击居中聚焦生灵、城邦或远古星碑
  canvas.addEventListener("dblclick", (e) => {
    const pos = screenToWorld(e.clientX, e.clientY);
    const hitRadius = Math.max(28, 44 / renderer.camera.zoom);
    const hit = world.findEntityAt(pos.x, pos.y, hitRadius);
    if (hit) {
      world.selectedEntity = hit;
      renderer.camera.x = window.innerWidth / 2 - hit.x;
      renderer.camera.y = window.innerHeight / 2 - hit.y;
      renderer.camera.zoom = Math.max(renderer.camera.zoom, 1.45);
      lastInspectorKey = "";
      updateInspectorUI();
      audio.playSeedPluck();
    }
  });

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
      lastInspectorKey = "";
      const toast = byId("event-toast");
      if (toast) toast.classList.remove("visible");
      world.addChronicle(`时空重铸：新世界种子 #${newSeed} 正在浮空成形。`, true);
      audio.playPulseChord();
      updateHUD();
    });
  }

  // 检视面板交互事件委托（点击按钮觉醒沉眠星碑）
  const inspectorBox = byId("inspector-content");
  if (inspectorBox) {
    inspectorBox.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === "awaken-obelisk" && world.selectedEntity && world.selectedEntity.type === "obelisk") {
        world.awakenObelisk(world.selectedEntity, "造物主注视");
        lastInspectorKey = "";
        processWorldEvents();
        updateHUD();
      }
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

  // 更新生灵与远古星碑检视面板（结构未变时仅刷新数值，避免打断按钮点击）
  function updateInspectorUI() {
    const box = byId("inspector-content");
    if (!box) return;
    const ent = world.selectedEntity;
    if (!ent) {
      if (lastInspectorKey !== "empty") {
        lastInspectorKey = "empty";
        box.innerHTML = `<div style="color:var(--text-muted)">点击世界中的远古星碑、沧溟鲸灵、汐灵、晶翼掠影、筑光微民或聚落，倾听它们的生命脉动。滚轮缩放、拖拽可平移，双击可居中聚焦。</div>`;
      }
      return;
    }

    const typeLabels = {
      whale: "深海巨兽",
      wisp: "浮游汐灵",
      shardwing: "晶翼掠影",
      kin: "筑光微民",
      obelisk: ent.awake ? "已觉醒星碑" : "沉眠星碑",
      settlement: `第 ${ent.tier} 阶聚落`
    };

    const pct =
      ent.type === "settlement"
        ? Math.min(100, (ent.lightStored / (ent.tier === 1 ? 85 : 210)) * 100)
        : ent.type === "obelisk"
        ? Math.max(0, Math.min(100, ent.resonance || 0))
        : Math.max(0, Math.min(100, ((ent.energy || 0) / (ent.maxEnergy || 100)) * 100));

    const barLabel =
      ent.type === "settlement"
        ? `光晶储备：${Math.floor(ent.lightStored)}`
        : ent.type === "obelisk"
        ? `星潮共鸣：${Math.floor(ent.resonance || 0)} / 100`
        : `生命灵能：${Math.floor(ent.energy || 0)} / ${ent.maxEnergy || 100}`;

    const biome = world.sampleBiome(ent.x, ent.y);
    const statusLine =
      ent.type === "settlement"
        ? `地貌：${biome} · 存续 ${Math.floor(ent.age || 0)} 秒`
        : ent.type === "obelisk"
        ? `祝福：${ent.blessing} · 地貌：${biome}`
        : `行为：${ent.state || "深海巡游"} · 地貌：${biome}`;

    const structuralKey = `${ent.id}:${ent.type}:${ent.type === "obelisk" ? ent.awake : ent.tier || 0}`;
    if (lastInspectorKey !== structuralKey) {
      lastInspectorKey = structuralKey;
      box.innerHTML = "";

      const header = document.createElement("div");
      header.className = "inspector-header";
      const nameEl = document.createElement("span");
      nameEl.className = "inspector-name";
      nameEl.textContent = ent.name;
      const tagEl = document.createElement("span");
      tagEl.className = "inspector-tag";
      tagEl.textContent = typeLabels[ent.type] || ent.type;
      header.appendChild(nameEl);
      header.appendChild(tagEl);

      const statusEl = document.createElement("div");
      statusEl.dataset.role = "status";
      statusEl.style.cssText = "color:var(--text-secondary);font-size:11.5px";
      statusEl.textContent = statusLine;

      const metaRow = document.createElement("div");
      metaRow.style.cssText = "display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-top:6px";
      const labelEl = document.createElement("span");
      labelEl.dataset.role = "bar-label";
      labelEl.textContent = barLabel;
      const pctEl = document.createElement("span");
      pctEl.dataset.role = "pct";
      pctEl.textContent = `${Math.floor(pct)}%`;
      metaRow.appendChild(labelEl);
      metaRow.appendChild(pctEl);

      const track = document.createElement("div");
      track.className = "energy-bar-track";
      const fill = document.createElement("div");
      fill.className = "energy-bar-fill";
      fill.dataset.role = "bar-fill";
      fill.style.width = `${pct.toFixed(1)}%`;
      if (ent.type === "obelisk") {
        fill.style.background = `linear-gradient(90deg, hsla(${ent.hue}, 86%, 62%, 1), hsla(${(ent.hue + 38) % 360}, 92%, 74%, 1))`;
      }
      track.appendChild(fill);

      const whisperEl = document.createElement("div");
      whisperEl.className = "whisper";
      whisperEl.dataset.role = "whisper";
      whisperEl.textContent = `“${ent.whisper || "……"}”`;

      box.appendChild(header);
      box.appendChild(statusEl);
      box.appendChild(metaRow);
      box.appendChild(track);
      box.appendChild(whisperEl);

      if (ent.type === "obelisk") {
        if (ent.awake) {
          const verseBox = document.createElement("div");
          verseBox.className = "verse-box";
          const vLabel = document.createElement("span");
          vLabel.className = "verse-label";
          vLabel.textContent = `远古铭文 · 觉醒于${ent.awakenedBy || "星潮共鸣"}`;
          const vText = document.createElement("div");
          vText.textContent = `“${ent.verse}”`;
          verseBox.appendChild(vLabel);
          verseBox.appendChild(vText);
          box.appendChild(verseBox);
        } else {
          const descEl = document.createElement("div");
          descEl.style.cssText = "font-size:11px;color:var(--text-muted);margin-top:6px";
          descEl.textContent = `觉醒祝福：${ent.blessingDesc}`;
          const btn = document.createElement("button");
          btn.className = "btn inspector-action-btn";
          btn.dataset.action = "awaken-obelisk";
          btn.textContent = "✨ 注入星潮觉醒";
          box.appendChild(descEl);
          box.appendChild(btn);
        }
      }
    } else {
      const statusEl = box.querySelector('[data-role="status"]');
      const labelEl = box.querySelector('[data-role="bar-label"]');
      const pctEl = box.querySelector('[data-role="pct"]');
      const fill = box.querySelector('[data-role="bar-fill"]');
      const whisperEl = box.querySelector('[data-role="whisper"]');
      if (statusEl) statusEl.textContent = statusLine;
      if (labelEl) labelEl.textContent = barLabel;
      if (pctEl) pctEl.textContent = `${Math.floor(pct)}%`;
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      if (whisperEl) whisperEl.textContent = `“${ent.whisper || "……"}”`;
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
      { key: "kin", color: "#ffbe6b", max: 64 }
    ];

    for (const s of series) {
      sparkCtx.strokeStyle = s.color;
      sparkCtx.lineWidth = 1.6;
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

  // 消费模拟引擎发出的音景与奇观提示事件
  function processWorldEvents() {
    if (!world.pendingEvents || world.pendingEvents.length === 0) return;
    while (world.pendingEvents.length > 0) {
      const ev = world.pendingEvents.shift();
      if (ev.kind === "obelisk-charge") {
        audio.playResonanceHum();
      } else if (ev.kind === "obelisk-awaken") {
        audio.playObeliskAwaken(ev.hue);
        showEventToast(ev.title, ev.subtitle);
      } else if (ev.kind === "constellation") {
        audio.playConstellationChord();
        showEventToast(ev.title, ev.subtitle);
      }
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
    setText("stat-obelisk", `${world.getAwakenedObeliskCount()}/${world.obelisks.length}`);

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
    processWorldEvents();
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