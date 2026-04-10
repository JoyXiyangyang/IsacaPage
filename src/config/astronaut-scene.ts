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
    hazeTop: string;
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
    halo: "rgba(241, 236, 255, 0.18)",
    hazeTop: "rgba(255, 186, 226, 0.2)",
    starTint: "#eff2ff",
    starCount: 1180,
    starDepth: 30,
    starRadius: 46,
    texturedLayers: [
      {
        key: "nebula-left-main",
        textureUrl: "/textures/astronaut/space/nebula-soft-main.svg",
        color: "#f7f1ff",
        opacity: 0.62,
        position: [-5.6, -0.12, -16.4],
        rotation: [0.02, 0.24, -0.08],
        scale: [20.2, 15, 1],
        drift: [0.12, 0.08, 0],
        pulseAmplitude: 0.012,
        speed: 0.024,
        blendMode: "normal",
      },
      {
        key: "nebula-left-haze",
        textureUrl: "/textures/astronaut/space/nebula-soft-haze.svg",
        color: "#f4d8eb",
        opacity: 0.36,
        position: [-1.9, 0.78, -14.8],
        rotation: [0.01, -0.1, -0.04],
        scale: [14.8, 10.8, 1],
        drift: [0.08, 0.06, 0],
        pulseAmplitude: 0.01,
        speed: 0.02,
        blendMode: "normal",
      },
      {
        key: "portrait-halo",
        textureUrl: "/textures/astronaut/space/nebula-soft-haze.svg",
        color: "#fff8fd",
        opacity: 0.18,
        position: [-0.36, 2.34, -5],
        rotation: [0.02, 0.08, 0],
        scale: [4.8, 5.2, 1],
        drift: [0.04, 0.04, 0],
        pulseAmplitude: 0.016,
        speed: 0.03,
        blendMode: "additive",
      },
    ],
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
        intensity: 0.18,
        position: [-3.4, 2.42, -4.7],
        rotation: [0, 0.86, 0],
        scale: [8.6, 9.8],
      },
      {
        color: "#8cecff",
        form: "rect",
        intensity: 0.12,
        position: [-2.36, 1.28, 3.38],
        rotation: [0, 0.54, 0],
        scale: [6.8, 5.8],
      },
      {
        color: "#ff81be",
        form: "rect",
        intensity: 0.03,
        position: [3.64, 2.18, -3.82],
        rotation: [0, -0.88, 0],
        scale: [8.2, 8.8],
      },
      {
        color: "#ffffff",
        form: "ring",
        intensity: 0.06,
        position: [-0.06, 4.78, -1.58],
        rotation: [1.5708, 0, 0],
        scale: 3.8,
      },
      {
        color: "#e6f1ff",
        form: "rect",
        intensity: 0.02,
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
      intensity: 0,
    },
    frontFill: {
      color: rgbToHex(astronautSourceViewer.lights.whiteFill.color),
      intensity: astronautSourceViewer.lights.whiteFill.intensity,
      position: astronautSourceViewer.lights.whiteFill.position,
    },
    keySpot: {
      angle: 0.82,
      color: rgbToHex(astronautSourceViewer.lights.warmKey.color),
      decay: 2,
      distance: 10.6,
      intensity: astronautSourceViewer.lights.warmKey.intensity,
      penumbra: 0.9,
      position: astronautSourceViewer.lights.warmKey.position,
    },
    practical: [
      {
        color: "#b2f8ff",
        decay: 2,
        distance: 1.2,
        intensity: 0.18,
        nodeName: "mixamorig:Head_06",
        offset: [0.92, 0.42, 0.2],
      },
      {
        color: "#b2f8ff",
        decay: 2,
        distance: 1.2,
        intensity: 0.18,
        nodeName: "mixamorig:Head_06",
        offset: [-0.92, 0.42, 0.2],
      },
      {
        color: "#c0fbff",
        decay: 2,
        distance: 1,
        intensity: 0.12,
        nodeName: "mixamorig:Spine2_02",
        offset: [0.62, -0.72, 0.42],
      },
      {
        color: "#c0fbff",
        decay: 2,
        distance: 1.4,
        intensity: 0.22,
        nodeName: "mixamorig:LeftForeArm_09",
        offset: [0.38, -0.28, 0.32],
      },
    ],
    rimWarm: {
      angle: 0.68,
      color: "#ff6fa8",
      decay: 2,
      distance: 9.2,
      intensity: 0,
      penumbra: 0.84,
      position: [2.62, 2.08, -1.54],
    },
    rimCool: {
      angle: 0.74,
      color: rgbToHex(astronautSourceViewer.lights.coolRim.color),
      decay: 2,
      distance: 9,
      intensity: astronautSourceViewer.lights.coolRim.intensity,
      penumbra: 0.9,
      position: astronautSourceViewer.lights.coolRim.position,
    },
  },
  postprocessing: {
    bloomIntensity: 0.32,
    bloomLuminanceThreshold: 1.05,
    bloomRadius: 0.05,
    ssaoIntensity: 0.08,
    ssaoRadius: 0.024,
    ssaoSamples: 12,
    vignetteDarkness: 0.18,
    vignetteOffset: 0.14,
  },
  rendering: {
    distortion: {
      enabled: false,
      coefficients: astronautSourceViewer.viewerFx.distortion,
      strength: 0.028,
    },
    shadows: {
      enabled: true,
      mapSize: 1024,
      bias: -0.0004,
      normalBias: 0.02,
    },
    toneMappingExposure: astronautSourceViewer.environment.exposure,
    veil: {
      enabled: false,
      factor: astronautSourceViewer.viewerFx.veilFactor,
      falloff: 0.42,
      opacity: 0.075,
      tint: "#f6efff",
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
          envMapIntensity: 0.85,
          normalScale: 1,
          colorMultiply: "#ffffff",
          emissiveGain: 0,
          clearcoat: 0.08,
          clearcoatRoughness: 0.32,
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
          envMapIntensity: 0.28,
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
          envMapIntensity: 0.16,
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
          envMapIntensity: 0.22,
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
          envMapIntensity: 0.12,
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
    bindingUrl: "/models/astronaut/d6ac4001ad4f45aeab498bdde1b7ec5f.gltf",
    texturedUrl: "/models/astronaut/d6ac4001ad4f45aeab498bdde1b7ec5f_Textured.gltf",
  },
} as const satisfies AstronautShowcaseSceneConfig;
