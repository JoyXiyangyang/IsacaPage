"use client";

import { startTransition, useEffect, useState } from "react";
import { useGLTF, useTexture } from "@react-three/drei";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { TextureLoader } from "three";

import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroSceneConfig, MotionConfig } from "@/src/config";

export type HeroAssetReadiness = {
  astronautPrepared: boolean;
  backgroundReady: boolean;
  planetReady: boolean;
  stationPrepared: boolean;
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
  const [readiness, setReadiness] = useState<HeroAssetReadiness>(INITIAL_READINESS);

  useEffect(() => {
    if (!active) {
      setReadiness(INITIAL_READINESS);
      return;
    }

    let cancelled = false;
    const timers: number[] = [];
    const textureLoader = new TextureLoader();
    const gltfLoader = new GLTFLoader();
    const backgroundTextureUrls = [
      scene.backgroundLayers.starfield.spriteUrl,
      scene.backgroundLayers.farTraffic.spriteUrl,
      ...scene.backgroundLayers.texturedLayers.map((layer) => layer.textureUrl),
    ];
    const planetTextureUrls = [
      scene.assets.planet.textures.albedoUrl,
      scene.assets.planet.textures.cloudUrl,
      scene.assets.planet.textures.normalUrl,
      scene.assets.planet.textures.roughnessUrl,
      scene.assets.planet.textures.emissiveUrl,
    ];
    const stationTextureUrls = [scene.assets.station.surfaceTextures.hullUrl];

    const commitReadiness = (
      patch: Partial<HeroAssetReadiness>,
      mark: string,
    ) => {
      if (cancelled) {
        return;
      }

      markHeroProfile(mark);
      startTransition(() => {
        setReadiness((current) => ({
          ...current,
          ...patch,
        }));
      });
    };

    const loadTextures = async (urls: readonly string[]) => {
      await Promise.all(
        urls.map((url) => textureLoader.loadAsync(url).catch(() => null)),
      );
    };

    setReadiness(INITIAL_READINESS);
    markHeroProfile("assets:warmup-start");

    const queue = (work: () => void, order: number) => {
      const timer = window.setTimeout(work, order * motion.hero.assetWarmupStepMs);
      timers.push(timer);
    };

    const warmupSteps: Array<() => void> = [
      ...backgroundTextureUrls.map((url) => () => {
        useTexture.preload(url);
      }),
      ...planetTextureUrls.map((url) => () => {
        useTexture.preload(url);
      }),
      ...stationTextureUrls.map((url) => () => {
        useTexture.preload(url);
      }),
      () => {
        useGLTF.preload(scene.assets.station.modelUrl);
      },
      () => {
        useGLTF.preload(scene.assets.astronaut.modelUrl);
      },
      () => {
        // Escort shuttle uses local kitbash geometry only; keep the warmup order stable.
      },
    ];

    warmupSteps.forEach((step, index) => {
      queue(step, index);
    });

    const readinessTimeout = window.setTimeout(() => {
      if (cancelled) {
        return;
      }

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

    void (async () => {
      await loadTextures(backgroundTextureUrls);
      commitReadiness({ backgroundReady: true }, "assets:background-ready");

      await loadTextures(planetTextureUrls);
      commitReadiness({ planetReady: true }, "assets:planet-ready");

      await loadTextures(stationTextureUrls);
      await gltfLoader.loadAsync(scene.assets.station.modelUrl).catch(() => null);
      commitReadiness({ stationPrepared: true }, "assets:station-prepared");

      await gltfLoader.loadAsync(scene.assets.astronaut.modelUrl).catch(() => null);
      commitReadiness({ astronautPrepared: true }, "assets:astronaut-prepared");
    })();

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(readinessTimeout);
    };
  }, [
    active,
    motion.hero.assetReadinessTimeoutMs,
    motion.hero.assetWarmupStepMs,
    scene.assets.astronaut.modelUrl,
    scene.assets.planet.textures.albedoUrl,
    scene.assets.planet.textures.cloudUrl,
    scene.assets.planet.textures.normalUrl,
    scene.assets.planet.textures.roughnessUrl,
    scene.assets.planet.textures.emissiveUrl,
    scene.assets.station.modelUrl,
    scene.assets.station.surfaceTextures.hullUrl,
    scene.backgroundLayers.farTraffic.spriteUrl,
    scene.backgroundLayers.starfield.spriteUrl,
    scene.backgroundLayers.texturedLayers,
  ]);

  return readiness;
}
