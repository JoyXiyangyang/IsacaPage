"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ACESFilmicToneMapping, NoToneMapping } from "three";

import { AstronautShowcaseScene } from "@/components/three/astronaut-showcase-scene";
import {
  resolveAstronautPortraitCameraDistance,
  type PreparedAstronautPortraitState,
  usePreparedAstronautAsset,
} from "@/components/three/astronaut-showcase-rig";
import {
  type AstronautShowcaseSceneConfig,
  type MotionConfig,
} from "@/src/config";

type AstronautShowcaseCanvasProps = {
  active: boolean;
  motion: MotionConfig["astronautShowcase"];
  progress: number;
  scene: AstronautShowcaseSceneConfig;
};

export function AstronautShowcaseCanvas({
  active,
  motion,
  progress,
  scene,
}: AstronautShowcaseCanvasProps) {
  const [tabVisible, setTabVisible] = useState(
    typeof document === "undefined" ? true : !document.hidden,
  );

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

  const frameloop = !tabVisible ? "never" : active ? "always" : "demand";

  return (
    <div className="absolute inset-0">
      <Suspense fallback={null}>
        <AstronautShowcaseCanvasInner
          active={active}
          frameloop={frameloop}
          motion={motion}
          progress={progress}
          scene={scene}
        />
      </Suspense>
    </div>
  );
}

function AstronautShowcaseCanvasInner({
  active,
  frameloop,
  motion,
  progress,
  scene,
}: AstronautShowcaseCanvasProps & { frameloop: "always" | "demand" | "never" }) {
  const preparedAsset = usePreparedAstronautAsset(scene);
  const loggedSummaryRef = useRef<string | null>(null);
  const cameraPosition = useMemo(() => {
    if (!preparedAsset) {
      return [
        scene.camera.lateralOffset,
        scene.camera.verticalOffset,
        scene.camera.distanceBias + 4.2,
      ] as [number, number, number];
    }

    return getCameraPositionForTarget(
      preparedAsset.portraitState,
      scene,
      getViewportAspectHint(),
    );
  }, [preparedAsset, scene]);

  useEffect(() => {
    if (!preparedAsset || process.env.NODE_ENV === "production") {
      return;
    }

    const summaryKey = [
      preparedAsset.materialBindingSummary.totalMeshes,
      preparedAsset.materialBindingSummary.readyMeshes,
      preparedAsset.materialBindingSummary.missingMeshes.join("|"),
      preparedAsset.materialBindingSummary.bindingDiagnostics
        .map((diagnostic) => {
          return [
            diagnostic.meshName,
            diagnostic.slotIndex,
            diagnostic.bindingMaterialName,
            diagnostic.texturedMaterialName ?? "null",
            diagnostic.hasBaseColorMap ? "map" : "nomap",
            diagnostic.hasNormalMap ? "normal" : "nonormal",
          ].join(":");
        })
        .join("|"),
      preparedAsset.materialLookdevSummary
        .map((summary) => {
          return [
            summary.profileName,
            summary.appliedMaterialNames.join(","),
            summary.envMapIntensity,
            summary.normalScale,
            summary.colorMultiply,
            summary.clearcoat,
            summary.clearcoatRoughness,
            summary.convertToPhysical ? "physical" : "native",
          ].join(":");
        })
        .join("|"),
      preparedAsset.materialSourceSummary
        .map((summary) => {
          return [
            summary.materialName,
            summary.sourceRoughness ?? "null",
            summary.sourceMetalness ?? "null",
            summary.profileName ?? "null",
            summary.finalEnvMapIntensity ?? "null",
            summary.convertToPhysical ? "physical" : "native",
          ].join(":");
        })
        .join("|"),
      preparedAsset.portraitBindingSummary.skeletonBoneCount,
      preparedAsset.portraitBindingSummary.missingFocusNodes.join("|"),
      preparedAsset.portraitBindingSummary.missingFrameNodes.join("|"),
      preparedAsset.portraitBindingSummary.resolvedFocusNodes.join("|"),
      preparedAsset.portraitBindingSummary.resolvedFrameNodes.join("|"),
      preparedAsset.portraitState.portraitBaseTarget.toArray().join(","),
      preparedAsset.portraitState.shoulderMid.toArray().join(","),
      preparedAsset.portraitState.waistAnchor.toArray().join(","),
      preparedAsset.portraitState.portraitHeight,
      preparedAsset.portraitState.portraitWidth,
      preparedAsset.portraitState.resolvedCameraDistance,
    ].join("::");

    if (loggedSummaryRef.current === summaryKey) {
      return;
    }

    loggedSummaryRef.current = summaryKey;

    console.info("Astronaut material binding summary", {
      bindingDiagnostics: preparedAsset.materialBindingSummary.bindingDiagnostics,
      meshDiagnostics: preparedAsset.materialBindingSummary.meshDiagnostics,
      missingMeshes: preparedAsset.materialBindingSummary.missingMeshes,
      readyMeshes: preparedAsset.materialBindingSummary.readyMeshes,
      totalMeshes: preparedAsset.materialBindingSummary.totalMeshes,
    });
    console.info("Astronaut material lookdev summary", preparedAsset.materialLookdevSummary);
    console.info("Astronaut material source summary", preparedAsset.materialSourceSummary);
    console.info("Astronaut portrait binding summary", {
      autoFitDistance: preparedAsset.portraitState.autoFitDistance,
      missingFocusNodes: preparedAsset.portraitBindingSummary.missingFocusNodes,
      missingFrameNodes: preparedAsset.portraitBindingSummary.missingFrameNodes,
      resolvedFocusNodes: preparedAsset.portraitBindingSummary.resolvedFocusNodes,
      resolvedFrameNodes: preparedAsset.portraitBindingSummary.resolvedFrameNodes,
      portraitBaseTarget: preparedAsset.portraitState.portraitBaseTarget.toArray(),
      portraitHeight: preparedAsset.portraitState.portraitHeight,
      portraitWidth: preparedAsset.portraitState.portraitWidth,
      resolvedStartTime: preparedAsset.portraitState.resolvedStartTime,
      resolvedCameraDistance: preparedAsset.portraitState.resolvedCameraDistance,
      skeletonBoneCount: preparedAsset.portraitBindingSummary.skeletonBoneCount,
      shoulderMid: preparedAsset.portraitState.shoulderMid.toArray(),
      waistAnchor: preparedAsset.portraitState.waistAnchor.toArray(),
    });

    if (preparedAsset.materialBindingSummary.missingMeshes.length > 0) {
      console.warn(
        "Astronaut material binding missing meshes",
        preparedAsset.materialBindingSummary.missingMeshes,
      );
    }

    const missingLookdevProfiles = preparedAsset.materialLookdevSummary.filter((summary) => {
      return summary.appliedMaterialNames.length === 0;
    });

    if (missingLookdevProfiles.length > 0) {
      console.warn(
        "Astronaut material lookdev profiles missing materials",
        missingLookdevProfiles,
      );
    }

    if (preparedAsset.portraitBindingSummary.skeletonBoneCount === 0) {
      console.warn(
        "Astronaut portrait binding fell back to scene lookup because no skeleton bones were discovered",
        preparedAsset.portraitBindingSummary,
      );
    }

    if (
      preparedAsset.portraitBindingSummary.missingFocusNodes.length > 0 ||
      preparedAsset.portraitBindingSummary.missingFrameNodes.length > 0
    ) {
      console.warn("Astronaut portrait binding missing nodes", preparedAsset.portraitBindingSummary);
    }
  }, [preparedAsset]);

  if (!preparedAsset) {
    return null;
  }

  return (
    <Canvas
      camera={{
        position: cameraPosition,
        fov: scene.camera.fov,
        near: 0.1,
        far: 40,
      }}
      dpr={[...motion.dpr]}
      frameloop={frameloop}
      gl={{
        alpha: true,
        antialias: active,
        powerPreference: "high-performance",
      }}
      shadows={scene.rendering.shadows.enabled}
      onCreated={({ camera, size }) => {
        const initialPosition = getCameraPositionForTarget(
          preparedAsset.portraitState,
          scene,
          Math.max(size.width / Math.max(size.height, 1), 0.1),
        );

        camera.position.set(...initialPosition);
        camera.lookAt(preparedAsset.portraitState.portraitBaseTarget);
      }}
      performance={{
        min: active ? 0.76 : 0.64,
        debounce: 220,
      }}
    >
      <AstronautShowcaseRendererSettings scene={scene} />
      <AstronautShowcaseScene
        active={active}
        motion={motion}
        preparedAsset={preparedAsset}
        progress={progress}
        scene={scene}
      />
    </Canvas>
  );
}

function AstronautShowcaseRendererSettings({
  scene,
}: {
  scene: AstronautShowcaseSceneConfig;
}) {
  const { gl } = useThree();
  const loggedSummaryRef = useRef<string | null>(null);

  useEffect(() => {
    const previousToneMapping = gl.toneMapping;
    const previousToneMappingExposure = gl.toneMappingExposure;

    gl.toneMapping =
      scene.rendering.toneMappingMode === "aces"
        ? ACESFilmicToneMapping
        : NoToneMapping;
    gl.toneMappingExposure = scene.rendering.toneMappingExposure;

    return () => {
      gl.toneMapping = previousToneMapping;
      gl.toneMappingExposure = previousToneMappingExposure;
    };
  }, [gl, scene.rendering.toneMappingExposure, scene.rendering.toneMappingMode]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") {
      return;
    }

    const summaryKey = [
      scene.rendering.toneMappingMode,
      gl.toneMapping,
      gl.toneMappingExposure,
      scene.environment.intensity,
      scene.postprocessing.bloomIntensity,
      scene.postprocessing.bloomLuminanceThreshold,
      scene.postprocessing.ssaoIntensity,
      scene.postprocessing.ssaoRadius,
      scene.lights.frontFill.intensity,
      scene.lights.keySpot.intensity,
      scene.lights.rimCool.intensity,
      scene.lights.rimWarm.intensity,
      scene.rendering.veil.enabled ? "veil" : "noveil",
      scene.rendering.distortion.enabled ? "distortion" : "nodistortion",
    ].join("::");

    if (loggedSummaryRef.current === summaryKey) {
      return;
    }

    loggedSummaryRef.current = summaryKey;

    console.info("Astronaut renderer summary", {
      bloomIntensity: scene.postprocessing.bloomIntensity,
      bloomLuminanceThreshold: scene.postprocessing.bloomLuminanceThreshold,
      distortionEnabled: scene.rendering.distortion.enabled,
      environmentIntensity: scene.environment.intensity,
      frontFillIntensity: scene.lights.frontFill.intensity,
      keySpotIntensity: scene.lights.keySpot.intensity,
      rimCoolIntensity: scene.lights.rimCool.intensity,
      rimWarmIntensity: scene.lights.rimWarm.intensity,
      ssaoIntensity: scene.postprocessing.ssaoIntensity,
      ssaoRadius: scene.postprocessing.ssaoRadius,
      toneMapping: gl.toneMapping,
      toneMappingExposure: gl.toneMappingExposure,
      toneMappingMode: scene.rendering.toneMappingMode,
      veilEnabled: scene.rendering.veil.enabled,
    });
  }, [
    gl,
    scene.environment.intensity,
    scene.lights.frontFill.intensity,
    scene.lights.keySpot.intensity,
    scene.lights.rimCool.intensity,
    scene.lights.rimWarm.intensity,
    scene.postprocessing.bloomIntensity,
    scene.postprocessing.bloomLuminanceThreshold,
    scene.postprocessing.ssaoIntensity,
    scene.postprocessing.ssaoRadius,
    scene.rendering.distortion.enabled,
    scene.rendering.toneMappingMode,
    scene.rendering.veil.enabled,
  ]);

  return null;
}

function getCameraPositionForTarget(
  portraitState: PreparedAstronautPortraitState,
  scene: AstronautShowcaseSceneConfig,
  aspect: number,
) {
  const fitDistance = resolveAstronautPortraitCameraDistance(
    portraitState,
    scene,
    aspect,
  );

  return [
    portraitState.portraitBaseTarget.x + scene.camera.lateralOffset,
    portraitState.portraitBaseTarget.y + scene.camera.verticalOffset,
    portraitState.portraitBaseTarget.z + fitDistance,
  ] as [number, number, number];
}

function getViewportAspectHint() {
  if (typeof window === "undefined") {
    return 16 / 9;
  }

  return Math.max(window.innerWidth / Math.max(window.innerHeight, 1), 0.1);
}
