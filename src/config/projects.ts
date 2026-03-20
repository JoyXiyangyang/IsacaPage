export type ProjectCardConfig = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  status: string;
  href: string;
  tags: string[];
};

export const projectsConfig: ProjectCardConfig[] = [
  {
    slug: "immersive-command-center",
    title: "沉浸式指挥台",
    category: "实时界面",
    summary:
      "一个偏电影化的信息控制界面占位项目，用来展示复杂信息编排、状态层级与视觉张力。",
    status: "概念占位",
    href: "https://example.com/projects/immersive-command-center",
    tags: ["Next.js", "动效", "数据界面"],
  },
  {
    slug: "kinetic-case-study",
    title: "叙事型案例页",
    category: "长篇体验",
    summary:
      "一个为长篇案例说明准备的滚动叙事壳层，适合放方法论、过程拆解与最终结果。",
    status: "内容待补充",
    href: "https://example.com/projects/kinetic-case-study",
    tags: ["滚动叙事", "响应式", "节奏设计"],
  },
  {
    slug: "modular-brand-lab",
    title: "模块化品牌实验室",
    category: "视觉系统",
    summary:
      "一个用于测试视觉语言、动效 token 与版式系统的占位项目，适合作为后续品牌实验入口。",
    status: "架构已就位",
    href: "https://example.com/projects/modular-brand-lab",
    tags: ["设计令牌", "配置驱动", "可扩展"],
  },
];
