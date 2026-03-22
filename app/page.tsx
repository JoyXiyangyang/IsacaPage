import { HomePageGate } from "@/components/sections/home-page-gate";
import { heroSceneConfig, homeConfig, motionConfig, showcaseConfig } from "@/src/config";

export default function Home() {
  return (
    <HomePageGate
      hero={homeConfig.hero}
      unsupported={homeConfig.unsupported}
      narrative={homeConfig.narrative}
      showcase={showcaseConfig}
      motion={motionConfig}
      scene={heroSceneConfig}
    />
  );
}
