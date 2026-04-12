export type AstronautShowcaseSectionConfig = {
  id: string;
  nextSectionId: string;
  eyebrow: string;
  title: string;
  description: string;
};

export type FirewallShowcaseSectionConfig = {
  id: string;
  nextSectionId: string;
  eyebrow: string;
  title: string;
  description: string;
};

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

export type HomeCurtainLoaderConfig = {
  ariaLabel: string;
  countdownLabel: string;
  waitingLabel: string;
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
    eyebrow: "ASCENSION MATRIX / AWAKENING PROTOCOL INITIATED",
    headline: "敲全栈写智能，在无尽需求中和解生活的荒诞。",
    description:
      "全栈开发兼智能体保姆。教程序思考，自己却常被生活按地摩擦。终于懂了：代码崩溃能回滚，人生抛出异常却只能硬扛。与其在死循环中找最优解，不如去晒太阳，接受不完美才是最好的补丁。",
    posterCaption:
      "江大喜羊羊 / 石村战神艾萨克 / 浣熊战神里昂 / 互联网打工社畜 / Agent 赛博包工头 / 半自动代码羽化真君",
    scrollHint: "进入宇航员展示页",
    nav: {
      label: "个人宣传主页",
      name: "Joy Yang Yang",
    },
  },
  astronautShowcase: {
    id: "astronaut-showcase",
    nextSectionId: "narrative-motion",
    eyebrow: "修补匠 / 偶尔切断连接",
    title: "接纳生活的不完美。",
    description: "释放进无声的夜幕。",
  },
  curtainLoader: {
    ariaLabel: "首页幕布加载中",
    countdownLabel: "进入倒计时",
    waitingLabel: "等待首屏资源就绪",
  },
  unsupported: {
    eyebrow: "FULL EFFECT / COMPATIBILITY GATE",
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
    nextSectionId: "firewall-showcase",
    eyebrow: "智能体 / 学不会看落日",
    headline: "任由晚风清空昨日的冗余，把沉重的执念，尽数还给落日。",
    exitHint: "往下翻阅，看看我的造物与灵感。",
  },
  firewallShowcase: {
    id: "firewall-showcase",
    nextSectionId: "projects-showcase",
    eyebrow: "渲染器 / 描摹不出烟火",
    title: "从复杂的逻辑树中短暂抽身，让真实旷野的风，吹散堆栈里的执念。",
    description: "往下滑，看看我的项目与社交。",
  },
} as const satisfies {
  hero: HeroSectionConfig;
  astronautShowcase: AstronautShowcaseSectionConfig;
  curtainLoader: HomeCurtainLoaderConfig;
  unsupported: UnsupportedHomeConfig;
  narrative: NarrativeSectionConfig;
  firewallShowcase: FirewallShowcaseSectionConfig;
};
