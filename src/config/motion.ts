type ProgressWindow = readonly [number, number];
type AxisVector3 = readonly [number, number, number];

type PngLayerConfig = {
  id:
  | "parallax0"
  | "parallax1"
  | "parallax2"
  | "parallax3"
  | "parallax4"
  | "parallax5"
  | "parallax6"
  | "parallax7"
  | "parallax8";
  image: string;
  speed: number;
  priority?: boolean;
};

type NarrativeIdentityConfig = {
  src: string;
  leftPercent: number;
  topVh: number;
  widthRem: number;
  maxWidthVw: number;
  cleanupPatch: {
    widthRem: number;
    heightRem: number;
    background: string;
    blurPx: number;
    opacity: number;
  };
};

type NarrativeCopyAnchorConfig = {
  rightVw: number;
  bottomVh: number;
  widthRem: number;
};

type NarrativeBottomContinuationStripConfig = {
  image: string;
  tileHeightPx: number;
  bleedPx: number;
};

type NarrativeHandoffConfig = {
  blackSurfaceColor: string;
  bottomBlackoutHeightVh: number;
  layerFade: number;
};

type NarrativeMotionConfig = {
  sectionHeightVh: number;
  entryRange: ProgressWindow;
  travelRange: ProgressWindow;
  settleRange: ProgressWindow;
  handoffRange: ProgressWindow;
  artboardHeightPx: number;
  entryOffsetPx: number;
  travelDistancePx: number;
  bottomCoveragePx: number;
  bottomFillHeightPx: number;
  bottomRockOpacity: number;
  bottomFillOpacity: number;
  bottomContinuationStrip: NarrativeBottomContinuationStripConfig;
  sceneAspectRatio: number;
  baseBackgroundColor: string;
  topVeilColor: string;
  pngLayers: readonly PngLayerConfig[];
  identity: NarrativeIdentityConfig;
  copyAnchor: NarrativeCopyAnchorConfig;
  logoRevealRange: ProgressWindow;
  copyRevealRange: ProgressWindow;
  handoff: NarrativeHandoffConfig;
};

type CurtainLoaderPanelMotionProfile = {
  delayMs: number;
  durationMs: number;
  liftPercent: number;
};

type CurtainLoaderMotionConfig = {
  minimumCountdownMs: number;
  countdownDecimals: number;
  exitEasing: string;
  panelProfiles: readonly CurtainLoaderPanelMotionProfile[];
};

type AstronautShowcaseMotionConfig = {
  sectionHeightVh: number;
  observerMarginPx: number;
  revealRange: ProgressWindow;
  holdRange: ProgressWindow;
  exitRange: ProgressWindow;
  textRevealRange: ProgressWindow;
  dpr: readonly [number, number];
  lifecycle: {
    sleepEnterMarginPx: number;
    wakeEnterMarginPx: number;
  };
  cameraDrift: {
    amplitudeX: number;
    amplitudeY: number;
    lookAtLift: number;
    speed: number;
  };
  modelFloat: {
    positionAmplitude: AxisVector3;
    positionSpeed: AxisVector3;
    rotationAmplitude: AxisVector3;
  };
  pointer: {
    focusWindow: {
      x: readonly [number, number];
      y: readonly [number, number];
    };
    deadZone: readonly [number, number];
    trackingDamping: number;
    recoverDamping: number;
    velocitySmoothing: number;
    fastSweepVelocity: number;
    fastSweepCooldownMs: number;
    recoverWindowSeconds: number;
    headZone: {
      x: readonly [number, number];
      y: readonly [number, number];
    };
    chestZone: {
      x: readonly [number, number];
      y: readonly [number, number];
    };
  };
  look: {
    head: {
      yawDeg: number;
      pitchDeg: number;
      damping: number;
    };
    neck: {
      yawDeg: number;
      pitchDeg: number;
      damping: number;
    };
    upperSpine: {
      yawDeg: number;
      pitchDeg: number;
      damping: number;
    };
    shoulderYawDeg: number;
    shoulderRollDeg: number;
    inspectHeadTiltDeg: number;
  };
  turn: {
    activateThreshold: number;
    maxYawDeg: number;
    damping: number;
    spineWeights: readonly [number, number, number];
    shoulderWeight: number;
    armFollowDeg: number;
    forwardLeanDeg: number;
  };
  inspect: {
    headDwellMs: number;
    chestDwellMs: number;
    lowVelocityThreshold: number;
    enterDamping: number;
    exitDamping: number;
    passiveLeanDeg: number;
  };
  gesture: {
    trackSuppression: number;
    minGapMs: number;
    majorCooldownMs: number;
    queueSize: number;
    idleMs: number;
    sustainedInteractionMs: number;
  };
};

type FirewallShowcaseMotionConfig = {
  sectionHeightVh: number;
  observerMarginPx: number;
  revealRange: ProgressWindow;
  holdRange: ProgressWindow;
  exitRange: ProgressWindow;
  dpr: readonly [number, number];
  lifecycle: {
    sleepEnterMarginPx: number;
    wakeEnterMarginPx: number;
  };
  cameraLoop: {
    cycleSeconds: number;
    entryDamping: number;
    stopDamping: number;
    lateralAmplitude: number;
    verticalAmplitude: number;
    dollyAmplitude: number;
    lookAtAmplitude: number;
  };
};

type ShowcaseTrackDirection = -1 | 1;

type ShowcaseTrackMotionConfig = {
  id: string;
  defaultDirection: ShowcaseTrackDirection;
  laneOffsetY: number;
  scannerOffsetPercent: number;
  asciiRevealSide: "left" | "right";
  seamSide: "left" | "right";
};

type ShowcaseCopyDesktopAnchorConfig = {
  leftPercent: number;
  centerOffsetY: number;
  maxWidthRem: number;
};

type ShowcaseCopyMobileAnchorConfig = {
  topRem: number;
  leftRem: number;
  maxWidthRem: number;
};

type ShowcaseMotionConfig = {
  stageRevealRange: ProgressWindow;
  streamBaseSpeed: number;
  streamMinCruiseSpeed: number;
  streamMaxReleaseSpeed: number;
  dragFriction: number;
  cardWidth: number;
  cardHeight: number;
  cardGap: number;
  scannerWidth: number;
  scannerHeight: number;
  railBaseIntensity: number;
  railScanIntensity: number;
  railBaseParticles: number;
  railScanParticles: number;
  railBaseFadeZonePx: number;
  railScanFadeZonePx: number;
  railTransitionSpeed: number;
  trackDrifterCount: number;
  trackDrifterBandHeightPx: number;
  transitionParticleCount: number;
  transitionBurstStrength: number;
  backgroundParticlesEnabled: boolean;
  tracks: readonly ShowcaseTrackMotionConfig[];
  copyDesktopAnchor: ShowcaseCopyDesktopAnchorConfig;
  copyMobileAnchor: ShowcaseCopyMobileAnchorConfig;
  backgroundGlowOpacity: number;
  backgroundGlowScale: number;
  backgroundGlowCycleS: number;
};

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
    astronautRevealDelayMs: number;
    shuttleRevealDelayMs: number;
    effectsRevealDelayMs: number;
    sleepEnterMarginPx: number;
    wakeEnterMarginPx: number;
    wakeDebounceMs: number;
  };
  curtainLoader: CurtainLoaderMotionConfig;
  astronautShowcase: AstronautShowcaseMotionConfig;
  firewallShowcase: FirewallShowcaseMotionConfig;
  narrative: NarrativeMotionConfig;
  showcase: ShowcaseMotionConfig;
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
    astronautRevealDelayMs: 220,
    shuttleRevealDelayMs: 860,
    effectsRevealDelayMs: 1180,
    sleepEnterMarginPx: 96,
    wakeEnterMarginPx: 140,
    wakeDebounceMs: 180,
  },
  curtainLoader: {
    minimumCountdownMs: 3000,
    countdownDecimals: 1,
    exitEasing: "cubic-bezier(0.74, 0, 0.16, 1)",
    panelProfiles: [
      { delayMs: 0, durationMs: 920, liftPercent: 106 },
      { delayMs: 86, durationMs: 1180, liftPercent: 128 },
      { delayMs: 134, durationMs: 980, liftPercent: 114 },
      { delayMs: 192, durationMs: 1320, liftPercent: 142 },
      { delayMs: 248, durationMs: 1060, liftPercent: 120 },
    ],
  },
  astronautShowcase: {
    sectionHeightVh: 180,
    observerMarginPx: 340,
    revealRange: [0.06, 0.24],
    holdRange: [0.24, 0.68],
    exitRange: [0.7, 0.94],
    textRevealRange: [0.1, 0.26],
    dpr: [1, 1.5],
    lifecycle: {
      sleepEnterMarginPx: 96,
      wakeEnterMarginPx: 140,
    },
    cameraDrift: {
      amplitudeX: 0.01,
      amplitudeY: 0.008,
      lookAtLift: 0,
      speed: 0.22,
    },
    modelFloat: {
      positionAmplitude: [0.012, 0.018, 0.008],
      positionSpeed: [0.42, 0.34, 0.28],
      rotationAmplitude: [0.008, 0.006, 0.006],
    },
    pointer: {
      focusWindow: {
        x: [0.08, 0.72],
        y: [0.16, 0.9],
      },
      deadZone: [0.065, 0.05],
      trackingDamping: 12,
      recoverDamping: 5.2,
      velocitySmoothing: 15,
      fastSweepVelocity: 4.8,
      fastSweepCooldownMs: 2800,
      recoverWindowSeconds: 1.2,
      headZone: {
        x: [-0.54, 0.34],
        y: [0.28, 0.92],
      },
      chestZone: {
        x: [-0.58, 0.42],
        y: [-0.26, 0.24],
      },
    },
    look: {
      head: {
        yawDeg: 22,
        pitchDeg: 12,
        damping: 14,
      },
      neck: {
        yawDeg: 10,
        pitchDeg: 6,
        damping: 9.4,
      },
      upperSpine: {
        yawDeg: 8,
        pitchDeg: 4,
        damping: 6.4,
      },
      shoulderYawDeg: 2.8,
      shoulderRollDeg: 2.4,
      inspectHeadTiltDeg: 5.8,
    },
    turn: {
      activateThreshold: 0.35,
      maxYawDeg: 5.8,
      damping: 3.8,
      spineWeights: [0.2, 0.34, 0.46],
      shoulderWeight: 0.22,
      armFollowDeg: 6.4,
      forwardLeanDeg: 1.8,
    },
    inspect: {
      headDwellMs: 1100,
      chestDwellMs: 1500,
      lowVelocityThreshold: 0.9,
      enterDamping: 4.8,
      exitDamping: 3.2,
      passiveLeanDeg: 2.6,
    },
    gesture: {
      trackSuppression: 0.65,
      minGapMs: 4200,
      majorCooldownMs: 12000,
      queueSize: 1,
      idleMs: 8000,
      sustainedInteractionMs: 7200,
    },
  },
  firewallShowcase: {
    sectionHeightVh: 180,
    observerMarginPx: 320,
    revealRange: [0.08, 0.22],
    holdRange: [0.26, 0.74],
    exitRange: [0.78, 0.92],
    dpr: [0.9, 1.35],
    lifecycle: {
      sleepEnterMarginPx: 96,
      wakeEnterMarginPx: 140,
    },
    cameraLoop: {
      cycleSeconds: 20,
      entryDamping: 3.6,
      stopDamping: 5.4,
      lateralAmplitude: 0.12,
      verticalAmplitude: 0.05,
      dollyAmplitude: 0.08,
      lookAtAmplitude: 0.06,
    },
  },
  narrative: {
    sectionHeightVh: 300,
    entryRange: [0, 0.16],
    travelRange: [0.14, 0.54],
    settleRange: [0.54, 0.68],
    handoffRange: [0.68, 0.86],
    artboardHeightPx: 1038,
    entryOffsetPx: 44,
    travelDistancePx: 520,
    bottomCoveragePx: 144,
    bottomFillHeightPx: 88,
    bottomRockOpacity: 0,
    bottomFillOpacity: 0.34,
    bottomContinuationStrip: {
      image: "/optimized/png/parallax8-bottom-strip.png",
      tileHeightPx: 24,
      bleedPx: 20,
    },
    sceneAspectRatio: 3500 / 1038,
    baseBackgroundColor: "#ffaf1b",
    topVeilColor: "#07111d",
    pngLayers: [
      { id: "parallax0", image: "/optimized/png/parallax0.png", speed: 2, priority: true },
      { id: "parallax1", image: "/optimized/png/parallax1.png", speed: 5, priority: true },
      { id: "parallax2", image: "/optimized/png/parallax2-clean.png", speed: 11 },
      { id: "parallax3", image: "/optimized/png/parallax3.png", speed: 16 },
      { id: "parallax4", image: "/optimized/png/parallax4.png", speed: 26 },
      { id: "parallax5", image: "/optimized/png/parallax5.png", speed: 36 },
      { id: "parallax6", image: "/optimized/png/parallax6.png", speed: 49 },
      { id: "parallax7", image: "/optimized/png/parallax7.png", speed: 69 },
      { id: "parallax8", image: "/optimized/png/parallax8.png", speed: 100 },
    ],
    identity: {
      src: "/graphics/ishimura-identity.svg",
      leftPercent: 52.2,
      topVh: 9.4,
      widthRem: 30,
      maxWidthVw: 30,
      cleanupPatch: {
        widthRem: 32,
        heightRem: 7.4,
        background:
          "linear-gradient(180deg, rgba(223,112,29,0.98) 0%, rgba(215,108,27,0.98) 100%)",
        blurPx: 14,
        opacity: 0.98,
      },
    },
    copyAnchor: {
      rightVw: 3.2,
      bottomVh: 7.6,
      widthRem: 15,
    },
    logoRevealRange: [0, 0.05],
    copyRevealRange: [0, 0.05],
    handoff: {
      blackSurfaceColor: "#050203",
      bottomBlackoutHeightVh: 42,
      layerFade: 0.18,
    },
  },
  showcase: {
    stageRevealRange: [0.04, 0.34],
    streamBaseSpeed: 64,
    streamMinCruiseSpeed: 28,
    streamMaxReleaseSpeed: 880,
    dragFriction: 0.956,
    cardWidth: 440,
    cardHeight: 276,
    cardGap: 60,
    scannerWidth: 3,
    scannerHeight: 300,
    railBaseIntensity: 1.02,
    railScanIntensity: 1.42,
    railBaseParticles: 1100,
    railScanParticles: 1800,
    railBaseFadeZonePx: 44,
    railScanFadeZonePx: 24,
    railTransitionSpeed: 0.05,
    trackDrifterCount: 220,
    trackDrifterBandHeightPx: 116,
    transitionParticleCount: 180,
    transitionBurstStrength: 1,
    backgroundParticlesEnabled: false,
    tracks: [
      {
        id: "top",
        defaultDirection: 1,
        laneOffsetY: -224,
        scannerOffsetPercent: 61,
        asciiRevealSide: "right",
        seamSide: "right",
      },
      {
        id: "bottom",
        defaultDirection: -1,
        laneOffsetY: 224,
        scannerOffsetPercent: 39,
        asciiRevealSide: "left",
        seamSide: "left",
      },
    ],
    copyDesktopAnchor: {
      leftPercent: 5.2,
      centerOffsetY: 0,
      maxWidthRem: 23,
    },
    copyMobileAnchor: {
      topRem: 1.2,
      leftRem: 1.2,
      maxWidthRem: 20,
    },
    backgroundGlowOpacity: 0.94,
    backgroundGlowScale: 1.14,
    backgroundGlowCycleS: 78,
  },
} as const satisfies MotionConfig;
