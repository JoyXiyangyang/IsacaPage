"use client";

import { useEffect } from "react";

import { HeroPosterOverlay } from "@/components/sections/hero-poster-overlay";
import { HeroCanvas } from "@/components/three/hero-canvas";
import { HeroFallbackStage } from "@/components/three/hero-fallback-stage";
import { useHeroAssetReadiness } from "@/hooks/use-hero-asset-readiness";
import { useHeroLifecycle } from "@/hooks/use-hero-lifecycle";
import { useProgressiveHeroLoad } from "@/hooks/use-progressive-hero-load";
import type {
  HeroSceneConfig,
  HeroSectionConfig,
  MotionConfig,
} from "@/src/config";

type Hero3DSectionProps = {
  curtainActive?: boolean;
  hero: HeroSectionConfig;
  motion: MotionConfig;
  scene: HeroSceneConfig;
  onHeroReadyChange?: (ready: boolean) => void;
};

export function Hero3DSection({
  curtainActive = true,
  hero,
  motion,
  scene,
  onHeroReadyChange,
}: Hero3DSectionProps) {
  const { sectionRef, isVisible, mainReady } = useProgressiveHeroLoad();
  const lifecycle = useHeroLifecycle(sectionRef, motion.hero, { disabled: !mainReady });
  const { callbacks: assetReadinessCallbacks, readiness: assetReadiness } =
    useHeroAssetReadiness({
      active: isVisible,
      motion,
      scene,
    });
  const heroReady =
    mainReady &&
    assetReadiness.astronautPrepared &&
    assetReadiness.backgroundReady &&
    assetReadiness.planetReady &&
    assetReadiness.stationPrepared;

  useEffect(() => {
    onHeroReadyChange?.(heroReady);
  }, [heroReady, onHeroReadyChange]);

  return (
    <section
      ref={sectionRef}
      className="relative isolate min-h-screen overflow-hidden bg-[#040810]"
    >
      {mainReady ? (
        <div className="hero-canvas-reveal absolute inset-0">
          <HeroCanvas
            assetReadiness={assetReadiness}
            assetReadinessCallbacks={assetReadinessCallbacks}
            curtainActive={curtainActive}
            lifecycle={lifecycle}
            motion={motion}
            scene={scene}
          />
        </div>
      ) : (
        <HeroFallbackStage scene={scene} />
      )}

      <div className="absolute inset-0 bg-[linear-gradient(180deg,_rgba(4,8,16,0.08)_0%,_rgba(4,8,16,0.12)_28%,_rgba(4,8,16,0.48)_68%,_rgba(4,8,16,0.88)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_26%,rgba(127,193,255,0.22),transparent_20%),radial-gradient(circle_at_78%_22%,rgba(255,154,103,0.09),transparent_18%),radial-gradient(circle_at_55%_70%,rgba(12,24,46,0.36),transparent_40%)]" />
      <div className="pointer-events-none absolute inset-0 bg-grid-fade bg-[size:7rem_7rem] opacity-[0.045]" />

      <HeroPosterOverlay hero={hero} sceneLabel={scene.sceneLabel} />

      <div className="hero-scroll-cue pointer-events-none absolute bottom-7 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-3 text-white/58 sm:bottom-8">
        <span className="text-[11px] uppercase tracking-[0.34em]">
          {hero.scrollHint}
        </span>
        <span className="flex h-12 w-7 items-start justify-center rounded-full border border-white/15 bg-black/15 p-1 backdrop-blur">
          <span className="h-2.5 w-2.5 rounded-full bg-white/70" />
        </span>
      </div>
    </section>
  );
}
