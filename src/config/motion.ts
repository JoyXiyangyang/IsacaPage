export type MotionConfig = {
  performance: {
    defaultProfile: string;
    reducedMotionProfile: string;
    fullDpr: readonly [number, number];
  };
  hero: {
    assetWarmupStepMs: number;
    assetReadinessTimeoutMs: number;
    backgroundRevealDelayMs: number;
    stationRevealDelayMs: number;
    shuttleRevealDelayMs: number;
    effectsRevealDelayMs: number;
  };
  narrative: {
    layers: Array<{
      name: string;
      description: string;
      mode: string;
    }>;
  };
};

export const motionConfig = {
  performance: {
    defaultProfile: "全特效场景",
    reducedMotionProfile: "兼容性阻断",
    fullDpr: [0.78, 1.02],
  },
  hero: {
    assetWarmupStepMs: 24,
    assetReadinessTimeoutMs: 5200,
    backgroundRevealDelayMs: 0,
    stationRevealDelayMs: 48,
    shuttleRevealDelayMs: 860,
    effectsRevealDelayMs: 1180,
  },
  narrative: {
    layers: [
      {
        name: "背景氛围层",
        description: "负责大行星、星场和体积光，让首页在不堆叠过量特效的前提下保持空间深度。",
        mode: "装饰层",
      },
      {
        name: "内容揭示层",
        description: "负责标题、段落与海报式版面，让视觉焦点和信息焦点维持同一节奏。",
        mode: "语义层",
      },
      {
        name: "兼容性阻断层",
        description: "负责在 reduced motion 和无 WebGL 环境下阻断全特效首页，并给出明确的浏览器与系统设置提示。",
        mode: "适配层",
      },
    ],
  },
} as const satisfies MotionConfig;

