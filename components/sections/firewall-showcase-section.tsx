"use client";

import { startTransition, useEffect, useRef, useState } from "react";

import { FirewallShowcaseCanvas } from "@/components/three/firewall-showcase-canvas";
import { useFirewallShowcaseLifecycle } from "@/hooks/use-firewall-showcase-lifecycle";
import { useSectionScrollProgress } from "@/hooks/use-section-scroll-progress";
import { clamp, mix, smoothstep } from "@/lib/scroll-motion";
import type {
  FirewallShowcaseSceneConfig,
  FirewallShowcaseSectionConfig,
  MotionConfig,
} from "@/src/config";

type FirewallShowcaseSectionProps = {
  motion: MotionConfig["firewallShowcase"];
  scene: FirewallShowcaseSceneConfig;
  section: FirewallShowcaseSectionConfig;
};

export function FirewallShowcaseSection({
  motion,
  scene,
  section,
}: FirewallShowcaseSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [sceneReady, setSceneReady] = useState(false);
  const { progress } = useSectionScrollProgress(sectionRef);
  const lifecycle = useFirewallShowcaseLifecycle(sectionRef, motion);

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

  const revealProgress = smoothstep(motion.revealRange[0], motion.revealRange[1], progress);
  const holdProgress = smoothstep(motion.holdRange[0], motion.holdRange[1], progress);
  const exitProgress = smoothstep(motion.exitRange[0], motion.exitRange[1], progress);
  const stageOpacity = clamp(revealProgress * (1 - exitProgress * 0.92), 0, 1);
  const stageTranslateY = mix(28, 0, revealProgress) + mix(0, -20, exitProgress);
  const copyOpacity = clamp(0.24 + revealProgress * 0.76 - exitProgress * 0.42, 0, 1);
  const copyTranslateY = mix(16, 0, revealProgress) + mix(0, -18, exitProgress);
  const eyebrowOpacity = clamp(0.72 + holdProgress * 0.18 - exitProgress * 0.14, 0, 1);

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
          className="absolute inset-0"
          style={{
            background: `radial-gradient(42% 46% at 18% 22%, ${scene.background.hazeLeft} 0%, rgba(0, 0, 0, 0) 62%), radial-gradient(34% 30% at 58% 12%, ${scene.background.hazeTop} 0%, rgba(0, 0, 0, 0) 70%), linear-gradient(115deg, rgba(255, 164, 112, 0.06) 0%, rgba(61, 18, 28, 0.02) 38%, rgba(5, 4, 8, 0.94) 100%)`,
          }}
        />
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 w-[42vw]"
          style={{
            background: `radial-gradient(46% 46% at 86% 56%, ${scene.background.hazeRight} 0%, rgba(0, 0, 0, 0) 66%)`,
            opacity: clamp(0.1 + revealProgress * 0.12 - exitProgress * 0.06, 0, 0.22),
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
            <FirewallShowcaseCanvas
              lifecycle={lifecycle}
              motion={motion}
              progress={progress}
              scene={scene}
            />
          </div>
        ) : null}

        <header
          className="pointer-events-none absolute left-[clamp(1.4rem,4.6vw,4.6rem)] top-[clamp(1.6rem,6vh,3.6rem)] z-20 max-w-[min(24rem,26vw)] text-left will-change-transform"
          style={{
            opacity: copyOpacity,
            transform: `translate3d(0, ${copyTranslateY}px, 0)`,
          }}
        >
          <p
            className="text-[0.7rem] uppercase tracking-[0.32em] text-white/58"
            style={{ opacity: eyebrowOpacity }}
          >
            {section.eyebrow}
          </p>
          <h2 className="mt-3 text-balance text-[clamp(2rem,3.1vw,3.3rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-white/96">
            {section.title}
          </h2>
          <p className="mt-4 max-w-[18rem] text-sm leading-7 text-white/66">
            {section.description}
          </p>
        </header>
      </div>
    </section>
  );
}
