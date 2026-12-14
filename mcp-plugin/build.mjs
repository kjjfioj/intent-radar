import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function renderCardHtml(bundleCode, { isPreview = false } = {}) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>意图校准雷达 V0.4 · 钢四透视收缩 × 卡片放大精读</title>
  <style>
    :root {
      --ir-bg: var(--color-background-primary, var(--card, #ffffff));
      --ir-bg-soft: var(--color-background-secondary, var(--background, #f6f4ed));
      --ir-ink: var(--color-text-primary, var(--foreground, #1e2321));
      --ir-ink-sec: var(--color-text-secondary, var(--muted-foreground, #525954));
      --ir-border: var(--color-border-primary, var(--card-border, #cfc8b8));
      --ir-font: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    html, body {
      background: transparent !important;
      color: var(--ir-ink);
      font-family: var(--ir-font);
      font-size: 12px;
      line-height: 1.35;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: antialiased;
    }

    button, input { font-family: inherit; font-size: 11.5px; color: inherit; }

    .ir-stack {
      position: relative;
      width: 100%;
      max-width: 780px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      background: transparent;
      padding: 2px 0;
    }

    .ir-stack.is-dragging-tag { user-select: none; }

    .ir-strings-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 28;
      overflow: visible;
    }

    /* ========== 上半：紧凑总控主卡片 ========== */
    .ir-master {
      background: var(--ir-bg);
      border: 1.5px solid var(--ir-border);
      border-radius: 11px;
      overflow: hidden;
      box-shadow: 0 3px 12px rgba(0, 0, 0, 0.06);
    }

    .ir-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 4px 10px;
      background: var(--ir-bg-soft);
      border-bottom: 1px dashed var(--ir-border);
      flex-wrap: wrap;
    }

    .ir-head-left { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }

    .ir-title-badge {
      padding: 1.5px 6px;
      border-radius: 4px;
      background: #1e2321;
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 700;
      flex-shrink: 0;
    }

    .ir-query { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }

    .ir-anchor {
      padding: 1px 6px;
      border-radius: 999px;
      background: #fef9db;
      border: 1px solid #e2d195;
      color: #5c4916;
      font-size: 10.5px;
      font-weight: 700;
      flex-shrink: 0;
    }

    .ir-loading {
      display: none;
      padding: 1px 6px;
      border-radius: 999px;
      background: #dbeafe;
      color: #1d4ed8;
      font-size: 10.5px;
      font-weight: 700;
      flex-shrink: 0;
    }

    .mode-pills {
      display: inline-flex;
      background: var(--ir-bg);
      border: 1px solid var(--ir-border);
      border-radius: 5px;
      padding: 1.5px;
      gap: 2px;
      flex-shrink: 0;
    }

    .mode-pill {
      padding: 1.5px 7px;
      border: none;
      border-radius: 4px;
      background: transparent;
      font-size: 11px;
      font-weight: 600;
      color: var(--ir-ink-sec);
      cursor: pointer;
    }

    .mode-pill.active { background: #1e2321; color: #ffffff; }

    .ir-master-body {
      display: grid;
      grid-template-columns: 246px minmax(0, 1fr);
      align-items: stretch;
    }

    @media (max-width: 600px) {
      .ir-master-body { grid-template-columns: 1fr; }
      .ir-left { border-right: none !important; border-bottom: 1px dashed var(--ir-border); }
    }

    .ir-left {
      position: relative;
      padding: 3px 8px 5px;
      border-right: 1px dashed var(--ir-border);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
    }

    .tri-drop-hint {
      position: absolute;
      top: 4px;
      left: 50%;
      transform: translateX(-50%);
      padding: 2px 8px;
      border-radius: 999px;
      background: #15803d;
      color: #ffffff;
      font-size: 10.5px;
      font-weight: 700;
      z-index: 10;
      white-space: nowrap;
      pointer-events: none;
    }

    .tri-svg { width: 100%; max-width: 224px; height: 112px; overflow: visible; user-select: none; }
    .tri-hit-poly { cursor: crosshair; }
    .pushpin-group { cursor: grab; transition: transform 0.16s ease-out; }
    .pushpin-group.is-dragging { cursor: grabbing; transition: none; }

    .weights-pill {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 2px 5px;
      padding: 2px 6px;
      border-radius: 7px;
      background: var(--ir-bg-soft);
      border: 1px solid var(--ir-border);
      font-size: 10.5px;
      color: var(--ir-ink-sec);
      width: 100%;
    }

    .badge-mode {
      padding: 0 5px;
      border-radius: 999px;
      background: #dcfce7;
      color: #166534;
      font-weight: 700;
      font-size: 10px;
    }

    .ir-right { padding: 5px 10px; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .ir-right-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .pin-tabs { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }

    .pin-tab {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 7px;
      border-radius: 999px;
      border: 1.5px solid var(--ir-border);
      background: var(--ir-bg);
      cursor: pointer;
      font-size: 11px;
    }

    .pin-tab.active { font-weight: 700; }
    .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }

    .btn-ghost {
      padding: 2px 7px;
      border-radius: 5px;
      border: 1px solid var(--ir-border);
      background: var(--ir-bg);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    .btn-ghost:hover { border-color: var(--ir-ink); }

    .chain-bar {
      padding: 4px 7px;
      border-radius: 6px;
      background: var(--ir-bg-soft);
      border: 1px solid var(--ir-border);
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .chain-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .chain-flow { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; font-size: 11px; min-width: 0; }

    .chain-chip {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 1px 5px;
      border-radius: 4px;
      background: var(--ir-bg);
      border: 1px solid var(--ir-border);
      font-weight: 700;
      white-space: nowrap;
    }

    .chain-chip small { font-size: 9.5px; color: var(--ir-ink-sec); font-weight: 600; }
    .chain-arr { font-size: 10.5px; color: var(--ir-ink-sec); font-weight: 600; }
    .cov-ratio { font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; color: var(--ir-ink-sec); white-space: nowrap; }

    .cov-bar { height: 5px; border-radius: 999px; background: rgba(0, 0, 0, 0.08); overflow: hidden; }
    .cov-fill { height: 100%; border-radius: 999px; transition: width 0.2s ease; }

    .target-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 5px; }
    @media (max-width: 480px) { .target-grid { grid-template-columns: 1fr; } }

    .tg-cell {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      padding: 2px 5px;
      border-radius: 4px;
      background: var(--ir-bg-soft);
      border: 1px solid var(--ir-border);
      font-size: 11px;
      min-width: 0;
    }

    .tg-cell.is-gap { background: rgba(239, 68, 68, 0.08); border: 1px dashed #f87171; }
    .tg-left { display: flex; align-items: center; gap: 3px; min-width: 0; flex: 1; }
    .tg-name { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tg-prov { font-size: 10px; color: var(--ir-ink-sec); font-weight: 600; max-width: 78px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex-shrink: 0; }

    .btn-gap-split {
      padding: 0 5px;
      border-radius: 999px;
      border: 1px dashed #b91c1c;
      background: var(--ir-bg);
      color: #b91c1c;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
    }

    .ir-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 4px 10px;
      background: var(--ir-bg-soft);
      border-top: 1px dashed var(--ir-border);
      flex-wrap: wrap;
    }

    .foot-status { font-size: 11px; color: var(--ir-ink-sec); font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .foot-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 2.5px 9px;
      border-radius: 5px;
      border: 1px solid #15803d;
      background: #15803d;
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
    }

    /* ========== 《钢四》透视缩放控制条（无背景透明嵌在卡片与沙盘之间） ========== */
    .cam-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 3px 10px;
      border-radius: 8px;
      background: var(--ir-bg);
      border: 1px solid var(--ir-border);
      font-size: 11px;
      flex-wrap: wrap;
    }

    .cam-slider-wrap {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }

    .cam-slider-wrap input[type="range"] {
      width: 106px;
      accent-color: #15803d;
      cursor: pointer;
    }

    .cam-hint { font-size: 10px; color: var(--ir-ink-sec); }

    .cam-btns { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }

    .cam-btn {
      padding: 1.5px 7px;
      border-radius: 5px;
      border: 1px solid var(--ir-border);
      background: var(--ir-bg-soft);
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    .cam-btn:hover { border-color: var(--ir-ink); }
    .cam-btn.active { background: #1e2321; color: #ffffff; border-color: #1e2321; }

    /* ========== 下半：《钢四》式透明上下透视叠层十字便签图 ========== */
    .boards-stage {
      position: relative;
      width: 100%;
      height: 446px;
      background: transparent;
      overflow: visible;
    }

    .ir-board {
      position: absolute;
      left: 50%;
      top: 50%;
      display: flex;
      flex-direction: column;
      border-radius: 10px;
      border: 1.5px solid var(--ir-border);
      overflow: hidden;
      box-shadow: 0 12px 26px rgba(30, 35, 33, 0.14);
      transform-origin: 50% 50%;
      transition:
        transform 0.34s cubic-bezier(0.22, 1, 0.36, 1),
        width 0.34s cubic-bezier(0.22, 1, 0.36, 1),
        height 0.34s cubic-bezier(0.22, 1, 0.36, 1),
        opacity 0.25s ease;
    }

    .ir-board.is-flat {
      box-shadow: 0 10px 28px rgba(30, 35, 33, 0.18);
    }

    .ir-board.theme-core { background: rgba(253, 250, 240, 0.97); border-color: #c2b38a; color: #1e2321; }
    .ir-board.theme-prune { background: rgba(243, 250, 246, 0.97); border-color: #8cb99f; color: #1e2321; }
    .ir-board.theme-capture { background: rgba(242, 248, 254, 0.97); border-color: #8eb0d3; color: #1e2321; }
    .ir-board.theme-extra { background: rgba(247, 244, 254, 0.97); border-color: #b4a3d8; color: #1e2321; }

    .b-head {
      height: 28px;
      padding: 0 9px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      border-bottom: 1px dashed rgba(100, 95, 80, 0.3);
      flex-shrink: 0;
    }

    .b-head-left { display: flex; align-items: center; gap: 5px; min-width: 0; }
    .b-badge { padding: 1px 6px; border-radius: 4px; background: #1e2321; color: #ffffff; font-size: 10px; font-weight: 700; flex-shrink: 0; }
    .b-title { font-weight: 700; font-size: 11.5px; white-space: nowrap; }
    .b-hint { font-size: 10px; color: #68706a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .btn-zoom-layer {
      padding: 1px 7px;
      border-radius: 4px;
      border: 1px solid #8d8677;
      background: #ffffff;
      color: #1e2321;
      font-size: 10.5px;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
    }

    .btn-zoom-layer:hover { background: #1e2321; color: #ffffff; }

    .b-body { flex: 1; display: flex; min-height: 0; }

    .b-rail {
      width: 152px;
      flex-shrink: 0;
      padding: 4px;
      border-right: 1px dashed rgba(100, 95, 80, 0.32);
      background: rgba(255, 255, 255, 0.56);
      display: flex;
      flex-direction: column;
      gap: 3px;
      overflow-y: auto;
      transition: background 0.14s ease, outline 0.14s ease;
    }

    .ir-board.is-flat .b-rail { width: 166px; padding: 5px; gap: 4px; }

    .b-rail.is-drop-hover {
      background: #dcfce7;
      outline: 2px dashed #15803d;
      outline-offset: -3px;
    }

    .rail-head { font-size: 10px; font-weight: 700; color: #68706a; padding: 0 2px; }

    .rail-tag {
      display: flex;
      align-items: center;
      gap: 3px;
      padding: 2px 4px;
      border-radius: 5px 2px 2px 5px;
      background: #ffffff;
      border: 1px solid #d5cfc2;
      border-right-width: 3px;
      font-size: 10.5px;
      cursor: grab;
    }

    .rail-tag:active { cursor: grabbing; }
    .rail-tag.is-drag-source { opacity: 0.35; }
    .rail-tag.hit-full { background: #f0fdf4; border-right-color: #15803d; }
    .rail-tag.hit-part { background: #fffbeb; border-right-color: #d97706; }
    .rail-tag.hit-miss { background: #fff5f5; border-style: dashed; border-color: #f87171; border-right: 3px solid #dc2626; }

    .c-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      border: 1px solid rgba(0, 0, 0, 0.08);
      font-size: 8px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .c-A { background: #fef3c7; color: #b45309; }
    .c-B { background: #e0e7ff; color: #3730a3; }
    .c-C { background: #dcfce7; color: #166534; }

    .rt-txt { flex: 1; min-width: 0; font-weight: 600; white-space: normal; word-break: break-word; line-height: 1.15; cursor: grab; }

    .rt-mv, .rt-del {
      width: 14px;
      height: 14px;
      border: none;
      border-radius: 3px;
      background: rgba(0, 0, 0, 0.05);
      color: #4a524d;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
    }

    .rt-mv:hover { background: #15803d; color: #ffffff; }
    .rt-del { background: transparent; color: #8d8677; }
    .rt-del:hover { color: #b91c1c; }

    .rt-edit-input {
      width: 100%;
      border: none;
      border-bottom: 1.5px solid #1e2321;
      background: transparent;
      outline: none;
      font-size: 10.5px;
      font-weight: 600;
    }

    .rail-add-box { display: flex; flex-direction: column; gap: 3px; padding: 3px; border-radius: 5px; background: #ffffff; border: 1px dashed #8d8677; }
    .btn-sug { border: 1px solid #d5cfc2; background: #f8f6f0; border-radius: 4px; padding: 2px 4px; font-size: 10px; text-align: left; cursor: pointer; }
    .btn-sug:hover { background: #dcfce7; border-color: #15803d; }

    .btn-add-tag {
      padding: 2px 5px;
      border-radius: 4px;
      border: 1px dashed #8d8677;
      background: rgba(255, 255, 255, 0.72);
      font-size: 10px;
      font-weight: 600;
      cursor: pointer;
      width: 100%;
      text-align: center;
    }

    .btn-add-tag:hover { background: #ffffff; border-style: solid; }

    .b-stage { position: relative; flex: 1; min-width: 0; overflow: hidden; }
    .axis-h { position: absolute; left: 0; right: 0; top: 50%; border-top: 1px dashed rgba(100, 95, 80, 0.35); pointer-events: none; }
    .axis-v { position: absolute; top: 0; bottom: 0; left: 50%; border-left: 1px dashed rgba(100, 95, 80, 0.35); pointer-events: none; }

    .quad-lbl { position: absolute; font-size: 9.5px; font-weight: 600; color: #78807a; pointer-events: none; z-index: 1; }
    .quad-lbl.tl { left: 6px; top: 3px; }
    .quad-lbl.tr { right: 6px; top: 3px; }
    .quad-lbl.bl { left: 6px; bottom: 3px; }
    .quad-lbl.br { right: 6px; bottom: 3px; }

    .notes-layer { position: absolute; inset: 0; z-index: 2; }

    .sticky-note {
      position: absolute;
      transform: translate(-50%, -50%);
      border-radius: 6px;
      border: 1.5px solid #e2d195;
      background: #fff9db;
      padding: 3px 5px;
      cursor: pointer;
      box-shadow: 0 2px 5px rgba(30, 35, 33, 0.08);
      transition: transform 0.14s ease, box-shadow 0.14s ease;
    }

    .theme-prune .sticky-note { background: #eaf7ef; border-color: #aad4b9; }
    .theme-capture .sticky-note { background: #ebf4fc; border-color: #adcbe8; }
    .theme-extra .sticky-note { background: #f3efff; border-color: #c5b6e8; }
    .sticky-note.is-anchor { background: #fffef7; border-style: solid; }
    .sticky-note:hover { z-index: 12; transform: translate(-50%, -52%) scale(1.03); box-shadow: 0 5px 12px rgba(0,0,0,0.14); }

    .note-hole {
      position: absolute;
      left: 50%;
      top: -4px;
      transform: translateX(-50%);
      width: 6.5px;
      height: 6.5px;
      border-radius: 50%;
      border: 1.5px solid #8d8677;
      background: #ffffff;
    }

    .note-eyelet {
      position: absolute;
      left: 50%;
      bottom: -3px;
      transform: translateX(-50%);
      width: 5px;
      height: 5px;
      border-radius: 50%;
      opacity: 0;
      pointer-events: none;
    }

    .n-top { display: flex; align-items: center; justify-content: space-between; gap: 2px; }
    .n-name { font-size: 10.5px; font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; flex: 1; }
    .n-actions { display: inline-flex; align-items: center; gap: 2px; flex-shrink: 0; }
    .n-badge { padding: 0 3px; border-radius: 3px; background: #2b312e; color: #ffffff; font-size: 8.5px; font-weight: 700; }

    .btn-zoom-note {
      width: 16px;
      height: 15px;
      padding: 0;
      border-radius: 3px;
      border: 1px solid rgba(0, 0, 0, 0.14);
      background: rgba(255, 255, 255, 0.85);
      font-size: 9px;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .btn-zoom-note:hover { background: #1e2321; color: #ffffff; border-color: #1e2321; }

    .n-pips-row { display: flex; align-items: center; justify-content: space-between; gap: 3px; margin-top: 2px; }
    .pips { display: flex; gap: 2px; }
    .pip { width: 7px; height: 3.5px; border-radius: 2px; background: rgba(0, 0, 0, 0.12); }
    .pip.full { background: #15803d; }
    .pip.part { background: #d97706; }
    .n-cnt { font-family: var(--font-mono); font-size: 9px; color: #525954; font-weight: 700; }

    .n-intro {
      margin-top: 2px;
      font-size: 9.5px;
      color: #4a524d;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .n-chips { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; margin-top: 2px; }

    .n-chip {
      font-size: 9px;
      padding: 0 3px;
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.72);
      border: 1px solid rgba(0, 0, 0, 0.08);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .n-chip.strong { background: #dcfce7; border-color: #86efac; color: #14532d; font-weight: 600; }

    /* 底部拖入新拆层落区 */
    .new-layer-dropzone {
      padding: 4px 10px;
      border-radius: 8px;
      border: 1.5px dashed #8d8677;
      background: var(--ir-bg);
      color: var(--ir-ink-sec);
      font-size: 11px;
      font-weight: 600;
      text-align: center;
      cursor: pointer;
      transition: background 0.14s ease, border-color 0.14s ease;
    }

    .new-layer-dropzone:hover,
    .new-layer-dropzone.is-drop-hover {
      background: #dcfce7;
      border-color: #15803d;
      color: #14532d;
    }

    .new-layer-dropzone.is-maxed { cursor: default; opacity: 0.78; }

    /* ========== 单项目卡片放大精读弹层（Spotlight Zoom Modal） ========== */
    .sp-backdrop {
      position: fixed;
      inset: 0;
      z-index: 80;
      background: rgba(20, 24, 22, 0.45);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 14px;
    }

    .sp-card {
      width: 100%;
      max-width: 680px;
      max-height: 94%;
      overflow-y: auto;
      background: #ffffff;
      color: #1e2321;
      border: 1.5px solid #8d8677;
      border-radius: 12px;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.25);
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }

    .sp-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; border-bottom: 1px dashed #d5cfc2; padding-bottom: 7px; }
    .sp-title-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
    .sp-title { font-size: 15px; font-weight: 800; }
    .sp-pill { padding: 1px 7px; border-radius: 999px; background: #f3f0e8; border: 1px solid #d5cfc2; font-size: 10.5px; font-weight: 600; color: #4a524d; }
    .sp-close { border: 1px solid #d5cfc2; background: #faf8f3; border-radius: 6px; width: 24px; height: 24px; font-weight: 700; cursor: pointer; flex-shrink: 0; }
    .sp-close:hover { background: #1e2321; color: #ffffff; }

    .sp-intro { font-size: 12.5px; color: #343b37; line-height: 1.5; background: #faf8f3; padding: 7px 9px; border-radius: 7px; border: 1px solid #ebe6da; }

    .sp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    @media (max-width: 560px) { .sp-grid { grid-template-columns: 1fr; } }
    .sp-col { display: flex; flex-direction: column; gap: 8px; min-width: 0; }

    .sp-sec { display: flex; flex-direction: column; gap: 4px; }
    .sp-sec-title { font-size: 11.5px; font-weight: 700; }
    .sp-ul { padding-left: 16px; font-size: 11.5px; color: #343b37; display: flex; flex-direction: column; gap: 3px; }
    .sp-bestfor { padding: 6px 8px; border-radius: 6px; background: #f0fdf4; border: 1px solid #bbf7d0; font-size: 11.5px; color: #14532d; }

    .sp-sup-list { display: flex; flex-direction: column; gap: 4px; }
    .sp-sup-row { display: grid; grid-template-columns: minmax(0, 1fr) 72px 58px; align-items: center; gap: 6px; font-size: 11px; }
    .sp-sup-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
    .sp-sup-bar { height: 6px; border-radius: 999px; background: #eae6dc; overflow: hidden; }
    .sp-sup-txt { font-size: 10.5px; font-weight: 700; text-align: right; white-space: nowrap; }

    .sp-links-list { display: flex; flex-direction: column; gap: 4px; }
    .sp-link-item { font-size: 11px; padding: 4px 6px; border-radius: 5px; background: #f8f6f0; border: 1px solid #e6e1d5; }
    .sp-link-mode { display: inline-block; padding: 0 4px; border-radius: 3px; background: #1e2321; color: #ffffff; font-size: 9.5px; font-weight: 700; margin-right: 3px; }

    .sp-foot { display: flex; align-items: center; justify-content: flex-end; gap: 6px; border-top: 1px dashed #d5cfc2; padding-top: 8px; flex-wrap: wrap; }

    /* 跟随鼠标的实体悬浮拖影 */
    .drag-ghost {
      position: fixed;
      z-index: 9999;
      pointer-events: none;
      padding: 4px 10px;
      border-radius: 6px;
      background: #ffffff;
      border: 2px solid #15803d;
      box-shadow: 0 8px 18px rgba(0, 0, 0, 0.18);
      font-size: 11.5px;
      font-weight: 700;
      color: #1e2321;
      transform: rotate(-2deg);
      white-space: nowrap;
    }
  </style>
</head>
<body>
  <div class="ir-stack" id="irStack">
    <svg class="ir-strings-svg" id="stringsSvg" xmlns="http://www.w3.org/2000/svg"></svg>

    <div class="ir-master">
      <header class="ir-head">
        <div class="ir-head-left">
          <span class="ir-title-badge">📍 意图校准雷达</span>
          <span class="ir-query" id="qText"></span>
          <span class="ir-anchor" id="anchorBadge"></span>
          <span class="ir-loading" id="loadingBadge">重算中…</span>
        </div>
        <div class="mode-pills">
          <button type="button" class="mode-pill active" id="btnModeCombo">🪜 多层互补</button>
          <button type="button" class="mode-pill" id="btnModeSingle">📑 单页集中</button>
        </div>
      </header>

      <div class="ir-master-body">
        <div class="ir-left">
          <div class="tri-drop-hint" id="triDropHint" style="display:none;"></div>
          <svg class="tri-svg" id="triSvg" viewBox="0 0 320 178" xmlns="http://www.w3.org/2000/svg"></svg>
          <div class="weights-pill" id="weightsReadout"></div>
        </div>

        <div class="ir-right">
          <div class="ir-right-top">
            <div class="pin-tabs" id="pinTabs"></div>
            <button type="button" class="btn-ghost" id="btnToggleOrange">+ 橙钉对比</button>
          </div>
          <div class="chain-bar" id="chainBar"></div>
          <div class="target-grid" id="targetGrid"></div>
        </div>
      </div>

      <footer class="ir-foot">
        <span class="foot-status" id="footerNote"></span>
        <div class="foot-actions">
          <button type="button" class="btn-ghost" id="btnCopySummary">📋 复制</button>
          <button type="button" class="btn-ghost" id="btnDrillAnchor" style="display:none;">🔍 以此锚点深挖</button>
          <button type="button" class="btn-ghost" id="btnAttachCtx" style="display:none;">📎 挂上下文</button>
          <button type="button" class="btn-primary" id="btnSendConfirm" style="display:none;">✅ 按此方案继续</button>
        </div>
      </footer>
    </div>

    <div class="cam-bar">
      <div class="cam-slider-wrap">
        <span>🔭 透视收缩：</span>
        <span>高空</span>
        <input type="range" id="camZoomSlider" min="0" max="100" value="22" />
        <span>贴近</span>
        <span class="cam-hint">(按住Ctrl/Shift滚轮可推拉)</span>
      </div>
      <div class="cam-btns" id="camLayerBtns"></div>
    </div>

    <div class="boards-stage" id="boardsStage"></div>

    <div class="new-layer-dropzone" id="newLayerDropZone" data-drop-new-layer="true">
      + 拖动任意边框标签到此处 → 拆出第 3 层新十字图（点便签 🔍 可放大精读）
    </div>

    <div class="sp-backdrop" id="noteZoomModal" style="display:none;"></div>
  </div>

  ${isPreview ? "<script>window.__INTENT_RADAR_PREVIEW__ = true;</script>" : ""}
  <script>${bundleCode}</script>
</body>
</html>
`;
}

async function main() {
  const result = await build({
    entryPoints: [path.join(__dirname, "src", "card.js")],
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    target: ["es2022"],
    minify: true
  });

  const bundleCode = result.outputFiles[0].text;
  const distDir = path.join(__dirname, "dist");
  await fs.mkdir(distDir, { recursive: true });

  const mcpHtml = renderCardHtml(bundleCode, { isPreview: false });
  await fs.writeFile(path.join(distDir, "card.html"), mcpHtml, "utf-8");

  const previewHtml = renderCardHtml(bundleCode, { isPreview: true });
  await fs.writeFile(path.join(distDir, "card-preview.html"), previewHtml, "utf-8");

  console.log(`BUILT_OK V0.4 dist=${Buffer.byteLength(mcpHtml)} bytes, preview=${Buffer.byteLength(previewHtml)} bytes`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
