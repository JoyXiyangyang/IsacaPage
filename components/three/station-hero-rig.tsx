"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
  type RefObject,
} from "react";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  MathUtils,
  NoColorSpace,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type Group,
  type Texture,
} from "three";

import {
  NormalizedGlbModel,
  type NormalizedGlbMaterialRepair,
} from "@/components/three/normalized-glb-model";
import { AstronautEvaRig } from "@/components/three/astronaut-eva-rig";
import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroSceneConfig } from "@/src/config";

type StationHeroRigProps = {
  astronautMounted?: boolean;
  astronautVisible?: boolean;
  onAstronautReady?: () => void;
  onHiddenMountReady?: () => void;
  scene: HeroSceneConfig;
  visible?: boolean;
};

type StationSurfaceTextures = {
  hullMap: Texture;
  hullDetail: Texture;
};

export function StationHeroRig({
  astronautMounted = false,
  astronautVisible = false,
  onAstronautReady,
  onHiddenMountReady,
  scene,
  visible = false,
}: StationHeroRigProps) {
  if (!scene.resources.full.stationModel) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <StationFull
        astronautMounted={astronautMounted}
        astronautVisible={astronautVisible}
        onAstronautReady={onAstronautReady}
        onHiddenMountReady={onHiddenMountReady}
        scene={scene}
        visible={visible}
      />
    </Suspense>
  );
}

function StationFull({
  astronautMounted,
  astronautVisible,
  onAstronautReady,
  onHiddenMountReady,
  scene,
  visible,
}: {
  astronautMounted: boolean;
  astronautVisible: boolean;
  onAstronautReady?: () => void;
  onHiddenMountReady?: () => void;
  scene: HeroSceneConfig;
  visible: boolean;
}) {
  const groupRef = useRef<Group>(null);
  const spinRef = useRef<Group>(null);
  const modelAnchorRef = useRef<Group>(null);
  const progressRef = useRef(0);
  const mountStartRef = useRef<number | null>(null);
  const spinAngleRef = useRef(0);
  const spinBaseQuaternionRef = useRef(new Quaternion());
  const spinDeltaQuaternionRef = useRef(new Quaternion());
  const spinInitializedRef = useRef(false);
  const hiddenMountReadyNotifiedRef = useRef(false);
  const visibilityStateRef = useRef(visible);
  const currentSpinAxisRef = useRef(
    new Vector3(...scene.assets.station.spinAxes.primary).normalize(),
  );
  const primarySpinAxis = useMemo(
    () => new Vector3(...scene.assets.station.spinAxes.primary).normalize(),
    [scene.assets.station.spinAxes.primary],
  );
  const secondarySpinAxis = useMemo(
    () => new Vector3(...scene.assets.station.spinAxes.secondary).normalize(),
    [scene.assets.station.spinAxes.secondary],
  );
  const textures = useStationSurfaceTextures(scene);
  const materialRepair = useMemo<NormalizedGlbMaterialRepair>(
    () => ({
      ...scene.assets.station.materialRepair,
      fallbackMap: textures.hullMap,
      fallbackDetailMap: textures.hullDetail,
    }),
    [scene.assets.station.materialRepair, textures.hullDetail, textures.hullMap],
  );

  useStationMotion({
    currentSpinAxisRef,
    groupRef,
    modelAnchorRef,
    mountStartRef,
    primarySpinAxis,
    progressRef,
    scene,
    secondarySpinAxis,
    spinAngleRef,
    spinBaseQuaternionRef,
    spinDeltaQuaternionRef,
    spinInitializedRef,
    spinRef,
    visibilityStateRef,
    visible,
  });

  useEffect(() => {
    markHeroProfile("station:ready");
  }, []);

  useEffect(() => {
    if (visible || hiddenMountReadyNotifiedRef.current) {
      return;
    }

    let cancelled = false;
    const frame = window.requestAnimationFrame(() => {
      if (cancelled || hiddenMountReadyNotifiedRef.current) {
        return;
      }

      hiddenMountReadyNotifiedRef.current = true;
      markHeroProfile("station:hidden-mounted");
      onHiddenMountReady?.();
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [onHiddenMountReady, visible]);

  return (
    <group
      ref={groupRef}
      position={scene.assets.station.introTransform.position}
      rotation={scene.assets.station.introTransform.rotation}
      scale={scene.assets.station.introScale}
      visible={visible}
    >
      <group ref={spinRef}>
        <group
          ref={modelAnchorRef}
          position={[0.18, 0.12, 0.18]}
          rotation={[0.06, 0.03, 0.04]}
        >
          <NormalizedGlbModel
            materialMode="station"
            materialRepair={materialRepair}
            targetSize={scene.assets.station.targetSize}
            url={scene.assets.station.modelUrl}
          />
        </group>
        <StationAugments scene={scene} textures={textures} />
      </group>
      <AstronautEvaRig
        currentSpinAxisRef={currentSpinAxisRef}
        mounted={astronautMounted}
        onReady={onAstronautReady}
        scene={scene}
        spinAngleRef={spinAngleRef}
        visible={astronautVisible}
      />
    </group>
  );
}

function StationAugments({
  scene,
  textures,
}: {
  scene: HeroSceneConfig;
  textures: StationSurfaceTextures;
}) {
  return (
    <group>
      {scene.assets.station.supportArms.map((arm, index) => (
        <SupportArm
          key={`support-arm-${index}`}
          arm={arm}
          index={index}
          scene={scene}
          textures={textures}
        />
      ))}
    </group>
  );
}

function SupportArm({
  arm,
  index,
  scene,
  textures,
}: {
  arm: HeroSceneConfig["assets"]["station"]["supportArms"][number];
  index: number;
  scene: HeroSceneConfig;
  textures: StationSurfaceTextures;
}) {
  const direction = index === 0 ? -1 : 1;

  return (
    <group position={arm.position} rotation={arm.rotation} scale={arm.scale}>
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <HullMaterial scene={scene} textures={textures} />
      </mesh>

      <mesh position={[0.18 * direction, -0.12, 0]} scale={[0.58, 0.46, 0.7]}>
        <boxGeometry args={[1, 1, 1]} />
        <HullMaterial scene={scene} textures={textures} />
      </mesh>

      <mesh position={[-0.52 * direction, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.14, 0.12, 0.18, 14]} />
        <HullMaterial scene={scene} textures={textures} />
      </mesh>

      <mesh position={[0.56 * direction, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.14, 0.12, 0.22, 14]} />
        <HullMaterial scene={scene} textures={textures} />
      </mesh>
    </group>
  );
}

function HullMaterial({
  scene,
  textures,
}: {
  scene: HeroSceneConfig;
  textures: StationSurfaceTextures;
}) {
  return (
    <meshStandardMaterial
      bumpMap={textures.hullDetail}
      bumpScale={0.025}
      color={scene.palette.stationTrim}
      map={textures.hullMap}
      metalness={0.84}
      roughness={0.28}
    />
  );
}

function useStationMotion({
  currentSpinAxisRef,
  groupRef,
  modelAnchorRef,
  mountStartRef,
  primarySpinAxis,
  progressRef,
  scene,
  secondarySpinAxis,
  spinAngleRef,
  spinBaseQuaternionRef,
  spinDeltaQuaternionRef,
  spinInitializedRef,
  spinRef,
  visibilityStateRef,
  visible,
}: {
  currentSpinAxisRef: MutableRefObject<Vector3>;
  groupRef: RefObject<Group | null>;
  modelAnchorRef: RefObject<Group | null>;
  mountStartRef: MutableRefObject<number | null>;
  primarySpinAxis: Vector3;
  progressRef: MutableRefObject<number>;
  scene: HeroSceneConfig;
  secondarySpinAxis: Vector3;
  spinAngleRef: MutableRefObject<number>;
  spinBaseQuaternionRef: MutableRefObject<Quaternion>;
  spinDeltaQuaternionRef: MutableRefObject<Quaternion>;
  spinInitializedRef: MutableRefObject<boolean>;
  spinRef: RefObject<Group | null>;
  visibilityStateRef: MutableRefObject<boolean>;
  visible: boolean;
}) {
  useFrame((state, delta) => {
    if (!groupRef.current) {
      return;
    }

    if (spinRef.current && !spinInitializedRef.current) {
      spinBaseQuaternionRef.current.copy(spinRef.current.quaternion);
      spinInitializedRef.current = true;
    }

    if (!visible) {
      if (visibilityStateRef.current) {
        visibilityStateRef.current = false;
        mountStartRef.current = null;
        progressRef.current = 0;
        spinAngleRef.current = 0;
        currentSpinAxisRef.current.copy(primarySpinAxis);

        groupRef.current.position.set(...scene.assets.station.introTransform.position);
        groupRef.current.rotation.set(...scene.assets.station.introTransform.rotation);
        groupRef.current.scale.setScalar(scene.assets.station.introScale);

        if (spinRef.current) {
          spinRef.current.quaternion.copy(spinBaseQuaternionRef.current);
        }

        if (modelAnchorRef.current) {
          modelAnchorRef.current.position.set(0.18, 0.12, 0.18);
          modelAnchorRef.current.rotation.set(0.06, 0.03, 0.04);
        }
      }

      return;
    }

    if (!visibilityStateRef.current) {
      visibilityStateRef.current = true;
      mountStartRef.current = null;
      progressRef.current = 0;
      spinAngleRef.current = 0;
      currentSpinAxisRef.current.copy(primarySpinAxis);
    }

    const elapsed = state.clock.elapsedTime;
    if (mountStartRef.current === null) {
      mountStartRef.current = elapsed;
    }

    const motionElapsed = Math.max(0, elapsed - mountStartRef.current);
    const introProgress = MathUtils.smoothstep(
      Math.max(0, motionElapsed - scene.assets.station.revealDelay),
      0.02,
      scene.assets.station.introDuration,
    );
    const stableDelta = introProgress < 1 ? Math.min(delta, 1 / 45) : delta;
    const intro = scene.assets.station.introTransform;
    const settled = scene.assets.station.settledTransform;
    const breathingMix = MathUtils.smoothstep(introProgress, 0.72, 1);

    progressRef.current = introProgress;
    spinAngleRef.current = motionElapsed * scene.assets.station.spinSpeed;

    groupRef.current.position.x = MathUtils.damp(
      groupRef.current.position.x,
      MathUtils.lerp(intro.position[0], settled.position[0], introProgress),
      3.8,
      stableDelta,
    );
    groupRef.current.position.y = MathUtils.damp(
      groupRef.current.position.y,
      MathUtils.lerp(intro.position[1], settled.position[1], introProgress),
      3.8,
      stableDelta,
    );
    groupRef.current.position.z = MathUtils.damp(
      groupRef.current.position.z,
      MathUtils.lerp(intro.position[2], settled.position[2], introProgress),
      3.8,
      stableDelta,
    );

    groupRef.current.rotation.x = MathUtils.damp(
      groupRef.current.rotation.x,
      MathUtils.lerp(intro.rotation[0], settled.rotation[0], introProgress) +
        Math.sin(motionElapsed * 0.12) * 0.0024 * breathingMix,
      3.8,
      stableDelta,
    );
    groupRef.current.rotation.y = MathUtils.damp(
      groupRef.current.rotation.y,
      MathUtils.lerp(intro.rotation[1], settled.rotation[1], introProgress) +
        Math.cos(motionElapsed * 0.1) * 0.0032 * breathingMix,
      3.8,
      stableDelta,
    );
    groupRef.current.rotation.z = MathUtils.damp(
      groupRef.current.rotation.z,
      MathUtils.lerp(intro.rotation[2], settled.rotation[2], introProgress) +
        Math.sin(motionElapsed * 0.16 + 0.4) * 0.0018 * breathingMix,
      3.8,
      stableDelta,
    );

    const targetScale = MathUtils.lerp(
      scene.assets.station.introScale,
      scene.assets.station.settledScale,
      introProgress,
    );

    groupRef.current.scale.setScalar(
      MathUtils.damp(groupRef.current.scale.x, targetScale, 3.8, stableDelta),
    );

    if (spinRef.current) {
      const cycleDuration = Math.max(1, scene.assets.station.spinCycleDuration);
      const blendProgress =
        scene.assets.station.spinBlendMode === "ping-pong"
          ? 0.5 - 0.5 * Math.cos((motionElapsed * Math.PI * 2) / cycleDuration)
          : 0;

      currentSpinAxisRef.current
        .lerpVectors(primarySpinAxis, secondarySpinAxis, blendProgress)
        .normalize();

      spinDeltaQuaternionRef.current.setFromAxisAngle(
        currentSpinAxisRef.current,
        spinAngleRef.current,
      );
      spinRef.current.quaternion
        .copy(spinBaseQuaternionRef.current)
        .multiply(spinDeltaQuaternionRef.current);
    }

    if (modelAnchorRef.current) {
      modelAnchorRef.current.position.x = MathUtils.damp(
        modelAnchorRef.current.position.x,
        MathUtils.lerp(0.18, 0, introProgress),
        3.8,
        stableDelta,
      );
      modelAnchorRef.current.position.y = MathUtils.damp(
        modelAnchorRef.current.position.y,
        MathUtils.lerp(0.12, 0, introProgress),
        3.8,
        stableDelta,
      );
      modelAnchorRef.current.position.z = MathUtils.damp(
        modelAnchorRef.current.position.z,
        MathUtils.lerp(0.18, 0, introProgress),
        3.8,
        stableDelta,
      );
      modelAnchorRef.current.rotation.x = MathUtils.damp(
        modelAnchorRef.current.rotation.x,
        MathUtils.lerp(0.03, 0.012, introProgress),
        3.8,
        stableDelta,
      );
      modelAnchorRef.current.rotation.y = MathUtils.damp(
        modelAnchorRef.current.rotation.y,
        MathUtils.lerp(0.01, -0.012, introProgress),
        3.8,
        stableDelta,
      );
      modelAnchorRef.current.rotation.z = MathUtils.damp(
        modelAnchorRef.current.rotation.z,
        MathUtils.lerp(0.015, 0, introProgress),
        3.8,
        stableDelta,
      );
    }
  });
}

function useStationSurfaceTextures(
  scene: HeroSceneConfig,
): StationSurfaceTextures {
  const hullMap = useTexture(scene.assets.station.surfaceTextures.hullUrl);

  return useMemo(() => {
    hullMap.colorSpace = SRGBColorSpace;
    hullMap.wrapS = RepeatWrapping;
    hullMap.wrapT = RepeatWrapping;
    hullMap.repeat.set(3.2, 2.2);
    hullMap.needsUpdate = true;

    const hullDetail = hullMap.clone();
    hullDetail.colorSpace = NoColorSpace;
    hullDetail.wrapS = RepeatWrapping;
    hullDetail.wrapT = RepeatWrapping;
    hullDetail.repeat.set(4.4, 3.2);
    hullDetail.needsUpdate = true;

    return { hullDetail, hullMap };
  }, [hullMap]);
}
