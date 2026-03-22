export type ShowcaseItemType = "project" | "achievement" | "social";

export type ShowcaseItemLayout = "feature" | "standard" | "compact";

export type ShowcaseSurfaceVariant =
  | "mist-white"
  | "split-band"
  | "blue-orb"
  | "sunrise-fade"
  | "ember-black"
  | "obsidian-top"
  | "platinum-mono"
  | "ice-halo";

export type ShowcaseSurfacePalette = {
  base: string;
  panel: string;
  accent: string;
  secondary: string;
  glow: string;
  code: string;
  ink: string;
};

export type ShowcaseSurfaceConfig = {
  variant: ShowcaseSurfaceVariant;
  palette: ShowcaseSurfacePalette;
  serial: string;
  codeRows: string[];
};

export type ShowcaseGroupConfig = {
  id: string;
  label: string;
  description: string;
};

export type ShowcaseSectionConfig = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  footer: {
    copyright: string;
    record: string;
  };
  defaultCtaLabels: Record<ShowcaseItemType, string>;
};

type ShowcaseItemBase = {
  type: ShowcaseItemType;
  groupId: string;
  slug: string;
  order: number;
  title: string;
  description: string;
  tags: string[];
  status: string;
  href: string;
  target?: "_self" | "_blank";
  layout?: ShowcaseItemLayout;
  surface: ShowcaseSurfaceConfig;
  ctaLabel?: string;
};

export type ProjectShowcaseItem = ShowcaseItemBase & {
  type: "project";
  role: string;
  timeframe: string;
};

export type AchievementShowcaseItem = ShowcaseItemBase & {
  type: "achievement";
  metric: string;
  timeframe: string;
  proof: string;
};

export type SocialShowcaseItem = ShowcaseItemBase & {
  type: "social";
  platform: string;
  handle: string;
  metric: string;
};

export type ShowcaseItem =
  | ProjectShowcaseItem
  | AchievementShowcaseItem
  | SocialShowcaseItem;

export type ShowcaseConfig = {
  section: ShowcaseSectionConfig;
  groups: ShowcaseGroupConfig[];
  items: ShowcaseItem[];
};

export const showcaseConfig = {
  section: {
    id: "projects-showcase",
    eyebrow: "第三幕 / Signal Drift Archive",
    title: "把项目、成果和对外入口压进一组更贴近源项目扫描逻辑的横向卡片流。",
    description:
      "第三屏保留配置驱动和程序化卡面，但运行时继续向源项目靠拢：紫色高压 scanner、轨道蓝粒子和静态纯 code 容器一起接管第三幕。",
    footer: {
      copyright: "© 2026 PERSONAL SHOWCASE / ALL RIGHTS RESERVED",
      record: "备案信息占位 / ICP 00000000 号",
    },
    defaultCtaLabels: {
      project: "进入案例",
      achievement: "查看证明",
      social: "打开入口",
    },
  },
  groups: [
    {
      id: "projects",
      label: "Selected Work",
      description: "项目壳层、案例骨架与可继续扩展的交互系统。",
    },
    {
      id: "achievements",
      label: "Capability Proof",
      description: "里程碑、交付证据和系统能力的压缩切面。",
    },
    {
      id: "socials",
      label: "Network Surface",
      description: "对外主页、工程入口和持续更新中的公开面。",
    },
  ],
  items: [
    {
      type: "project",
      groupId: "projects",
      slug: "orbital-ops-console",
      order: 1,
      layout: "feature",
      title: "轨道指挥台 / Orbital Ops Console",
      description:
        "为复杂系统状态、实时操作流和高信息密度品牌界面准备的指挥台案例，第三屏现在只保留系统表皮与转码信息层。",
      tags: ["Next.js", "Realtime UI", "Motion System"],
      status: "架构已就位",
      href: "https://example.com/projects/orbital-ops-console",
      target: "_blank",
      role: "产品叙事 / 前端系统 / 视觉编排",
      timeframe: "2026 / 案例迭代中",
      surface: {
        variant: "obsidian-top",
        palette: {
          base: "#f6f4ef",
          panel: "#101015",
          accent: "#ffbf67",
          secondary: "#5ebcff",
          glow: "#dd97ff",
          code: "#aebdff",
          ink: "#f8f8fb",
        },
        serial: "OD-01 // OPS-CONSOLE",
        codeRows: [
          "sync.orbit(route_13) => READY",
          "thruster.delta = +0.042 // HOLD",
          "0x7A 0x3C 0x12 0xF0 0x4D 0x1E",
          "<vector-lock state='stable' />",
        ],
      },
    },
    {
      type: "achievement",
      groupId: "achievements",
      slug: "delivery-velocity-proof",
      order: 2,
      layout: "standard",
      title: "交付节奏与完整度证明",
      description:
        "用连续三屏、配置驱动和验证链路把宣传主页推进成可持续扩展的展示系统，而不是一次性的首屏演示。",
      tags: ["Config Driven", "Architecture", "Verification"],
      status: "本轮达成",
      href: "https://example.com/notes/delivery-velocity-proof",
      target: "_blank",
      metric: "3 屏统一完成度 / 单次改动可审查",
      timeframe: "2026 Q1",
      proof: "配置、组件、动效与文档同步收口",
      surface: {
        variant: "mist-white",
        palette: {
          base: "#fffdf8",
          panel: "#20191b",
          accent: "#fff1a4",
          secondary: "#7dd6ff",
          glow: "#ebb3ff",
          code: "#afcfff",
          ink: "#121317",
        },
        serial: "PV-02 // DELIVERY-PROOF",
        codeRows: [
          "build.pipeline.status = PASS",
          "review.chain = { lint:1, type:1, build:1 }",
          "delta.scope = MIN / signal = HIGH",
          "checksum<proof_bundle>: 39A1-C0DE",
        ],
      },
    },
    {
      type: "social",
      groupId: "socials",
      slug: "github-surface",
      order: 3,
      layout: "compact",
      title: "GitHub / 工程仓库面板",
      description:
        "承接代码、实验和实现细节，作为仓库、issue 讨论和迭代记录的统一外部入口。",
      tags: ["Open Source", "Code", "Logs"],
      status: "持续更新",
      href: "https://github.com/example",
      target: "_blank",
      platform: "GitHub",
      handle: "@example",
      metric: "项目仓库 / 迭代记录",
      surface: {
        variant: "ember-black",
        palette: {
          base: "#151318",
          panel: "#09080c",
          accent: "#ffcc7d",
          secondary: "#6abfff",
          glow: "#bc83ff",
          code: "#a7c4ff",
          ink: "#f4f4f8",
        },
        serial: "GH-03 // OPEN-SURFACE",
        codeRows: [
          "git.fetch(origin) --depth=full",
          "issue.stream = LIVE / patch.log = OPEN",
          "watchers += community.signal[42]",
          "commit://xyy/showcase-stage@HEAD",
        ],
      },
    },
    {
      type: "project",
      groupId: "projects",
      slug: "narrative-case-shell",
      order: 4,
      layout: "feature",
      title: "叙事型案例页壳层",
      description:
        "为长篇方法论拆解、过程说明和多媒体插入预留空间的案例页结构，按真实内容增长路径组织版式与节奏。",
      tags: ["Case Study", "Longform", "Responsive"],
      status: "内容待补充",
      href: "https://example.com/projects/narrative-case-shell",
      target: "_blank",
      role: "信息架构 / 滚动节奏 / 视觉系统",
      timeframe: "2026 / 内容编排中",
      surface: {
        variant: "sunrise-fade",
        palette: {
          base: "#fffaf4",
          panel: "#1b181d",
          accent: "#ffe279",
          secondary: "#39c2ff",
          glow: "#f1a4ff",
          code: "#b4cbff",
          ink: "#121317",
        },
        serial: "CS-04 // LONGFORM-SHELL",
        codeRows: [
          "storyframe.mount(section_b / step_04)",
          "media.slot += waveform / caption / chart",
          "scroll.rhythm = [hold, release, reveal]",
          "narrative.depth = multi-track // open",
        ],
      },
    },
    {
      type: "achievement",
      groupId: "achievements",
      slug: "system-consistency-proof",
      order: 5,
      layout: "standard",
      title: "一致性与扩展性里程碑",
      description:
        "把首页三屏拆成清晰的视觉层、内容层与配置层，为未来详情页、弹层和 CMS 数据源留出了干净边界。",
      tags: ["Scalability", "System Design", "Frontend"],
      status: "结构完成",
      href: "https://example.com/notes/system-consistency-proof",
      target: "_blank",
      metric: "新增卡片仅需补配置",
      timeframe: "当前版本",
      proof: "统一 union types + mixed layout",
      surface: {
        variant: "blue-orb",
        palette: {
          base: "#17161a",
          panel: "#0d0d11",
          accent: "#ffd984",
          secondary: "#56baff",
          glow: "#c5a0ff",
          code: "#b7cfff",
          ink: "#f3f4f8",
        },
        serial: "SX-05 // SYSTEM-PROOF",
        codeRows: [
          "ui.layer = visual / content / motion",
          "config.resolve(item) => component.render()",
          "schema.union = project | proof | social",
          "edge.compat = future.cms::OPEN",
        ],
      },
    },
    {
      type: "social",
      groupId: "socials",
      slug: "portfolio-surface",
      order: 6,
      layout: "compact",
      title: "Portfolio / 对外作品入口",
      description:
        "汇总可浏览的项目、能力描述和视觉实验，让内容消费路径保持集中，而不是让入口单独夺走叙事重心。",
      tags: ["Portfolio", "External", "Presence"],
      status: "入口已预留",
      href: "https://example.com/work",
      target: "_blank",
      platform: "Portfolio",
      handle: "showcase://index",
      metric: "精选项目 / 对外说明",
      surface: {
        variant: "ice-halo",
        palette: {
          base: "#f7fbff",
          panel: "#17171b",
          accent: "#eff6ff",
          secondary: "#7ed5ff",
          glow: "#b8ebff",
          code: "#c6d6ff",
          ink: "#141315",
        },
        serial: "PF-06 // OUTWARD-LINK",
        codeRows: [
          "surface.export(route='portfolio')",
          "signal.outbound = curated / warm / open",
          "presence.map -> casework + bio + lab",
          "handoff(target): ACTIVE",
        ],
      },
    },
  ],
} as const satisfies ShowcaseConfig;

