export type SiteCtaConfig = {
  primary: {
    label: string;
    href: string;
  };
  secondary: {
    label: string;
    href: string;
  };
};

export const siteConfig = {
  name: "零号陈列室",
  title: "零号陈列室 | 个人宣传主页",
  description:
    "一个为个人宣传主页准备的高完成度首屏骨架，强调三维装置感、叙事节奏与后续可扩展性。",
  seo: {
    title: "零号陈列室 | 个人宣传主页",
    description:
      "基于 Next.js App Router、TypeScript 与 Tailwind CSS 构建的个人宣传主页骨架。",
    keywords: ["个人主页", "个人宣传页", "创意开发", "三维首屏"],
    siteUrl: "https://example.com",
  },
  heroCta: {
    primary: {
      label: "继续浏览",
      href: "#narrative-motion",
    },
    secondary: {
      label: "查看项目",
      href: "#projects-showcase",
    },
  },
} as const satisfies {
  name: string;
  title: string;
  description: string;
  seo: {
    title: string;
    description: string;
    keywords: string[];
    siteUrl: string;
  };
  heroCta: SiteCtaConfig;
};
