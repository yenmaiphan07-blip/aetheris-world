// 《汐光浮界 · Aetheris》交互主控

(function () {
  const cfg = window.AETHERIS_CONFIG || { seed: 20261221, worldName: "汐光浮界", version: "1.1.0", eraNumber: 1, eraName: "灵涌四季", activeLaws: [], evolutions: [] };
  const canvas = document.getElementById("world-canvas");
  const world = new window.AetherisWorld(window.innerWidth, window.innerHeight, cfg.seed);
  const renderer = new window.AetherisRenderer(canvas, world);
  const audio = new window.AetherAudio();

  let activeTool = "inspect";
  let isDragging = false, lastMouse = { x: 0, y: 0 };

  function screenToWorld(x, y) {
    const w = window.innerWidth, h = window.innerHeight;
    return {
      x: (x - w/2) / renderer.camera.zoom + w/2 - renderer.camera.x,
      y: (y - h/2) / renderer.camera.zoom + h/2 - renderer.camera.y
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button === 0 && activeTool !== "inspect") return;
    isDragging = true; lastMouse = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener("pointermove", (e) => {
    if (isDragging) {
      renderer.camera.x += (e.clientX - lastMouse.x) / renderer.camera.zoom;
      renderer.camera.y += (e.clientY - lastMouse.y) / renderer.camera.zoom;
      lastMouse = { x: e.clientX, y: e.clientY };
    }
  });

  window.addEventListener("pointerup", () => isDragging = false);

  canvas.addEventListener("wheel", (e) => {
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    renderer.camera.zoom = Math.max(0.5, Math.min(5, renderer.camera.zoom * delta));
    e.preventDefault();
  }, { passive: false });

  canvas.addEventListener("click", (e) => {
    if (e.button !== 0) return;
    const pos = screenToWorld(e.clientX, e.clientY);
    if (activeTool === "inspect") {
      world.selectedEntity = world.findEntityAt(pos.x, pos.y);
    } else if (activeTool === "seed") {
      world.spawnFlora(pos.x, pos.y); audio.playSeedPluck();
    } else if (activeTool === "pulse") {
      world.triggerTidePulse(pos.x, pos.y); audio.playPulseChord();
    } else if (activeTool === "rain") {
      world.summonRain(pos.x, pos.y);
    }
  });

  document.querySelectorAll(".tool-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      activeTool = btn.dataset.tool;
      document.querySelectorAll(".tool-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  document.getElementById("btn-audio").addEventListener("click", (e) => {
    const on = audio.toggle();
    e.target.textContent = on ? "🔊 灵籁已启" : "静音";
  });

  function updateHUD() {
    document.getElementById("stat-day").textContent = `第${world.dayCount}昼夜 · ${world.getSeasonName()}`;
    document.getElementById("stat-flora").textContent = world.flora.length;
    document.getElementById("stat-wisp").textContent = world.wisps.length;
    document.getElementById("stat-kin").textContent = world.kin.length;
  }

  function loop(now) {
    world.step(0.016);
    renderer.render();
    audio.updateAtmosphere(world.getDaylight(), 0);
    if (Math.floor(now/500) % 2 === 0) updateHUD();
    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", () => {
    world.resize(window.innerWidth, window.innerHeight);
    renderer.resize(window.innerWidth, window.innerHeight);
  });

  requestAnimationFrame(loop);
})();