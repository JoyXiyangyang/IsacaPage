export type HeroSceneAssetCredit = {
  name: string;
  author: string;
  license: string;
  notes?: string;
};

export type HeroSceneTransform = {
  position: readonly [number, number, number];
  rotation: readonly [number, number, number];
};

type HeroSceneMeshTransform = HeroSceneTransform & {
  scale: readonly [number, number, number];
};

type HeroSceneLight = {
  color: string;
  intensity: number;
  position: readonly [number, number, number];
  distance?: number;
};

type HeroSceneBackgroundTextureLayer = {
  key: string;
  textureUrl: string;
  color: string;
  opacity: number;
  position: readonly [number, number, number];
  rotation: readonly [number, number, number];
  scale: readonly [number, number, number];
  drift: readonly [number, number, number];
  pulseAmplitude: number;
  speed: number;
  blendMode: "normal" | "additive";
};

type HeroSceneMaterialRepair = {
  fallbackMaterialNames: readonly string[];
  fallbackNodeNames: readonly string[];
  hiddenNodeNames: readonly string[];
  preserveNodeNames: readonly string[];
  transparentMaterialNames: readonly string[];
  fallbackColor: string;
  fallbackMetalness: number;
  fallbackRoughness: number;
  fallbackBumpScale: number;
  alphaTest: number;
  textureAnisotropy: number;
};

export type HeroSceneConfig = {
  sceneLabel: string;
  unsupportedLabel: string;
  palette: {
    background: string;
    fog: string;
    nebulaA: string;
    nebulaB: string;
    nebulaC: string;
    sunlight: string;
    rimLight: string;
    stationHull: string;
    stationTrim: string;
    solarFrame: string;
    solarCell: string;
    shuttleHull: string;
    shuttleAccent: string;
    engineGlow: string;
    atmosphere: string;
    starCool: string;
    starWarm: string;
    posterGlow: string;
    planetGlow: string;
    debris: string;
  };
  camera: {
    position: readonly [number, number, number];
    target: readonly [number, number, number];
    fov: number;
    driftIntensity: number;
  };
  intro: {
    duration: number;
    backgroundStart: number;
    planetReveal: number;
    stationReveal: number;
    shuttleReveal: number;
    effectsReveal: number;
  };
  lights: {
    ambient: {
      color: string;
      intensity: number;
    };
    key: HeroSceneLight;
    fill: HeroSceneLight;
    rim: HeroSceneLight;
    warm: HeroSceneLight;
    cameraFill: HeroSceneLight;
  };
  backgroundLayers: {
    starfield: {
      spriteUrl: string;
      primaryCount: number;
      clusterCount: number;
      spread: number;
      depth: number;
      size: number;
      primaryOpacity: number;
      clusterGroupCount: number;
      clusterRadius: number;
      clusterSpread: number;
      clusterSize: number;
      clusterOpacity: number;
    };
    texturedLayers: readonly HeroSceneBackgroundTextureLayer[];
    farTraffic: {
      spriteUrl: string;
      count: number;
      spread: number;
      depth: number;
      lengthRange: readonly [number, number];
      thicknessRange: readonly [number, number];
      opacityRange: readonly [number, number];
    };
    orbitalDebris: {
      count: number;
      spread: number;
      depth: number;
      minSize: number;
      maxSize: number;
      opacity: number;
    };
  };
  resources: {
    full: {
      stationModel: boolean;
      shuttle: boolean;
      astronaut: boolean;
      bloom: boolean;
    };
  };
  assets: {
    planet: {
      variant: string;
      credit: HeroSceneAssetCredit;
      textures: {
        albedoUrl: string;
        cloudUrl: string;
        normalUrl: string;
        roughnessUrl: string;
        emissiveUrl: string;
      };
      full: HeroSceneTransform & {
        targetSize: number;
      };
      surfaceSegments: number;
      cloudSegments: number;
      spinSpeed: number;
      cloudScale: number;
      cloudOpacity: number;
      atmosphereScale: number;
      rimStrength: number;
    };
    station: {
      modelUrl: string;
      credit: HeroSceneAssetCredit;
      surfaceTextures: {
        hullUrl: string;
      };
      materialRepair: HeroSceneMaterialRepair;
      introTransform: HeroSceneTransform;
      settledTransform: HeroSceneTransform;
      supportArms: readonly HeroSceneMeshTransform[];
      introScale: number;
      settledScale: number;
      introDuration: number;
      revealDelay: number;
      targetSize: number;
      swaySpeed: number;
      spinSpeed: number;
      spinAxes: {
        primary: readonly [number, number, number];
        secondary: readonly [number, number, number];
      };
      spinCycleDuration: number;
      spinBlendMode: "ping-pong";
    };
    astronaut: {
      modelUrl: string;
      credit: HeroSceneAssetCredit;
      targetSize: number;
      anchorOffset: readonly [number, number, number];
      baseOffset: readonly [number, number, number];
      rotation: readonly [number, number, number];
      driftAmplitude: readonly [number, number, number];
      driftSpeed: readonly [number, number, number];
      orbitRadius: number;
      orbitHeight: number;
      orbitMode: "front-hemisphere-patrol";
      orbitPhaseOffsets: readonly [number, number, number, number];
      spinPhaseOffset: number;
      frontBias: number;
      materialTuning: {
        textureAnisotropy: number;
        fabricRoughness: number;
        fabricColorLift: number;
        hardSurfaceRoughness: number;
        hardSurfaceMetalness: number;
        visorOpacity: number;
        visorTransmission: number;
        visorRoughness: number;
        detailLightIntensity: number;
        detailLightDistance: number;
      };
      hiddenNodeNames?: readonly string[];
      hiddenMaterialNames?: readonly string[];
      tether: {
        controlOffsetA: readonly [number, number, number];
        controlOffsetB: readonly [number, number, number];
        radius: number;
        segments: number;
        radialSegments: number;
        color: string;
        metalness: number;
        roughness: number;
        detailRepeat: number;
        swayStrength: number;
        swayLag: number;
      };
    };
    shuttle: {
      credit: HeroSceneAssetCredit;
      position: readonly [number, number, number];
      rotation: readonly [number, number, number];
      scale: number;
      bobSpeed: number;
    };
  };
};

export const heroSceneConfig = {
  sceneLabel: "BE A HAPPY MAN",
  unsupportedLabel: "Full-Only Compatibility Gate",
  palette: {
    background: "#030812",
    fog: "#07152a",
    nebulaA: "#224f84",
    nebulaB: "#17345a",
    nebulaC: "#452257",
    sunlight: "#f4f7ff",
    rimLight: "#8fd4ff",
    stationHull: "#c9d3de",
    stationTrim: "#eef3fa",
    solarFrame: "#9fb5cf",
    solarCell: "#23395c",
    shuttleHull: "#e2e7ef",
    shuttleAccent: "#ff9a67",
    engineGlow: "#8bcfff",
    atmosphere: "#72cfff",
    starCool: "#f8fbff",
    starWarm: "#fff2e6",
    posterGlow: "#61c4ff",
    planetGlow: "#74d6ff",
    debris: "#5f7e98",
  },
  camera: {
    position: [0.98, 0.38, 13.46],
    target: [2.08, 0.28, -0.28],
    fov: 35,
    driftIntensity: 0.1,
  },
  intro: {
    duration: 3.1,
    backgroundStart: 0.02,
    planetReveal: 0.05,
    stationReveal: 0.12,
    shuttleReveal: 1.18,
    effectsReveal: 1.2,
  },
  lights: {
    ambient: {
      color: "#dce9ff",
      intensity: 0.54,
    },
    key: {
      color: "#f3f7ff",
      intensity: 2.75,
      position: [-8.2, 5.8, 7.6],
    },
    fill: {
      color: "#79d4ff",
      intensity: 9.4,
      distance: 34,
      position: [6.4, -1.1, 5.2],
    },
    rim: {
      color: "#7ef0ff",
      intensity: 7.6,
      distance: 26,
      position: [4.4, 3.2, 8],
    },
    warm: {
      color: "#ff8f63",
      intensity: 4.1,
      distance: 20,
      position: [5.2, -2.2, 0.6],
    },
    cameraFill: {
      color: "#b8deff",
      intensity: 1.35,
      distance: 24,
      position: [7.2, 1.6, 8.4],
    },
  },
  backgroundLayers: {
    starfield: {
      spriteUrl: "/optimized/textures/hero/space/star-soft.svg",
      primaryCount: 112,
      clusterCount: 18,
      spread: 30,
      depth: 24,
      size: 0.034,
      primaryOpacity: 0.84,
      clusterGroupCount: 3,
      clusterRadius: 2.8,
      clusterSpread: 1.4,
      clusterSize: 0.052,
      clusterOpacity: 0.3,
    },
    texturedLayers: [
      {
        key: "nebula-soft-main",
        textureUrl: "/optimized/textures/hero/space/nebula-soft-main.svg",
        color: "#ffffff",
        opacity: 0.92,
        position: [0.12, 0.18, -17.8],
        rotation: [0.008, 0, -0.03],
        scale: [31.2, 18.6, 1],
        drift: [0.005, 0.003, 0],
        pulseAmplitude: 0.002,
        speed: 0.024,
        blendMode: "normal",
      },
      {
        key: "nebula-soft-haze",
        textureUrl: "/optimized/textures/hero/space/nebula-soft-haze.svg",
        color: "#ffffff",
        opacity: 0.48,
        position: [7.1, -0.12, -15.6],
        rotation: [0, 0, -0.05],
        scale: [20.8, 12.8, 1],
        drift: [0.004, 0.002, 0],
        pulseAmplitude: 0.002,
        speed: 0.028,
        blendMode: "normal",
      },
    ],
    farTraffic: {
      spriteUrl: "/optimized/textures/hero/space/traffic-streak.svg",
      count: 0,
      spread: 6.4,
      depth: 8.2,
      lengthRange: [0.36, 0.66],
      thicknessRange: [0.04, 0.08],
      opacityRange: [0, 0],
    },
    orbitalDebris: {
      count: 0,
      spread: 5.4,
      depth: 4.6,
      minSize: 0.08,
      maxSize: 0.14,
      opacity: 0.04,
    },
  },
  resources: {
    full: {
      stationModel: true,
      shuttle: false,
      astronaut: true,
      bloom: true,
    },
  },
  assets: {
    planet: {
      variant: "earth-cinematic",
      credit: {
        name: "NASA Earth Texture Stack",
        author: "NASA SVS / NASA Visible Earth / NASA Earth Observatory",
        license: "NASA media guidelines / generally not copyrighted",
        notes:
          "Official NASA Earth day, cloud, and night maps resized locally to 2K for the homepage hero and combined with locally derived normal and roughness maps.",
      },
      textures: {
        albedoUrl: "/optimized/textures/hero/earth-day.jpg",
        cloudUrl: "/optimized/textures/hero/earth-clouds.jpg",
        normalUrl: "/optimized/textures/hero/earth-normal.png",
        roughnessUrl: "/optimized/textures/hero/earth-roughness.png",
        emissiveUrl: "/optimized/textures/hero/earth-night.jpg",
      },
      full: {
        position: [-6.48, 0.88, -12.08],
        rotation: [0.3, 0.98, -0.16],
        targetSize: 11.4,
      },
      surfaceSegments: 176,
      cloudSegments: 132,
      spinSpeed: 0.01,
      cloudScale: 1.016,
      cloudOpacity: 0.44,
      atmosphereScale: 1.032,
      rimStrength: 1.04,
    },
    station: {
      modelUrl: "/optimized/models/hero/gateway-core.gltf",
      credit: {
        name: "Gateway Lunar Space Station 3D Model",
        author: "NASA Conceptual Image Lab",
        license: "NASA media guidelines / generally not copyrighted",
        notes: "Converted locally from the original gateway-core.glb into gateway-core.gltf + gateway-core.bin + external PNG textures so each runtime asset stays under the 24 MB cap while preserving the original material chains and hero composition.",
      },
      surfaceTextures: {
        hullUrl: "/optimized/textures/hero/station-hull.svg",
      },
      materialRepair: {
        fallbackMaterialNames: ["Default"],
        fallbackNodeNames: ["NG_HALO.001"],
        hiddenNodeNames: ["NG_HALO", "NG_HALO.001"],
        preserveNodeNames: ["Big Arm_1", "Big Arm_2", "Little_Arm_1", "Little_Arm_2"],
        transparentMaterialNames: ["NDS_ports", "NDS_ports.001", "NDS_ports.002"],
        fallbackColor: "#d9e0e8",
        fallbackMetalness: 0.78,
        fallbackRoughness: 0.34,
        fallbackBumpScale: 0.03,
        alphaTest: 0.08,
        textureAnisotropy: 8,
      },
      introTransform: {
        position: [7.14, 1.56, -2.36],
        rotation: [0.03, -1.18, 0.03],
      },
      settledTransform: {
        position: [3.78, 0.52, -0.08],
        rotation: [0.05, -0.88, 0.02],
      },
      supportArms: [
        {
          position: [-1.08, 0.22, 0.18],
          rotation: [0.06, 0.1, -0.28],
          scale: [2.14, 0.16, 0.18],
        },
        {
          position: [1.1, 0.28, -0.12],
          rotation: [0.06, -0.1, 0.28],
          scale: [2.12, 0.16, 0.18],
        },
      ],
      introScale: 0.62,
      settledScale: 0.88,
      introDuration: 2.26,
      revealDelay: 0.02,
      targetSize: 5.52,
      swaySpeed: 0.11,
      spinSpeed: 0.027,
      spinAxes: {
        primary: [0.16, 0.95, 0.26],
        secondary: [-0.28, 0.91, 0.3],
      },
      spinCycleDuration: 18,
      spinBlendMode: "ping-pong",
    },
    astronaut: {
      modelUrl: "/optimized/models/hero/astronaut-eva-realistic.glb",
      credit: {
        name: "Extravehicular Mobility Unit 3D Model",
        author: "NASA Johnson Space Center / NASA 3D Resources",
        license: "NASA media guidelines / generally not copyrighted",
        notes:
          "Downloaded from NASA 3D Resources and re-framed as a small right-side EVA detail after the low-poly astronaut asset proved too coarse for the hero scene.",
      },
      targetSize: 0.28,
      anchorOffset: [1.8, 0.52, 0.96],
      baseOffset: [2.34, 0.96, 1.58],
      rotation: [0.08, 1.22, -0.08],
      driftAmplitude: [0.11, 0.09, 0.08],
      driftSpeed: [0.32, 0.24, 0.21],
      orbitRadius: 0.94,
      orbitHeight: 0.34,
      orbitMode: "front-hemisphere-patrol",
      orbitPhaseOffsets: [0, 1.5707963267948966, 3.141592653589793, 4.71238898038469],
      spinPhaseOffset: 0.38,
      frontBias: 1.56,
      materialTuning: {
        textureAnisotropy: 16,
        fabricRoughness: 0.58,
        fabricColorLift: 0.06,
        hardSurfaceRoughness: 0.28,
        hardSurfaceMetalness: 0.11,
        visorOpacity: 0.56,
        visorTransmission: 0.9,
        visorRoughness: 0.12,
        detailLightIntensity: 3.45,
        detailLightDistance: 3.7,
      },
      tether: {
        controlOffsetA: [0.28, 0.18, 0.34],
        controlOffsetB: [-0.12, -0.02, -0.16],
        radius: 0.02,
        segments: 28,
        radialSegments: 10,
        color: "#dfe9f5",
        metalness: 0.18,
        roughness: 0.58,
        detailRepeat: 10,
        swayStrength: 0.06,
        swayLag: 3.8,
      },
    },
    shuttle: {
      credit: {
        name: "Escort Shuttle Kitbash",
        author: "Repository local geometry",
        license: "Project local original work",
        notes: "Built from primitive geometry to keep the hero lightweight and editable.",
      },
      position: [2.06, -1, 0.9],
      rotation: [0.08, -0.62, -0.16],
      scale: 0.74,
      bobSpeed: 0.78,
    },
  },
} as const satisfies HeroSceneConfig;


