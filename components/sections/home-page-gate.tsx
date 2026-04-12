"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { Hero3DSection } from "@/components/sections/hero-3d-section";
import {
  HomeCurtainLoader,
  type HomeCurtainLoaderPhase,
} from "@/components/sections/home-curtain-loader";
import { HomeUnsupportedStage } from "@/components/sections/home-unsupported-stage";
import { useHeroRenderMode } from "@/hooks/use-hero-render-mode";
import type {
  AstronautShowcaseSceneConfig,
  AstronautShowcaseSectionConfig,
  FirewallShowcaseSceneConfig,
  FirewallShowcaseSectionConfig,
  MotionConfig,
  NarrativeSectionConfig,
  ShowcaseConfig,
  UnsupportedHomeConfig,
  HeroSceneConfig,
  HeroSectionConfig,
  HomeCurtainLoaderConfig,
} from "@/src/config";

type IdleWindow = Window & {
  requestIdleCallback?: (
    callback: (deadline: { didTimeout: boolean; timeRemaining: () => number }) => void,
    options?: { timeout: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

const loadAstronautShowcaseSection = () =>
  import("@/components/sections/astronaut-showcase-section");
const loadNarrativeMotionSection = () =>
  import("@/components/sections/narrative-motion-section");
const loadFirewallShowcaseSection = () =>
  import("@/components/sections/firewall-showcase-section");
const loadProjectsShowcaseSection = () =>
  import("@/components/sections/projects-showcase-section");

const DynamicAstronautShowcaseSection = dynamic(async () => {
  const loadedSection = await loadAstronautShowcaseSection();
  return loadedSection.AstronautShowcaseSection;
});

const DynamicNarrativeMotionSection = dynamic(async () => {
  const loadedSection = await loadNarrativeMotionSection();
  return loadedSection.NarrativeMotionSection;
});

const DynamicFirewallShowcaseSection = dynamic(async () => {
  const loadedSection = await loadFirewallShowcaseSection();
  return loadedSection.FirewallShowcaseSection;
});

const DynamicProjectsShowcaseSection = dynamic(async () => {
  const loadedSection = await loadProjectsShowcaseSection();
  return loadedSection.ProjectsShowcaseSection;
});

type HomePageGateProps = {
  astronautScene: AstronautShowcaseSceneConfig;
  astronautShowcase: AstronautShowcaseSectionConfig;
  firewallScene: FirewallShowcaseSceneConfig;
  firewallShowcase: FirewallShowcaseSectionConfig;
  hero: HeroSectionConfig;
  curtainLoader: HomeCurtainLoaderConfig;
  unsupported: UnsupportedHomeConfig;
  narrative: NarrativeSectionConfig;
  showcase: ShowcaseConfig;
  motion: MotionConfig;
  scene: HeroSceneConfig;
};

function AstronautShowcaseSectionShell({
  section,
  motion,
}: {
  section: AstronautShowcaseSectionConfig;
  motion: MotionConfig["astronautShowcase"];
}) {
  return (
    <section
      id={section.id}
      aria-hidden="true"
      data-next-section={section.nextSectionId}
      className="relative isolate overflow-hidden bg-[#040306]"
      style={{ height: `${motion.sectionHeightVh}vh` }}
    >
      <div className="sticky top-0 h-screen overflow-hidden bg-[#040306]">
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(16,12,18,0.96),rgba(6,6,10,0.94)_38%,rgba(2,2,4,0.98))]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_54%,rgba(160,144,176,0.24),transparent_34%),radial-gradient(circle_at_72%_16%,rgba(255,140,208,0.12),transparent_20%)]" />
      </div>
    </section>
  );
}

function NarrativeMotionSectionShell({
  motion,
  section,
}: {
  motion: MotionConfig;
  section: NarrativeSectionConfig;
}) {
  return (
    <section
      id={section.id}
      aria-hidden="true"
      data-next-section={section.nextSectionId}
      className="relative isolate overflow-clip border-t border-white/8 bg-[#050203]"
      style={{ height: `${motion.narrative.sectionHeightVh}vh` }}
    >
      <div
        className="sticky top-0 h-screen overflow-hidden"
        style={{ backgroundColor: motion.narrative.baseBackgroundColor }}
      />
    </section>
  );
}

function ProjectsShowcaseSectionShell({ id }: { id: string }) {
  return <section id={id} aria-hidden="true" className="min-h-screen bg-[#04060c]" />;
}

function FirewallShowcaseSectionShell({
  motion,
  section,
}: {
  motion: MotionConfig["firewallShowcase"];
  section: FirewallShowcaseSectionConfig;
}) {
  return (
    <section
      id={section.id}
      aria-hidden="true"
      data-next-section={section.nextSectionId}
      className="relative isolate overflow-hidden bg-[#0e060b]"
      style={{ height: `${motion.sectionHeightVh}vh` }}
    >
      <div className="sticky top-0 h-screen overflow-hidden bg-[#0e060b]">
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,151,105,0.08),rgba(66,14,36,0)_38%,rgba(7,5,9,0.94))]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(255,214,193,0.12),transparent_28%),radial-gradient(circle_at_76%_68%,rgba(255,66,125,0.14),transparent_32%)]" />
      </div>
    </section>
  );
}

export function HomePageGate({
  astronautScene,
  astronautShowcase,
  firewallScene,
  firewallShowcase,
  hero,
  curtainLoader,
  unsupported,
  narrative,
  showcase,
  motion,
  scene,
}: HomePageGateProps) {
  const { renderMode, unsupportedReason } = useHeroRenderMode();
  const [heroReady, setHeroReady] = useState(false);
  const [curtainPhase, setCurtainPhase] = useState<HomeCurtainLoaderPhase>("counting");
  const [belowFoldModulesReady, setBelowFoldModulesReady] = useState(false);

  useEffect(() => {
    if (renderMode !== "full" || belowFoldModulesReady) {
      return;
    }

    const idleWindow = window as IdleWindow;
    let cancelled = false;
    let frame = 0;
    let fallbackTimer: number | undefined;
    let idleHandle: number | undefined;

    const preloadBelowFoldSections = () => {
      void Promise.allSettled([
        loadAstronautShowcaseSection(),
        loadNarrativeMotionSection(),
        loadFirewallShowcaseSection(),
        loadProjectsShowcaseSection(),
      ]).then(() => {
        if (!cancelled) {
          setBelowFoldModulesReady(true);
        }
      });
    };

    frame = window.requestAnimationFrame(() => {
      if (idleWindow.requestIdleCallback) {
        idleHandle = idleWindow.requestIdleCallback(
          () => {
            preloadBelowFoldSections();
          },
          { timeout: 1200 },
        );
        return;
      }

      fallbackTimer = window.setTimeout(() => {
        preloadBelowFoldSections();
      }, 180);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      if (fallbackTimer !== undefined) {
        window.clearTimeout(fallbackTimer);
      }
      if (idleHandle !== undefined) {
        idleWindow.cancelIdleCallback?.(idleHandle);
      }
    };
  }, [belowFoldModulesReady, renderMode]);

  if (renderMode === null) {
    return <HomeUnsupportedStage config={unsupported} reason={null} scene={scene} />;
  }

  if (renderMode === "unsupported") {
    return (
      <HomeUnsupportedStage
        config={unsupported}
        reason={unsupportedReason}
        scene={scene}
      />
    );
  }

  const curtainActive =
    curtainPhase !== "exiting" && curtainPhase !== "unmounted";
  const belowFoldMounted = belowFoldModulesReady && !curtainActive;

  return (
    <main className="relative bg-ink text-mist">
      <Hero3DSection
        curtainActive={curtainActive}
        hero={hero}
        motion={motion}
        onHeroReadyChange={setHeroReady}
        scene={scene}
      />

      {belowFoldMounted ? (
        <>
          <DynamicAstronautShowcaseSection
            motion={motion.astronautShowcase}
            scene={astronautScene}
            section={astronautShowcase}
          />
          <DynamicNarrativeMotionSection section={narrative} motion={motion} />
          <DynamicFirewallShowcaseSection
            motion={motion.firewallShowcase}
            scene={firewallScene}
            section={firewallShowcase}
          />
          <DynamicProjectsShowcaseSection showcase={showcase} motion={motion} />
        </>
      ) : (
        <>
          <AstronautShowcaseSectionShell
            motion={motion.astronautShowcase}
            section={astronautShowcase}
          />
          <NarrativeMotionSectionShell motion={motion} section={narrative} />
          <FirewallShowcaseSectionShell
            motion={motion.firewallShowcase}
            section={firewallShowcase}
          />
          <ProjectsShowcaseSectionShell id={showcase.section.id} />
        </>
      )}

      <HomeCurtainLoader
        copy={curtainLoader}
        heroReady={heroReady}
        motion={motion.curtainLoader}
        onPhaseChange={setCurtainPhase}
      />
    </main>
  );
}
