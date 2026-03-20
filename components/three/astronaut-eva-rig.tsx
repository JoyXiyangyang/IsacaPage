"use client";

import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  Line,
  LineBasicMaterial,
  MathUtils,
  Object3D,
  Quaternion,
  Vector3,
  type Group,
} from "three";

import { NormalizedGlbModel } from "@/components/three/normalized-glb-model";
import { markHeroProfile } from "@/lib/hero-profiler";
import type { HeroSceneConfig } from "@/src/config";

type AstronautEvaRigProps = {
  currentSpinAxisRef: MutableRefObject<Vector3>;
  prepared: boolean;
  scene: HeroSceneConfig;
  spinAngleRef: MutableRefObject<number>;
  visible: boolean;
};

const TWO_PI = Math.PI * 2;

export function AstronautEvaRig({
  currentSpinAxisRef,
  prepared,
  scene,
  spinAngleRef,
  visible,
}: AstronautEvaRigProps) {
  if (!prepared || !scene.resources.full.astronaut) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <AstronautEva
        currentSpinAxisRef={currentSpinAxisRef}
        scene={scene}
        spinAngleRef={spinAngleRef}
        visible={visible}
      />
    </Suspense>
  );
}

function AstronautEva({
  currentSpinAxisRef,
  scene,
  spinAngleRef,
  visible,
}: {
  currentSpinAxisRef: MutableRefObject<Vector3>;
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
  const tether = scene.assets.astronaut.tether;
  const tetherPointCount = Math.max(10, tether.segments + 1);
  const tetherGeometry = useMemo(() => {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(tetherPointCount * 3), 3),
    );
    return geometry;
  }, [tetherPointCount]);
  const tetherLine = useMemo(() => {
    const line = new Line(
      tetherGeometry,
      new LineBasicMaterial({
        color: tether.color,
        opacity: 0.86,
        toneMapped: false,
        transparent: true,
      }),
    );
    line.frustumCulled = false;
    line.renderOrder = 3;
    return line;
  }, [tether.color, tetherGeometry]);

  useEffect(() => {
    markHeroProfile("astronaut:ready");
  }, []);

  useEffect(() => {
    const attribute = tetherGeometry.getAttribute("position") as BufferAttribute;
    const anchor = new Vector3(...scene.assets.astronaut.anchorOffset);
    const astronaut = new Vector3(...scene.assets.astronaut.baseOffset);
    const controlA = new Vector3(
      anchor.x + tether.controlOffsetA[0],
      anchor.y + tether.controlOffsetA[1],
      anchor.z + tether.controlOffsetA[2],
    );
    const controlB = new Vector3(
      astronaut.x + tether.controlOffsetB[0],
      astronaut.y + tether.controlOffsetB[1],
      astronaut.z + tether.controlOffsetB[2],
    );
    writeTetherPositions(attribute, anchor, controlA, controlB, astronaut);
  }, [scene.assets.astronaut.anchorOffset, scene.assets.astronaut.baseOffset, tether, tetherGeometry]);

  useEffect(() => {
    return () => {
      tetherGeometry.dispose();
      tetherLine.material.dispose();
    };
  }, [tetherGeometry, tetherLine.material]);

  useFrame((state, delta) => {
    if (!groupRef.current || !bodyRef.current) {
      return;
    }

    tetherLine.visible = visible;
    if (!visible) {
      return;
    }

    const elapsed = state.clock.elapsedTime;
    const astronaut = scene.assets.astronaut;
    const currentAxis = currentSpinAxisRef.current.clone().normalize();
    const patrolAngle = spinAngleRef.current * 0.62 + astronaut.spinPhaseOffset;
    const wrappedPhase = ((patrolAngle % TWO_PI) + TWO_PI) % TWO_PI;
    const normalizedPhase = (wrappedPhase / TWO_PI) * astronaut.orbitPhaseOffsets.length;
    const waypointIndex = Math.floor(normalizedPhase) % astronaut.orbitPhaseOffsets.length;
    const nextWaypointIndex = (waypointIndex + 1) % astronaut.orbitPhaseOffsets.length;
    const segmentProgress = normalizedPhase - waypointIndex;
    const easedSegmentProgress = segmentProgress * segmentProgress * (3 - 2 * segmentProgress);

    patrolPointARef.copy(createPatrolWaypoint(astronaut.orbitPhaseOffsets[waypointIndex], astronaut));
    patrolPointBRef.copy(createPatrolWaypoint(astronaut.orbitPhaseOffsets[nextWaypointIndex], astronaut));
    patrolOffsetRef
      .lerpVectors(patrolPointARef, patrolPointBRef, easedSegmentProgress)
      .applyAxisAngle(currentAxis, patrolAngle * 0.22);

    axisPatrolOffsetRef.copy(currentAxis).multiplyScalar(Math.sin(patrolAngle) * astronaut.orbitRadius * 0.08);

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

    anchorPointARef.copy(createAnchorWaypoint(astronaut.orbitPhaseOffsets[waypointIndex], astronaut));
    anchorPointBRef.copy(createAnchorWaypoint(astronaut.orbitPhaseOffsets[nextWaypointIndex], astronaut));
    anchorOffsetRef
      .lerpVectors(anchorPointARef, anchorPointBRef, easedSegmentProgress)
      .applyAxisAngle(currentAxis, patrolAngle * 0.18 + 0.05);
    axisAnchorOffsetRef.copy(currentAxis).multiplyScalar(Math.sin(patrolAngle + 0.4) * astronaut.orbitRadius * 0.04);

    anchorRef.set(
      astronaut.anchorOffset[0] + anchorOffsetRef.x + axisAnchorOffsetRef.x,
      astronaut.anchorOffset[1] + anchorOffsetRef.y + axisAnchorOffsetRef.y,
      Math.max(
        astronaut.frontBias * 0.82,
        astronaut.anchorOffset[2] + Math.abs(anchorOffsetRef.z) + Math.abs(axisAnchorOffsetRef.z) * 0.3,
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

    controlARef.set(
      anchorRef.x + tether.controlOffsetA[0],
      anchorRef.y + tether.controlOffsetA[1],
      anchorRef.z + tether.controlOffsetA[2],
    );
    astronautRef.copy(groupRef.current.position);
    controlBRef.set(
      astronautRef.x + tether.controlOffsetB[0],
      astronautRef.y + tether.controlOffsetB[1],
      astronautRef.z + tether.controlOffsetB[2],
    );

    const attribute = tetherGeometry.getAttribute("position") as BufferAttribute;
    writeTetherPositions(attribute, anchorRef, controlARef, controlBRef, astronautRef);
  });

  return (
    <group visible={visible}>
      <primitive object={tetherLine} />

      <group
        ref={groupRef}
        position={scene.assets.astronaut.baseOffset}
        rotation={scene.assets.astronaut.rotation}
      >
        <pointLight
          color="#eef7ff"
          distance={4.6}
          intensity={scene.assets.astronaut.brightnessBoost * 1.35}
          position={[0.18, 0.28, 0.34]}
        />
        <group ref={bodyRef}>
          <NormalizedGlbModel
            materialMode="astronaut"
            materialRepair={{
              hiddenNodeNames: scene.assets.astronaut.hiddenNodeNames,
              hiddenMaterialNames: scene.assets.astronaut.hiddenMaterialNames,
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
    astronaut.orbitRadius * 0.18 + Math.abs(Math.cos(phaseOffset)) * astronaut.orbitRadius * 0.2,
  );
}

function createAnchorWaypoint(
  phaseOffset: number,
  astronaut: HeroSceneConfig["assets"]["astronaut"],
) {
  return new Vector3(
    Math.cos(phaseOffset) * astronaut.orbitRadius * 0.34,
    Math.sin(phaseOffset) * astronaut.orbitHeight * 0.28,
    astronaut.orbitRadius * 0.1 + Math.abs(Math.cos(phaseOffset)) * astronaut.orbitRadius * 0.08,
  );
}

function writeTetherPositions(
  attribute: BufferAttribute,
  anchor: Vector3,
  controlA: Vector3,
  controlB: Vector3,
  astronaut: Vector3,
) {
  const positionArray = attribute.array as Float32Array;
  const pointCount = attribute.count;

  for (let index = 0; index < pointCount; index += 1) {
    const t = pointCount === 1 ? 0 : index / (pointCount - 1);
    const point = cubicBezierPoint(anchor, controlA, controlB, astronaut, t);
    const stride = index * 3;
    positionArray[stride] = point.x;
    positionArray[stride + 1] = point.y;
    positionArray[stride + 2] = point.z;
  }

  attribute.needsUpdate = true;
}

function cubicBezierPoint(
  p0: Vector3,
  p1: Vector3,
  p2: Vector3,
  p3: Vector3,
  t: number,
) {
  const k = 1 - t;
  const k2 = k * k;
  const t2 = t * t;

  return new Vector3(
    k2 * k * p0.x + 3 * k2 * t * p1.x + 3 * k * t2 * p2.x + t2 * t * p3.x,
    k2 * k * p0.y + 3 * k2 * t * p1.y + 3 * k * t2 * p2.y + t2 * t * p3.y,
    k2 * k * p0.z + 3 * k2 * t * p1.z + 3 * k * t2 * p2.z + t2 * t * p3.z,
  );
}
