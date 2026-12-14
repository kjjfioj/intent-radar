export const DEFAULT_RADAR_DATA = {
  query: "想搭一套日常信息搜索与收集组合，破除信息茧房并找回对信息的掌握感",
  anchorName: "OpenBiliClaw",
  mode: "combo",
  corners: [
    { id: "A", symbol: "▲", short: "零折腾开箱", title: "省心开箱 · 无广告即用", color: "#b45309" },
    { id: "B", symbol: "◀", short: "广度破茧", title: "全网雷达 · 跨平台破茧", color: "#3730a3" },
    { id: "C", symbol: "▶", short: "深度沉淀", title: "抽丝剥茧 · 沉淀掌控", color: "#166534" }
  ],
  targets: [
    { id: "t1", text: "零折腾开箱即用", corner: "A", layerId: "layer_prune" },
    { id: "t2", text: "无广告去营销噪音", corner: "A", layerId: "layer_core" },
    { id: "t3", text: "跨平台破信息茧房", corner: "B", layerId: "layer_core" },
    { id: "t4", text: "全网冷门原帖深搜", corner: "B", layerId: "layer_core" },
    { id: "t5", text: "抽丝剥茧看脉络", corner: "C", layerId: "layer_prune" },
    { id: "t6", text: "长期沉淀复盘掌控", corner: "C", layerId: "layer_prune" }
  ],
  suggestTargets: [
    { text: "关键词实时告警推送", corner: "B" },
    { text: "纯免费开源本地可控", corner: "C" }
  ],
  layers: [
    {
      id: "layer_core",
      label: "第1层 · 信息入口与雷达",
      quads: {
        tl: "↖ 偏折腾 · 广度破茧/原帖",
        tr: "↗ 零折腾 · 一站式实时看",
        bl: "↙ 重自托管 · 万物皆可订阅",
        br: "↘ 极简无算法热榜"
      }
    },
    {
      id: "layer_prune",
      label: "第2层 · 脉络深挖与沉淀",
      quads: {
        tl: "↖ 重型多Agent自动深研",
        tr: "↗ 轻量免库脉络分析/问答",
        bl: "↙ 自托管本地研读笔记本",
        br: "↘ 高亮稍后读 / 纯手写复盘"
      }
    }
  ],
  extraLayerTemplates: [
    {
      id: "layer_capture",
      label: "第3层 · 精准深搜与网页监控",
      quads: {
        tl: "↖ 自托管防丢快照剪藏",
        tr: "↗ 自然语言秒出引用深搜",
        bl: "↙ 自定义网页变动监控流",
        br: "↘ 商业纯净无广告搜索"
      }
    },
    {
      id: "layer_extra",
      label: "第4层 · 专属补位对照盘",
      quads: {
        tl: "↖ 偏折腾 · 强定制",
        tr: "↗ 零折腾 · 开箱即用",
        bl: "↙ 自托管 · 高掌控",
        br: "↘ 极简轻量"
      }
    }
  ],
  candidates: [
    {
      id: "openbiliclaw",
      layerId: "layer_core",
      name: "OpenBiliClaw",
      isAnchor: true,
      posX: 0.0,
      posY: 0.0,
      ease: 0.15,
      cost: "免费开源",
      deploy: "本地轻量运行",
      intro: "免费开源本地部署，跨 14 平台主动破茧抓一手热点与非算法源。",
      pros: [
        "主动跨 14 个平台抓一手动态，天然绕开单一平台推荐算法茧房",
        "本地跑、数据与订阅源完全归自己管，直接吐出 Markdown/JSON 方便接下游"
      ],
      cons: [
        "需要本机配好运行环境并维护抓取频率，不如在线客户端打开即看",
        "本身偏向“抓回来”，跨期长脉络梳理需配 SurfSense 等第2层工具"
      ],
      bestFor: "适合想打破平台投喂、保留一手热点掌控权的折腾型用户",
      supply: {
        "跨平台破信息茧房": 3,
        "全网冷门原帖深搜": 2,
        "无广告去营销噪音": 2,
        "关键词实时告警推送": 2,
        "纯免费开源本地可控": 3,
        "零折腾开箱即用": 1,
        "抽丝剥茧看脉络": 1,
        "长期沉淀复盘掌控": 1
      }
    },
    {
      id: "folo",
      layerId: "layer_core",
      name: "Folo",
      posX: 0.76,
      posY: 0.62,
      ease: 0.82,
      cost: "基础免费·社区驱动",
      deploy: "零部署全端客户端",
      intro: "全端一站式信息订阅中枢，基础免费、界面清爽开箱即用。",
      pros: [
        "桌面端与移动端同步丝滑，别人配好的订阅清单可以直接抄作业",
        "把 RSS、社交媒体与播客收进同一收件箱，零服务器维护负担"
      ],
      cons: [
        "冷门原帖主动深搜能力有限，依赖你主动往里加订阅源",
        "深度跨期梳理需要导出或配合稍后读/本地知识库补位"
      ],
      bestFor: "最适合想零部署、每天像刷邮件一样清爽看全网订阅的人",
      supply: {
        "零折腾开箱即用": 3,
        "跨平台破信息茧房": 2,
        "无广告去营销噪音": 2,
        "关键词实时告警推送": 1,
        "纯免费开源本地可控": 1,
        "长期沉淀复盘掌控": 1,
        "抽丝剥茧看脉络": 0,
        "全网冷门原帖深搜": 1
      }
    },
    {
      id: "newsnow",
      layerId: "layer_core",
      name: "NewsNow",
      posX: 0.76,
      posY: -0.58,
      ease: 0.94,
      cost: "纯免费开源",
      deploy: "打开即用·可自托管",
      intro: "纯免费开源无算法实时热榜，打开网页秒刷全网热点。",
      pros: [
        "极简高颜值聚合几十个平台实时榜，不带任何个性化算计",
        "打开网页 1 秒扫完今日大事件，零配置成本"
      ],
      cons: [
        "只看实时热榜浅层标题，没有冷门长尾深搜与历史沉淀",
        "更像每日早报雷达，难以追某条冷门线索的长期演化"
      ],
      bestFor: "适合想 3 分钟快速对齐外部世界热点、不被算法裹挟的人",
      supply: {
        "零折腾开箱即用": 3,
        "无广告去营销噪音": 2,
        "跨平台破信息茧房": 2,
        "纯免费开源本地可控": 2,
        "全网冷门原帖深搜": 0,
        "抽丝剥茧看脉络": 0,
        "长期沉淀复盘掌控": 0
      }
    },
    {
      id: "inoreader",
      layerId: "layer_core",
      name: "Inoreader",
      posX: 0.28,
      posY: 0.74,
      ease: 0.78,
      cost: "基础免费·高阶订阅制",
      deploy: "云端SaaS零部署",
      intro: "老牌商业订阅器，零部署即用、关键词规则过滤与追踪极稳。",
      pros: [
        "过滤规则和关键词监听极其成熟，几千条订阅也能用规则清洗干净",
        "十年老牌云服务极稳，原生直连 Readwise 等各种下游"
      ],
      cons: [
        "高阶正则过滤、网页监控与全局搜索需要按年付费",
        "核心数据存在第三方云端，不属于本地私有控制"
      ],
      bestFor: "适合愿意用订阅费换取极高规则过滤稳定性与零维护的人",
      supply: {
        "零折腾开箱即用": 3,
        "跨平台破信息茧房": 2,
        "无广告去营销噪音": 2,
        "关键词实时告警推送": 3,
        "长期沉淀复盘掌控": 2,
        "抽丝剥茧看脉络": 1,
        "纯免费开源本地可控": 0
      }
    },
    {
      id: "trendradar",
      layerId: "layer_core",
      name: "TrendRadar",
      posX: -0.68,
      posY: 0.02,
      ease: -0.10,
      cost: "免费开源",
      deploy: "GitHub Actions / 本地部署",
      intro: "开源多源热点 AI 筛查与告警推送，需简单配置推送源。",
      pros: [
        "自带关键词盯梢与 AI 总结筛查，异常热点能主动推到微信/飞书",
        "可用 GitHub Actions 零服务器白嫖定时跑"
      ],
      cons: [
        "首次配置需要填环境变量和推送 Webhook",
        "偏向定时告警简报，深度交叉查证需要配下游分析工具"
      ],
      bestFor: "适合习惯让机器人按关键词定时喂简报、不想天天自己刷网页的人",
      supply: {
        "跨平台破信息茧房": 3,
        "关键词实时告警推送": 3,
        "无广告去营销噪音": 2,
        "纯免费开源本地可控": 2,
        "零折腾开箱即用": 1,
        "抽丝剥茧看脉络": 1,
        "全网冷门原帖深搜": 1
      }
    },
    {
      id: "rsshub-freshrss",
      layerId: "layer_core",
      name: "RSSHub + FreshRSS",
      posX: -0.72,
      posY: -0.68,
      ease: -0.65,
      cost: "纯免费开源",
      deploy: "Docker 自托管偏重",
      intro: "纯免费开源自托管组合，万物皆可转订阅，折腾偏重但掌控拉满。",
      pros: [
        "把没有 RSS 的网站/频道硬转成标准订阅流，真正做到万物可控",
        "零订阅费、零商业限制，历史条目全部留在自己硬盘/数据库里"
      ],
      cons: [
        "反爬规则常随目标站改版失效，需偶尔维护容器和路由",
        "对零基础用户折腾门槛偏高"
      ],
      bestFor: "适合有 VPS/NAS 且追求 100% 自主掌控与全网路由定制的硬核玩家",
      supply: {
        "跨平台破信息茧房": 3,
        "无广告去营销噪音": 3,
        "纯免费开源本地可控": 3,
        "关键词实时告警推送": 2,
        "长期沉淀复盘掌控": 2,
        "全网冷门原帖深搜": 2,
        "零折腾开箱即用": 0
      }
    },
    {
      id: "marginalia",
      layerId: "layer_core",
      name: "[冷门] Marginalia",
      posX: -0.72,
      posY: 0.68,
      ease: 0.65,
      cost: "纯免费公益",
      deploy: "零部署网页搜索",
      intro: "纯免费零部署搜索引擎，屏蔽 SEO 营销号，专搜个人独立原帖。",
      pros: [
        "天然降权重脚本/SEO 农场和商业大站，一搜全是手工个人博客与原帖",
        "无广告、无跟踪、打开网页就能用，发现冷门宝藏观点极强"
      ],
      cons: [
        "不是订阅推送工具，需要你主动去搜问题",
        "中文长尾索引量不如英文社区丰富"
      ],
      bestFor: "最适合厌倦主流搜索营销号、想挖独立思考原帖和冷门资料的人",
      supply: {
        "全网冷门原帖深搜": 3,
        "无广告去营销噪音": 3,
        "零折腾开箱即用": 3,
        "跨平台破信息茧房": 2,
        "纯免费开源本地可控": 1,
        "抽丝剥茧看脉络": 1,
        "长期沉淀复盘掌控": 0
      }
    },
    {
      id: "surfsense",
      layerId: "layer_prune",
      name: "SurfSense",
      posX: 0.68,
      posY: 0.48,
      ease: 0.65,
      cost: "免费开源",
      deploy: "Docker + 浏览器插件",
      intro: "本地知识库跨期对比与 AI 检索问答，把零散热点串成长期脉络。",
      pros: [
        "网页剪藏与本地文件混合检索，问一个老话题直接带出原文引用",
        "既能跑本地模型也能配主力 API，把第1层抓回来的碎片真正沉淀下来"
      ],
      cons: [
        "需要 Docker 跑向量库，首次配置比纯 SaaS 多一步",
        "只管消化与问答，不会主动替你满网盯新热榜"
      ],
      bestFor: "适合想建个人私有搜索问答库、把每天零散信息连成长期脉络的人",
      supply: {
        "抽丝剥茧看脉络": 3,
        "长期沉淀复盘掌控": 3,
        "纯免费开源本地可控": 2,
        "零折腾开箱即用": 2,
        "无广告去营销噪音": 2
      }
    },
    {
      id: "bettafish-skill",
      layerId: "layer_prune",
      name: "BettaFish-skill",
      posX: 0.36,
      posY: 0.54,
      ease: 0.62,
      cost: "免费开源技能",
      deploy: "即插即用 Agent Skill",
      intro: "免建库快速倒查事件前因与舆论演变脉络的轻量分析技能。",
      pros: [
        "不用建数据库就能针对单条热点/政策快速顺藤摸瓜查清来龙去脉",
        "和抓热点工具天然直连，看到一个词立刻深挖背景"
      ],
      cons: [
        "偏向单次即时深查，不会长期沉淀个人历史读过的所有资料",
        "结果质量依赖上游检索工具和当前对话上下文"
      ],
      bestFor: "适合“不想维护重型知识库、只求随时遇到线索一键挖深因”的用户",
      supply: {
        "抽丝剥茧看脉络": 3,
        "零折腾开箱即用": 2,
        "全网冷门原帖深搜": 2,
        "跨平台破信息茧房": 1,
        "无广告去营销噪音": 2,
        "长期沉淀复盘掌控": 1
      }
    },
    {
      id: "readwise-reader",
      layerId: "layer_prune",
      name: "Readwise Reader",
      posX: 0.74,
      posY: -0.34,
      ease: 0.86,
      cost: "付费订阅制",
      deploy: "全端开箱即用",
      intro: "付费全能稍后读与深度阅读高亮工具，批注复盘体验极顺手。",
      pros: [
        "把网页、PDF、Newsletter、RSS 全变成统一精读体验，划线回顾极其丝滑",
        "自动同步高亮笔记回 Obsidian/Notion，长期复盘无阻力"
      ],
      cons: [
        "月付成本较高，且数据托管在云端",
        "缺少多 Agent 自动化深挖推理"
      ],
      bestFor: "适合重度阅读长文章与 PDF、愿意花钱买极致精读和批注手感的人",
      supply: {
        "长期沉淀复盘掌控": 3,
        "零折腾开箱即用": 3,
        "无广告去营销噪音": 3,
        "抽丝剥茧看脉络": 2,
        "纯免费开源本地可控": 0
      }
    },
    {
      id: "deerflow",
      layerId: "layer_prune",
      name: "DeerFlow 2.0",
      posX: -0.68,
      posY: 0.52,
      ease: -0.45,
      cost: "免费开源·消耗Token",
      deploy: "Python/Docker 偏重",
      intro: "多 Agent 自动深搜与长报告研究流水线，部署偏重但挖得极深。",
      pros: [
        "多智能体自动拆子问题、交叉验证信源并输出带引用的结构化长研报",
        "适合做行业/政策/技术趋势深度对比研究"
      ],
      cons: [
        "部署配置较重且单次调研消耗 Token 和等待时间明显",
        "不适合当日常轻阅读器用"
      ],
      bestFor: "适合需要定时或按需生成深度长报告的研究型场景",
      supply: {
        "抽丝剥茧看脉络": 3,
        "全网冷门原帖深搜": 3,
        "跨平台破信息茧房": 2,
        "长期沉淀复盘掌控": 2,
        "纯免费开源本地可控": 2,
        "零折腾开箱即用": 0
      }
    },
    {
      id: "open-notebook",
      layerId: "layer_prune",
      name: "Open Notebook",
      posX: -0.56,
      posY: -0.44,
      ease: -0.32,
      cost: "免费开源",
      deploy: "Docker 本地自托管",
      intro: "开源版 NotebookLM，本地喂入多篇资料对比问答、提炼脉络。",
      pros: [
        "把一组 PDF、网页或文档塞进同一个研究笔记本里做引用对比问答",
        "100% 本地开源可控，不怕云服务关停或隐私泄露"
      ],
      cons: [
        "需要手工建本子并导入资料，自动化实时摄入略弱",
        "界面交互不如商用 SaaS 细腻"
      ],
      bestFor: "适合围绕一个个专题建本地资料本、反复对比深读的用户",
      supply: {
        "抽丝剥茧看脉络": 3,
        "长期沉淀复盘掌控": 3,
        "纯免费开源本地可控": 3,
        "零折腾开箱即用": 1
      }
    },
    {
      id: "local-md",
      layerId: "layer_prune",
      name: "本地 Markdown 复盘流",
      posX: 0.10,
      posY: -0.56,
      ease: 0.30,
      cost: "纯免费",
      deploy: "本地文件夹·极简掌控",
      intro: "Obsidian / 双链纯文本沉淀核心结论，完全由自己掌控不过时。",
      pros: [
        "纯文本 Markdown 永远不会被任何厂商锁死，十年后照样可读可搜",
        "配合任意 AI 编辑器都能直接整库提问或批量整理"
      ],
      cons: [
        "需要自己养成挑选整理习惯，原始抓取不自动过滤噪音",
        "缺少现成的自动化向量语义问答（需另配外挂）"
      ],
      bestFor: "适合看重长期数据主权、喜欢在本地写笔记复盘的核心用户",
      supply: {
        "长期沉淀复盘掌控": 3,
        "抽丝剥茧看脉络": 2,
        "无广告去营销噪音": 3,
        "纯免费开源本地可控": 3,
        "零折腾开箱即用": 2
      }
    },
    {
      id: "exa-search",
      layerId: "layer_capture",
      name: "Exa 语义深搜",
      posX: 0.62,
      posY: 0.64,
      ease: 0.72,
      cost: "免费额度·按量API",
      deploy: "API/MCP即插即用",
      intro: "直接用自然语言按语义寻找高密度一手独立文章与长博客。",
      pros: [
        "按语境意群搜索而不是死板关键词匹配，极容易挖到高质量独立长文",
        "原生提供 MCP/API，极易直接挂给 AI 或本地知识库当眼睛"
      ],
      cons: [
        "高频深度调用需要消耗 API 额度",
        "需要配合下游阅读或沉淀工具"
      ],
      bestFor: "适合补齐“按语义直接找全网高质量一手原帖”缺口",
      supply: {
        "全网冷门原帖深搜": 3,
        "无广告去营销噪音": 3,
        "零折腾开箱即用": 2,
        "跨平台破信息茧房": 2
      }
    },
    {
      id: "kagi-search",
      layerId: "layer_capture",
      name: "Kagi Search",
      posX: 0.72,
      posY: -0.54,
      ease: 0.90,
      cost: "付费订阅制",
      deploy: "浏览器替换默认搜索",
      intro: "付费纯净搜索引擎，支持自定义屏蔽农场站并置顶社区原帖。",
      pros: [
        "彻底零广告，可拉黑内容农场、置顶 Reddit/GitHub/个人博客",
        "日常搜索质感拉满，几乎不浪费时间在垃圾结果页"
      ],
      cons: [
        "按月收费，不免费开源",
        "仍属通用网页搜索，不含个人知识库沉淀"
      ],
      bestFor: "适合愿意用小额月费换回每天干净高效主搜索入口的人",
      supply: {
        "无广告去营销噪音": 3,
        "零折腾开箱即用": 3,
        "全网冷门原帖深搜": 2,
        "纯免费开源本地可控": 0
      }
    },
    {
      id: "changedetection",
      layerId: "layer_capture",
      name: "changedetection.io",
      posX: -0.66,
      posY: -0.46,
      ease: -0.48,
      cost: "免费开源",
      deploy: "Docker 自托管",
      intro: "开源网页变动盯梢监控，官微/公告/小众论坛更新秒级告警。",
      pros: [
        "即使目标网站根本没有 RSS 和 API，也能像素/文字级盯梢变更",
        "支持可视化点选监控区域并接多种 Webhook 通知"
      ],
      cons: [
        "对强防爬 JS 动态页需要配浏览器渲染容器（吃一点内存）",
        "只负责“发现变了”，不负责长文阅读"
      ],
      bestFor: "适合盯住政策官网、冷门小站或特定页面变动且不想手动刷的人",
      supply: {
        "关键词实时告警推送": 3,
        "纯免费开源本地可控": 3,
        "跨平台破信息茧房": 2,
        "无广告去营销噪音": 3
      }
    },
    {
      id: "archivebox",
      layerId: "layer_capture",
      name: "ArchiveBox 快照",
      posX: -0.64,
      posY: 0.56,
      ease: -0.55,
      cost: "免费开源",
      deploy: "Docker/CLI 本地运行",
      intro: "开源自托管网页永久快照归档，原帖防删不失效，彻底本地可控。",
      pros: [
        "把看到的好原帖完整保存 HTML/PDF/截图到本地，原链接 404 也不怕",
        "支持直接导入浏览器书签和 RSS 流自动归档"
      ],
      cons: [
        "长期大量存快照比较占本地磁盘空间",
        "界面复古，AI 问答能力弱"
      ],
      bestFor: "适合怕好文章/讨论帖被删、追求永久离线留档的用户",
      supply: {
        "纯免费开源本地可控": 3,
        "长期沉淀复盘掌控": 3,
        "无广告去营销噪音": 2,
        "全网冷门原帖深搜": 1
      }
    },
    {
      id: "hn-algolia",
      layerId: "layer_capture",
      name: "HN / Reddit 直搜",
      posX: 0.16,
      posY: 0.50,
      ease: 0.85,
      cost: "纯免费",
      deploy: "免部署网页直搜",
      intro: "零部署免登录直查海外一手技术讨论与开发者踩坑原帖。",
      pros: [
        "直达真实开发者和一线从业者踩坑原话，极少软文废话",
        "按时间、赞数、评论树直查，0 门槛"
      ],
      cons: [
        "主要覆盖英文技术与产品讨论圈",
        "无法统一沉淀到本地库"
      ],
      bestFor: "适合技术选型、找真实避坑反馈时快速直达一手社区原帖",
      supply: {
        "全网冷门原帖深搜": 3,
        "无广告去营销噪音": 2,
        "零折腾开箱即用": 3,
        "跨平台破信息茧房": 2
      }
    }
  ],
  links: [
    { from: "openbiliclaw", to: "surfsense", mode: "mcp", text: "本地文件夹 / MCP 直连入库" },
    { from: "openbiliclaw", to: "bettafish-skill", mode: "mcp", text: "抓到热点后直接传给技能深查" },
    { from: "openbiliclaw", to: "deerflow", mode: "api", text: "Webhook 自动触发深度研究" },
    { from: "openbiliclaw", to: "local-md", mode: "api", text: "直接输出每日热点 .md" },
    { from: "openbiliclaw", to: "changedetection", mode: "api", text: "Webhook 汇入热点总流" },
    { from: "openbiliclaw", to: "archivebox", mode: "mcp", text: "热点链接顺手归档防删" },
    { from: "surfsense", to: "exa-search", mode: "mcp", text: "MCP 外挂实时深搜补齐盲区" },
    { from: "surfsense", to: "archivebox", mode: "semi", text: "网页快照导出入库问答" },
    { from: "surfsense", to: "changedetection", mode: "api", text: "告警变更自动写入知识库" },
    { from: "folo", to: "readwise-reader", mode: "semi", text: "一键转发入稍后读队列" },
    { from: "folo", to: "surfsense", mode: "semi", text: "OPML / 书签半自动同步" },
    { from: "folo", to: "bettafish-skill", mode: "manual", text: "复制线索链接触发脉络倒查" },
    { from: "inoreader", to: "readwise-reader", mode: "api", text: "原生规则自动触发推送高亮" },
    { from: "inoreader", to: "surfsense", mode: "semi", text: "RSS 导出同步进知识库" },
    { from: "rsshub-freshrss", to: "readwise-reader", mode: "api", text: "自建源直推入稍后读" },
    { from: "rsshub-freshrss", to: "open-notebook", mode: "semi", text: "定期导出 Feed 文本做对比" },
    { from: "trendradar", to: "deerflow", mode: "api", text: "告警词自动拉起研究报告" },
    { from: "trendradar", to: "bettafish-skill", mode: "mcp", text: "热榜异动直连深挖前因" },
    { from: "marginalia", to: "local-md", mode: "manual", text: "手摘冷门原帖做卡片复盘" },
    { from: "marginalia", to: "bettafish-skill", mode: "semi", text: "把小众原帖喂给模型核验脉络" }
  ],
  defaultGreenIds: ["openbiliclaw", "surfsense"],
  defaultOrangeIds: ["folo", "readwise-reader"]
};

const DEFAULT_QUADS = {
  tl: "↖ 偏折腾 · 强能力",
  tr: "↗ 零折腾 · 开箱即用",
  bl: "↙ 自托管 · 高掌控",
  br: "↘ 极简轻量"
};

export function normalizeRadarPayload(input = {}) {
  const src = input && typeof input === "object" ? input : {};
  const corners = Array.isArray(src.corners) && src.corners.length === 3
    ? src.corners.map((c, idx) => ({
        id: c.id || ["A", "B", "C"][idx],
        symbol: c.symbol || ["▲", "◀", "▶"][idx],
        short: String(c.short || DEFAULT_RADAR_DATA.corners[idx].short),
        title: String(c.title || c.short || DEFAULT_RADAR_DATA.corners[idx].title),
        color: c.color || DEFAULT_RADAR_DATA.corners[idx].color
      }))
    : DEFAULT_RADAR_DATA.corners;

  const layers = Array.isArray(src.layers) && src.layers.length > 0
    ? src.layers.map((l, idx) => ({
        id: String(l.id || `layer_${idx + 1}`),
        label: String(l.label || `第${idx + 1}层`),
        quads: {
          tl: String(l.quads?.tl || DEFAULT_QUADS.tl),
          tr: String(l.quads?.tr || DEFAULT_QUADS.tr),
          bl: String(l.quads?.bl || DEFAULT_QUADS.bl),
          br: String(l.quads?.br || DEFAULT_QUADS.br)
        }
      }))
    : DEFAULT_RADAR_DATA.layers.map((l) => ({ ...l, quads: { ...l.quads } }));

  const targets = Array.isArray(src.targets) && src.targets.length > 0
    ? src.targets.map((t, idx) => ({
        id: String(t.id || `tg_${idx + 1}`),
        text: String(t.text || `靶心 ${idx + 1}`),
        corner: ["A", "B", "C"].includes(t.corner) ? t.corner : "A",
        layerId: String(t.layerId || layers[0].id)
      }))
    : DEFAULT_RADAR_DATA.targets.map((t) => ({ ...t }));

  const rawCandidates = Array.isArray(src.candidates) && src.candidates.length > 0
    ? src.candidates
    : DEFAULT_RADAR_DATA.candidates;

  const layerIndexCounters = {};
  const candidates = rawCandidates.map((c, idx) => {
    const lid = String(c.layerId || layers[0].id);
    const lIdx = layerIndexCounters[lid] ?? 0;
    layerIndexCounters[lid] = lIdx + 1;

    const ease = typeof c.ease === "number" ? Math.max(-1, Math.min(1, c.ease)) : 0.2;
    const isAnchor = Boolean(c.isAnchor);
    const supply = c.supply && typeof c.supply === "object" ? { ...c.supply } : {};

    let posX = typeof c.posX === "number" ? Math.max(-0.92, Math.min(0.92, c.posX)) : null;
    let posY = typeof c.posY === "number" ? Math.max(-0.88, Math.min(0.88, c.posY)) : null;

    if (posX === null || posY === null) {
      if (isAnchor) {
        posX = posX ?? 0;
        posY = posY ?? 0;
      } else {
        const vals = Object.values(supply).map(Number);
        const avgSup = vals.length ? vals.reduce((a, b) => a + b, 0) / (vals.length * 3) : 0.5;
        const spreadSign = lIdx % 2 === 0 ? 1 : -1;
        posX = posX ?? Math.max(-0.86, Math.min(0.86, ease * 0.85 + (lIdx % 3 === 1 ? -0.14 : 0.12)));
        posY = posY ?? Math.max(-0.82, Math.min(0.82, (avgSup - 0.45) * 1.45 + spreadSign * 0.22));
      }
    }

    const strongHits = Object.entries(supply).filter(([, v]) => Number(v) >= 2).map(([k]) => k);
    const weakOrMiss = Object.entries(supply).filter(([, v]) => Number(v) === 0).map(([k]) => k);

    const pros = Array.isArray(c.pros) && c.pros.length > 0
      ? c.pros.map(String)
      : [
          c.intro ? String(c.intro) : `在当前环节中具备清晰的功能定位`,
          strongHits.length > 0 ? `强覆盖：${strongHits.slice(0, 3).join("、")}` : `作为互补节点可灵活串联上下游`
        ];
    const cons = Array.isArray(c.cons) && c.cons.length > 0
      ? c.cons.map(String)
      : [
          ease < 0 ? "本地部署/初始化配置相对偏重，需要一定动手成本" : "深度定制与长线私有可控度相对有限",
          weakOrMiss.length > 0 ? `在「${weakOrMiss.slice(0, 2).join("、")}」方面需靠其他层补位` : "单项目难以包圆全部细碎场景"
        ];

    return {
      id: String(c.id || `cand_${idx + 1}`),
      layerId: lid,
      name: String(c.name || `候选 ${idx + 1}`),
      isAnchor,
      posX,
      posY,
      ease,
      cost: String(c.cost || (ease > 0.7 ? "基础免费/订阅" : "免费开源")),
      deploy: String(c.deploy || (ease >= 0.6 ? "零部署开箱" : ease >= 0 ? "轻量本地部署" : "自托管偏重")),
      intro: String(c.intro || ""),
      pros,
      cons,
      bestFor: String(c.bestFor || (ease >= 0.6 ? "适合优先省心开箱的用户" : "适合看重可控与深度能力的用户")),
      supply
    };
  });

  const links = Array.isArray(src.links)
    ? src.links.map((l) => ({
        from: String(l.from),
        to: String(l.to),
        mode: l.mode || "semi",
        text: String(l.text || "半自动衔接")
      }))
    : DEFAULT_RADAR_DATA.links;

  const suggestTargets = Array.isArray(src.suggestTargets)
    ? src.suggestTargets.map((s) => ({ text: String(s.text), corner: ["A", "B", "C"].includes(s.corner) ? s.corner : "B" }))
    : (!Array.isArray(src.targets) ? DEFAULT_RADAR_DATA.suggestTargets : []);

  const extraLayerTemplates = Array.isArray(src.extraLayerTemplates)
    ? src.extraLayerTemplates
    : DEFAULT_RADAR_DATA.extraLayerTemplates;

  const pickValid = (ids, fallback) => {
    const set = new Set(candidates.map((c) => c.id));
    const filtered = Array.isArray(ids) ? ids.filter((id) => set.has(id)) : [];
    if (filtered.length > 0) return filtered;
    const byLayer = layers.map((l) => candidates.find((c) => c.layerId === l.id)?.id).filter(Boolean);
    return byLayer.length > 0 ? byLayer : fallback.filter((id) => set.has(id));
  };

  return {
    query: String(src.query || DEFAULT_RADAR_DATA.query),
    anchorName: String(src.anchorName || candidates.find((c) => c.isAnchor)?.name || candidates[0]?.name || DEFAULT_RADAR_DATA.anchorName),
    mode: src.mode === "single" ? "single" : "combo",
    corners,
    targets,
    suggestTargets,
    layers,
    extraLayerTemplates,
    candidates,
    links,
    defaultGreenIds: pickValid(src.defaultGreenIds, DEFAULT_RADAR_DATA.defaultGreenIds),
    defaultOrangeIds: pickValid(src.defaultOrangeIds, DEFAULT_RADAR_DATA.defaultOrangeIds)
  };
}

export function formatFallbackMarkdown(payload) {
  const candMap = new Map(payload.candidates.map((c) => [c.id, c]));
  const greenNames = payload.defaultGreenIds.map((id) => candMap.get(id)?.name || id).join(" + ");
  const cornerLine = payload.corners.map((c) => `${c.symbol} ${c.short}`).join(" / ");
  const targetLines = payload.targets
    .map((t) => {
      const best = Math.max(0, ...payload.defaultGreenIds.map((id) => Number(candMap.get(id)?.supply?.[t.text] || 0)));
      const mark = best >= 2 ? "✅" : best === 1 ? "◐" : "○";
      return `- ${mark} ${t.text}`;
    })
    .join("\n");

  return [
    `### 意图校准雷达：${payload.query}`,
    `- 起点锚点：${payload.anchorName}`,
    `- 不可能三角：${cornerLine}`,
    `- 默认绿图钉推荐组合：${greenNames}`,
    `\n**靶心命中概览**：\n${targetLines}`
  ].join("\n");
}
