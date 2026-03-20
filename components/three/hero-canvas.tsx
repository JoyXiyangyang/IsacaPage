"use client";

import { startTransition, useEffect, useState } from "react";
import { AdaptiveDpr } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";

import { HeroScene } from "@/components/three/hero-scene";
import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroAssetReadiness } from "@/hooks/use-hero-asset-readiness";
import type { HeroSceneConfig, MotionConfig } from "@/src/config";

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

type HeroCanvasProps = {
  assetReadiness: HeroAssetReadiness;
  motion: MotionConfig;
  scene: HeroSceneConfig;
};

export function HeroCanvas({ assetReadiness, motion, scene }: HeroCanvasProps) {
  const [stationPrepared, setStationPrepared] = useState(false);
  const [stationVisible, setStationVisible] = useState(false);
  const [astronautPrepared, setAstronautPrepared] = useState(false);
  const [astronautVisible, setAstronautVisible] = useState(false);
  const [shuttleVisible, setShuttleVisible] = useState(false);
  const [effectsReady, setEffectsReady] = useState(false);
  const [introSettled, setIntroSettled] = useState(false);

  useEffect(() => {
    setStationPrepared(false);
    setStationVisible(false);
    setAstronautPrepared(false);
    setAstronautVisible(false);
    setShuttleVisible(false);
    setEffectsReady(false);
    setIntroSettled(false);
  }, [scene.sceneLabel]);

  useEffect(() => {
    if (!assetReadiness.stationPrepared) {
      return;
    }

    startTransition(() => {
      markHeroProfile("station:prepare-start");
      setStationPrepared(true);
    });
  }, [assetReadiness.stationPrepared]);

  useEffect(() => {
    if (!assetReadiness.astronautPrepared || !scene.resources.full.astronaut) {
      return;
    }

    startTransition(() => {
      markHeroProfile("astronaut:prepare-start");
      setAstronautPrepared(true);
    });
  }, [assetReadiness.astronautPrepared, scene.resources.full.astronaut]);

  useEffect(() => {
    if (!stationPrepared) {
      return;
    }

    const timer = window.setTimeout(() => {
      startTransition(() => {
        markHeroProfile("station:mount-start");
        setStationVisible(true);
      });
    }, motion.hero.stationRevealDelayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [motion.hero.stationRevealDelayMs, stationPrepared]);

  useEffect(() => {
    if (!stationVisible || !astronautPrepared || !scene.resources.full.astronaut) {
      return;
    }

    const timer = window.setTimeout(() => {
      startTransition(() => {
        markHeroProfile("astronaut:mount-start");
        setAstronautVisible(true);
      });
    }, scene.assets.astronaut.revealDelay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    astronautPrepared,
    scene.assets.astronaut.revealDelay,
    scene.resources.full.astronaut,
    stationVisible,
  ]);

  useEffect(() => {
    if (!stationVisible) {
      return;
    }

    const idleWindow = window as IdleWindow;
    let shuttleIdleHandle: number | undefined;

    const timer = window.setTimeout(() => {
      const activate = () => {
        startTransition(() => {
          markHeroProfile("shuttle:mount-start");
          setShuttleVisible(true);
        });
      };

      if (idleWindow.requestIdleCallback) {
        shuttleIdleHandle = idleWindow.requestIdleCallback(
          () => {
            activate();
          },
          { timeout: 900 },
        );
        return;
      }

      activate();
    }, motion.hero.shuttleRevealDelayMs);

    return () => {
      window.clearTimeout(timer);
      if (shuttleIdleHandle !== undefined) {
        idleWindow.cancelIdleCallback?.(shuttleIdleHandle);
      }
    };
  }, [motion.hero.shuttleRevealDelayMs, stationVisible]);

  useEffect(() => {
    if (!assetReadiness.backgroundReady) {
      return;
    }

    const idleWindow = window as IdleWindow;
    let effectsIdleHandle: number | undefined;

    const timer = window.setTimeout(() => {
      const activate = () => {
        startTransition(() => {
          markHeroProfile("canvas:effects-ready");
          setEffectsReady(true);
        });
      };

      if (idleWindow.requestIdleCallback) {
        effectsIdleHandle = idleWindow.requestIdleCallback(
          () => {
            activate();
          },
          { timeout: 1320 },
        );
        return;
      }

      activate();
    }, motion.hero.effectsRevealDelayMs);

    return () => {
      window.clearTimeout(timer);
      if (effectsIdleHandle !== undefined) {
        idleWindow.cancelIdleCallback?.(effectsIdleHandle);
      }
    };
  }, [assetReadiness.backgroundReady, motion.hero.effectsRevealDelayMs]);

  useEffect(() => {
    if (!stationVisible) {
      return;
    }

    const timer = window.setTimeout(() => {
      startTransition(() => {
        setIntroSettled(true);
      });
    }, Math.round(scene.assets.station.introDuration * 1000) + 240);

    return () => {
      window.clearTimeout(timer);
    };
  }, [scene.assets.station.introDuration, stationVisible]);

  const progressiveIntro = !introSettled;
  const dpr: [number, number] = progressiveIntro
    ? [0.58, 0.78]
    : [...motion.performance.fullDpr];

  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={dpr}
        performance={{
          min: progressiveIntro ? 0.48 : 0.72,
          debounce: 280,
        }}
        gl={{
          alpha: true,
          antialias: effectsReady,
          powerPreference: "high-performance",
        }}
      >
        <HeroScene
          astronautPrepared={astronautPrepared && scene.resources.full.astronaut}
          astronautVisible={astronautVisible && scene.resources.full.astronaut}
          backgroundReady={assetReadiness.backgroundReady}
          effectsEnabled={effectsReady && scene.resources.full.bloom}
          planetReady={assetReadiness.planetReady}
          progressiveIntro={progressiveIntro}
          scene={scene}
          shuttleEnabled={shuttleVisible && scene.resources.full.shuttle}
          stationPrepared={stationPrepared}
          stationVisible={stationVisible}
        />
        <AdaptiveDpr pixelated />
      </Canvas>
    </div>
  );
}
