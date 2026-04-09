export type AstronautShowcaseAssetCredit = {
  name: string;
  author: string;
  license: string;
  notes?: string;
};

type Vec3 = readonly [number, number, number];

type AstronautShowcaseDirectionalLightConfig = {
  color: string;
  intensity: number;
  position: Vec3;
};

type AstronautShowcaseSpotLightConfig = {
  color: string;
  intensity: number;
  position: Vec3;
  angle: number;
  penumbra: number;
  distance: number;
  decay: number;
};

type AstronautShowcasePracticalLightConfig = {
  color: string;
  decay: number;
  distance: number;
  intensity: number;
  nodeName: string;
  offset: Vec3;
};

type AstronautShowcaseEnvironmentLightformerConfig = {
  color: string;
  form: "box" | "circle" | "plane" | "rect" | "ring";
  intensity: number;
  position: Vec3;
  rotation?: Vec3;
  scale: number | readonly [number, number] | Vec3;
  target?: boolean | Vec3;
};

export type AstronautShowcaseMaterialLookdevProfileConfig = {
  clearcoat: number;
  clearcoatRoughness: number;
  colorMultiply: string;
  convertToPhysical: boolean;
  emissiveIntensity: number;
  envMapIntensity: number;
  materialNames: readonly string[];
  metalness: number;
  normalScale: number;
  roughness: number;
};

export type AstronautShowcaseSceneConfig = {
  sceneLabel: string;
  background: {
    base: string;
    halo: string;
    hazeLeft: string;
    hazeTop: string;
    starCount: number;
    starDepth: number;
    starRadius: number;
    starTint: string;
  };
  camera: {
    distanceBias: number;
    fov: number;
    lateralOffset: number;
    verticalOffset: number;
  };
  stage: {
    compositionOffset: Vec3;
    entryLift: number;
    exitLift: number;
    focusAnchor: Vec3;
    focusNodes: readonly string[];
    focusWeights: readonly number[];
    modelPosition: Vec3;
    modelRotation: Vec3;
    modelTargetSize: number;
    portraitFillRatio: number;
    portraitTargetBias: Vec3;
    revealScale: number;
  };
  environment: {
    intensity: number;
    lightformers: readonly AstronautShowcaseEnvironmentLightformerConfig[];
    resolution: number;
    rotation: Vec3;
  };
  lights: {
    ambient: {
      color: string;
      intensity: number;
    };
    frontFill: AstronautShowcaseDirectionalLightConfig;
    keySpot: AstronautShowcaseSpotLightConfig;
    practical: readonly AstronautShowcasePracticalLightConfig[];
    rimWarm: AstronautShowcaseSpotLightConfig;
    rimCool: AstronautShowcaseSpotLightConfig;
  };
  postprocessing: {
    bloomIntensity: number;
    bloomLuminanceThreshold: number;
    bloomRadius: number;
    ssaoIntensity: number;
    ssaoRadius: number;
    ssaoSamples: number;
    vignetteDarkness: number;
    vignetteOffset: number;
  };
  rendering: {
    toneMappingExposure: number;
  };
  model: {
    animation: {
      clipName: string;
      fadeInSeconds: number;
      startTime: number;
      stripTranslationNodes: readonly string[];
      timeScale: number;
    };
    credit: AstronautShowcaseAssetCredit;
    materials: {
      lookdevProfiles: {
        darkSuit: AstronautShowcaseMaterialLookdevProfileConfig;
        visor: AstronautShowcaseMaterialLookdevProfileConfig;
        whiteArmor: AstronautShowcaseMaterialLookdevProfileConfig;
      };
      textureAnisotropy: number;
    };
    bindingUrl: string;
    texturedUrl: string;
  };
};

export function getAstronautShowcaseTarget(
  scene: AstronautShowcaseSceneConfig,
): [number, number, number] {
  return [
    scene.stage.modelPosition[0] +
      scene.stage.compositionOffset[0] +
      scene.stage.portraitTargetBias[0],
    scene.stage.modelPosition[1] +
      scene.stage.compositionOffset[1] +
      scene.stage.portraitTargetBias[1],
    scene.stage.modelPosition[2] +
      scene.stage.compositionOffset[2] +
      scene.stage.portraitTargetBias[2],
  ];
}

export const astronautSceneConfig = {
  sceneLabel: "Horror Astronaut Showcase",
  background: {
    base: "#030205",
    hazeLeft: "rgba(194, 184, 224, 0.44)",
    halo: "rgba(241, 236, 255, 0.18)",
    hazeTop: "rgba(255, 186, 226, 0.2)",
    starTint: "#eff2ff",
    starCount: 1180,
    starDepth: 30,
    starRadius: 46,
  },
  camera: {
    distanceBias: 0,
    fov: 45,
    lateralOffset: 0.02,
    verticalOffset: 0.02,
  },
  stage: {
    compositionOffset: [0, 0, 0],
    entryLift: 0,
    exitLift: 0,
    focusAnchor: [0.5, 0.78, 0.5],
    focusNodes: [
      "mixamorig:Head_06",
      "mixamorig:Neck_05",
      "mixamorig:Spine2_02",
      "mixamorig:LeftShoulder_08",
      "mixamorig:RightShoulder_031",
    ],
    focusWeights: [0.32, 0.18, 0.22, 0.14, 0.14],
    modelPosition: [-0.88, -0.14, 0.04],
    modelRotation: [0.012, -0.02, 0.008],
    modelTargetSize: 4.82,
    portraitFillRatio: 0.95,
    portraitTargetBias: [0.1, 2.05, 0],
    revealScale: 0.992,
  },
  environment: {
    intensity: 0.9,
    lightformers: [
      {
        color: "#fff8ff",
        form: "rect",
        intensity: 3,
        position: [-3.4, 2.42, -4.7],
        rotation: [0, 0.86, 0],
        scale: [8.6, 9.8],
      },
      {
        color: "#8cecff",
        form: "rect",
        intensity: 2.6,
        position: [-2.36, 1.28, 3.38],
        rotation: [0, 0.54, 0],
        scale: [6.8, 5.8],
      },
      {
        color: "#ff81be",
        form: "rect",
        intensity: 0.82,
        position: [3.64, 2.18, -3.82],
        rotation: [0, -0.88, 0],
        scale: [8.2, 8.8],
      },
      {
        color: "#ffffff",
        form: "ring",
        intensity: 1.5,
        position: [-0.06, 4.78, -1.58],
        rotation: [1.5708, 0, 0],
        scale: 3.8,
      },
      {
        color: "#e6f1ff",
        form: "rect",
        intensity: 0.92,
        position: [0.16, -0.44, 2.86],
        rotation: [0, 3.1416, 0],
        scale: [4.4, 3.1],
      },
    ],
    resolution: 768,
    rotation: [0, 0.72, 0],
  },
  lights: {
    ambient: {
      color: "#dde6f2",
      intensity: 0.012,
    },
    frontFill: {
      color: "#aeefff",
      intensity: 0.72,
      position: [-1.84, 1.28, 3.76],
    },
    keySpot: {
      angle: 0.66,
      color: "#ffffff",
      decay: 2,
      distance: 10.6,
      intensity: 9.5,
      penumbra: 0.9,
      position: [-0.74, 2.9, 1.56],
    },
    practical: [
      {
        color: "#b2f8ff",
        decay: 2,
        distance: 3.8,
        intensity: 2.6,
        nodeName: "mixamorig:Head_06",
        offset: [0.92, 0.42, 0.2],
      },
      {
        color: "#b2f8ff",
        decay: 2,
        distance: 3.8,
        intensity: 2.6,
        nodeName: "mixamorig:Head_06",
        offset: [-0.92, 0.42, 0.2],
      },
      {
        color: "#c0fbff",
        decay: 2,
        distance: 3.4,
        intensity: 2.3,
        nodeName: "mixamorig:Spine2_02",
        offset: [0.62, -0.72, 0.42],
      },
      {
        color: "#c0fbff",
        decay: 2,
        distance: 4.2,
        intensity: 3.1,
        nodeName: "mixamorig:LeftForeArm_09",
        offset: [0.38, -0.28, 0.32],
      },
    ],
    rimWarm: {
      angle: 0.68,
      color: "#ff6fa8",
      decay: 2,
      distance: 9.2,
      intensity: 8.2,
      penumbra: 0.84,
      position: [2.62, 2.08, -1.54],
    },
    rimCool: {
      angle: 0.74,
      color: "#79e8ff",
      decay: 2,
      distance: 9,
      intensity: 7.1,
      penumbra: 0.84,
      position: [-2.56, 1.74, -1.18],
    },
  },
  postprocessing: {
    bloomIntensity: 0.78,
    bloomLuminanceThreshold: 0.76,
    bloomRadius: 0.16,
    ssaoIntensity: 0.3,
    ssaoRadius: 0.024,
    ssaoSamples: 12,
    vignetteDarkness: 0.24,
    vignetteOffset: 0.14,
  },
  rendering: {
    toneMappingExposure: 0.92,
  },
  model: {
    animation: {
      clipName: "mixamo.com",
      fadeInSeconds: 0.3,
      startTime: 0.48,
      stripTranslationNodes: [
        "mixamorig:Hips_01",
        "mixamorig:Spine_04",
        "mixamorig:Spine1_03",
        "mixamorig:Spine2_02",
      ],
      timeScale: 1,
    },
    credit: {
      name: "horror game Astronaut",
      author: "JCastillo",
      license: "Sketchfab standard / local reference only",
      notes: "带一条 mixamo 骨骼动画的角色模型。",
    },
    materials: {
      lookdevProfiles: {
        visor: {
          materialNames: ["model1:model:visera_shader"],
          roughness: 0.28,
          metalness: 0.18,
          envMapIntensity: 1.35,
          normalScale: 1.2,
          colorMultiply: "#f1f0ee",
          emissiveIntensity: 0,
          clearcoat: 0.45,
          clearcoatRoughness: 0.24,
          convertToPhysical: true,
        },
        whiteArmor: {
          materialNames: [
            "model1:model:casco_shader",
            "model1:model:pechera_shader",
            "model1:model:hombrera_shader",
            "model1:model:placa_pelvis_shader",
            "model1:model:placa_piernas_shader",
            "model1:model:brazalete_shader",
            "model1:model:covertura_shader",
            "model1:model:mochila_shader",
          ],
          roughness: 0.64,
          metalness: 0.05,
          envMapIntensity: 0.72,
          normalScale: 1.1,
          colorMultiply: "#eeece7",
          emissiveIntensity: 0,
          clearcoat: 0,
          clearcoatRoughness: 1,
          convertToPhysical: false,
        },
        darkSuit: {
          materialNames: [
            "model1:model:armadura_shader",
            "model1:model:cinturon_shader",
            "model1:model:tubos_shader",
            "model1:model:phongE3",
            "model1:model:phongE4",
            "lambert1",
          ],
          roughness: 0.82,
          metalness: 0.04,
          envMapIntensity: 0.48,
          normalScale: 1.05,
          colorMultiply: "#d8dde3",
          emissiveIntensity: 0,
          clearcoat: 0,
          clearcoatRoughness: 1,
          convertToPhysical: false,
        },
      },
      textureAnisotropy: 12,
    },
    bindingUrl: "/models/astronaut/d6ac4001ad4f45aeab498bdde1b7ec5f.gltf",
    texturedUrl: "/models/astronaut/d6ac4001ad4f45aeab498bdde1b7ec5f_Textured.gltf",
  },
} as const satisfies AstronautShowcaseSceneConfig;
