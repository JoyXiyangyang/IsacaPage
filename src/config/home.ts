export type HeroSectionConfig = {
  eyebrow: string;
  headline: string;
  description: string;
  posterCaption: string;
  scrollHint: string;
  nav: {
    label: string;
    name: string;
  };
};

export type UnsupportedHomeConfig = {
  eyebrow: string;
  title: string;
  checkingLabel: string;
  checkingTitle: string;
  checkingDescription: string;
  webglLabel: string;
  webglDescription: string;
  reducedMotionLabel: string;
  reducedMotionDescription: string;
  browserRecommendation: string;
  reducedMotionHint: string;
};

export type NarrativeSectionConfig = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  beats: Array<{
    title: string;
    description: string;
  }>;
  sidePanel: {
    title: string;
    description: string;
  };
};

export type ProjectsSectionConfig = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  cardCtaLabel: string;
};

export const homeConfig = {
  hero: {
    eyebrow: "ORBITAL POSTER HERO / CINEMATIC WEBGL OPENING",
    headline: "把个人主页拍成一张正在离港的轨道母舰海报。",
    description:
      "后景是一颗压住画面的蓝色大行星，前景是一座被改造成概念科幻轮廓的空间站母舰，旁侧则保留一艘更轻的小型护航艇。首屏不再绕着抽象核心体打转，而是直接给出明确的叙事和更成熟的科幻构图。",
    posterCaption: "Next.js / React Three Fiber / 全特效 Hero / 兼容性整页 Gate",
    scrollHint: "进入轨道档案",
    nav: {
      label: "个人宣传主页",
      name: "Orbital Deck 01",
    },
  },
  unsupported: {
    eyebrow: "FULL EFFECT HERO / COMPATIBILITY GATE",
    title: "当前环境无法进入这张全特效轨道海报。",
    checkingLabel: "检测中",
    checkingTitle: "正在确认浏览器图形兼容性",
    checkingDescription:
      "首页现在只保留全特效模式，正在检查当前浏览器是否满足图形与动效条件。",
    webglLabel: "WebGL 不可用",
    webglDescription:
      "当前浏览器没有可用的 WebGL 图形能力，因此无法渲染这张全特效空间站首页。",
    reducedMotionLabel: "已开启减少动态效果",
    reducedMotionDescription:
      "系统当前开启了“减少动态效果”，本站会阻止全特效 hero 直接播放，并暂停首页其余内容挂载。",
    browserRecommendation: "建议使用最新版 Edge 或 Chrome 打开本站。",
    reducedMotionHint:
      "如果你要查看完整首页，请先关闭系统“减少动态效果”后刷新页面。",
  },
  narrative: {
    id: "narrative-motion",
    eyebrow: "叙事动效分屏",
    title: "为第二屏预留高密度叙事区，让滚动、节奏和内容层次能够继续抬高。",
    description:
      "这一屏当前仍然偏结构化，但内容、节奏层和信息密度已经分开处理，方便后续接入更复杂的滚动叙事与镜头编排。",
    beats: [
      {
        title: "先建立个人位置",
        description:
          "在观众刚离开首屏时，立即交代你是谁、你擅长什么、你希望别人记住什么。",
      },
      {
        title: "再控制叙事节奏",
        description:
          "把重内容拆进节奏层，让未来的滚动驱动、视差和时间轴可以自然接管，而不是强行缝到一大块文案里。",
      },
      {
        title: "最后保留替换能力",
        description:
          "文案结构与视觉结构分离，后续无论改品牌语气、改语言还是接 CMS，都不会把页面重新推倒。",
      },
    ],
    sidePanel: {
      title: "动效策略不直接写死在页面区块里。",
      description:
        "复杂的时间轴、层级关系、降级规则和设备策略，应该归到配置、hooks 与工具层，而不是把首页写成无法维护的巨型文件。",
    },
  },
  projects: {
    id: "projects-showcase",
    eyebrow: "项目展示分屏",
    title: "项目卡片先走结构化占位，为后续媒体、详情页和交互扩展留足空间。",
    description:
      "当前展示的是占位项目，但所有标题、分类、摘要、状态与跳转都已经从配置读取，不会散落在页面组件里。",
    cardCtaLabel: "查看占位页",
  },
} as const satisfies {
  hero: HeroSectionConfig;
  unsupported: UnsupportedHomeConfig;
  narrative: NarrativeSectionConfig;
  projects: ProjectsSectionConfig;
};
