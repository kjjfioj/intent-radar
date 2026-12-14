import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables
} from "@modelcontextprotocol/ext-apps";
import { DEFAULT_RADAR_DATA, normalizeRadarPayload } from "./default-data.mjs";

const SVG_NS = "http://www.w3.org/2000/svg";
const IS_PREVIEW = Boolean(window.__INTENT_RADAR_PREVIEW__);

const TRI_PTS = {
  A: { x: 160, y: 30 },
  B: { x: 70, y: 152 },
  C: { x: 250, y: 152 }
};

const PIN_META = {
  green: { id: "green", short: "绿图钉", color: "#15803d", soft: "rgba(21,128,61,0.14)" },
  orange: { id: "orange", short: "橙图钉", color: "#c2410c", soft: "rgba(194,65,12,0.14)" }
};

const LINK_MODE_LABEL = {
  mcp: "MCP直连",
  api: "API直连",
  semi: "半自动",
  manual: "手动导出",
  unknown: "人工中转"
};

const LAYER_THEMES = ["theme-core", "theme-prune", "theme-capture", "theme-extra"];

let app = null;
let hostCaps = null;
let draggingPinId = null;
let dragTagSession = null;
let suppressClickUntil = 0;
let stringAnimRaf = null;

const state = {
  payload: normalizeRadarPayload(DEFAULT_RADAR_DATA),
  mode: "combo", // "combo" | "single"
  camZoom: 0.22, // < 0.58 = 《钢四》透视上下叠层；>= 0.58 = 聚焦层放平展开
  focusedLayerId: "layer_core",
  spotlightNoteId: null, // 放大精读的单张项目卡片 ID
  editingTargetId: null,
  addingLayerId: null,
  nextTargetSeq: 100,
  activePinId: "green",
  orangeEnabled: false,
  loading: false,
  statusMsg: "",
  pins: {
    green: { noteIds: [], weights: { A: 0.34, B: 0.33, C: 0.33 }, driveMode: "manual" },
    orange: { noteIds: [], weights: { A: 0.34, B: 0.33, C: 0.33 }, driveMode: "manual" }
  }
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function getCandMap() {
  return new Map(state.payload.candidates.map((c) => [c.id, c]));
}

function getActiveLayers() {
  return state.mode === "single"
    ? state.payload.layers.slice(0, 1)
    : state.payload.layers;
}

function getTargetsForLayer(layerId) {
  if (state.mode === "single") return state.payload.targets;
  const layerIds = new Set(getActiveLayers().map((l) => l.id));
  const fallbackLid = state.payload.layers[0]?.id;
  return state.payload.targets.filter((t) => {
    const lid = layerIds.has(t.layerId) ? t.layerId : fallbackLid;
    return lid === layerId;
  });
}

function getSupply(cand, targetText) {
  if (!cand || !cand.supply) return 0;
  if (Object.prototype.hasOwnProperty.call(cand.supply, targetText)) {
    return Number(cand.supply[targetText] || 0);
  }
  const t = String(targetText || "").toLowerCase();
  if ((t.includes("零折腾") || t.includes("开箱") || t.includes("省心")) && (cand.supply["零折腾开箱即用"] || 0) >= 2) return 2;
  if ((t.includes("无广告") || t.includes("去营销") || t.includes("纯净")) && (cand.supply["无广告去营销噪音"] || 0) >= 2) return 2;
  if ((t.includes("破茧") || t.includes("跨平台") || t.includes("多源")) && (cand.supply["跨平台破信息茧房"] || 0) >= 2) return 2;
  if ((t.includes("冷门") || t.includes("原帖") || t.includes("深搜")) && (cand.supply["全网冷门原帖深搜"] || 0) >= 2) return 2;
  if ((t.includes("脉络") || t.includes("深挖") || t.includes("前因")) && (cand.supply["抽丝剥茧看脉络"] || 0) >= 2) return 2;
  if ((t.includes("沉淀") || t.includes("复盘") || t.includes("掌控")) && (cand.supply["长期沉淀复盘掌控"] || 0) >= 2) return 2;
  if ((t.includes("告警") || t.includes("推送") || t.includes("监控")) && (cand.supply["关键词实时告警推送"] || 0) >= 2) return 2;
  if ((t.includes("免费") || t.includes("开源") || t.includes("本地")) && (cand.supply["纯免费开源本地可控"] || 0) >= 2) return 2;
  if (cand.intro && cand.intro.toLowerCase().includes(t) && t.length >= 2) return 1;
  return 0;
}

function getCandidatesForLayer(layerId) {
  const direct = state.payload.candidates.filter((c) => c.layerId === layerId);
  if (direct.length >= 3) return direct;

  const primaryId = state.payload.layers[0]?.id;
  const lTargets = getTargetsForLayer(layerId);
  const pool = state.payload.candidates.filter((c) => c.layerId !== primaryId);
  const ranked = [...(pool.length ? pool : state.payload.candidates)].sort((a, b) => {
    const sa = lTargets.reduce((sum, tg) => sum + getSupply(a, tg.text), 0);
    const sb = lTargets.reduce((sum, tg) => sum + getSupply(b, tg.text), 0);
    return sb - sa;
  });
  return ranked.slice(0, 6);
}

function getLinkInfo(idA, idB) {
  const hit = state.payload.links.find(
    (l) => (l.from === idA && l.to === idB) || (l.from === idB && l.to === idA)
  );
  if (hit) return hit;
  return { mode: "unknown", text: "需轻度人工中转" };
}

function getScopedNoteIds(pid) {
  const layers = getActiveLayers();
  const ps = state.pins[pid];
  return layers.map((_, idx) => ps.noteIds[idx]).filter(Boolean);
}

function classifyCornerFromText(text) {
  const t = text.toLowerCase();
  if (t.includes("破茧") || t.includes("跨平台") || t.includes("冷门") || t.includes("原帖") || t.includes("告警") || t.includes("推送") || t.includes("搜")) return "B";
  if (t.includes("脉络") || t.includes("沉淀") || t.includes("复盘") || t.includes("开源") || t.includes("本地") || t.includes("掌控")) return "C";
  return "A";
}

function computeComboWeights(noteIds) {
  const map = getCandMap();
  const notes = noteIds.map((id) => map.get(id)).filter(Boolean);
  if (notes.length === 0) return { A: 0.34, B: 0.33, C: 0.33 };

  const scores = { A: 0.15, B: 0.15, C: 0.15 };
  const counts = { A: 0, B: 0, C: 0 };

  state.payload.targets.forEach((tg) => {
    const maxSup = Math.max(0, ...notes.map((n) => getSupply(n, tg.text)));
    scores[tg.corner] += maxSup;
    counts[tg.corner] += 3;
  });

  const avgEase = notes.reduce((s, n) => s + (n.ease ?? 0), 0) / notes.length;
  scores.A += Math.max(0, avgEase) * 1.3;
  if (avgEase < 0) scores.B += Math.abs(avgEase) * 0.85;

  const nA = counts.A > 0 ? scores.A / (counts.A + 1.2) : scores.A * 0.3;
  const nB = counts.B > 0 ? scores.B / (counts.B + 1.0) : scores.B * 0.3;
  const nC = counts.C > 0 ? scores.C / (counts.C + 1.0) : scores.C * 0.3;
  const sum = Math.max(0.001, nA + nB + nC);
  return { A: nA / sum, B: nB / sum, C: nC / sum };
}

function recommendForWeights(weights) {
  const layers = getActiveLayers();
  const map = getCandMap();
  const perLayer = layers
    .map((l) => getCandidatesForLayer(l.id).map((c) => c.id))
    .filter((arr) => arr.length > 0);
  if (perLayer.length === 0) return [];

  const trimmed = perLayer.map((arr, idx) => (perLayer.length >= 3 && idx >= 1 ? arr.slice(0, 5) : arr));
  let combos = [[]];
  trimmed.forEach((list) => {
    const next = [];
    combos.forEach((prefix) => {
      list.forEach((id) => next.push([...prefix, id]));
    });
    combos = next;
  });

  let best = combos[0];
  let bestScore = -Infinity;

  combos.forEach((combo) => {
    const cw = computeComboWeights(combo);
    const dist = Math.hypot(cw.A - weights.A, cw.B - weights.B, cw.C - weights.C);

    let cov = 0;
    state.payload.targets.forEach((tg) => {
      const maxSup = Math.max(0, ...combo.map((id) => getSupply(map.get(id), tg.text)));
      cov += (maxSup / 3) * (weights[tg.corner] || 0.33);
    });

    let linkBonus = 0;
    for (let i = 0; i < combo.length - 1; i++) {
      const lk = getLinkInfo(combo[i], combo[i + 1]);
      if (lk.mode === "mcp" || lk.mode === "api") linkBonus += 0.12;
      else if (lk.mode === "semi") linkBonus += 0.05;
      else if (lk.mode === "manual") linkBonus -= 0.04;
      else linkBonus -= 0.18;
    }

    const score = cov * 1.15 - dist * 1.65 + linkBonus;
    if (score > bestScore) {
      bestScore = score;
      best = combo;
    }
  });

  return best;
}

function weightsToXY(w) {
  return {
    x: w.A * TRI_PTS.A.x + w.B * TRI_PTS.B.x + w.C * TRI_PTS.C.x,
    y: w.A * TRI_PTS.A.y + w.B * TRI_PTS.B.y + w.C * TRI_PTS.C.y
  };
}

function xyToWeights(px, py) {
  const { A, B, C } = TRI_PTS;
  const det = (B.y - C.y) * (A.x - C.x) + (C.x - B.x) * (A.y - C.y);
  let wA = ((B.y - C.y) * (px - C.x) + (C.x - B.x) * (py - C.y)) / det;
  let wB = ((C.y - A.y) * (px - C.x) + (A.x - C.x) * (py - C.y)) / det;
  let wC = 1 - wA - wB;
  wA = Math.max(0.04, wA);
  wB = Math.max(0.04, wB);
  wC = Math.max(0.04, wC);
  const s = wA + wB + wC;
  return { A: wA / s, B: wB / s, C: wC / s };
}

function computePinCoverage(pid) {
  const map = getCandMap();
  const ids = getScopedNoteIds(pid);
  const notes = ids.map((id) => map.get(id)).filter(Boolean);
  let points = 0;
  const total = state.payload.targets.length;

  const rows = state.payload.targets.map((tg) => {
    let bestSup = 0;
    let providers = [];
    notes.forEach((n) => {
      const s = getSupply(n, tg.text);
      if (s > bestSup) {
        bestSup = s;
        providers = [n.name];
      } else if (s > 0 && s === bestSup) {
        providers.push(n.name);
      }
    });
    if (bestSup >= 2) points += 1;
    else if (bestSup === 1) points += 0.5;
    return { target: tg, bestSup, providers };
  });

  const pct = total > 0 ? Math.round((points / total) * 100) : 100;
  return { notes, points, total, pct, rows };
}

function computeCrossPositions(notes, stageW, stageH, cardW, cardH) {
  const padX = cardW / 2 + 6;
  const padY = cardH / 2 + 5;
  const cx = stageW / 2;
  const cy = stageH / 2;
  const halfX = Math.max(36, stageW / 2 - padX);
  const halfY = Math.max(24, stageH / 2 - padY);

  const items = notes.map((n) => ({
    note: n,
    x: cx + (n.posX ?? 0) * halfX,
    y: cy - (n.posY ?? 0) * halfY,
    locked: Boolean(n.isAnchor)
  }));

  const minGapX = cardW + 6;
  const minGapY = cardH + 5;

  for (let iter = 0; iter < 80; iter++) {
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) < minGapX && Math.abs(dy) < minGapY) {
          const ovX = minGapX - Math.abs(dx);
          const ovY = minGapY - Math.abs(dy);
          const dirX = dx === 0 ? (i % 2 === 0 ? 1 : -1) : (dx > 0 ? 1 : -1);
          const dirY = dy === 0 ? (j % 2 === 0 ? 1 : -1) : (dy > 0 ? 1 : -1);
          const pushY = ovY / 2;
          const nextAy = a.locked ? a.y : a.y - dirY * (b.locked ? ovY : pushY);
          const nextBy = b.locked ? b.y : b.y + dirY * (a.locked ? ovY : pushY);
          const clipY = (!a.locked && (nextAy < padY || nextAy > stageH - padY)) ||
                        (!b.locked && (nextBy < padY || nextBy > stageH - padY));
          if (ovX < ovY || clipY) {
            const pushX = ovX / 2;
            const nextAx = a.locked ? a.x : a.x - dirX * (b.locked ? ovX : pushX);
            const nextBx = b.locked ? b.x : b.x + dirX * (a.locked ? ovX : pushX);
            const clipX = (!a.locked && (nextAx < padX || nextAx > stageW - padX)) ||
                          (!b.locked && (nextBx < padX || nextBx > stageW - padX));
            if (clipX && !clipY) {
              a.y = nextAy;
              b.y = nextBy;
            } else {
              a.x = nextAx;
              b.x = nextBx;
            }
          } else {
            a.y = nextAy;
            b.y = nextBy;
          }
        }
      }
    }
    items.forEach((it) => {
      if (!it.locked) {
        it.x = clamp(it.x, padX, stageW - padX);
        it.y = clamp(it.y, padY, stageH - padY);
      }
    });
  }

  const map = {};
  items.forEach((it) => {
    map[it.note.id] = { x: it.x, y: it.y };
  });
  return map;
}

function pruneEmptySecondaryLayers() {
  const primaryId = state.payload.layers[0]?.id;
  state.payload.layers = state.payload.layers.filter((l) => {
    if (l.id === primaryId) return true;
    return state.payload.targets.some((t) => t.layerId === l.id);
  });
  const activeIdSet = new Set(state.payload.layers.map((l) => l.id));
  if (!activeIdSet.has(state.focusedLayerId)) {
    state.focusedLayerId = primaryId || state.payload.layers[0]?.id;
  }
}

function reconcilePins() {
  pruneEmptySecondaryLayers();
  const layers = getActiveLayers();
  ["green", "orange"].forEach((pid) => {
    const p = state.pins[pid];
    if (p.driveMode === "pin") {
      p.noteIds = recommendForWeights(p.weights);
      return;
    }
    const next = layers.map((l, idx) => {
      const cands = getCandidatesForLayer(l.id);
      const curId = p.noteIds[idx];
      if (curId && cands.some((c) => c.id === curId)) return curId;
      const lTargets = getTargetsForLayer(l.id);
      const best = [...cands].sort((a, b) => {
        const sa = lTargets.reduce((s, tg) => s + getSupply(a, tg.text), 0);
        const sb = lTargets.reduce((s, tg) => s + getSupply(b, tg.text), 0);
        return sb - sa;
      })[0];
      return best?.id || cands[0]?.id;
    }).filter(Boolean);
    p.noteIds = next;
    p.weights = computeComboWeights(next);
  });
}

function animateStringsDuringTransition(durationMs = 380) {
  if (stringAnimRaf) cancelAnimationFrame(stringAnimRaf);
  const start = performance.now();
  const tick = (now) => {
    drawPinStrings();
    if (now - start < durationMs) {
      stringAnimRaf = requestAnimationFrame(tick);
    } else {
      stringAnimRaf = null;
    }
  };
  stringAnimRaf = requestAnimationFrame(tick);
}

function setCameraZoom(nextZ, targetFocusLayerId) {
  state.camZoom = clamp(nextZ, 0, 1);
  if (targetFocusLayerId) state.focusedLayerId = targetFocusLayerId;
  const slider = document.getElementById("camZoomSlider");
  if (slider) slider.value = String(Math.round(state.camZoom * 100));
  renderCameraControls();
  renderBoards();
  animateStringsDuringTransition(380);
}

function applyPayload(rawPayload) {
  const payload = normalizeRadarPayload(rawPayload);
  state.payload = payload;
  state.mode = payload.mode || "combo";
  state.camZoom = state.mode === "single" ? 1.0 : 0.22;
  state.focusedLayerId = payload.layers[0]?.id || "layer_core";
  state.spotlightNoteId = null;
  state.editingTargetId = null;
  state.addingLayerId = null;
  state.activePinId = "green";
  state.orangeEnabled = false;
  state.loading = false;
  state.statusMsg = "";

  const gIds = [...payload.defaultGreenIds];
  const oIds = [...payload.defaultOrangeIds];
  state.pins.green = {
    noteIds: gIds,
    weights: computeComboWeights(gIds),
    driveMode: "manual"
  };
  state.pins.orange = {
    noteIds: oIds,
    weights: computeComboWeights(oIds),
    driveMode: "manual"
  };
  const stage = document.getElementById("boardsStage");
  if (stage) stage.innerHTML = "";
  renderAll();
}

function selectNoteInLayer(layerIdx, noteId) {
  const layers = getActiveLayers();
  const ps = state.pins[state.activePinId];
  const next = layers.map((l, idx) => {
    if (idx === layerIdx) return noteId;
    const cands = getCandidatesForLayer(l.id);
    const cur = ps.noteIds[idx];
    return cands.some((c) => c.id === cur) ? cur : cands[0]?.id;
  }).filter(Boolean);

  ps.noteIds = next;
  ps.driveMode = "manual";
  ps.weights = computeComboWeights(next);
  renderAll();
}

function moveTargetToLayer(targetId, destLayerId) {
  const tg = state.payload.targets.find((t) => t.id === targetId);
  if (!tg || tg.layerId === destLayerId) return;
  tg.layerId = destLayerId;
  if (state.mode === "single") {
    state.mode = "combo";
    state.camZoom = 0.22;
  }
  state.focusedLayerId = destLayerId;
  reconcilePins();
  state.statusMsg = `已将「${tg.text}」移入 ${state.payload.layers.find((l) => l.id === destLayerId)?.label || destLayerId}`;
  renderAll();
  animateStringsDuringTransition(380);
}

function splitTargetToNewLayer(targetId) {
  const tg = state.payload.targets.find((t) => t.id === targetId);
  if (!tg) return;
  if (state.payload.layers.length >= 4) {
    state.statusMsg = "已达 4 层上限，可直接在各层边框间互拖";
    renderAll();
    return;
  }

  const existingIds = new Set(state.payload.layers.map((l) => l.id));
  const templates = state.payload.extraLayerTemplates || [];
  const tpl = templates.find((t) => !existingIds.has(t.id));
  const nextIdx = state.payload.layers.length + 1;
  const newLayer = tpl
    ? { id: tpl.id, label: tpl.label, quads: { ...tpl.quads } }
    : {
        id: `layer_extra_${nextIdx}`,
        label: `第${nextIdx}层 · ${tg.text.slice(0, 8)}补位`,
        quads: {
          tl: "↖ 偏折腾 · 强能力",
          tr: "↗ 零折腾 · 开箱即用",
          bl: "↙ 自托管 · 高掌控",
          br: "↘ 极简轻量"
        }
      };

  state.payload.layers.push(newLayer);
  tg.layerId = newLayer.id;
  state.mode = "combo";
  if (state.camZoom >= 0.58) state.camZoom = 0.22;
  state.focusedLayerId = newLayer.id;
  reconcilePins();
  state.statusMsg = `已为「${tg.text}」新拆出第 ${nextIdx} 层十字图`;
  renderAll();
  animateStringsDuringTransition(380);
}

function buildSelectionSummaryText() {
  const pid = state.activePinId;
  const pm = PIN_META[pid];
  const { notes, points, total, pct, rows } = computePinCoverage(pid);
  const w = state.pins[pid].weights;
  const corners = state.payload.corners;
  const wStr = corners
    .map((c) => `${c.symbol}${c.short} ${Math.round((w[c.id] || 0) * 100)}%`)
    .join(" / ");
  const comboStr = notes.map((n) => n.name).join(" + ");

  const links = [];
  for (let i = 0; i < notes.length - 1; i++) {
    const lk = getLinkInfo(notes[i].id, notes[i + 1].id);
    links.push(`${notes[i].name} -> ${notes[i + 1].name}（${LINK_MODE_LABEL[lk.mode] || "衔接"}：${lk.text}）`);
  }
  const missed = rows.filter((r) => r.bestSup === 0).map((r) => r.target.text);
  const pStr = Number.isInteger(points) ? String(points) : points.toFixed(1);

  return [
    `我已在「意图校准雷达」选定【${pm.short}】方案（共 ${state.payload.layers.length} 层）：${comboStr}`,
    `- 靶心覆盖：${pStr}/${total}（${pct}%）${missed.length ? `；暂未覆盖：${missed.join("、")}` : ""}`,
    `- 三角偏好重心：${wStr}`,
    links.length ? `- 衔接方式：${links.join("；")}` : `- 模式：单页集中找集成`,
    `请基于这套选型继续给出具体配置步骤或下一步行动建议。`
  ].join("\n");
}

function renderTriangle() {
  const svg = document.getElementById("triSvg");
  if (!svg) return;
  svg.innerHTML = "";

  const defs = svgEl("defs");
  const grad = svgEl("linearGradient", { id: "triFill", x1: "50%", y1: "0%", x2: "50%", y2: "100%" });
  grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#fef9e7", "stop-opacity": "0.95" }));
  grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#eaf6ee", "stop-opacity": "0.95" }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  const { A, B, C } = TRI_PTS;
  const centroid = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
  const poly = svgEl("polygon", {
    points: `${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`,
    fill: "url(#triFill)",
    stroke: "#6c675b",
    "stroke-width": "1.6",
    class: "tri-hit-poly"
  });

  poly.addEventListener("mousedown", (e) => {
    e.preventDefault();
    draggingPinId = state.activePinId;
    movePinToEvent(draggingPinId, e);
  });
  svg.appendChild(poly);

  [A, B, C].forEach((v) => {
    svg.appendChild(svgEl("line", {
      x1: centroid.x, y1: centroid.y, x2: v.x, y2: v.y,
      stroke: "#cbc4b4", "stroke-width": "1", "stroke-dasharray": "3,3",
      "pointer-events": "none"
    }));
  });

  const cMap = Object.fromEntries(state.payload.corners.map((c) => [c.id, c]));
  const drawVertex = (corner, x, y, anchor) => {
    const t = svgEl("text", {
      x, y, "text-anchor": anchor,
      fill: corner.color || "#333",
      "font-size": "12",
      "font-weight": "700",
      "pointer-events": "none"
    });
    t.textContent = `${corner.symbol} ${corner.short}`;
    svg.appendChild(t);
  };

  drawVertex(cMap.A, A.x, A.y - 9, "middle");
  drawVertex(cMap.B, B.x - 4, B.y + 15, "middle");
  drawVertex(cMap.C, C.x + 4, C.y + 15, "middle");

  const activeList = state.orangeEnabled ? ["orange", "green"] : ["green"];
  activeList.sort((x, y) => (x === state.activePinId ? 1 : y === state.activePinId ? -1 : 0));

  activeList.forEach((pid) => {
    const pm = PIN_META[pid];
    const ps = state.pins[pid];
    const pos = weightsToXY(ps.weights);
    const isAct = state.activePinId === pid;

    const g = svgEl("g", {
      class: "pushpin-group" + (draggingPinId === pid ? " is-dragging" : ""),
      transform: `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`
    });

    if (isAct) {
      g.appendChild(svgEl("circle", {
        cx: 0, cy: 0, r: 13,
        fill: pm.soft,
        stroke: pm.color, "stroke-width": "1.2", "stroke-dasharray": "3,2"
      }));
    }
    g.appendChild(svgEl("ellipse", { cx: 1.5, cy: 3, rx: 5.5, ry: 3.2, fill: "rgba(0,0,0,0.22)" }));
    g.appendChild(svgEl("circle", {
      cx: 0, cy: 2, r: 2,
      fill: "#1e2321",
      "data-needle-pin": pid
    }));
    g.appendChild(svgEl("circle", {
      cx: 0, cy: -3, r: 7.4,
      fill: pm.color, stroke: "#ffffff", "stroke-width": "1.6"
    }));
    g.appendChild(svgEl("circle", { cx: -2, cy: -5, r: 2, fill: "rgba(255,255,255,0.55)" }));

    g.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      state.activePinId = pid;
      draggingPinId = pid;
      renderAll();
    });

    svg.appendChild(g);
  });
}

function movePinToEvent(pid, e) {
  const svg = document.getElementById("triSvg");
  if (!svg) return;
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const ctm = svg.getScreenCTM();
  if (!ctm) return;
  const loc = pt.matrixTransform(ctm.inverse());
  const nextW = xyToWeights(loc.x, loc.y);
  const ps = state.pins[pid];
  ps.weights = nextW;
  ps.driveMode = "pin";
  ps.noteIds = recommendForWeights(nextW);
  renderAll();
}

// =========================================================================
// Pointer-Events 真拖拽引擎
// =========================================================================
function detectDropTarget(clientX, clientY) {
  const newZone = document.getElementById("newLayerDropZone");
  if (newZone && state.payload.layers.length < 4 && state.mode === "combo") {
    const r = newZone.getBoundingClientRect();
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      return { kind: "new-layer", el: newZone };
    }
  }

  const layerZones = Array.from(document.querySelectorAll("[data-drop-layer]"));
  for (const el of layerZones) {
    const r = el.getBoundingClientRect();
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      return { kind: "layer", layerId: el.getAttribute("data-drop-layer"), el };
    }
  }

  const triSvg = document.getElementById("triSvg");
  if (triSvg) {
    const r = triSvg.getBoundingClientRect();
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      const pt = triSvg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const ctm = triSvg.getScreenCTM();
      if (ctm) {
        const loc = pt.matrixTransform(ctm.inverse());
        const w = xyToWeights(loc.x, loc.y);
        const bestCorner = Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
        return { kind: "corner", cornerId: bestCorner, el: triSvg };
      }
    }
  }
  return null;
}

function clearDropHighlights() {
  document.querySelectorAll(".is-drop-hover").forEach((el) => el.classList.remove("is-drop-hover"));
  const badge = document.getElementById("triDropHint");
  if (badge) badge.style.display = "none";
}

function startTagDragSession(e, tg, rowEl) {
  if (e.button !== 0) return;
  if (e.target.closest("button") || e.target.closest("input")) return;

  dragTagSession = {
    tg,
    rowEl,
    startX: e.clientX,
    startY: e.clientY,
    active: false,
    ghostEl: null,
    drop: null
  };
}

window.addEventListener("mousemove", (e) => {
  if (draggingPinId) {
    movePinToEvent(draggingPinId, e);
    return;
  }
  if (!dragTagSession) return;

  const dx = e.clientX - dragTagSession.startX;
  const dy = e.clientY - dragTagSession.startY;
  if (!dragTagSession.active) {
    if (Math.hypot(dx, dy) < 5) return;
    dragTagSession.active = true;
    document.getElementById("irStack")?.classList.add("is-dragging-tag");
    dragTagSession.rowEl?.classList.add("is-drag-source");

    const ghost = document.createElement("div");
    ghost.className = "drag-ghost";
    const cm = state.payload.corners.find((c) => c.id === dragTagSession.tg.corner);
    ghost.textContent = `${cm?.symbol || "●"} ${dragTagSession.tg.text}`;
    document.body.appendChild(ghost);
    dragTagSession.ghostEl = ghost;
  }

  if (dragTagSession.ghostEl) {
    dragTagSession.ghostEl.style.left = `${e.clientX + 10}px`;
    dragTagSession.ghostEl.style.top = `${e.clientY + 10}px`;
  }

  clearDropHighlights();
  const drop = detectDropTarget(e.clientX, e.clientY);
  dragTagSession.drop = drop;
  if (drop) {
    if (drop.kind === "corner") {
      const cMeta = state.payload.corners.find((c) => c.id === drop.cornerId);
      const badge = document.getElementById("triDropHint");
      if (badge && cMeta) {
        badge.textContent = `松手归入 ${cMeta.symbol} ${cMeta.short}`;
        badge.style.display = "block";
      }
    } else {
      drop.el?.classList.add("is-drop-hover");
    }
  }
});

window.addEventListener("mouseup", () => {
  if (draggingPinId) {
    draggingPinId = null;
    renderTriangle();
    requestAnimationFrame(drawPinStrings);
  }
  if (!dragTagSession) return;

  const s = dragTagSession;
  dragTagSession = null;
  clearDropHighlights();
  document.getElementById("irStack")?.classList.remove("is-dragging-tag");
  s.rowEl?.classList.remove("is-drag-source");
  if (s.ghostEl) s.ghostEl.remove();

  if (s.active) {
    suppressClickUntil = Date.now() + 200;
    if (s.drop?.kind === "layer") {
      moveTargetToLayer(s.tg.id, s.drop.layerId);
    } else if (s.drop?.kind === "new-layer") {
      splitTargetToNewLayer(s.tg.id);
    } else if (s.drop?.kind === "corner") {
      s.tg.corner = s.drop.cornerId;
      reconcilePins();
      renderAll();
    }
  }
});

// =========================================================================
// 渲染《钢四》无背景透视叠层控制条
// =========================================================================
function renderCameraControls() {
  const layers = getActiveLayers();
  const isExpanded = state.camZoom >= 0.58 || layers.length === 1;
  const slider = document.getElementById("camZoomSlider");
  if (slider) slider.value = String(Math.round(state.camZoom * 100));

  const btnsEl = document.getElementById("camLayerBtns");
  if (!btnsEl) return;
  btnsEl.innerHTML = "";

  if (layers.length > 1) {
    const ovBtn = document.createElement("button");
    ovBtn.type = "button";
    ovBtn.className = "cam-btn" + (state.camZoom < 0.58 ? " active" : "");
    ovBtn.textContent = "🌐 透视叠层";
    ovBtn.addEventListener("click", () => setCameraZoom(0.22));
    btnsEl.appendChild(ovBtn);
  }

  layers.forEach((l, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    const isFocus = isExpanded && (layers.length === 1 || state.focusedLayerId === l.id);
    btn.className = "cam-btn" + (isFocus ? " active" : "");
    btn.textContent = `⤒ 第${idx + 1}层`;
    btn.title = `拉近放平展开：${l.label}`;
    btn.addEventListener("click", () => setCameraZoom(1.0, l.id));
    btnsEl.appendChild(btn);
  });
}

// =========================================================================
// 渲染下层：《钢铁雄心4》式无背景上下透视收缩叠层十字盘（1~4层通用）
// =========================================================================
function renderBoards() {
  const stageEl = document.getElementById("boardsStage");
  if (!stageEl) return;

  const layers = getActiveLayers();
  const totalL = layers.length;
  const z = totalL === 1 ? 1.0 : state.camZoom;
  const isExpanded = z >= 0.58;

  const validSet = new Set(layers.map((l) => l.id));
  Array.from(stageEl.children).forEach((el) => {
    if (!validSet.has(el.getAttribute("data-board-id"))) el.remove();
  });

  const cornerMap = Object.fromEntries(state.payload.corners.map((c) => [c.id, c]));
  const cornerCycle = { A: "B", B: "C", C: "A" };
  const activePin = state.pins[state.activePinId];
  const candMap = getCandMap();
  const stageBoxW = stageEl.clientWidth || 780;
  const stageBoxH = stageEl.clientHeight || 446;

  // 透视叠层尺寸（1~4层全部塞进 446px 高度无裁切！）vs 拉近放平展开尺寸
  const ovW = Math.min(stageBoxW - 12, 742);
  const ovH = totalL === 1 ? 396 : (totalL === 2 ? 210 : (totalL === 3 ? 152 : 124));
  const fullW = Math.min(stageBoxW - 4, 776);
  const fullH = totalL === 1 ? 416 : 376;

  layers.forEach((layer, layerIdx) => {
    const themeClass = LAYER_THEMES[layerIdx % LAYER_THEMES.length];
    const cands = getCandidatesForLayer(layer.id);
    const bTargets = getTargetsForLayer(layer.id);
    const pinnedId = activePin.noteIds[layerIdx];
    const pinnedNote = candMap.get(pinnedId) || cands[0];
    const isFocused = totalL === 1 || state.focusedLayerId === layer.id;

    let boardEl = stageEl.querySelector(`.ir-board[data-board-id="${layer.id}"]`);
    if (!boardEl) {
      boardEl = document.createElement("section");
      boardEl.className = `ir-board ${themeClass}`;
      boardEl.setAttribute("data-board-id", layer.id);
      boardEl.innerHTML = `
        <div class="b-head">
          <div class="b-head-left">
            <span class="b-badge"></span>
            <span class="b-title"></span>
            <span class="b-hint">（点便签联动图钉 · 🔍可放大卡片 · 边框可拖）</span>
          </div>
          <button type="button" class="btn-zoom-layer"></button>
        </div>
        <div class="b-body">
          <aside class="b-rail"></aside>
          <div class="b-stage">
            <div class="axis-h"></div>
            <div class="axis-v"></div>
            <span class="quad-lbl tl"></span>
            <span class="quad-lbl tr"></span>
            <span class="quad-lbl bl"></span>
            <span class="quad-lbl br"></span>
            <div class="notes-layer"></div>
          </div>
        </div>
      `;
      stageEl.appendChild(boardEl);
    }

    boardEl.className = `ir-board ${themeClass}` + (isExpanded && isFocused ? " is-flat" : "");
    boardEl.querySelector(".b-badge").textContent = `第 ${layerIdx + 1} 层`;
    boardEl.querySelector(".b-title").textContent = layer.label.replace(/^第\d层\s*·\s*/, "");
    boardEl.querySelector(".quad-lbl.tl").textContent = layer.quads?.tl || "";
    boardEl.querySelector(".quad-lbl.tr").textContent = layer.quads?.tr || "";
    boardEl.querySelector(".quad-lbl.bl").textContent = layer.quads?.bl || "";
    boardEl.querySelector(".quad-lbl.br").textContent = layer.quads?.br || "";

    const zoomBtn = boardEl.querySelector(".btn-zoom-layer");
    if (isExpanded && isFocused) {
      if (state.mode === "single") {
        zoomBtn.textContent = "🪜 退回多层透视";
        zoomBtn.onclick = (e) => {
          e.stopPropagation();
          state.mode = "combo";
          reconcilePins();
          setCameraZoom(0.22);
          renderAll();
        };
      } else {
        zoomBtn.textContent = "↙ 收回透视叠层";
        zoomBtn.onclick = (e) => {
          e.stopPropagation();
          setCameraZoom(0.22);
        };
      }
    } else {
      zoomBtn.textContent = "⤒ 拉近展开详情";
      zoomBtn.onclick = (e) => {
        e.stopPropagation();
        setCameraZoom(1.0, layer.id);
      };
    }

    boardEl.onclick = () => {
      if (isExpanded && !isFocused) {
        setCameraZoom(1.0, layer.id);
      } else if (!isExpanded) {
        state.focusedLayerId = layer.id;
        renderCameraControls();
      }
    };

    // 《钢四》透视几何位置（绝不设 preserve-3d，每层自带 perspective(1100px)）
    let curW, curH;
    if (!isExpanded) {
      const t = z / 0.58;
      curW = ovW + (fullW - ovW) * (t * 0.14);
      curH = ovH + (fullH - ovH) * (t * 0.12);
      const baseRot = totalL >= 3 ? 25 : 21;
      const rotX = baseRot * (1 - t * 0.38);
      const slotSpan = totalL === 2 ? 206 : (totalL === 3 ? 142 : 106);
      const offsetY = (layerIdx - (totalL - 1) / 2) * slotSpan;
      const sc = totalL >= 3 ? (0.97 - layerIdx * 0.025) : (0.98 - layerIdx * 0.02);

      boardEl.style.width = `${Math.round(curW)}px`;
      boardEl.style.height = `${Math.round(curH)}px`;
      boardEl.style.opacity = "0.98";
      boardEl.style.zIndex = String(15 - layerIdx);
      boardEl.style.transform =
        `translate(-50%, calc(-50% + ${offsetY.toFixed(0)}px)) perspective(1100px) rotateX(${rotX.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
    } else if (isFocused) {
      curW = fullW;
      curH = fullH;
      boardEl.style.width = `${Math.round(curW)}px`;
      boardEl.style.height = `${Math.round(curH)}px`;
      boardEl.style.opacity = "1";
      boardEl.style.zIndex = "22";
      boardEl.style.transform = "translate(-50%, -50%) perspective(1100px) rotateX(0deg) scale(1)";
    } else {
      curW = ovW * 0.92;
      curH = Math.min(168, ovH);
      const focusedIdx = Math.max(0, layers.findIndex((l) => l.id === state.focusedLayerId));
      const dir = layerIdx < focusedIdx ? -1 : 1;
      const peekY = dir * (fullH / 2 + 12);
      boardEl.style.width = `${Math.round(curW)}px`;
      boardEl.style.height = `${Math.round(curH)}px`;
      boardEl.style.opacity = "0.42";
      boardEl.style.zIndex = "6";
      boardEl.style.transform = `translate(-50%, calc(-50% + ${peekY.toFixed(0)}px)) perspective(1100px) rotateX(26deg) scale(0.84)`;
    }

    // 左侧边框靶心条
    const railEl = boardEl.querySelector(".b-rail");
    railEl.setAttribute("data-drop-layer", layer.id);
    railEl.innerHTML = "";

    const hitCnt = bTargets.filter((tg) => pinnedNote && getSupply(pinnedNote, tg.text) >= 2).length;
    const railHead = document.createElement("div");
    railHead.className = "rail-head";
    railHead.textContent = `贴边靶心 (${hitCnt}/${bTargets.length})`;
    railEl.appendChild(railHead);

    bTargets.forEach((tg) => {
      const sup = pinnedNote ? getSupply(pinnedNote, tg.text) : 0;
      const cls = sup >= 2 ? "hit-full" : (sup === 1 ? "hit-part" : "hit-miss");
      const icon = sup >= 2 ? "✅" : (sup === 1 ? "◐" : "○");
      const cm = cornerMap[tg.corner] || state.payload.corners[0];

      const row = document.createElement("div");
      row.className = `rail-tag ${cls}`;
      row.setAttribute("data-target-id", tg.id);

      if (state.editingTargetId === tg.id) {
        const inp = document.createElement("input");
        inp.type = "text";
        inp.className = "rt-edit-input";
        inp.value = tg.text;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          const v = inp.value.trim();
          state.editingTargetId = null;
          if (!v && state.payload.targets.length > 1) {
            state.payload.targets = state.payload.targets.filter((t) => t.id !== tg.id);
          } else if (v) {
            tg.text = v;
          }
          reconcilePins();
          renderAll();
        };
        inp.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter") finish();
          else if (ev.key === "Escape") { done = true; state.editingTargetId = null; renderAll(); }
        });
        inp.addEventListener("blur", finish);
        row.appendChild(inp);
        railEl.appendChild(row);
        requestAnimationFrame(() => { inp.focus(); inp.select(); });
        return;
      }

      row.addEventListener("mousedown", (ev) => startTagDragSession(ev, tg, row));

      const cDot = document.createElement("button");
      cDot.type = "button";
      cDot.className = `c-dot c-${cm.id}`;
      cDot.textContent = cm.symbol;
      cDot.title = `三角角归属：${cm.short}（点击切换）`;
      cDot.addEventListener("click", (ev) => {
        ev.stopPropagation();
        tg.corner = cornerCycle[tg.corner];
        reconcilePins();
        renderAll();
      });

      const txt = document.createElement("span");
      txt.className = "rt-txt";
      txt.textContent = `${icon} ${tg.text}`;
      txt.title = "按住可拖拽跨层/拆新层；点击修改文字";
      txt.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (Date.now() < suppressClickUntil) return;
        state.editingTargetId = tg.id;
        renderAll();
      });

      row.appendChild(cDot);
      row.appendChild(txt);

      const nextLayer = layers[(layerIdx + 1) % layers.length];
      if (layers.length > 1 && nextLayer) {
        const mv = document.createElement("button");
        mv.type = "button";
        mv.className = "rt-mv";
        mv.textContent = layerIdx === 0 ? "↳" : "↰";
        mv.title = layerIdx === 0 ? `移到第2层` : `移回第1层`;
        mv.addEventListener("click", (ev) => {
          ev.stopPropagation();
          moveTargetToLayer(tg.id, layerIdx === 0 ? nextLayer.id : layers[0].id);
        });
        row.appendChild(mv);
      }

      if (state.payload.targets.length > 1) {
        const del = document.createElement("button");
        del.type = "button";
        del.className = "rt-del";
        del.textContent = "×";
        del.title = "删除该靶心";
        del.addEventListener("click", (ev) => {
          ev.stopPropagation();
          state.payload.targets = state.payload.targets.filter((t) => t.id !== tg.id);
          reconcilePins();
          renderAll();
        });
        row.appendChild(del);
      }

      railEl.appendChild(row);
    });

    if (state.addingLayerId === layer.id) {
      const addWrap = document.createElement("div");
      addWrap.className = "rail-add-box";
      const inp = document.createElement("input");
      inp.type = "text";
      inp.className = "rt-edit-input";
      inp.placeholder = "输入新靶心回车…";
      let done = false;
      const commit = (val) => {
        if (done) return;
        done = true;
        const text = (val !== undefined ? val : inp.value).trim();
        state.addingLayerId = null;
        if (text && !state.payload.targets.some((t) => t.text === text)) {
          state.payload.targets.push({
            id: `tg_${state.nextTargetSeq++}`,
            text,
            corner: classifyCornerFromText(text),
            layerId: layer.id
          });
          reconcilePins();
        }
        renderAll();
      };
      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") commit();
        else if (ev.key === "Escape") { done = true; state.addingLayerId = null; renderAll(); }
      });
      inp.addEventListener("blur", () => setTimeout(() => commit(), 140));
      addWrap.appendChild(inp);

      (state.payload.suggestTargets || [])
        .filter((s) => !state.payload.targets.some((t) => t.text === s.text))
        .forEach((sug) => {
          const sb = document.createElement("button");
          sb.type = "button";
          sb.className = "btn-sug";
          sb.textContent = `+ ${sug.text}`;
          sb.addEventListener("mousedown", (ev) => { ev.preventDefault(); commit(sug.text); });
          addWrap.appendChild(sb);
        });
      railEl.appendChild(addWrap);
      requestAnimationFrame(() => inp.focus());
    } else {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn-add-tag";
      addBtn.textContent = "+ 贴新靶心";
      addBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.addingLayerId = layer.id;
        renderAll();
      });
      railEl.appendChild(addBtn);
    }

    // 右侧十字象限便签
    const showFullNote = isExpanded && isFocused;
    const railW = showFullNote ? 166 : 152;
    const stageW = Math.max(360, curW - railW - 2);
    const stageH = Math.max(88, curH - 28);
    const cardW = showFullNote ? 162 : (totalL >= 3 ? 116 : 126);
    const cardH = showFullNote ? 104 : (totalL >= 3 ? 32 : 35);

    const notesLayer = boardEl.querySelector(".notes-layer");
    notesLayer.innerHTML = "";
    const posMap = computeCrossPositions(cands, stageW, stageH, cardW, cardH);

    cands.forEach((note) => {
      const pos = posMap[note.id];
      const inGreen = getScopedNoteIds("green").includes(note.id);
      const inOrange = state.orangeEnabled && getScopedNoteIds("orange").includes(note.id);

      const noteEl = document.createElement("div");
      noteEl.className = `sticky-note ${showFullNote ? "lod-exp" : "lod-cmp"}${note.isAnchor ? " is-anchor" : ""}`;
      noteEl.style.left = `${((pos.x / stageW) * 100).toFixed(2)}%`;
      noteEl.style.top = `${((pos.y / stageH) * 100).toFixed(2)}%`;
      noteEl.style.width = `${cardW}px`;

      let holeColor = "#8d8677";
      let badgeHtml = "";
      if (inGreen && inOrange) {
        holeColor = PIN_META.green.color;
        noteEl.style.borderColor = PIN_META.green.color;
        noteEl.style.borderWidth = "2px";
        badgeHtml = `<span class="n-badge" style="background:#15803d;">双钉</span>`;
      } else if (inGreen) {
        holeColor = PIN_META.green.color;
        noteEl.style.borderColor = PIN_META.green.color;
        noteEl.style.borderWidth = "2px";
        badgeHtml = `<span class="n-badge" style="background:#15803d;">🟢</span>`;
      } else if (inOrange) {
        holeColor = PIN_META.orange.color;
        noteEl.style.borderColor = PIN_META.orange.color;
        noteEl.style.borderWidth = "2px";
        badgeHtml = `<span class="n-badge" style="background:#c2410c;">🟠</span>`;
      } else if (note.isAnchor) {
        badgeHtml = `<span class="n-badge">锚点</span>`;
      }

      const evalTargets = bTargets.length > 0 ? bTargets : state.payload.targets;
      let litPts = 0;
      const pipsHtml = evalTargets.map((tg) => {
        const s = getSupply(note, tg.text);
        if (s >= 2) { litPts += 1; return `<span class="pip full"></span>`; }
        if (s === 1) { litPts += 0.5; return `<span class="pip part"></span>`; }
        return `<span class="pip"></span>`;
      }).join("");
      const covNum = Number.isInteger(litPts) ? litPts : litPts.toFixed(1);

      const chipsHtml = showFullNote
        ? evalTargets
            .map((tg) => ({ text: tg.text, s: getSupply(note, tg.text) }))
            .filter((x) => x.s > 0)
            .slice(0, 4)
            .map((x) => `<span class="n-chip ${x.s >= 2 ? "strong" : ""}">${x.s >= 2 ? "✓" : "○"} ${escapeHtml(x.text.slice(0, 6))}</span>`)
            .join("")
        : "";

      noteEl.innerHTML = `
        <span class="note-hole" data-pinhole-note="${escapeHtml(note.id)}" style="border-color:${holeColor};background:${inGreen || inOrange ? holeColor : "#fff"};"></span>
        <span class="note-eyelet" data-outanchor-note="${escapeHtml(note.id)}"></span>
        <div class="n-top">
          <span class="n-name" title="${escapeHtml(note.name)}">${escapeHtml(note.name)}</span>
          <div class="n-actions">
            ${badgeHtml}
            <button type="button" class="btn-zoom-note" title="放大查看该项目精读卡片（或双击便签）">🔍</button>
          </div>
        </div>
        <div class="n-pips-row">
          <div class="pips">${pipsHtml}</div>
          <span class="n-cnt">${covNum}/${evalTargets.length}</span>
        </div>
        ${showFullNote ? `<div class="n-intro">${escapeHtml(note.intro)}</div><div class="n-chips">${chipsHtml}</div>` : ""}
      `;

      noteEl.querySelector(".btn-zoom-note").addEventListener("click", (ev) => {
        ev.stopPropagation();
        openSpotlightNote(note.id);
      });

      noteEl.addEventListener("dblclick", (ev) => {
        ev.stopPropagation();
        openSpotlightNote(note.id);
      });

      noteEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        selectNoteInLayer(layerIdx, note.id);
      });

      notesLayer.appendChild(noteEl);
    });
  });
}

// =========================================================================
// 单张项目卡片放大精读面板（Spotlight Zoom Modal）
// =========================================================================
function openSpotlightNote(noteId) {
  state.spotlightNoteId = noteId;
  renderSpotlightModal();
}

function closeSpotlightNote() {
  state.spotlightNoteId = null;
  renderSpotlightModal();
}

function renderSpotlightModal() {
  const modal = document.getElementById("noteZoomModal");
  if (!modal) return;
  if (!state.spotlightNoteId) {
    modal.style.display = "none";
    modal.innerHTML = "";
    return;
  }

  const candMap = getCandMap();
  const note = candMap.get(state.spotlightNoteId);
  if (!note) {
    modal.style.display = "none";
    return;
  }

  const layers = getActiveLayers();
  let layerIdx = layers.findIndex((l) => getCandidatesForLayer(l.id).some((c) => c.id === note.id));
  if (layerIdx < 0) layerIdx = 0;
  const layerLabel = layers[layerIdx]?.label || `第${layerIdx + 1}层`;
  const isPinned = getScopedNoteIds(state.activePinId).includes(note.id);
  const pm = PIN_META[state.activePinId];

  // 全量靶心供给矩阵
  const supplyHtml = state.payload.targets.map((tg) => {
    const s = getSupply(note, tg.text);
    const barW = Math.round((s / 3) * 100);
    const badge = s >= 2 ? "✅ 强覆盖" : (s === 1 ? "◐ 凑合" : "○ 未覆盖");
    const color = s >= 2 ? "#15803d" : (s === 1 ? "#d97706" : "#94a3b8");
    return `
      <div class="sp-sup-row">
        <span class="sp-sup-name">${escapeHtml(tg.text)}</span>
        <div class="sp-sup-bar"><div style="width:${barW}%;background:${color};height:100%;border-radius:999px;"></div></div>
        <span class="sp-sup-txt" style="color:${s === 0 ? "#78807a" : color};">${badge}</span>
      </div>
    `;
  }).join("");

  // 关联衔接清单
  const relatedLinks = state.payload.links.filter((l) => l.from === note.id || l.to === note.id);
  const linksHtml = relatedLinks.length > 0
    ? relatedLinks.map((l) => {
        const otherId = l.from === note.id ? l.to : l.from;
        const otherName = candMap.get(otherId)?.name || otherId;
        const mLabel = LINK_MODE_LABEL[l.mode] || "衔接";
        return `<div class="sp-link-item"><span class="sp-link-mode">${escapeHtml(mLabel)}</span> <strong>${escapeHtml(otherName)}</strong>：${escapeHtml(l.text)}</div>`;
      }).join("")
    : `<div class="sp-link-item" style="color:#78807a;">暂无预设直连记录，需轻度手动导出/粘贴配合其他层。</div>`;

  const prosHtml = (note.pros || []).map((p) => `<li>${escapeHtml(p)}</li>`).join("");
  const consHtml = (note.cons || []).map((c) => `<li>${escapeHtml(c)}</li>`).join("");

  modal.style.display = "flex";
  modal.innerHTML = `
    <div class="sp-card" role="dialog" aria-modal="true">
      <div class="sp-head">
        <div class="sp-title-group">
          <span class="b-badge">${escapeHtml(layerLabel.split("·")[0].trim())}</span>
          <h3 class="sp-title">${escapeHtml(note.name)}</h3>
          ${note.isAnchor ? `<span class="ir-anchor">中心锚点</span>` : ""}
          <span class="sp-pill">${escapeHtml(note.cost)}</span>
          <span class="sp-pill">${escapeHtml(note.deploy)}</span>
        </div>
        <button type="button" class="sp-close" id="spCloseBtn" title="关闭 (Esc)">✕</button>
      </div>

      <p class="sp-intro">${escapeHtml(note.intro)}</p>

      <div class="sp-grid">
        <div class="sp-col">
          <div class="sp-sec">
            <div class="sp-sec-title" style="color:#15803d;">✅ 核心亮点</div>
            <ul class="sp-ul">${prosHtml}</ul>
          </div>
          <div class="sp-sec">
            <div class="sp-sec-title" style="color:#b45309;">⚠️ 局限与注意点</div>
            <ul class="sp-ul">${consHtml}</ul>
          </div>
          <div class="sp-bestfor">
            <strong>🎯 最适合谁：</strong>${escapeHtml(note.bestFor)}
          </div>
        </div>

        <div class="sp-col">
          <div class="sp-sec">
            <div class="sp-sec-title">🎯 靶心供给明细</div>
            <div class="sp-sup-list">${supplyHtml}</div>
          </div>
          <div class="sp-sec">
            <div class="sp-sec-title">🔗 可串联配合的项目</div>
            <div class="sp-links-list">${linksHtml}</div>
          </div>
        </div>
      </div>

      <div class="sp-foot">
        <button type="button" class="btn-primary" id="spBindBtn" style="background:${pm.color};border-color:${pm.color};">
          ${isPinned ? `✓ 已绑定在${pm.short}` : `📌 绑定到${pm.short}`}
        </button>
        ${hostCaps?.message ? `<button type="button" class="btn-ghost" id="spDrillBtn">🔍 以「${escapeHtml(note.name)}」为新锚点重画雷达</button>` : ""}
        <button type="button" class="btn-ghost" id="spDoneBtn">返回沙盘</button>
      </div>
    </div>
  `;

  modal.querySelector("#spCloseBtn").addEventListener("click", closeSpotlightNote);
  modal.querySelector("#spDoneBtn").addEventListener("click", closeSpotlightNote);
  modal.querySelector("#spBindBtn").addEventListener("click", () => {
    selectNoteInLayer(layerIdx, note.id);
    closeSpotlightNote();
  });

  const drillBtn = modal.querySelector("#spDrillBtn");
  if (drillBtn) {
    drillBtn.addEventListener("click", async () => {
      if (!app || !hostCaps?.message) return;
      closeSpotlightNote();
      state.statusMsg = `正在请求以「${note.name}」为新锚点重绘雷达…`;
      renderAll();
      try {
        await app.sendMessage({
          role: "user",
          content: [
            {
              type: "text",
              text: `请以「${note.name}」作为新的中心锚点，针对“${state.payload.query}”重新生成一套更细分的意图校准雷达卡片和十字图。`
            }
          ]
        });
      } catch {
        state.statusMsg = "发送失败";
        renderAll();
      }
    });
  }
}

function drawPinStrings() {
  const stackEl = document.getElementById("irStack");
  const svg = document.getElementById("stringsSvg");
  if (!stackEl || !svg) return;
  svg.innerHTML = "";

  const baseRect = stackEl.getBoundingClientRect();
  if (baseRect.width === 0) return;

  const list = state.orangeEnabled ? ["orange", "green"] : ["green"];
  list.sort((a, b) => (a === state.activePinId ? 1 : b === state.activePinId ? -1 : 0));

  list.forEach((pid) => {
    const pm = PIN_META[pid];
    const isAct = state.activePinId === pid;
    const needle = document.querySelector(`[data-needle-pin="${pid}"]`);
    if (!needle) return;

    const nr = needle.getBoundingClientRect();
    const startPt = {
      x: nr.left - baseRect.left + nr.width / 2,
      y: nr.top - baseRect.top + nr.height / 2
    };

    const chain = [{ inPt: startPt, outPt: startPt, noteId: null, dimmed: false }];
    getScopedNoteIds(pid).forEach((nid) => {
      const hole = document.querySelector(`[data-pinhole-note="${nid}"]`);
      if (!hole) return;
      const out = document.querySelector(`[data-outanchor-note="${nid}"]`) || hole;
      const boardEl = hole.closest(".ir-board");
      const hr = hole.getBoundingClientRect();
      const or = out.getBoundingClientRect();
      if (hr.width === 0) return;
      chain.push({
        inPt: { x: hr.left - baseRect.left + hr.width / 2, y: hr.top - baseRect.top + hr.height / 2 },
        outPt: { x: or.left - baseRect.left + or.width / 2, y: or.top - baseRect.top + or.height / 2 },
        noteId: nid,
        dimmed: boardEl && parseFloat(boardEl.style.opacity || "1") < 0.6
      });
    });

    for (let i = 0; i < chain.length - 1; i++) {
      const A = chain[i];
      const B = chain[i + 1];
      const p1 = A.outPt;
      const p2 = B.inPt;
      const dy = p2.y - p1.y;
      const dx = p2.x - p1.x;
      const sag = clamp(Math.abs(dy) * 0.36, 14, 88);
      const c1x = p1.x + dx * 0.14;
      const c1y = p1.y + (dy >= 0 ? sag : -sag);
      const c2x = p2.x - dx * 0.14;
      const c2y = p2.y - (dy >= 0 ? sag * 0.8 : -sag * 0.8);
      const d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;

      let dash = "none";
      if (A.noteId && B.noteId) {
        const lk = getLinkInfo(A.noteId, B.noteId);
        if (lk.mode === "semi") dash = "7,4";
        else if (lk.mode === "manual") dash = "3,4";
        else if (lk.mode === "unknown") dash = "2,4";
      }

      const alpha = (A.dimmed || B.dimmed) ? "0.35" : (isAct ? "0.94" : "0.58");
      svg.appendChild(svgEl("path", {
        d, fill: "none", stroke: "rgba(255,255,255,0.85)",
        "stroke-width": isAct ? "4.4" : "3.4", "stroke-linecap": "round", opacity: alpha
      }));
      svg.appendChild(svgEl("path", {
        d, fill: "none", stroke: pm.color,
        "stroke-width": isAct ? "2.3" : "1.8", "stroke-dasharray": dash, "stroke-linecap": "round", opacity: alpha
      }));
      if (A.noteId) {
        svg.appendChild(svgEl("circle", {
          cx: p1.x.toFixed(1), cy: p1.y.toFixed(1), r: "2.8",
          fill: pm.color, stroke: "#ffffff", "stroke-width": "1.1", opacity: alpha
        }));
      }
      svg.appendChild(svgEl("circle", {
        cx: p2.x.toFixed(1), cy: p2.y.toFixed(1), r: "3.6",
        fill: pm.color, stroke: "#ffffff", "stroke-width": "1.3", opacity: alpha
      }));
    }
  });
}

function renderAll() {
  const { payload, mode, activePinId, orangeEnabled } = state;
  const pm = PIN_META[activePinId];
  const ps = state.pins[activePinId];
  const cov = computePinCoverage(activePinId);

  document.getElementById("qText").textContent = payload.query;
  document.getElementById("qText").title = payload.query;
  document.getElementById("anchorBadge").textContent = `锚点：${payload.anchorName}`;

  document.getElementById("btnModeCombo").classList.toggle("active", mode === "combo");
  document.getElementById("btnModeSingle").classList.toggle("active", mode === "single");
  document.getElementById("loadingBadge").style.display = state.loading ? "inline-flex" : "none";

  const wA = Math.round(ps.weights.A * 100);
  const wB = Math.round(ps.weights.B * 100);
  const wC = Math.round(ps.weights.C * 100);
  const modeTag = ps.driveMode === "pin" ? "扎图钉推荐" : "手选反推";
  const cArr = payload.corners;
  document.getElementById("weightsReadout").innerHTML = `
    <span class="badge-mode">${modeTag}</span>
    <span style="white-space:nowrap;">${escapeHtml(cArr[0].symbol)}${escapeHtml(cArr[0].short)} <b>${wA}%</b></span>
    <span style="white-space:nowrap;">${escapeHtml(cArr[1].symbol)}${escapeHtml(cArr[1].short)} <b>${wB}%</b></span>
    <span style="white-space:nowrap;">${escapeHtml(cArr[2].symbol)}${escapeHtml(cArr[2].short)} <b>${wC}%</b></span>
  `;

  const pinTabsEl = document.getElementById("pinTabs");
  pinTabsEl.innerHTML = "";
  (orangeEnabled ? ["green", "orange"] : ["green"]).forEach((pid) => {
    const meta = PIN_META[pid];
    const pCov = computePinCoverage(pid);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pin-tab" + (pid === activePinId ? " active" : "");
    if (pid === activePinId) {
      btn.style.borderColor = meta.color;
      btn.style.background = meta.soft;
    }
    btn.innerHTML = `
      <span class="dot" style="background:${meta.color};"></span>
      <span>${meta.short}</span>
      <span style="font-family:var(--font-mono);font-weight:700;color:${meta.color};">${pCov.pct}%</span>
    `;
    btn.addEventListener("click", () => {
      state.activePinId = pid;
      renderAll();
    });
    pinTabsEl.appendChild(btn);
  });

  document.getElementById("btnToggleOrange").textContent = orangeEnabled ? "× 移除橙钉" : "+ 橙钉对比";

  const chainEl = document.getElementById("chainBar");
  let flowHtml = "";
  cov.notes.forEach((n, idx) => {
    flowHtml += `<span class="chain-chip"><small>${idx + 1}层</small>${escapeHtml(n.name)}</span>`;
    if (idx < cov.notes.length - 1) {
      const lk = getLinkInfo(n.id, cov.notes[idx + 1].id);
      flowHtml += `<span class="chain-arr" title="${escapeHtml(lk.text)}">─(${escapeHtml(LINK_MODE_LABEL[lk.mode] || "衔接")})→</span>`;
    }
  });
  const pStr = Number.isInteger(cov.points) ? String(cov.points) : cov.points.toFixed(1);
  chainEl.innerHTML = `
    <div class="chain-top">
      <div class="chain-flow">${flowHtml}</div>
      <span class="cov-ratio">${pStr}/${cov.total} (${cov.pct}%)</span>
    </div>
    <div class="cov-bar"><div class="cov-fill" style="width:${cov.pct}%;background:${pm.color};"></div></div>
  `;

  const grid = document.getElementById("targetGrid");
  grid.innerHTML = "";
  cov.rows.forEach((r) => {
    const cell = document.createElement("div");
    cell.className = "tg-cell" + (r.bestSup === 0 ? " is-gap" : "");
    if (r.bestSup >= 2) {
      cell.innerHTML = `<span class="tg-left"><span>✅</span><span class="tg-name">${escapeHtml(r.target.text)}</span></span><span class="tg-prov">${escapeHtml(r.providers[0])}</span>`;
    } else if (r.bestSup === 1) {
      cell.innerHTML = `<span class="tg-left"><span>◐</span><span class="tg-name">${escapeHtml(r.target.text)}</span></span><span class="tg-prov">${escapeHtml(r.providers[0])}</span>`;
    } else {
      cell.innerHTML = `
        <span class="tg-left"><span>○</span><span class="tg-name" style="color:#b91c1c;">${escapeHtml(r.target.text)}</span></span>
        ${state.payload.layers.length < 4 ? `<button type="button" class="btn-gap-split">↳拆新层</button>` : `<span class="tg-prov" style="color:#b91c1c;">未命中</span>`}
      `;
      const sb = cell.querySelector(".btn-gap-split");
      if (sb) sb.addEventListener("click", () => splitTargetToNewLayer(r.target.id));
    }
    grid.appendChild(cell);
  });

  const comboNames = cov.notes.map((n) => n.name).join(" + ") || "未选";
  document.getElementById("footerNote").textContent = state.statusMsg || `当前 ${pm.short}（${state.payload.layers.length}层）：${comboNames}`;

  const dz = document.getElementById("newLayerDropZone");
  if (dz) {
    if (state.payload.layers.length >= 4) {
      dz.textContent = "已达 4 层上限 · 可跨层拖放边框靶心，或点 🔍 放大任意便签查看详情";
      dz.classList.add("is-maxed");
    } else {
      dz.textContent = `+ 拖动任意边框标签到此处 → 拆出第 ${state.payload.layers.length + 1} 层新十字图（点便签 🔍 可放大精读）`;
      dz.classList.remove("is-maxed");
    }
  }

  const canSend = Boolean(hostCaps?.message);
  const canCtx = Boolean(hostCaps?.updateModelContext);
  document.getElementById("btnSendConfirm").style.display = canSend ? "inline-flex" : "none";
  document.getElementById("btnDrillAnchor").style.display = canSend ? "inline-flex" : "none";
  document.getElementById("btnAttachCtx").style.display = canCtx ? "inline-flex" : "none";

  renderTriangle();
  renderCameraControls();
  renderBoards();
  renderSpotlightModal();
  requestAnimationFrame(drawPinStrings);
}

function bindStaticEvents() {
  document.getElementById("btnModeCombo").addEventListener("click", () => {
    state.mode = "combo";
    reconcilePins();
    setCameraZoom(0.22);
    renderAll();
  });
  document.getElementById("btnModeSingle").addEventListener("click", () => {
    state.mode = "single";
    reconcilePins();
    setCameraZoom(1.0, state.payload.layers[0]?.id);
    renderAll();
  });
  document.getElementById("btnToggleOrange").addEventListener("click", () => {
    state.orangeEnabled = !state.orangeEnabled;
    state.activePinId = state.orangeEnabled ? "orange" : "green";
    renderAll();
  });

  document.getElementById("camZoomSlider").addEventListener("input", (e) => {
    setCameraZoom(Number(e.target.value) / 100);
  });

  // 按住 Ctrl 或 Shift + 滚轮即可像《钢四》一样推拉视角，不影响正常聊天页面滚动
  document.getElementById("boardsStage").addEventListener("wheel", (e) => {
    if (!e.ctrlKey && !e.shiftKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setCameraZoom(state.camZoom + delta);
  }, { passive: false });

  document.getElementById("noteZoomModal").addEventListener("click", (e) => {
    if (e.target.id === "noteZoomModal") closeSpotlightNote();
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.spotlightNoteId) closeSpotlightNote();
  });

  document.getElementById("newLayerDropZone").addEventListener("click", () => {
    if (state.payload.layers.length >= 4) return;
    const primaryId = state.payload.layers[0]?.id;
    const candidate = state.payload.targets.find((t) => t.layerId === primaryId)
      || state.payload.targets[state.payload.targets.length - 1];
    if (candidate) splitTargetToNewLayer(candidate.id);
  });

  document.getElementById("btnCopySummary").addEventListener("click", async () => {
    const txt = buildSelectionSummaryText();
    try {
      await navigator.clipboard.writeText(txt);
      state.statusMsg = "已复制方案结论";
    } catch {
      state.statusMsg = "请拖视角/放大卡片体验交互";
    }
    renderAll();
  });

  document.getElementById("btnAttachCtx").addEventListener("click", async () => {
    if (!app || !hostCaps?.updateModelContext) return;
    const txt = buildSelectionSummaryText();
    const comboNames = computePinCoverage(state.activePinId).notes.map((n) => n.name).join("+");
    await app.updateModelContext({
      content: [
        {
          type: "text",
          text: txt,
          _meta: { "com.google.antigravity/ui": { label: `意图雷达：${comboNames}` } }
        }
      ]
    });
    state.statusMsg = `已挂入下条对话上下文（${comboNames}）`;
    renderAll();
  });

  document.getElementById("btnDrillAnchor").addEventListener("click", async () => {
    if (!app || !hostCaps?.message) return;
    const primaryNote = computePinCoverage(state.activePinId).notes[0];
    if (!primaryNote) return;
    state.statusMsg = `正在请求以「${primaryNote.name}」为新锚点重绘雷达…`;
    renderAll();
    try {
      await app.sendMessage({
        role: "user",
        content: [
          {
            type: "text",
            text: `请以「${primaryNote.name}」作为新的中心锚点，针对“${state.payload.query}”重新生成一套更细分的意图校准雷达卡片和十字图。`
          }
        ]
      });
      state.statusMsg = `已发送重绘请求（锚点：${primaryNote.name}）`;
    } catch {
      state.statusMsg = "发送失败";
    }
    renderAll();
  });

  document.getElementById("btnSendConfirm").addEventListener("click", async () => {
    if (!app || !hostCaps?.message) return;
    const txt = buildSelectionSummaryText();
    state.statusMsg = "正在发回对话…";
    renderAll();
    try {
      await app.sendMessage({ role: "user", content: [{ type: "text", text: txt }] });
      state.statusMsg = "已回传方案";
    } catch {
      state.statusMsg = "发送失败";
    }
    renderAll();
  });

  document.getElementById("boardsStage").addEventListener("transitionend", () => {
    requestAnimationFrame(drawPinStrings);
  });

  window.addEventListener("resize", () => {
    renderBoards();
    requestAnimationFrame(drawPinStrings);
  });
}

async function init() {
  bindStaticEvents();
  applyPayload(DEFAULT_RADAR_DATA);

  if (IS_PREVIEW || window.parent === window) {
    return;
  }

  try {
    app = new App({ name: "意图校准雷达", version: "0.4.0" }, {});
    app.ontoolinput = () => {
      state.loading = true;
      renderAll();
    };
    app.ontoolresult = (result) => {
      if (result?.structuredContent) {
        applyPayload(result.structuredContent);
      } else {
        state.loading = false;
        renderAll();
      }
    };
    app.ontoolcancelled = () => {
      state.loading = false;
      renderAll();
    };
    app.onhostcontextchanged = (ctx) => {
      if (ctx?.theme) applyDocumentTheme(ctx.theme);
      if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
      requestAnimationFrame(drawPinStrings);
    };

    await app.connect();
    hostCaps = app.getHostCapabilities() || null;
    const ctx = app.getHostContext();
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    renderAll();
  } catch {
    hostCaps = null;
    renderAll();
  }
}

init();
