"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
} from "react";
import { useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  DataTexture,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  NoColorSpace,
  Object3D,
  Quaternion,
  RepeatWrapping,
  RGBAFormat,
  SphereGeometry,
  Vector3,
  type Group,
} from "three";

import { NormalizedGlbModel } from "@/components/three/normalized-glb-model";
import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroSceneConfig } from "@/src/config";

type AstronautEvaRigProps = {
  currentSpinAxisRef: MutableRefObject<Vector3>;
  mounted?: boolean;
  onReady?: () => void;
  scene: HeroSceneConfig;
  spinAngleRef: MutableRefObject<number>;
  visible: boolean;
};

const TWO_PI = Math.PI * 2;
const TETHER_UP_AXIS = new Vector3(0, 1, 0);
const TETHER_WORLD_DOWN = new Vector3(0, -1, 0);
const TETHER_FALLBACK_AXIS = new Vector3(0, 0, 1);

export function AstronautEvaRig({
  currentSpinAxisRef,
  mounted = false,
  onReady,
  scene,
  spinAngleRef,
  visible,
}: AstronautEvaRigProps) {
  if (!mounted || !scene.resources.full.astronaut) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <AstronautEva
        currentSpinAxisRef={currentSpinAxisRef}
        onReady={onReady}
        scene={scene}
        spinAngleRef={spinAngleRef}
        visible={visible}
      />
    </Suspense>
  );
}

function AstronautEva({
  currentSpinAxisRef,
  onReady,
  scene,
  spinAngleRef,
  visible,
}: {
  currentSpinAxisRef: MutableRefObject<Vector3>;
  onReady?: () => void;
  scene: HeroSceneConfig;
  spinAngleRef: MutableRefObject<number>;
  visible: boolean;
}) {
  const groupRef = useRef<Group>(null);
  const bodyRef = useRef<Group>(null);
  const patrolPointARef = useMemo(() => new Vector3(), []);
  const patrolPointBRef = useMemo(() => new Vector3(), []);
  const patrolOffsetRef = useMemo(() => new Vector3(), []);
  const anchorPointARef = useMemo(() => new Vector3(), []);
  const anchorPointBRef = useMemo(() => new Vector3(), []);
  const anchorOffsetRef = useMemo(() => new Vector3(), []);
  const axisPatrolOffsetRef = useMemo(() => new Vector3(), []);
  const axisAnchorOffsetRef = useMemo(() => new Vector3(), []);
  const anchorRef = useMemo(() => new Vector3(), []);
  const controlARef = useMemo(() => new Vector3(), []);
  const controlBRef = useMemo(() => new Vector3(), []);
  const astronautRef = useMemo(() => new Vector3(), []);
  const workTargetRef = useMemo(() => new Vector3(), []);
  const lookHelperRef = useMemo(() => new Object3D(), []);
  const cameraHelperRef = useMemo(() => new Object3D(), []);
  const desiredQuaternionRef = useMemo(() => new Quaternion(), []);
  const cameraQuaternionRef = useMemo(() => new Quaternion(), []);
  const blendedQuaternionRef = useMemo(() => new Quaternion(), []);
  const spinAxisRef = useMemo(() => new Vector3(), []);
  const tetherDirectionRef = useMemo(() => new Vector3(), []);
  const tetherMidpointRef = useMemo(() => new Vector3(), []);
  const tetherLateralAxisRef = useMemo(() => new Vector3(), []);
  const tetherTargetSwayRef = useMemo(() => new Vector3(), []);
  const tetherSwayRef = useMemo(() => new Vector3(), []);
  const tetherVelocityRef = useMemo(() => new Vector3(), []);
  const tetherDynamicControlARef = useMemo(() => new Vector3(), []);
  const tetherDynamicControlBRef = useMemo(() => new Vector3(), []);
  const previousAstronautPositionRef = useRef(
    new Vector3(...scene.assets.astronaut.baseOffset),
  );
  const tetherSegmentRefs = useRef<Array<Mesh | null>>([]);
  const tetherJointRefs = useRef<Array<Mesh | null>>([]);
  const tether = scene.assets.astronaut.tether;
  const tetherPointCount = Math.max(12, tether.segments + 1);
  const tetherPointsRef = useMemo(
    () => Array.from({ length: tetherPointCount }, () => new Vector3()),
    [tetherPointCount],
  );
  const tetherSegmentIndexes = useMemo(
    () => Array.from({ length: tetherPointCount - 1 }, (_, index) => index),
    [tetherPointCount],
  );
  const tetherJointIndexes = useMemo(
    () => Array.from({ length: Math.max(0, tetherPointCount - 2) }, (_, index) => index + 1),
    [tetherPointCount],
  );
  const tetherSegmentGeometry = useMemo(
    () => new CylinderGeometry(1, 1, 1, tether.radialSegments, 1, true),
    [tether.radialSegments],
  );
  const tetherJointGeometry = useMemo(
    () =>
      new SphereGeometry(
        1,
        Math.max(8, tether.radialSegments),
        Math.max(6, tether.radialSegments - 1),
      ),
    [tether.radialSegments],
  );
  const tetherDetailTexture = useMemo(
    () => createTetherDetailTexture(tether.detailRepeat),
    [tether.detailRepeat],
  );
  const tetherMaterial = useMemo(() => {
    const material = new MeshPhysicalMaterial({
      bumpMap: tetherDetailTexture,
      bumpScale: 0.014,
      clearcoat: 0.16,
      clearcoatRoughness: 0.46,
      color: tether.color,
      metalness: tether.metalness,
      roughness: tether.roughness,
    });
    material.toneMapped = true;
    return material;
  }, [tether.color, tether.metalness, tether.roughness, tetherDetailTexture]);

  useEffect(() => {
    markHeroProfile("astronaut:ready");
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    const anchor = new Vector3(...scene.assets.astronaut.anchorOffset);
    const astronaut = new Vector3(...scene.assets.astronaut.baseOffset);
    const initialSag = anchor.distanceTo(astronaut) * (0.06 + tether.swayStrength * 0.28);

    controlARef.set(
      anchor.x + tether.controlOffsetA[0],
      anchor.y + tether.controlOffsetA[1] - initialSag * 0.18,
      anchor.z + tether.controlOffsetA[2],
    );
    controlBRef.set(
      astronaut.x + tether.controlOffsetB[0],
      astronaut.y + tether.controlOffsetB[1] - initialSag * 0.54,
      astronaut.z + tether.controlOffsetB[2],
    );
    previousAstronautPositionRef.current.copy(astronaut);
    writeTetherPoints(
      tetherPointsRef,
      anchor,
      controlARef,
      controlBRef,
      astronaut,
      tetherSwayRef,
      initialSag,
    );
  }, [
    controlARef,
    controlBRef,
    scene.assets.astronaut.anchorOffset,
    scene.assets.astronaut.baseOffset,
    tether.controlOffsetA,
    tether.controlOffsetB,
    tether.swayStrength,
    tetherPointsRef,
    tetherSwayRef,
  ]);

  useEffect(() => {
    return () => {
      tetherSegmentGeometry.dispose();
      tetherJointGeometry.dispose();
      tetherMaterial.dispose();
      tetherDetailTexture.dispose();
    };
  }, [tetherDetailTexture, tetherJointGeometry, tetherMaterial, tetherSegmentGeometry]);

  useFrame((state, delta) => {
    if (!groupRef.current || !bodyRef.current) {
      return;
    }

    if (!visible) {
      previousAstronautPositionRef.current.copy(groupRef.current.position);
      return;
    }

    const elapsed = state.clock.elapsedTime;
    const astronaut = scene.assets.astronaut;
    spinAxisRef.copy(currentSpinAxisRef.current).normalize();
    const patrolAngle = spinAngleRef.current * 0.62 + astronaut.spinPhaseOffset;
    const wrappedPhase = ((patrolAngle % TWO_PI) + TWO_PI) % TWO_PI;
    const normalizedPhase = (wrappedPhase / TWO_PI) * astronaut.orbitPhaseOffsets.length;
    const waypointIndex = Math.floor(normalizedPhase) % astronaut.orbitPhaseOffsets.length;
    const nextWaypointIndex = (waypointIndex + 1) % astronaut.orbitPhaseOffsets.length;
    const segmentProgress = normalizedPhase - waypointIndex;
    const easedSegmentProgress = segmentProgress * segmentProgress * (3 - 2 * segmentProgress);

    patrolPointARef.copy(
      createPatrolWaypoint(astronaut.orbitPhaseOffsets[waypointIndex], astronaut),
    );
    patrolPointBRef.copy(
      createPatrolWaypoint(astronaut.orbitPhaseOffsets[nextWaypointIndex], astronaut),
    );
    patrolOffsetRef
      .lerpVectors(patrolPointARef, patrolPointBRef, easedSegmentProgress)
      .applyAxisAngle(spinAxisRef, patrolAngle * 0.22);

    axisPatrolOffsetRef.copy(spinAxisRef).multiplyScalar(
      Math.sin(patrolAngle) * astronaut.orbitRadius * 0.08,
    );

    const driftX = Math.sin(elapsed * astronaut.driftSpeed[0]) * astronaut.driftAmplitude[0];
    const driftY = Math.sin(elapsed * astronaut.driftSpeed[1] + 0.9) * astronaut.driftAmplitude[1];
    const driftZ = Math.cos(elapsed * astronaut.driftSpeed[2] + 0.45) * astronaut.driftAmplitude[2];

    const targetX = astronaut.baseOffset[0] + patrolOffsetRef.x + axisPatrolOffsetRef.x + driftX;
    const targetY = astronaut.baseOffset[1] + patrolOffsetRef.y + axisPatrolOffsetRef.y + driftY;
    const targetZ = Math.max(
      astronaut.frontBias,
      astronaut.baseOffset[2] + Math.abs(patrolOffsetRef.z) + Math.abs(axisPatrolOffsetRef.z) * 0.4 + driftZ,
    );

    groupRef.current.position.x = MathUtils.damp(groupRef.current.position.x, targetX, 3.8, delta);
    groupRef.current.position.y = MathUtils.damp(groupRef.current.position.y, targetY, 4.0, delta);
    groupRef.current.position.z = MathUtils.damp(groupRef.current.position.z, targetZ, 3.8, delta);

    anchorPointARef.copy(
      createAnchorWaypoint(astronaut.orbitPhaseOffsets[waypointIndex], astronaut),
    );
    anchorPointBRef.copy(
      createAnchorWaypoint(astronaut.orbitPhaseOffsets[nextWaypointIndex], astronaut),
    );
    anchorOffsetRef
      .lerpVectors(anchorPointARef, anchorPointBRef, easedSegmentProgress)
      .applyAxisAngle(spinAxisRef, patrolAngle * 0.18 + 0.05);
    axisAnchorOffsetRef.copy(spinAxisRef).multiplyScalar(
      Math.sin(patrolAngle + 0.4) * astronaut.orbitRadius * 0.04,
    );

    anchorRef.set(
      astronaut.anchorOffset[0] + anchorOffsetRef.x + axisAnchorOffsetRef.x,
      astronaut.anchorOffset[1] + anchorOffsetRef.y + axisAnchorOffsetRef.y,
      Math.max(
        astronaut.frontBias * 0.82,
        astronaut.anchorOffset[2] +
          Math.abs(anchorOffsetRef.z) +
          Math.abs(axisAnchorOffsetRef.z) * 0.3,
      ),
    );

    workTargetRef.set(
      anchorRef.x - 0.22,
      anchorRef.y + 0.06,
      Math.max(astronaut.frontBias * 0.74, anchorRef.z - 0.22),
    );

    lookHelperRef.position.copy(groupRef.current.position);
    lookHelperRef.lookAt(workTargetRef);
    desiredQuaternionRef.copy(lookHelperRef.quaternion);

    cameraHelperRef.position.copy(groupRef.current.position);
    cameraHelperRef.lookAt(state.camera.position);
    cameraQuaternionRef.copy(cameraHelperRef.quaternion);

    blendedQuaternionRef.copy(desiredQuaternionRef).slerp(cameraQuaternionRef, 0.42);
    groupRef.current.quaternion.slerp(blendedQuaternionRef, 1 - Math.exp(-4.2 * delta));

    bodyRef.current.rotation.x = MathUtils.damp(
      bodyRef.current.rotation.x,
      Math.sin(elapsed * 0.84) * 0.07,
      3.4,
      delta,
    );
    bodyRef.current.rotation.y = MathUtils.damp(
      bodyRef.current.rotation.y,
      Math.cos(elapsed * 0.62 + 0.6) * 0.05,
      3.4,
      delta,
    );
    bodyRef.current.rotation.z = MathUtils.damp(
      bodyRef.current.rotation.z,
      Math.sin(elapsed * 0.76 + 1.1) * 0.045,
      3.4,
      delta,
    );

    astronautRef.copy(groupRef.current.position);
    tetherVelocityRef.subVectors(astronautRef, previousAstronautPositionRef.current);
    previousAstronautPositionRef.current.copy(astronautRef);

    tetherLateralAxisRef.subVectors(astronautRef, anchorRef).cross(spinAxisRef).normalize();
    if (tetherLateralAxisRef.lengthSq() < 1e-5) {
      tetherLateralAxisRef.crossVectors(TETHER_FALLBACK_AXIS, spinAxisRef).normalize();
      if (tetherLateralAxisRef.lengthSq() < 1e-5) {
        tetherLateralAxisRef.set(1, 0, 0);
      }
    }

    tetherTargetSwayRef.copy(tetherVelocityRef).multiplyScalar(-tether.swayStrength * 9);
    tetherTargetSwayRef.addScaledVector(
      tetherLateralAxisRef,
      Math.sin(elapsed * 0.92 + patrolAngle * 1.08) * tether.swayStrength * 0.82,
    );
    tetherSwayRef.lerp(
      tetherTargetSwayRef,
      1 - Math.exp(-Math.max(0.001, tether.swayLag) * delta),
    );

    const tetherDistance = anchorRef.distanceTo(astronautRef);
    const tetherSag = tetherDistance * (0.06 + tether.swayStrength * 0.28);

    tetherDynamicControlARef.set(
      anchorRef.x + tether.controlOffsetA[0],
      anchorRef.y + tether.controlOffsetA[1],
      anchorRef.z + tether.controlOffsetA[2],
    );
    tetherDynamicControlARef.addScaledVector(tetherSwayRef, 0.24);
    tetherDynamicControlARef.addScaledVector(TETHER_WORLD_DOWN, tetherSag * 0.18);

    tetherDynamicControlBRef.set(
      astronautRef.x + tether.controlOffsetB[0],
      astronautRef.y + tether.controlOffsetB[1],
      astronautRef.z + tether.controlOffsetB[2],
    );
    tetherDynamicControlBRef.add(tetherSwayRef);
    tetherDynamicControlBRef.addScaledVector(TETHER_WORLD_DOWN, tetherSag * 0.54);

    dampVector(controlARef, tetherDynamicControlARef, tether.swayLag, delta);
    dampVector(controlBRef, tetherDynamicControlBRef, tether.swayLag * 0.92, delta);

    writeTetherPoints(
      tetherPointsRef,
      anchorRef,
      controlARef,
      controlBRef,
      astronautRef,
      tetherSwayRef,
      tetherSag,
    );

    tetherSegmentRefs.current.forEach((mesh, index) => {
      if (!mesh) {
        return;
      }

      applyTetherSegmentTransform(
        mesh,
        tetherPointsRef[index],
        tetherPointsRef[index + 1],
        tether.radius,
        tetherDirectionRef,
        tetherMidpointRef,
      );
    });

    tetherJointRefs.current.forEach((mesh, index) => {
      if (!mesh) {
        return;
      }

      mesh.position.copy(tetherPointsRef[index + 1]);
      mesh.scale.setScalar(tether.radius * 1.16);
    });
  });

  return (
    <group visible={visible}>
      <group>
        {tetherSegmentIndexes.map((index) => (
          <mesh
            key={`tether-segment-${index}`}
            frustumCulled={false}
            geometry={tetherSegmentGeometry}
            material={tetherMaterial}
            ref={(mesh) => {
              tetherSegmentRefs.current[index] = mesh;
            }}
            renderOrder={3}
          />
        ))}
        {tetherJointIndexes.map((index, jointIndex) => (
          <mesh
            key={`tether-joint-${index}`}
            frustumCulled={false}
            geometry={tetherJointGeometry}
            material={tetherMaterial}
            ref={(mesh) => {
              tetherJointRefs.current[jointIndex] = mesh;
            }}
            renderOrder={3}
          />
        ))}
      </group>

      <group
        ref={groupRef}
        position={scene.assets.astronaut.baseOffset}
        rotation={scene.assets.astronaut.rotation}
      >
        <pointLight
          color="#eff7ff"
          distance={scene.assets.astronaut.materialTuning.detailLightDistance}
          intensity={scene.assets.astronaut.materialTuning.detailLightIntensity}
          position={[0.16, 0.24, 0.3]}
        />
        <group ref={bodyRef}>
          <NormalizedGlbModel
            materialMode="astronaut"
            materialRepair={{
              astronautMaterialTuning: scene.assets.astronaut.materialTuning,
              hiddenNodeNames: scene.assets.astronaut.hiddenNodeNames,
              hiddenMaterialNames: scene.assets.astronaut.hiddenMaterialNames,
              textureAnisotropy: scene.assets.astronaut.materialTuning.textureAnisotropy,
            }}
            targetSize={scene.assets.astronaut.targetSize}
            url={scene.assets.astronaut.modelUrl}
          />
        </group>
      </group>
    </group>
  );
}

function createPatrolWaypoint(
  phaseOffset: number,
  astronaut: HeroSceneConfig["assets"]["astronaut"],
) {
  return new Vector3(
    Math.cos(phaseOffset) * astronaut.orbitRadius * 0.82,
    Math.sin(phaseOffset) * astronaut.orbitHeight,
    astronaut.orbitRadius * 0.18 +
      Math.abs(Math.cos(phaseOffset)) * astronaut.orbitRadius * 0.2,
  );
}

function createAnchorWaypoint(
  phaseOffset: number,
  astronaut: HeroSceneConfig["assets"]["astronaut"],
) {
  return new Vector3(
    Math.cos(phaseOffset) * astronaut.orbitRadius * 0.34,
    Math.sin(phaseOffset) * astronaut.orbitHeight * 0.28,
    astronaut.orbitRadius * 0.1 +
      Math.abs(Math.cos(phaseOffset)) * astronaut.orbitRadius * 0.08,
  );
}

function writeTetherPoints(
  points: Vector3[],
  anchor: Vector3,
  controlA: Vector3,
  controlB: Vector3,
  astronaut: Vector3,
  sway: Vector3,
  sag: number,
) {
  for (let index = 0; index < points.length; index += 1) {
    const t = points.length === 1 ? 0 : index / (points.length - 1);
    writeCubicBezierPoint(points[index], anchor, controlA, controlB, astronaut, t);
    const arc = Math.sin(Math.PI * t);
    points[index].addScaledVector(sway, arc * (0.18 + arc * 0.82));
    points[index].addScaledVector(TETHER_WORLD_DOWN, sag * arc * arc);
  }
}

function writeCubicBezierPoint(
  target: Vector3,
  p0: Vector3,
  p1: Vector3,
  p2: Vector3,
  p3: Vector3,
  t: number,
) {
  const k = 1 - t;
  const k2 = k * k;
  const t2 = t * t;

  target.set(
    k2 * k * p0.x + 3 * k2 * t * p1.x + 3 * k * t2 * p2.x + t2 * t * p3.x,
    k2 * k * p0.y + 3 * k2 * t * p1.y + 3 * k * t2 * p2.y + t2 * t * p3.y,
    k2 * k * p0.z + 3 * k2 * t * p1.z + 3 * k * t2 * p2.z + t2 * t * p3.z,
  );
}

function dampVector(current: Vector3, target: Vector3, damping: number, delta: number) {
  current.x = MathUtils.damp(current.x, target.x, damping, delta);
  current.y = MathUtils.damp(current.y, target.y, damping, delta);
  current.z = MathUtils.damp(current.z, target.z, damping, delta);
}

function applyTetherSegmentTransform(
  mesh: Mesh,
  start: Vector3,
  end: Vector3,
  radius: number,
  direction: Vector3,
  midpoint: Vector3,
) {
  direction.subVectors(end, start);
  const length = direction.length();
  if (length <= 0.0001) {
    mesh.scale.setScalar(0.0001);
    return;
  }

  direction.multiplyScalar(1 / length);
  midpoint.addVectors(start, end).multiplyScalar(0.5);

  mesh.position.copy(midpoint);
  mesh.quaternion.setFromUnitVectors(TETHER_UP_AXIS, direction);
  mesh.scale.set(radius, length * 1.06, radius);
}

function createTetherDetailTexture(detailRepeat: number) {
  const width = 8;
  const height = 64;
  const data = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    const rib = y % 12 < 3;
    const band = rib ? 222 : 176;
    const shadow = rib ? 190 : 154;

    for (let x = 0; x < width; x += 1) {
      const stride = (y * width + x) * 4;
      const edgeBlend = x === 0 || x === width - 1 ? 10 : 0;
      const value = Math.max(
        0,
        Math.min(255, (x >= 2 && x <= 5 ? band : shadow) + edgeBlend),
      );
      data[stride] = value;
      data[stride + 1] = value;
      data[stride + 2] = value;
      data[stride + 3] = 255;
    }
  }

  const texture = new DataTexture(data, width, height, RGBAFormat);
  texture.colorSpace = NoColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1, detailRepeat);
  texture.needsUpdate = true;
  return texture;
}
