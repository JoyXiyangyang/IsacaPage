"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";

import { HeroScene } from "@/components/three/hero-scene";
import type { HeroAssetReadiness } from "@/hooks/use-hero-asset-readiness";
import type { HeroLifecycleState } from "@/hooks/use-hero-lifecycle";
import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroSceneConfig, MotionConfig } from "@/src/config";

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

type HeroCanvasBudget = "full" | "reduced" | "sleep";

type HeroCanvasProps = {
  assetReadiness: HeroAssetReadiness;
  lifecycle: HeroLifecycleState;
  motion: MotionConfig;
  scene: HeroSceneConfig;
};

export function HeroCanvas({
  assetReadiness,
  lifecycle,
  motion,
  scene,
}: HeroCanvasProps) {
  const [stationPrepared, setStationPrepared] = useState(false);
  const [stationMountedReady, setStationMountedReady] = useState(false);
  const [stationVisible, setStationVisible] = useState(false);
  const [astronautPrepared, setAstronautPrepared] = useState(false);
  const [astronautVisible, setAstronautVisible] = useState(false);
  const [effectsReady, setEffectsReady] = useState(false);
  const [introSettled, setIntroSettled] = useState(false);

  useEffect(() => {
    setStationPrepared(false);
    setStationMountedReady(false);
    setStationVisible(false);
    setAstronautPrepared(false);
    setAstronautVisible(false);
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

  const handleStationHiddenMountReady = useCallback(() => {
    startTransition(() => {
      setStationMountedReady(true);
    });
  }, []);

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
    if (!stationPrepared || !stationMountedReady) {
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
  }, [motion.hero.stationRevealDelayMs, stationMountedReady, stationPrepared]);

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

  const renderBudget: HeroCanvasBudget =
    lifecycle === "sleeping"
      ? "sleep"
      : lifecycle === "warming"
        ? "reduced"
        : "full";
  const progressiveIntro = !introSettled;
  const dpr: [number, number] =
    !astronautVisible && progressiveIntro
      ? [0.58, 0.78]
      : renderBudget === "reduced"
        ? [0.68, 0.9]
        : [...motion.performance.fullDpr];
  const frameloop = renderBudget === "sleep" ? "never" : "always";
  const bloomEnabled =
    effectsReady &&
    scene.resources.full.bloom &&
    renderBudget === "full";

  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={dpr}
        frameloop={frameloop}
        performance={{
          min: progressiveIntro ? 0.48 : renderBudget === "reduced" ? 0.6 : 0.72,
          debounce: 280,
        }}
        gl={{
          alpha: true,
          antialias: bloomEnabled || astronautVisible,
          powerPreference: "high-performance",
        }}
      >
        <HeroScene
          astronautPrepared={astronautPrepared && scene.resources.full.astronaut}
          astronautVisible={astronautVisible && scene.resources.full.astronaut}
          backgroundReady={assetReadiness.backgroundReady}
          effectsEnabled={bloomEnabled}
          onStationHiddenMountReady={handleStationHiddenMountReady}
          planetReady={assetReadiness.planetReady}
          progressiveIntro={progressiveIntro}
          scene={scene}
          stationPrepared={stationPrepared}
          stationVisible={stationVisible}
        />
      </Canvas>
    </div>
  );
}
