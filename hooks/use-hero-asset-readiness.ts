"use client";

import { startTransition, useEffect, useRef, useState } from "react";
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
  const warmupStartedRef = useRef(false);

  useEffect(() => {
    warmupStartedRef.current = false;
    setReadiness(INITIAL_READINESS);
  }, [scene.sceneLabel]);

  useEffect(() => {
    if (!active || warmupStartedRef.current) {
      return;
    }

    warmupStartedRef.current = true;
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
          astronautPrepared: current.astronautPrepared || patch.astronautPrepared === true,
          backgroundReady: current.backgroundReady || patch.backgroundReady === true,
          planetReady: current.planetReady || patch.planetReady === true,
          stationPrepared: current.stationPrepared || patch.stationPrepared === true,
        }));
      });
    };

    const loadTextures = async (urls: readonly string[]) => {
      await Promise.all(
        urls.map((url) => textureLoader.loadAsync(url).catch(() => null)),
      );
    };

    const queue = (work: () => void, order: number) => {
      const timer = window.setTimeout(work, order * motion.hero.assetWarmupStepMs);
      timers.push(timer);
    };

    markHeroProfile("assets:warmup-start");

    const warmupSteps: Array<() => void> = [
      ...stationTextureUrls.map((url) => () => {
        useTexture.preload(url);
      }),
      () => {
        useGLTF.preload(scene.assets.station.modelUrl);
      },
      () => {
        useGLTF.preload(scene.assets.astronaut.modelUrl);
      },
      ...backgroundTextureUrls.map((url) => () => {
        useTexture.preload(url);
      }),
      ...planetTextureUrls.map((url) => () => {
        useTexture.preload(url);
      }),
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

    void Promise.all([
      loadTextures(backgroundTextureUrls).then(() => {
        commitReadiness({ backgroundReady: true }, "assets:background-ready");
      }),
      loadTextures(planetTextureUrls).then(() => {
        commitReadiness({ planetReady: true }, "assets:planet-ready");
      }),
      Promise.all([
        loadTextures(stationTextureUrls),
        gltfLoader.loadAsync(scene.assets.station.modelUrl).catch(() => null),
      ]).then(() => {
        commitReadiness({ stationPrepared: true }, "assets:station-prepared");
      }),
      gltfLoader.loadAsync(scene.assets.astronaut.modelUrl).catch(() => null).then(() => {
        commitReadiness({ astronautPrepared: true }, "assets:astronaut-prepared");
      }),
    ]);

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
