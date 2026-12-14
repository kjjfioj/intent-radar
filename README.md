# 意图校准雷达（Intent Calibration Radar）

本仓库包含两条完整产物线及从 **V4.2 → V5.3 → MCP App V0.4** 的完整 Git 历史提交与标签：

## 目录结构与前端设计入口

1. **单文件网页版原型（`index.html`）**
   - 浏览器双击即可离线打开。
   - **前端结构 / 样式 / 交互全在同一个文件**，当前 `HEAD` 对应 **V5.3（顶部唯一总控主卡片 + 全宽透视沙盘）**。

2. **Antigravity MCP App 内联嵌入式插件（`mcp-plugin/`，对应 V0.4）**
   - `mcp-plugin/build.mjs`：**HTML 结构与全部 CSS 样式模板**（透明无底图嵌入、总控主卡片、透视缩放条、十字便签图、单项目放大精读弹窗）。改 UI/视觉风格主要改这里！
   - `mcp-plugin/src/card.js`：**前端交互与渲染逻辑**（不可能三角重心换算、Pointer-Events 标签拖拽引擎、`《钢四》`透视缩放、单项目放大精读弹窗、SVG 挂线计算）。
   - `mcp-plugin/src/default-data.mjs`：**默认搜索池数据**（18 个候选项目 + `posX`/`posY` + `pros`/`cons`/`bestFor` + `links`）。
   - `mcp-plugin/server.mjs`：MCP Server 入口（提供 `show_intent_radar` 聊天内联与 `open_intent_radar_pane` 右侧边栏入口）。
   - `mcp-plugin/dist/card-preview.html`：打包出来的免宿主本地预览版（双击就能在浏览器里直接试前端效果）。

## 本地修改前端 & 预览步骤

```bash
cd mcp-plugin
npm install
npm run build
```

执行 `npm run build` 后：
- 直接用浏览器打开 `mcp-plugin/dist/card-preview.html` 即可免宿主调试前端样式与交互；
- 若要把改动同步到本机已装的 Antigravity 插件，把打包产物覆盖回 `C:\Users\23095\.gemini\config\plugins\intent-radar\` 后在插件设置里刷新 MCP 即可。

## Git 版本标签速查

- `v4.2-archive`（分支 `archive/v4.2-flat-canvas`）：黑白工程线框线索墙
- `v5.0-exp`：浅色软木便签板 + 不可能三角图钉 + 透视展开初版
- `v5.1-search-pool`：日常搜索池 + 场景切换
- `v5.2-border-tabs`：左边框靶心书签 + 自由拆层/单页集中
- `v5.3-master-card`：顶部唯一居中总控主卡片 + 全宽沙盘
- `v5.4-mcp-app-v0.4`：含完整 MCP App V0.4（透明嵌入 + 钢四透视收缩 + 真拖拽 + 单卡片放大精读）
