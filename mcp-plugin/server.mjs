import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  registerAppTool,
  registerAppResource,
  RESOURCE_MIME_TYPE
} from "@modelcontextprotocol/ext-apps/server";
import { normalizeRadarPayload, formatFallbackMarkdown } from "./src/default-data.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_URI = "ui://intent-radar/card.html";
const CARD_HTML_PATH = path.join(__dirname, "dist", "card.html");

const server = new McpServer({
  name: "intent-radar",
  version: "0.4.0"
});

const cornerSchema = z.object({
  id: z.enum(["A", "B", "C"]).optional(),
  symbol: z.string().optional(),
  short: z.string(),
  title: z.string().optional(),
  color: z.string().optional()
});

const targetSchema = z.object({
  id: z.string().optional(),
  text: z.string(),
  corner: z.enum(["A", "B", "C"]).optional(),
  layerId: z.string().optional()
});

const layerSchema = z.object({
  id: z.string(),
  label: z.string(),
  quads: z
    .object({
      tl: z.string().optional(),
      tr: z.string().optional(),
      bl: z.string().optional(),
      br: z.string().optional()
    })
    .optional()
});

const candidateSchema = z.object({
  id: z.string(),
  layerId: z.string().optional(),
  name: z.string(),
  isAnchor: z.boolean().optional(),
  posX: z.number().min(-1).max(1).optional().describe("十字图横轴(-1重折腾 ~ +1零折腾)"),
  posY: z.number().min(-1).max(1).optional().describe("十字图纵轴(-1轻量 ~ +1深能力)"),
  ease: z.number().min(-1).max(1).optional(),
  cost: z.string().optional(),
  deploy: z.string().optional(),
  intro: z.string().optional(),
  pros: z.array(z.string()).optional(),
  cons: z.array(z.string()).optional(),
  bestFor: z.string().optional(),
  supply: z.record(z.string(), z.number().min(0).max(3)).optional()
});

const linkSchema = z.object({
  from: z.string(),
  to: z.string(),
  mode: z.enum(["mcp", "api", "semi", "manual", "unknown"]).optional(),
  text: z.string().optional()
});

const radarInputSchema = z.object({
  query: z.string().optional().describe("一句话复述用户的模糊需求"),
  anchorName: z.string().optional().describe("起点锚点项目名"),
  mode: z.enum(["combo", "single"]).optional().describe("combo=双层互补，single=单页集中凑合"),
  corners: z.array(cornerSchema).optional().describe("3个互相制约的三角顶点 A/B/C"),
  targets: z.array(targetSchema).optional().describe("5~6个大白话需求靶心"),
  layers: z.array(layerSchema).optional().describe("1~2个互补环节十字表"),
  candidates: z.array(candidateSchema).optional().describe("候选项目清单、十字坐标与供给度(0~3)"),
  links: z.array(linkSchema).optional().describe("跨环节衔接方式"),
  defaultGreenIds: z.array(z.string()).optional().describe("默认绿图钉选中的项目ID列表"),
  defaultOrangeIds: z.array(z.string()).optional().describe("默认橙图钉对比的项目ID列表")
});

async function handleShowRadar(args = {}) {
  const payload = normalizeRadarPayload(args);
  return {
    content: [
      {
        type: "text",
        text: formatFallbackMarkdown(payload)
      }
    ],
    structuredContent: payload
  };
}

registerAppResource(
  server,
  "Intent Radar Embedded View",
  APP_URI,
  {
    description: "无背景透明嵌入式意图校准雷达：顶部总控主卡片 + 动态交互十字便签图与立体吊线",
    _meta: {
      ui: {
        prefersBorder: false
      }
    }
  },
  async () => {
    const html = await fs.readFile(CARD_HTML_PATH, "utf-8");
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: {
            ui: {
              prefersBorder: false
            }
          }
        }
      ]
    };
  }
);

registerAppTool(
  server,
  "show_intent_radar",
  {
    title: "聊天内联弹出意图校准雷达",
    description:
      "在聊天流中透明嵌入“顶部总控主卡片 + 动态交互十字便签图”（无背景画布）。支持拖图钉、点选十字图便签、挪动边框靶心与一键回传对话继续。传入 {} 即加载默认日常搜索池。",
    inputSchema: radarInputSchema,
    _meta: {
      ui: {
        resourceUri: APP_URI
      }
    }
  },
  handleShowRadar
);

registerAppTool(
  server,
  "open_intent_radar_pane",
  {
    title: "侧边栏常驻打开意图校准雷达",
    description:
      "在右侧边栏常驻打开并原地动态刷新“顶部主卡片 + 动态十字便签图”，适合一边在左侧持续聊天一边在右侧动态调参对照。",
    inputSchema: radarInputSchema,
    _meta: {
      ui: {
        resourceUri: APP_URI
      },
      "com.google.antigravity/ui": {
        entrypoints: [
          {
            type: "aux_pane",
            title: "意图校准雷达"
          }
        ]
      }
    }
  },
  handleShowRadar
);

const transport = new StdioServerTransport();
await server.connect(transport);
