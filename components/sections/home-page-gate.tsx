"use client";

import { Hero3DSection } from "@/components/sections/hero-3d-section";
import { HomeUnsupportedStage } from "@/components/sections/home-unsupported-stage";
import { NarrativeMotionSection } from "@/components/sections/narrative-motion-section";
import { ProjectsShowcaseSection } from "@/components/sections/projects-showcase-section";
import { useHeroRenderMode } from "@/hooks/use-hero-render-mode";
import type {
  HeroSceneConfig,
  HeroSectionConfig,
  MotionConfig,
  NarrativeSectionConfig,
  ProjectCardConfig,
  ProjectsSectionConfig,
  UnsupportedHomeConfig,
} from "@/src/config";

type HomePageGateProps = {
  hero: HeroSectionConfig;
  unsupported: UnsupportedHomeConfig;
  narrative: NarrativeSectionConfig;
  projectsSection: ProjectsSectionConfig;
  projects: ProjectCardConfig[];
  motion: MotionConfig;
  scene: HeroSceneConfig;
};

export function HomePageGate({
  hero,
  unsupported,
  narrative,
  projectsSection,
  projects,
  motion,
  scene,
}: HomePageGateProps) {
  const { renderMode, unsupportedReason } = useHeroRenderMode();

  if (renderMode === null) {
    return (
      <HomeUnsupportedStage
        config={unsupported}
        reason={null}
        scene={scene}
      />
    );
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

  return (
    <main className="bg-ink text-mist">
      <Hero3DSection hero={hero} motion={motion} scene={scene} />
      <NarrativeMotionSection section={narrative} motion={motion} />
      <ProjectsShowcaseSection
        section={projectsSection}
        projects={projects}
      />
    </main>
  );
}
