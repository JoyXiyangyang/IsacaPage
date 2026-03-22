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
  browserRecommendationTitle: string;
  accessHintTitle: string;
  deviceLabel: string;
  deviceDescription: string;
  deviceHint: string;
  webglLabel: string;
  webglDescription: string;
  webglHint: string;
  reducedMotionLabel: string;
  reducedMotionDescription: string;
  browserRecommendation: string;
  reducedMotionHint: string;
};

export type NarrativeSectionConfig = {
  id: string;
  nextSectionId: string;
  eyebrow: string;
  headline: string;
  exitHint: string;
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
    checkingTitle: "正在确认桌面浏览器兼容性",
    checkingDescription:
      "首页现在只保留桌面端全特效模式，正在检查当前环境是否满足桌面设备、WebGL 图形能力与动态效果条件。",
    browserRecommendationTitle: "建议环境",
    accessHintTitle: "访问提示",
    deviceLabel: "仅支持桌面端",
    deviceDescription:
      "本站当前只开放桌面端 full 模式访问；移动端、平板端和触控优先环境不会挂载首页三屏内容。",
    deviceHint:
      "请改用 PC 桌面浏览器访问本站，并确保浏览器窗口宽度不低于 1024px。",
    webglLabel: "WebGL 不可用",
    webglDescription:
      "当前桌面浏览器没有可用的 WebGL 图形能力，因此无法渲染这张全特效空间站首页。",
    webglHint:
      "请更新到最新版 Edge 或 Chrome，并确认浏览器硬件加速与 WebGL 已开启后再刷新页面。",
    reducedMotionLabel: "已开启减少动态效果",
    reducedMotionDescription:
      "系统当前开启了“减少动态效果”，本站会阻止全特效 hero 直接播放，并暂停首页其余内容挂载。",
    browserRecommendation:
      "请使用 PC 桌面浏览器访问，并保持窗口宽度不低于 1024px；建议优先使用最新版 Edge 或 Chrome。",
    reducedMotionHint:
      "如果你要查看完整首页，请先关闭系统“减少动态效果”后刷新页面。",
  },
  narrative: {
    id: "narrative-motion",
    nextSectionId: "projects-showcase",
    eyebrow: "第二幕 / 冷色瞭望",
    headline: "太阳压进谷地尽头，群山、树海和电线把距离一层层推远。",
    exitHint: "继续下滑，进入综合陈列。",
  },
} as const satisfies {
  hero: HeroSectionConfig;
  unsupported: UnsupportedHomeConfig;
  narrative: NarrativeSectionConfig;
};
