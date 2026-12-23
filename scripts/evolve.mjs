// 《汐光浮界 · Aetheris》云端 24x7 自动演化引擎（零外部依赖，Node 20+）
// 由 GitHub Actions 每 5 小时自动触发：读取当前世界状态 → 调用 Gemini API 构思并实现新纪元 →
// 自动同步 world-state.json & js/world-config.js → 运行语法校验与 120 帧生态冒烟测试（失败自动修复重试）。

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import vm from "node:vm";

const ROOT = process.cwd();
const API_KEY = process.env.GEMINI_API_KEY || "";
const PREFERRED_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const FALLBACK_MODELS = ["gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.5-pro", "gemini-3-flash"];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function discoverAvailableModels() {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(API_KEY)}`);
    if (!res.ok) return [];
    const data = await res.json();
    const models = (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => String(m.name || "").replace(/^models\//, ""))
      .filter(
        (id) =>
          /^gemini-\d/i.test(id) &&
          /(flash|pro)/i.test(id) &&
          !/embedding|tts|image|audio|live|vision|robotics|computer-use|deep-research|transcribe|aqa/i.test(id)
      );
    models.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    console.log(`[Aetheris Evolution] API 发现可用对话模型 (${models.length}): ${models.join(", ")}`);
    return models;
  } catch {
    return [];
  }
}

const ALLOWED_MUTABLE_FILES = new Set([
  "index.html",
  "style.css",
  "js/simulation.js",
  "js/renderer.js",
  "js/audio.js",
  "js/main.js",
  "EVOLUTION_BACKLOG.md"
]);

function readUtf8(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

function writeUtf8(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

function formatBeijingTime(date = new Date()) {
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
  const s = fmt.format(date).replace(" ", "T");
  return {
    iso: `${s}+08:00`,
    display: s.slice(0, 16).replace("T", " ")
  };
}

function bumpVersion(ver, kind = "minor") {
  const parts = String(ver || "1.0.0").split(".").map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  if (kind === "patch") {
    parts[2] += 1;
  } else {
    parts[1] += 1;
    parts[2] = 0;
  }
  return parts.join(".");
}

function buildWorldConfigJs(state) {
  const displayEvolutions = (state.evolutions || []).map((e) => ({
    era: e.era,
    version: e.version,
    timestamp: String(e.timestamp || "").slice(0, 16).replace("T", " "),
    title: e.title,
    summary: e.summary
  }));

  const payload = {
    worldName: state.worldName,
    subtitle: "双星潮汐中的活体微缩生态与文明",
    version: state.version,
    eraNumber: state.eraNumber,
    eraName: state.eraName,
    seed: state.seed,
    createdAt: String(state.createdAt || "").slice(0, 16).replace("T", " "),
    lastEvolvedAt: String(state.lastEvolvedAt || "").slice(0, 16).replace("T", " "),
    activeLaws: state.activeLaws,
    evolutions: displayEvolutions
  };

  return (
    `// 《汐光浮界 · Aetheris》世界配置与演化元信息（由云端演化引擎自动同步）\n` +
    `window.AETHERIS_CONFIG = ${JSON.stringify(payload, null, 2)};\n`
  );
}

function validateWorld() {
  // 1. 校验所有 js/*.js 语法
  const jsDir = path.join(ROOT, "js");
  for (const name of fs.readdirSync(jsDir)) {
    if (!name.endsWith(".js")) continue;
    execFileSync(process.execPath, ["--check", path.join(jsDir, name)], {
      stdio: "pipe"
    });
  }

  // 2. 校验 world-state.json 可解析
  const state = JSON.parse(readUtf8("world-state.json"));

  // 3. 在沙箱中执行 120 帧生态模拟冒烟测试
  const sandbox = { window: {}, console, Math, Float32Array, Uint8Array, Array, Object, Set, Map, Date, Number, String, Boolean };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(readUtf8("js/world-config.js"), sandbox);
  vm.runInContext(readUtf8("js/simulation.js"), sandbox);

  if (typeof sandbox.window.AetherisWorld !== "function") {
    throw new Error("window.AetherisWorld 未正确导出");
  }
  const w = new sandbox.window.AetherisWorld(1280, 720, state.seed || 20261221);
  for (let i = 0; i < 120; i++) {
    w.step(0.05);
  }
  if (!Array.isArray(w.flora) || !Array.isArray(w.wisps) || !Array.isArray(w.settlements)) {
    throw new Error("核心生态数组异常");
  }
  return {
    flora: w.flora.length,
    wisps: w.wisps.length,
    shardwings: w.shardwings.length,
    settlements: w.settlements.length,
    kin: w.kin.length
  };
}

async function callGeminiWithModel(modelId, promptText) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(API_KEY)}`;

  const body = {
    contents: [{ role: "user", parts: [{ text: promptText }] }],
    generationConfig: {
      temperature: 0.85,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        required: ["eraTitle", "versionBump", "newLaw", "summary", "chronicleBullets", "files"],
        properties: {
          eraTitle: { type: "STRING" },
          versionBump: { type: "STRING", enum: ["minor", "patch"] },
          newLaw: { type: "STRING" },
          summary: { type: "STRING" },
          chronicleBullets: {
            type: "ARRAY",
            items: { type: "STRING" }
          },
          files: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              required: ["path", "content"],
              properties: {
                path: { type: "STRING" },
                content: { type: "STRING" }
              }
            }
          }
        }
      }
    }
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errText = await res.text();
    const err = new Error(`Gemini API 请求失败 (${res.status}, model=${modelId}): ${errText.slice(0, 600)}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  if (!rawText) {
    throw new Error(`Gemini API 返回为空 (model=${modelId})`);
  }
  return JSON.parse(rawText);
}

async function callGemini(promptText) {
  const discovered = await discoverAvailableModels();
  const tried = new Set();
  const queue = [PREFERRED_MODEL, ...FALLBACK_MODELS, ...discovered];
  let lastErr = null;
  let attempts = 0;

  for (const m of queue) {
    if (!m || tried.has(m)) continue;
    if (attempts >= 12) break;
    tried.add(m);
    attempts++;
    try {
      console.log(`[Aetheris Evolution] 正在调用模型: ${m}`);
      return await callGeminiWithModel(m, promptText);
    } catch (err) {
      lastErr = err;
      const isSkip400 = err.status === 400 && /JSON mode|not enabled|not supported/i.test(err.message || "");
      if (err.status === 404 || err.status === 503 || err.status === 429 || isSkip400) {
        console.warn(`模型 ${m} 暂不可用 (${err.status})，自动切换下一个可用模型...`);
        if (err.status === 503 || err.status === 429) await sleep(3000);
        continue;
      }
      throw err;
    }
  }

  throw lastErr || new Error("当前所有候选 Gemini 模型均暂不可用");
}

function buildEvolutionPrompt(state, prevError = "") {
  const contextFiles = [
    "world-state.json",
    "EVOLUTION_BACKLOG.md",
    "index.html",
    "style.css",
    "js/simulation.js",
    "js/renderer.js",
    "js/audio.js",
    "js/main.js"
  ];

  const bundle = contextFiles
    .map((f) => `===== FILE: ${f} =====\n${readUtf8(f)}`)
    .join("\n\n");

  const nextEra = (state.eraNumber || 0) + 1;

  return `你是《汐光浮界 · Aetheris》的造物主与前端架构师。现在要为这个世界执行【第 ${nextEra} 纪元】的云端自动演化！

要求：
1. 从 EVOLUTION_BACKLOG.md 中挑选一个尚未实现的高价值方向，或发明一个更惊艳的新点子（视觉奇观、新生态物种/机制、微民文明演化、新天象事件、新神之手交互工具、相机漫游或音景进化）。
2. 【可视化优先原则】每次演化必须在画布渲染（js/renderer.js）或交互界面上带来肉眼立即可感知的高水准可视化升级：包括但不限于精细的立体建筑/生物轮廓与动画、光影/波纹/粒子大气层、生态或文明状态连线/图谱/徽标可视化，禁止仅做纯数值改动或纯文字编年史；同时完整保留现有视觉层次与 DOM 元素 ID，切勿退化已有画面细节。
3. 只修改真正需要改动的文件（从以下白名单选择：index.html, style.css, js/simulation.js, js/renderer.js, js/audio.js, js/main.js, EVOLUTION_BACKLOG.md）。**切勿返回 world-state.json、js/world-config.js 或 CHRONICLE.md，它们将由引擎自动更新。**
4. 返回的每个文件内容必须是**完整、可直接运行的新文件内容**（禁止省略号或占位符），保持纯原生前端零外部依赖，确保直接打开 index.html 零报错且 60 FPS 流畅运行。
5. 确保 window.AetherisWorld(width, height, seed) 构造函数与 step(dt) 保持兼容，不依赖浏览器 DOM 即可在 Node 中执行模拟冒烟测试（DOM 操作仅放在 renderer.js / main.js / audio.js 中）。
6. 若修改了 EVOLUTION_BACKLOG.md，请把已完成条目勾选为 [x]，并可顺手补充 1~2 条高可视化价值的新脑洞。
7. 所有面向用户的文字、名称、提示与编年史一律使用优美的简体中文。
${prevError ? `\n⚠️ 上一次尝试校验失败，请务必彻底修复以下错误：\n${prevError}\n` : ""}
以下是当前世界全部源码与状态：

${bundle}`;
}

async function main() {
  if (process.argv.includes("--validate-only")) {
    const stats = validateWorld();
    console.log("校验通过:", JSON.stringify(stats));
    return;
  }

  if (!API_KEY) {
    console.error("错误：未检测到 GEMINI_API_KEY 环境变量。请在 GitHub 仓库 Settings → Secrets and variables → Actions 中添加 GEMINI_API_KEY。");
    process.exit(1);
  }

  const originalState = JSON.parse(readUtf8("world-state.json"));
  const backups = new Map();
  for (const rel of [...ALLOWED_MUTABLE_FILES, "world-state.json", "js/world-config.js", "CHRONICLE.md"]) {
    if (fs.existsSync(path.join(ROOT, rel))) {
      backups.set(rel, readUtf8(rel));
    }
  }

  const restoreAll = () => {
    for (const [rel, content] of backups.entries()) {
      writeUtf8(rel, content);
    }
  };

  let lastError = "";
  for (let attempt = 1; attempt <= 2; attempt++) {
    console.log(`[Aetheris Evolution] 第 ${attempt} 次演化尝试（首选模型: ${PREFERRED_MODEL}）...`);
    try {
      const result = await callGemini(buildEvolutionPrompt(originalState, lastError));
      if (!Array.isArray(result.files) || result.files.length === 0) {
        throw new Error("模型未返回任何需要更新的文件");
      }

      // 应用文件改动（严格白名单校验）
      for (const fileObj of result.files) {
        const cleanPath = String(fileObj.path || "").replace(/\\/g, "/").replace(/^\.\//, "");
        if (!ALLOWED_MUTABLE_FILES.has(cleanPath)) {
          console.warn(`跳过非白名单文件: ${cleanPath}`);
          continue;
        }
        if (typeof fileObj.content !== "string" || fileObj.content.trim().length < 20) {
          throw new Error(`文件内容异常过短: ${cleanPath}`);
        }
        writeUtf8(cleanPath, fileObj.content);
      }

      // 同步元数据与编年史
      const now = formatBeijingTime();
      const nextEra = (originalState.eraNumber || 0) + 1;
      const nextVer = bumpVersion(originalState.version, result.versionBump);
      const nextState = {
        ...originalState,
        version: nextVer,
        eraNumber: nextEra,
        eraName: result.eraTitle,
        lastEvolvedAt: now.iso,
        activeLaws: [...(originalState.activeLaws || []), result.newLaw],
        evolutions: [
          ...(originalState.evolutions || []),
          {
            era: nextEra,
            version: nextVer,
            timestamp: now.iso,
            title: result.eraTitle,
            summary: result.summary
          }
        ]
      };

      writeUtf8("world-state.json", `${JSON.stringify(nextState, null, 2)}\n`);
      writeUtf8("js/world-config.js", buildWorldConfigJs(nextState));

      const bullets = (result.chronicleBullets || [result.summary])
        .map((line) => `- ${String(line).replace(/^[-*•]\s*/, "")}`)
        .join("\n");
      const chronicleAppend = `\n### 第 ${nextEra} 纪元 · ${result.eraTitle} (\`v${nextVer}\` · ${now.display})\n${bullets}\n`;
      writeUtf8("CHRONICLE.md", readUtf8("CHRONICLE.md").trimEnd() + "\n" + chronicleAppend);

      // 执行语法校验 + 120 帧生态冒烟测试
      const stats = validateWorld();
      console.log(`✅ 演化成功！第 ${nextEra} 纪元 · ${result.eraTitle} (v${nextVer})`);
      console.log("模拟校验结果:", JSON.stringify(stats));

      // 输出给 GitHub Actions 步骤环境变量
      if (process.env.GITHUB_OUTPUT) {
        fs.appendFileSync(
          process.env.GITHUB_OUTPUT,
          `era=${nextEra}\nversion=${nextVer}\ntitle=${result.eraTitle.replace(/\r?\n/g, " ")}\n`
        );
      }
      return;
    } catch (err) {
      lastError = err?.stack || err?.message || String(err);
      console.error(`❌ 第 ${attempt} 次尝试失败:`, lastError);
      restoreAll();
    }
  }

  console.error("演化失败并已自动回滚至上一稳定版本，线上世界不受影响。");
  process.exit(1);
}

main();
