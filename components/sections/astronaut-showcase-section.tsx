"use client";

import { startTransition, useEffect, useRef, useState, type MutableRefObject } from "react";

import { AstronautShowcaseCanvas } from "@/components/three/astronaut-showcase-canvas";
import { useAstronautShowcaseLifecycle } from "@/hooks/use-astronaut-showcase-lifecycle";
import { useAstronautPointerTarget } from "@/hooks/use-astronaut-pointer-target";
import { useSectionScrollProgress } from "@/hooks/use-section-scroll-progress";
import { clamp, mix, smoothstep } from "@/lib/scroll-motion";
import type {
  AstronautShowcaseSceneConfig,
  AstronautShowcaseSectionConfig,
  MotionConfig,
} from "@/src/config";

type AstronautShowcaseSectionProps = {
  section: AstronautShowcaseSectionConfig;
  motion: MotionConfig["astronautShowcase"];
  scene: AstronautShowcaseSceneConfig;
};

export function AstronautShowcaseSection({
  section,
  motion,
  scene,
}: AstronautShowcaseSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const renderInvalidationRef = useRef<(() => void) | null>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const { progress } = useSectionScrollProgress(sectionRef);
  const lifecycle = useAstronautShowcaseLifecycle(sectionRef, motion);
  const { pointerController, pointerHandlers } = useAstronautPointerTarget(
    motion,
    renderInvalidationRef as MutableRefObject<(() => void) | null>,
  );

  useEffect(() => {
    const element = sectionRef.current;
    if (!element || typeof window === "undefined") {
      setSceneReady(true);
      return;
    }

    const rect = element.getBoundingClientRect();
    if (rect.top <= window.innerHeight + motion.observerMarginPx) {
      setSceneReady(true);
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setSceneReady(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          startTransition(() => {
            setSceneReady(true);
          });
          observer.disconnect();
        }
      },
      {
        threshold: 0.05,
        rootMargin: `${motion.observerMarginPx}px 0px ${motion.observerMarginPx}px 0px`,
      },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [motion.observerMarginPx]);
  const revealProgress = smoothstep(
    motion.revealRange[0],
    motion.revealRange[1],
    progress,
  );
  const holdProgress = smoothstep(
    motion.holdRange[0],
    motion.holdRange[1],
    progress,
  );
  const exitProgress = smoothstep(
    motion.exitRange[0],
    motion.exitRange[1],
    progress,
  );
  const textReveal = smoothstep(
    motion.textRevealRange[0],
    motion.textRevealRange[1],
    progress,
  );
  const stageOpacity = clamp(revealProgress * (1 - exitProgress * 0.88), 0, 1);
  const stageTranslateY = mix(34, 0, revealProgress) + mix(0, -22, exitProgress);
  const textOpacity = clamp(textReveal * (1 - exitProgress * 0.56), 0, 1);
  const textTranslateY = mix(26, 0, textReveal) + mix(0, -18, exitProgress);
  const textLetterOpacity = clamp(0.78 + holdProgress * 0.22 - exitProgress * 0.2, 0, 1);

  return (
    <section
      id={section.id}
      ref={sectionRef}
      data-next-section={section.nextSectionId}
      className="relative isolate overflow-clip text-white"
      style={{
        height: `${motion.sectionHeightVh}vh`,
        backgroundColor: scene.background.base,
      }}
    >
      <div
        className="sticky top-0 h-screen overflow-hidden"
        style={{ backgroundColor: scene.background.base }}
      >
        <div
          aria-hidden
          className="absolute inset-0 z-10"
          style={{ touchAction: "none" }}
          {...pointerHandlers}
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(90deg, ${scene.background.base} 0%, rgba(7, 6, 12, 0.78) 52%, rgba(2, 2, 4, 0.88) 100%)`,
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `radial-gradient(40% 30% at 58% 14%, ${scene.background.hazeTop} 0%, rgba(0, 0, 0, 0) 72%), linear-gradient(180deg, rgba(255, 255, 255, 0.02) 0%, rgba(0, 0, 0, 0) 34%)`,
            opacity: clamp(0.08 + revealProgress * 0.08 - exitProgress * 0.04, 0, 0.18),
          }}
        />
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 w-[40vw]"
          style={{
            background:
              "linear-gradient(270deg, rgba(0, 0, 0, 0.12) 0%, rgba(0, 0, 0, 0.02) 42%, rgba(0, 0, 0, 0) 100%)",
            opacity: 0.14,
          }}
        />

        {sceneReady ? (
          <div
            className="absolute inset-0 will-change-transform"
            style={{
              opacity: stageOpacity,
              transform: `translate3d(0, ${stageTranslateY}px, 0)`,
            }}
          >
            <AstronautShowcaseCanvas
              lifecycle={lifecycle}
              motion={motion}
              pointerController={pointerController}
              progress={progress}
              renderInvalidationRef={renderInvalidationRef}
              scene={scene}
            />
          </div>
        ) : null}

        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-[42vw]"
          style={{
            background: `radial-gradient(58% 46% at 88% 28%, ${scene.background.hazeRight} 0%, rgba(0, 0, 0, 0) 60%), radial-gradient(36% 30% at 84% 62%, ${scene.background.halo} 0%, rgba(0, 0, 0, 0) 72%), linear-gradient(270deg, rgba(214, 228, 255, 0.06) 0%, rgba(214, 228, 255, 0.02) 22%, rgba(0, 0, 0, 0) 56%)`,
            opacity: clamp(0.12 + textReveal * 0.16 - exitProgress * 0.06, 0, 0.26),
          }}
        />

        <header
          className="pointer-events-none absolute right-[clamp(1.5rem,5vw,4.8rem)] top-[clamp(1.6rem,6vh,3.5rem)] z-20 max-w-[min(22rem,27vw)] text-right will-change-transform"
          style={{
            opacity: textOpacity,
            transform: `translate3d(0, ${textTranslateY}px, 0)`,
          }}
        >
          <p
            className="text-[0.7rem] uppercase tracking-[0.32em] text-white/58"
            style={{ opacity: textLetterOpacity }}
          >
            {section.eyebrow}
          </p>
          <h2 className="mt-3 text-balance text-[clamp(2rem,3.3vw,3.45rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-white/96">
            {section.title}
          </h2>
          <p className="mt-4 ml-auto max-w-[17.5rem] text-sm leading-7 text-white/66">
            {section.description}
          </p>
        </header>
      </div>
    </section>
  );
}
