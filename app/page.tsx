import { HomePageGate } from "@/components/sections/home-page-gate";
import { heroSceneConfig, homeConfig, motionConfig, projectsConfig } from "@/src/config";

export default function Home() {
  return (
    <HomePageGate
      hero={homeConfig.hero}
      unsupported={homeConfig.unsupported}
      narrative={homeConfig.narrative}
      projectsSection={homeConfig.projects}
      projects={projectsConfig}
      motion={motionConfig}
      scene={heroSceneConfig}
    />
  );
}
