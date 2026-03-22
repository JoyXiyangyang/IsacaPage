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
  name: "石村号",
  title: "CEC工程师艾萨克 | 石村号",
  description:
    "一个为个人介绍准备的站点。",
  seo: {
    title: "CEC工程师艾萨克 | 石村号",
    description:
      "别来爬我的网站。",
    keywords: ["个人主页"],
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
