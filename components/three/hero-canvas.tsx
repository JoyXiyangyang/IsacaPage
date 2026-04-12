"use client";

import { startTransition, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";

import { HeroScene } from "@/components/three/hero-scene";
import type {
  HeroAssetReadiness,
  HeroAssetReadinessCallbacks,
} from "@/hooks/use-hero-asset-readiness";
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
  assetReadinessCallbacks: HeroAssetReadinessCallbacks;
  curtainActive: boolean;
  lifecycle: HeroLifecycleState;
  motion: MotionConfig;
  scene: HeroSceneConfig;
};

export function HeroCanvas({
  assetReadiness,
  assetReadinessCallbacks,
  curtainActive,
  lifecycle,
  motion,
  scene,
}: HeroCanvasProps) {
  const [stationVisible, setStationVisible] = useState(false);
  const [astronautMounted, setAstronautMounted] = useState(false);
  const [astronautVisible, setAstronautVisible] = useState(false);
  const [effectsReady, setEffectsReady] = useState(false);
  const [introSettled, setIntroSettled] = useState(false);
  const [tabVisible, setTabVisible] = useState(
    typeof document === "undefined" ? true : !document.hidden,
  );

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const handleVisibilityChange = () => {
      setTabVisible(!document.hidden);
    };

    handleVisibilityChange();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    setStationVisible(false);
    setAstronautMounted(false);
    setAstronautVisible(false);
    setEffectsReady(false);
    setIntroSettled(false);
  }, [scene.sceneLabel]);

  useEffect(() => {
    if (!assetReadiness.stationPrepared || !scene.resources.full.stationModel) {
      return;
    }

    markHeroProfile("station:prepare-start");
    const timer = window.setTimeout(() => {
      startTransition(() => {
        markHeroProfile("station:mount-start");
        setStationVisible(true);
      });
    }, motion.hero.stationRevealDelayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    assetReadiness.stationPrepared,
    motion.hero.stationRevealDelayMs,
    scene.resources.full.stationModel,
  ]);

  useEffect(() => {
    if (!introSettled || !scene.resources.full.astronaut) {
      return;
    }

    markHeroProfile("astronaut:prepare-start");
    startTransition(() => {
      markHeroProfile("astronaut:mount-start");
      setAstronautMounted(true);
    });
  }, [
    introSettled,
    scene.resources.full.astronaut,
  ]);

  useEffect(() => {
    if (!astronautMounted || !assetReadiness.astronautPrepared || !scene.resources.full.astronaut) {
      return;
    }

    const timer = window.setTimeout(() => {
      startTransition(() => {
        setAstronautVisible(true);
      });
    }, motion.hero.astronautRevealDelayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    assetReadiness.astronautPrepared,
    astronautMounted,
    motion.hero.astronautRevealDelayMs,
    scene.resources.full.astronaut,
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
    !tabVisible || lifecycle === "sleeping"
      ? "sleep"
      : curtainActive || lifecycle === "warming"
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
    effectsReady && scene.resources.full.bloom && renderBudget === "full";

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
          assetReadinessCallbacks={assetReadinessCallbacks}
          astronautMounted={astronautMounted && scene.resources.full.astronaut}
          astronautVisible={astronautVisible && scene.resources.full.astronaut}
          effectsEnabled={bloomEnabled}
          progressiveIntro={progressiveIntro}
          scene={scene}
          stationVisible={stationVisible}
        />
      </Canvas>
    </div>
  );
}
