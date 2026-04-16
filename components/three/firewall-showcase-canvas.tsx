"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";

import type { FirewallShowcaseLifecycleState } from "@/hooks/use-firewall-showcase-lifecycle";
import { FirewallShowcaseScene } from "@/components/three/firewall-showcase-scene";
import { logThreeDiagnostic } from "@/lib/dev-diagnostics";
import { markScenePerformance, measureScenePerformance } from "@/lib/scene-performance";
import type { FirewallShowcaseSceneConfig, MotionConfig } from "@/src/config";

type FirewallShowcaseCanvasProps = {
  lifecycle: FirewallShowcaseLifecycleState;
  motion: MotionConfig["firewallShowcase"];
  progress: number;
  scene: FirewallShowcaseSceneConfig;
};

export function FirewallShowcaseCanvas({
  lifecycle,
  motion,
  progress,
  scene,
}: FirewallShowcaseCanvasProps) {
  const [tabVisible, setTabVisible] = useState(
    typeof document === "undefined" ? true : !document.hidden,
  );
  const activitySummaryRef = useRef<string | null>(null);
  const wakeMeasuredRef = useRef(false);
  const renderActive = lifecycle === "active";
  const frameloop = !tabVisible || lifecycle === "sleeping" ? "never" : "always";

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const handleVisibilityChange = () => {
      setTabVisible(!document.hidden);
    };

    handleVisibilityChange();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const summary = [lifecycle, frameloop, tabVisible ? "visible" : "hidden"].join("::");
    if (activitySummaryRef.current !== summary) {
      activitySummaryRef.current = summary;
      logThreeDiagnostic("info", "Firewall canvas activity", {
        lifecycle,
        frameloop,
        tabVisible,
      });
    }

    if (lifecycle === "sleeping") {
      wakeMeasuredRef.current = false;
      return;
    }

    if (tabVisible && !wakeMeasuredRef.current) {
      markScenePerformance("firewall", "wake-ready");
      measureScenePerformance(
        "firewall",
        "wake-duration",
        "wake-start",
        "wake-ready",
      );
      wakeMeasuredRef.current = true;
    }
  }, [frameloop, lifecycle, tabVisible]);

  return (
    <div className="absolute inset-0">
      <Canvas
        camera={{
          position: [0, 0, 10],
          fov: scene.model.fov,
          near: 0.1,
          far: 120,
        }}
        dpr={[...motion.dpr]}
        frameloop={frameloop}
        gl={{
          alpha: true,
          antialias: renderActive,
          powerPreference: "high-performance",
        }}
        performance={{
          min: renderActive ? 0.78 : 0.6,
          debounce: 220,
        }}
      >
        <Suspense fallback={null}>
          <FirewallShowcaseScene
            motion={motion}
            progress={progress}
            renderActive={renderActive && tabVisible}
            scene={scene}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
