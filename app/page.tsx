import {
  astronautSceneConfig,
  heroSceneConfig,
  homeConfig,
  motionConfig,
  showcaseConfig,
} from "@/src/config";
import { HomePageGate } from "@/components/sections/home-page-gate";

export default function Home() {
  return (
    <HomePageGate
      astronautScene={astronautSceneConfig}
      astronautShowcase={homeConfig.astronautShowcase}
      hero={homeConfig.hero}
      curtainLoader={homeConfig.curtainLoader}
      unsupported={homeConfig.unsupported}
      narrative={homeConfig.narrative}
      showcase={showcaseConfig}
      motion={motionConfig}
      scene={heroSceneConfig}
    />
  );
}
