"use client";

import { startTransition, useCallback, useEffect, useMemo, useState } from "react";

import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroSceneConfig, MotionConfig } from "@/src/config";

export type HeroAssetReadiness = {
  astronautPrepared: boolean;
  backgroundReady: boolean;
  planetReady: boolean;
  stationPrepared: boolean;
};

export type HeroAssetReadinessCallbacks = {
  onAstronautPrepared: () => void;
  onBackgroundReady: () => void;
  onPlanetReady: () => void;
  onStationPrepared: () => void;
};

type UseHeroAssetReadinessParams = {
  active: boolean;
  motion: MotionConfig;
  scene: HeroSceneConfig;
};

const INITIAL_READINESS: HeroAssetReadiness = {
  astronautPrepared: false,
  backgroundReady: false,
  planetReady: false,
  stationPrepared: false,
};

export function useHeroAssetReadiness({
  active,
  motion,
  scene,
}: UseHeroAssetReadinessParams) {
  const [readiness, setReadiness] =
    useState<HeroAssetReadiness>(INITIAL_READINESS);

  const commitReadiness = useCallback(
    (patch: Partial<HeroAssetReadiness>, mark: string) => {
      if (!active) {
        return;
      }

      markHeroProfile(mark);
      startTransition(() => {
        setReadiness((current) => ({
          astronautPrepared:
            current.astronautPrepared || patch.astronautPrepared === true,
          backgroundReady:
            current.backgroundReady || patch.backgroundReady === true,
          planetReady: current.planetReady || patch.planetReady === true,
          stationPrepared:
            current.stationPrepared || patch.stationPrepared === true,
        }));
      });
    },
    [active],
  );

  useEffect(() => {
    setReadiness(INITIAL_READINESS);
  }, [scene.sceneLabel]);

  useEffect(() => {
    if (!active) {
      return;
    }

    markHeroProfile("assets:observe-start");
    const readinessTimeout = window.setTimeout(() => {
      markHeroProfile("assets:timeout");
      startTransition(() => {
        setReadiness({
          astronautPrepared: true,
          backgroundReady: true,
          planetReady: true,
          stationPrepared: true,
        });
      });
    }, motion.hero.assetReadinessTimeoutMs);

    return () => {
      window.clearTimeout(readinessTimeout);
    };
  }, [active, motion.hero.assetReadinessTimeoutMs, scene.sceneLabel]);

  const callbacks = useMemo<HeroAssetReadinessCallbacks>(
    () => ({
      onAstronautPrepared: () => {
        commitReadiness(
          { astronautPrepared: true },
          "assets:astronaut-prepared",
        );
      },
      onBackgroundReady: () => {
        commitReadiness({ backgroundReady: true }, "assets:background-ready");
      },
      onPlanetReady: () => {
        commitReadiness({ planetReady: true }, "assets:planet-ready");
      },
      onStationPrepared: () => {
        commitReadiness({ stationPrepared: true }, "assets:station-prepared");
      },
    }),
    [commitReadiness],
  );

  return {
    readiness,
    callbacks,
  };
}
