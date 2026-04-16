export type AstronautShowcaseAssetCredit = {
  name: string;
  author: string;
  license: string;
  notes?: string;
};

type Vec3 = readonly [number, number, number];
type Vec2 = readonly [number, number];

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

type AstronautShowcaseBackgroundTextureLayerConfig = {
  blendMode: "normal" | "additive";
  color: string;
  drift: Vec3;
  key: string;
  opacity: number;
  position: Vec3;
  pulseAmplitude: number;
  rotation: Vec3;
  scale: Vec3;
  speed: number;
  textureUrl: string;
};

type AstronautShowcaseMaterialBackdropConfig = {
  textureUrl: string;
  tint: string;
  opacity: number;
  depthOffset: number;
  anchorOffset: Vec3;
  overscan: Vec2;
};

export type AstronautShowcaseMaterialLookdevProfileConfig = {
  clearcoat: number;
  clearcoatRoughness: number;
  colorMultiply: string;
  convertToPhysical: boolean;
  emissiveGain: number;
  envMapIntensity: number;
  materialNames: readonly string[];
  normalScale: number;
};

type AstronautShowcaseMaterialSourceReferenceConfig = {
  emissiveEnabled: boolean;
  metalness: number;
  roughness: number;
};

type AstronautShowcaseSourceViewerEnvironmentConfig = {
  exposure: number;
  lightIntensity: number;
  rotation: number;
  shadowEnabled: boolean;
};

type AstronautShowcaseSourceViewerLightConfig = {
  color: Vec3;
  intensity: number;
  position: Vec3;
  shadowEnabled: boolean;
};

type AstronautShowcaseSourceViewerFxConfig = {
  distortion: Vec2;
  veilFactor: number;
};

export type AstronautShowcaseSceneConfig = {
  sceneLabel: string;
  sourceViewer: {
    environment: AstronautShowcaseSourceViewerEnvironmentConfig;
    lights: {
      coolRim: AstronautShowcaseSourceViewerLightConfig;
      warmKey: AstronautShowcaseSourceViewerLightConfig;
      whiteFill: AstronautShowcaseSourceViewerLightConfig;
    };
    viewerFx: AstronautShowcaseSourceViewerFxConfig;
  };
  background: {
    base: string;
    halo: string;
    hazeLeft: string;
    hazeRight: string;
    hazeTop: string;
    materialBackdrop: AstronautShowcaseMaterialBackdropConfig;
    starCount: number;
    starDepth: number;
    starRadius: number;
    starTint: string;
    texturedLayers: readonly AstronautShowcaseBackgroundTextureLayerConfig[];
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
    topBackKicker: AstronautShowcaseSpotLightConfig;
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
    distortion: {
      coefficients: Vec2;
      enabled: boolean;
      strength: number;
    };
    shadows: {
      bias: number;
      enabled: boolean;
      mapSize: number;
      normalBias: number;
    };
    toneMappingMode: "aces" | "none";
    toneMappingExposure: number;
    veil: {
      enabled: boolean;
      factor: number;
      falloff: number;
      opacity: number;
      tint: string;
    };
  };
  model: {
    animation: {
      clipName: string;
      fadeInSeconds: number;
      startTime: number;
      stripTranslationNodes: readonly string[];
      timeScale: number;
    };
    interactionNodes: {
      head: string;
      neck: string;
      spine: string;
      spine1: string;
      spine2: string;
      leftShoulder: string;
      rightShoulder: string;
      leftArm: string;
      rightArm: string;
      leftForeArm: string;
      rightForeArm: string;
      leftHand: string;
      rightHand: string;
    };
    credit: AstronautShowcaseAssetCredit;
    materials: {
      lookdevProfiles: {
        darkHard: AstronautShowcaseMaterialLookdevProfileConfig;
        darkSoft: AstronautShowcaseMaterialLookdevProfileConfig;
        visor: AstronautShowcaseMaterialLookdevProfileConfig;
        whiteShellMetallic: AstronautShowcaseMaterialLookdevProfileConfig;
        whiteTrimDielectric: AstronautShowcaseMaterialLookdevProfileConfig;
      };
      sourceReference: Record<
        string,
        AstronautShowcaseMaterialSourceReferenceConfig
      >;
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

function rgbToHex(color: Vec3) {
  return `#${color
    .map((channel) => {
      const normalized = Math.min(1, Math.max(0, channel));
      return Math.round(normalized * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

const astronautSourceViewer = {
  environment: {
    exposure: 1.8831912082330886,
    lightIntensity: 3,
    rotation: 3.8861779846687434,
    shadowEnabled: true,
  },
  lights: {
    warmKey: {
      color: [0.9867256637168141, 0.13098128279426735, 0.33545117912089295],
      intensity: 10,
      position: [1.1257039045864792, -0.40578047163578873, 1.8944383848685764],
      shadowEnabled: true,
    },
    whiteFill: {
      color: [0.9472942282089436, 0.9911504424778761, 0.9876574696599965],
      intensity: 1.5000000000000002,
      position: [-0.45287383955208826, -1.369317133000516, 2.2098197953501546],
      shadowEnabled: false,
    },
    coolRim: {
      color: [0.2067507244106821, 0.6213949280863574, 0.9734513274336283],
      intensity: 8.990341892822126,
      position: [-1.2444306210187046, -0.5216019681711513, 1.4128756082936602],
      shadowEnabled: true,
    },
  },
  viewerFx: {
    veilFactor: 1,
    distortion: [0.441, 0.156],
  },
} satisfies AstronautShowcaseSceneConfig["sourceViewer"];

export const astronautSceneConfig = {
  sceneLabel: "Horror Astronaut Showcase",
  sourceViewer: astronautSourceViewer,
  background: {
    base: "#030205",
    hazeLeft: "rgba(194, 184, 224, 0.44)",
    hazeRight: "rgba(214, 228, 255, 0.18)",
    halo: "rgba(241, 236, 255, 0.18)",
    hazeTop: "rgba(255, 186, 226, 0.2)",
    materialBackdrop: {
      textureUrl: "/optimized/models/sence/NightSkyHDRI008_2K_TONEMAPPED.jpg",
      tint: "#ffffff",
      opacity: 0.96,
      depthOffset: 5.8,
      anchorOffset: [-0.18, 0.18, 0],
      overscan: [1.16, 1.12],
    },
    starTint: "#eff2ff",
    starCount: 1180,
    starDepth: 30,
    starRadius: 46,
    texturedLayers: [],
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
    intensity: 1.12,
    lightformers: [
      {
        color: "#fff8ff",
        form: "rect",
        intensity: 0.52,
        position: [-3.4, 2.42, -4.7],
        rotation: [0, 0.86, 0],
        scale: [8.6, 9.8],
      },
      {
        color: "#8cecff",
        form: "rect",
        intensity: 0.22,
        position: [-2.36, 1.28, 3.38],
        rotation: [0, 0.54, 0],
        scale: [6.8, 5.8],
      },
      {
        color: "#ff81be",
        form: "rect",
        intensity: 0.05,
        position: [3.64, 2.18, -3.82],
        rotation: [0, -0.88, 0],
        scale: [8.2, 8.8],
      },
      {
        color: "#ffffff",
        form: "ring",
        intensity: 0.52,
        position: [-0.06, 4.78, -1.58],
        rotation: [1.5708, 0, 0],
        scale: 3.8,
      },
      {
        color: "#e6f1ff",
        form: "rect",
        intensity: 0.08,
        position: [0.16, -0.44, 2.86],
        rotation: [0, 3.1416, 0],
        scale: [4.4, 3.1],
      },
    ],
    resolution: 1024,
    rotation: [0, astronautSourceViewer.environment.rotation, 0],
  },
  lights: {
    ambient: {
      color: "#dde6f2",
      intensity: 0.02,
    },
    frontFill: {
      color: rgbToHex(astronautSourceViewer.lights.whiteFill.color),
      intensity: 1.35,
      position: astronautSourceViewer.lights.whiteFill.position,
    },
    keySpot: {
      angle: 1.08,
      color: rgbToHex(astronautSourceViewer.lights.warmKey.color),
      decay: 1.8,
      distance: 11.2,
      intensity: astronautSourceViewer.lights.warmKey.intensity,
      penumbra: 0.97,
      position: astronautSourceViewer.lights.warmKey.position,
    },
    practical: [
      {
        color: "#bff7ff",
        decay: 2,
        distance: 1.8,
        intensity: 0.42,
        nodeName: "mixamorig:Head_06",
        offset: [0.92, 0.42, 0.2],
      },
      {
        color: "#bff7ff",
        decay: 2,
        distance: 1.8,
        intensity: 0.42,
        nodeName: "mixamorig:Head_06",
        offset: [-0.92, 0.42, 0.2],
      },
      {
        color: "#d9ffff",
        decay: 2,
        distance: 1.45,
        intensity: 0.36,
        nodeName: "mixamorig:Spine2_02",
        offset: [0.62, -0.72, 0.42],
      },
      {
        color: "#c8f8ff",
        decay: 2,
        distance: 2.1,
        intensity: 0.58,
        nodeName: "mixamorig:LeftForeArm_09",
        offset: [0.38, -0.28, 0.32],
      },
    ],
    topBackKicker: {
      angle: 0.68,
      color: "#fff7ff",
      decay: 1.8,
      distance: 11.5,
      intensity: 2.6,
      penumbra: 0.92,
      position: [0.2, 4.9, -2.6],
    },
    rimWarm: {
      angle: 0.72,
  color: "#ff7a5c",
  decay: 1.8,
  distance: 11.5,
  intensity: 4.5,
  penumbra: 0.85,
  position: [1.9, 2.5, -0.4],
    },
    rimCool: {
      angle: 1.00,
      color: rgbToHex(astronautSourceViewer.lights.coolRim.color),
      decay: 1.8,
      distance: 10.4,
      intensity: 8.2,
      penumbra: 0.97,
      position: astronautSourceViewer.lights.coolRim.position,
    },
  },
  postprocessing: {
    bloomIntensity: 0.95,
    bloomLuminanceThreshold: 0.62,
    bloomRadius: 0.12,
    ssaoIntensity: 0.2,
    ssaoRadius: 0.028,
    ssaoSamples: 16,
    vignetteDarkness: 0.04,
    vignetteOffset: 0.12,
  },
  rendering: {
    distortion: {
      enabled: true,
      coefficients: astronautSourceViewer.viewerFx.distortion,
      strength: 0.01,
    },
    shadows: {
      enabled: true,
      mapSize: 1024,
      bias: -0.0004,
      normalBias: 0.02,
    },
    toneMappingMode: "none",
    toneMappingExposure: 1,
    veil: {
      enabled: true,
      factor: 0.12,
      falloff: 0.68,
      opacity: 0.015,
      tint: "#f4efff",
    },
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
    interactionNodes: {
      head: "mixamorig:Head_06",
      neck: "mixamorig:Neck_05",
      spine: "mixamorig:Spine_04",
      spine1: "mixamorig:Spine1_03",
      spine2: "mixamorig:Spine2_02",
      leftShoulder: "mixamorig:LeftShoulder_08",
      rightShoulder: "mixamorig:RightShoulder_031",
      leftArm: "mixamorig:LeftArm_010",
      rightArm: "mixamorig:RightArm_034",
      leftForeArm: "mixamorig:LeftForeArm_09",
      rightForeArm: "mixamorig:RightForeArm_033",
      leftHand: "mixamorig:LeftHand_012",
      rightHand: "mixamorig:RightHand_036",
    },
    credit: {
      name: "horror game Astronaut",
      author: "JCastillo",
      license: "Sketchfab standard / local reference only",
      notes: "带一条 mixamo 骨骼动画的角色模型。",
    },
    materials: {
      sourceReference: {
        casco_shader: {
          emissiveEnabled: true,
          roughness: 0.6721572627615431,
          metalness: 1,
        },
        pechera_shader: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 1,
        },
        hombrera_shader: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 1,
        },
        placa_pelvis_shader: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 1,
        },
        placa_piernas_shader: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 0.9932815756499619,
        },
        mochila_shader: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 1,
        },
        covertura_shader: {
          emissiveEnabled: true,
          roughness: 0.32584672925442487,
          metalness: 0,
        },
        brazalete_shader: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 0,
        },
        armadura_shader: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 1,
        },
        cinturon_shader: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 1,
        },
        tubos_shader: {
          emissiveEnabled: true,
          roughness: 0.41399850141987315,
          metalness: 0,
        },
        phongE3: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 0,
        },
        phongE4: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 0,
        },
        lambert1: {
          emissiveEnabled: true,
          roughness: 0.6,
          metalness: 0,
        },
        visera_shader: {
          emissiveEnabled: true,
          roughness: 0,
          metalness: 0,
        },
      },
      lookdevProfiles: {
        visor: {
          materialNames: ["model1:model:visera_shader"],
          envMapIntensity: 1.35,
          normalScale: 1,
          colorMultiply: "#ffffff",
          emissiveGain: 0,
          clearcoat: 0.22,
          clearcoatRoughness: 0.12,
          convertToPhysical: true,
        },
        whiteShellMetallic: {
          materialNames: [
            "model1:model:casco_shader",
            "model1:model:pechera_shader",
            "model1:model:hombrera_shader",
            "model1:model:placa_pelvis_shader",
            "model1:model:placa_piernas_shader",
            "model1:model:mochila_shader",
          ],
          envMapIntensity: 0.72,
          normalScale: 1,
          colorMultiply: "#ffffff",
          emissiveGain: 0,
          clearcoat: 0,
          clearcoatRoughness: 1,
          convertToPhysical: true,
        },
        whiteTrimDielectric: {
          materialNames: [
            "model1:model:covertura_shader",
            "model1:model:brazalete_shader",
          ],
          envMapIntensity: 0.14,
          normalScale: 1,
          colorMultiply: "#ffffff",
          emissiveGain: 0,
          clearcoat: 0,
          clearcoatRoughness: 1,
          convertToPhysical: false,
        },
        darkHard: {
          materialNames: [
            "model1:model:armadura_shader",
            "model1:model:cinturon_shader",
          ],
          envMapIntensity: 0.16,
          normalScale: 1,
          colorMultiply: "#ffffff",
          emissiveGain: 0,
          clearcoat: 0,
          clearcoatRoughness: 1,
          convertToPhysical: true,
        },
        darkSoft: {
          materialNames: [
            "model1:model:tubos_shader",
            "model1:model:phongE3",
            "model1:model:phongE4",
            "lambert1",
          ],
          envMapIntensity: 0.08,
          normalScale: 1,
          colorMultiply: "#ffffff",
          emissiveGain: 0,
          clearcoat: 0,
          clearcoatRoughness: 1,
          convertToPhysical: false,
        },
      },
      textureAnisotropy: 12,
    },
    bindingUrl: "/optimized/models/astronaut/d6ac4001ad4f45aeab498bdde1b7ec5f.gltf",
    texturedUrl: "/optimized/models/astronaut/d6ac4001ad4f45aeab498bdde1b7ec5f_Textured.gltf",
  },
} as const satisfies AstronautShowcaseSceneConfig;
