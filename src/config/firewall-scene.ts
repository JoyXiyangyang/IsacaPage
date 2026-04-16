export type FirewallShowcaseSceneConfig = {
  sceneLabel: string;
  background: {
    base: string;
    hazeLeft: string;
    hazeTop: string;
    hazeRight: string;
  };
  model: {
    url: string;
    targetSize: number;
    alphaTest: number;
    sourceReferenceTarget: readonly [number, number, number];
    sourceCameraDirection: readonly [number, number, number];
    sourceCameraDistance: number;
    baseCameraLift: number;
    fov: number;
    composition: {
      focusLateralFactor: number;
      focusHeightFactor: number;
      focusDepthFactor: number;
      cameraDistance: number;
      cameraHeightOffset: number;
      cameraLateralOffset: number;
      cameraForwardOffset: number;
    };
  };
  lights: {
    ambient: {
      color: string;
      intensity: number;
    };
    warmKey: {
      color: string;
      intensity: number;
      position: readonly [number, number, number];
    };
    coolFill: {
      color: string;
      intensity: number;
      position: readonly [number, number, number];
    };
  };
};

export const firewallSceneConfig = {
  sceneLabel: "Firewall Showcase",
  background: {
    base: "#e9d3c7",
    hazeLeft: "rgba(255, 146, 96, 0.16)",
    hazeTop: "rgba(255, 248, 241, 0.72)",
    hazeRight: "rgba(255, 112, 150, 0.10)",
  },
  model: {
  url: "/optimized/models/firewall/8609caf1cd8c452eb7b6d4ca4228fcd0_Textured.gltf",
  targetSize: 22,
  alphaTest: 0.42,

  sourceReferenceTarget: [23.590372436, 37.7630466763, 100.7352281257],

  // 关键：把相机方向的 y 压低，别再那么俯
  sourceCameraDirection: [1.982, -2.655, -1.62],

  // 关键：整体相机抬升量降下来
  sourceCameraDistance: 8.2,
  baseCameraLift: 1.12,

  // 不要过窄，也不要太广
  fov: 30,

  composition: {
    // 先别大幅横移
    focusLateralFactor: -0.01,

    // 把注视点抬高一点，减少看屋顶的感觉
    focusHeightFactor: -0.01,

    focusDepthFactor: 0.0,

    // 不要再推太近，否则又会被前景压住
    cameraDistance: 2.9,

    // 关键：把机位本身下压
    cameraHeightOffset: 1.64,

    cameraLateralOffset: 0.0,
    cameraForwardOffset: 0.0,
  },
},
  lights: {
  ambient: {
    color: "#ffe9dc",
    intensity: 1.55,
  },
  warmKey: {
    color: "#ffd7b6",
    intensity: 0.34,
    position: [5.8, 3.2, 6.6],
  },
  coolFill: {
    color: "#ffd1dd",
    intensity: 0.10,
    position: [-5.2, 2.8, 5.8],
  },
},
} as const satisfies FirewallShowcaseSceneConfig;
