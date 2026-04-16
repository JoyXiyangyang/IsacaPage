"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type MutableRefObject,
} from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Box3,
  DoubleSide,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Object3D,
  Quaternion,
  SRGBColorSpace,
  Texture,
  Vector3,
  type DirectionalLight,
  type Material,
  type Mesh,
} from "three";

import { logThreeDiagnostic } from "@/lib/dev-diagnostics";
import { markScenePerformance, measureScenePerformance } from "@/lib/scene-performance";
import type { FirewallShowcaseSceneConfig, MotionConfig } from "@/src/config";

type FirewallShowcaseSceneProps = {
  motion: MotionConfig["firewallShowcase"];
  progress: number;
  renderActive: boolean;
  scene: FirewallShowcaseSceneConfig;
};

type PreparedFirewallShowcaseAsset = {
  baseCameraPosition: Vector3;
  baseDirection: Vector3;
  compositionBaseCameraPosition: Vector3;
  compositionReferenceTarget: Vector3;
  normalizedBoundsCenter: Vector3;
  normalizedBoundsSize: Vector3;
  normalizedReferenceTarget: Vector3;
  referenceTarget: Vector3;
  scene: Group;
  usedFallbackFraming: boolean;
  worldReferenceTarget: Vector3;
};

const DEFAULT_FIREWALL_MODEL_URL =
  "/optimized/models/firewall/8609caf1cd8c452eb7b6d4ca4228fcd0_Textured.gltf";
const preparedFirewallAssetCache = new Map<string, PreparedFirewallShowcaseAsset>();

useGLTF.preload(DEFAULT_FIREWALL_MODEL_URL);

export function FirewallShowcaseScene({
  motion,
  progress,
  renderActive,
  scene,
}: FirewallShowcaseSceneProps) {
  const preparedAsset = usePreparedFirewallShowcaseAsset(scene);
  const warmKeyRef = useRef<DirectionalLight | null>(null);
  const coolFillRef = useRef<DirectionalLight | null>(null);
  const lightTargetRef = useRef<Object3D | null>(null);
  const framingSummaryRef = useRef<string | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") {
      return;
    }

    const summary = JSON.stringify({
      compositionBaseCameraPosition: toRoundedTriplet(
        preparedAsset.compositionBaseCameraPosition,
      ),
      compositionReferenceTarget: toRoundedTriplet(
        preparedAsset.compositionReferenceTarget,
      ),
      worldTarget: toRoundedTriplet(preparedAsset.worldReferenceTarget),
      normalizedTarget: toRoundedTriplet(preparedAsset.normalizedReferenceTarget),
      referenceTarget: toRoundedTriplet(preparedAsset.referenceTarget),
      boundsCenter: toRoundedTriplet(preparedAsset.normalizedBoundsCenter),
      boundsSize: toRoundedTriplet(preparedAsset.normalizedBoundsSize),
      baseCameraPosition: toRoundedTriplet(preparedAsset.baseCameraPosition),
      usedFallbackFraming: preparedAsset.usedFallbackFraming,
    });

    if (framingSummaryRef.current === summary) {
      return;
    }

    framingSummaryRef.current = summary;
    logThreeDiagnostic("info", "Firewall framing summary", {
      compositionBaseCameraPosition: toRoundedTriplet(
        preparedAsset.compositionBaseCameraPosition,
      ),
      compositionReferenceTarget: toRoundedTriplet(
        preparedAsset.compositionReferenceTarget,
      ),
      sourceTarget: scene.model.sourceReferenceTarget,
      worldTarget: toRoundedTriplet(preparedAsset.worldReferenceTarget),
      normalizedTarget: toRoundedTriplet(preparedAsset.normalizedReferenceTarget),
      normalizedBoundsCenter: toRoundedTriplet(preparedAsset.normalizedBoundsCenter),
      normalizedBoundsSize: toRoundedTriplet(preparedAsset.normalizedBoundsSize),
      baseCameraPosition: toRoundedTriplet(preparedAsset.baseCameraPosition),
      usedFallbackFraming: preparedAsset.usedFallbackFraming,
    });
  }, [preparedAsset, scene.model.sourceReferenceTarget]);

  return (
    <>
    
      <FirewallShowcaseCameraRig
        motion={motion}
        preparedAsset={preparedAsset}
        progress={progress}
        renderActive={renderActive}
      />
      <FirewallShowcaseLightRig
        coolFillRef={coolFillRef}
        lightTargetRef={lightTargetRef}
        preparedAsset={preparedAsset}
        warmKeyRef={warmKeyRef}
      />

      <object3D ref={lightTargetRef} />

      <ambientLight
        color={scene.lights.ambient.color}
        intensity={scene.lights.ambient.intensity}
      />
      <directionalLight
        ref={warmKeyRef}
        color={scene.lights.warmKey.color}
        intensity={scene.lights.warmKey.intensity}
        position={toVectorTuple(scene.lights.warmKey.position)}
      />
      <directionalLight
        ref={coolFillRef}
        color={scene.lights.coolFill.color}
        intensity={scene.lights.coolFill.intensity}
        position={toVectorTuple(scene.lights.coolFill.position)}
      />

      <primitive object={preparedAsset.scene} />
    </>
  );
}

function FirewallShowcaseCameraRig({
  motion,
  preparedAsset,
  progress,
  renderActive,
}: {
  motion: MotionConfig["firewallShowcase"];
  preparedAsset: PreparedFirewallShowcaseAsset;
  progress: number;
  renderActive: boolean;
}) {
  const { camera } = useThree();
  const loopProgressRef = useRef(0);
  const loopWeightRef = useRef(0);
  const lookTarget = useMemo(() => new Vector3(), []);
  const desiredPosition = useMemo(() => new Vector3(), []);
  const desiredTarget = useMemo(() => new Vector3(), []);
  const worldUp = useMemo(() => new Vector3(0, 1, 0), []);
  const baseDirection = useMemo(
    () => preparedAsset.baseDirection.clone(),
    [preparedAsset.baseDirection],
  );
  const right = useMemo(() => {
    const vector = new Vector3().crossVectors(worldUp, baseDirection);
    if (vector.lengthSq() === 0) {
      vector.set(1, 0, 0);
    }

    return vector.normalize();
  }, [baseDirection, worldUp]);

  useLayoutEffect(() => {
    camera.position.copy(preparedAsset.baseCameraPosition);
    lookTarget.copy(preparedAsset.referenceTarget);
    camera.lookAt(lookTarget);
    camera.updateMatrixWorld();
    loopProgressRef.current = 0;
    loopWeightRef.current = 0;
  }, [camera, lookTarget, preparedAsset]);

  useFrame((_, delta) => {
    const shouldPlay =
      renderActive &&
      progress >= motion.holdRange[0] &&
      progress <= motion.holdRange[1];
    const damping = shouldPlay
      ? motion.cameraLoop.entryDamping
      : motion.cameraLoop.stopDamping;

    if (shouldPlay) {
      loopProgressRef.current =
        (loopProgressRef.current + delta / motion.cameraLoop.cycleSeconds) % 1;
    }

    loopWeightRef.current = MathUtils.damp(
      loopWeightRef.current,
      shouldPlay ? 1 : 0,
      damping,
      delta,
    );

    if (!shouldPlay && loopWeightRef.current <= 0.015) {
      loopProgressRef.current = 0;
    }

    const phase = loopProgressRef.current * Math.PI * 2;
    const weight = loopWeightRef.current;
    const lateral =
      Math.sin(phase) * motion.cameraLoop.lateralAmplitude * weight;
    const vertical =
      Math.sin(phase * 0.5 + 0.7) * motion.cameraLoop.verticalAmplitude * weight;
    const dolly =
      Math.cos(phase + 1.12) * motion.cameraLoop.dollyAmplitude * weight;
    const lookX =
      Math.sin(phase + 0.24) * motion.cameraLoop.lookAtAmplitude * weight;
    const lookY =
      Math.cos(phase * 0.5 + 0.9) * motion.cameraLoop.lookAtAmplitude * 0.72 * weight;

    desiredPosition
      .copy(preparedAsset.baseCameraPosition)
      .addScaledVector(right, lateral)
      .addScaledVector(worldUp, vertical)
      .addScaledVector(baseDirection, dolly);

    desiredTarget
      .copy(preparedAsset.referenceTarget)
      .addScaledVector(right, lookX)
      .addScaledVector(worldUp, lookY);

    camera.position.x = MathUtils.damp(
      camera.position.x,
      desiredPosition.x,
      damping,
      delta,
    );
    camera.position.y = MathUtils.damp(
      camera.position.y,
      desiredPosition.y,
      damping,
      delta,
    );
    camera.position.z = MathUtils.damp(
      camera.position.z,
      desiredPosition.z,
      damping,
      delta,
    );

    lookTarget.x = MathUtils.damp(lookTarget.x, desiredTarget.x, damping, delta);
    lookTarget.y = MathUtils.damp(lookTarget.y, desiredTarget.y, damping, delta);
    lookTarget.z = MathUtils.damp(lookTarget.z, desiredTarget.z, damping, delta);

    camera.lookAt(lookTarget);
  });

  return null;
}

function FirewallShowcaseLightRig({
  coolFillRef,
  lightTargetRef,
  preparedAsset,
  warmKeyRef,
}: {
  coolFillRef: MutableRefObject<DirectionalLight | null>;
  lightTargetRef: MutableRefObject<Object3D | null>;
  preparedAsset: PreparedFirewallShowcaseAsset;
  warmKeyRef: MutableRefObject<DirectionalLight | null>;
}) {
  useEffect(() => {
    const target = lightTargetRef.current;

    if (!target) {
      return;
    }

    if (warmKeyRef.current) {
      warmKeyRef.current.target = target;
    }

    if (coolFillRef.current) {
      coolFillRef.current.target = target;
    }
  }, [coolFillRef, lightTargetRef, warmKeyRef]);

  useFrame(() => {
    const target = lightTargetRef.current;

    if (!target) {
      return;
    }

    target.position.copy(preparedAsset.referenceTarget);
    target.updateMatrixWorld();
    warmKeyRef.current?.target.updateMatrixWorld();
    coolFillRef.current?.target.updateMatrixWorld();
  });

  return null;
}

function usePreparedFirewallShowcaseAsset(scene: FirewallShowcaseSceneConfig) {
  const gl = useThree((state) => state.gl);
  const aspect = useThree((state) => state.size.width / Math.max(state.size.height, 1));
  const gltf = useGLTF(scene.model.url) as { scene: Group };

  return useMemo(() => {
    const cacheKey = createPreparedFirewallAssetCacheKey(scene, aspect);
    const cachedAsset = preparedFirewallAssetCache.get(cacheKey);
    if (cachedAsset) {
      return cachedAsset;
    }

    markScenePerformance("firewall", "prepare-start");
    const preparedAsset = prepareFirewallShowcaseAsset(
      gltf.scene,
      scene,
      gl.capabilities.getMaxAnisotropy(),
      aspect,
    );
    preparedFirewallAssetCache.set(cacheKey, preparedAsset);
    markScenePerformance("firewall", "prepare-ready");
    measureScenePerformance(
      "firewall",
      "prepare-duration",
      "prepare-start",
      "prepare-ready",
    );
    return preparedAsset;
  }, [aspect, gl, gltf.scene, scene]);
}

function prepareFirewallShowcaseAsset(
  sourceScene: Group,
  scene: FirewallShowcaseSceneConfig,
  maxAnisotropy: number,
  aspect: number,
): PreparedFirewallShowcaseAsset {
  const clonedScene = sourceScene.clone(true);
  clonedScene.updateMatrixWorld(true);

  const sourceRoot = resolveFirewallSourceRoot(clonedScene);
  const sourceRootMatrixWorld = sourceRoot.matrixWorld.clone();
  const sourceRootQuaternion = sourceRoot.getWorldQuaternion(new Quaternion());
  const sourceBounds = new Box3().setFromObject(clonedScene);
  const sourceBoundsSize = sourceBounds.getSize(new Vector3());
  const sourceBoundsCenter = sourceBounds.getCenter(new Vector3());
  const maxAxis = Math.max(sourceBoundsSize.x, sourceBoundsSize.y, sourceBoundsSize.z) || 1;
  const scaleFactor = scene.model.targetSize / maxAxis;

  const worldReferenceTarget = new Vector3(...scene.model.sourceReferenceTarget).applyMatrix4(
    sourceRootMatrixWorld,
  );
  const transformedDirection = new Vector3(...scene.model.sourceCameraDirection)
    .applyQuaternion(sourceRootQuaternion)
    .normalize();

  const normalizedScene = new Group();
  normalizedScene.name = `${scene.sceneLabel}NormalizedRoot`;
  clonedScene.position.sub(sourceBoundsCenter);
  normalizedScene.add(clonedScene);
  normalizedScene.scale.setScalar(scaleFactor);

  normalizedScene.traverse((node) => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) {
      return;
    }

    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;

    const sourceMaterials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    const clonedMaterials = sourceMaterials.map((material) => {
      const clonedMaterial = material.clone();
      tuneFirewallMaterial(clonedMaterial, scene.model.alphaTest, maxAnisotropy);
      return clonedMaterial;
    });

    mesh.material = Array.isArray(mesh.material)
      ? clonedMaterials
      : clonedMaterials[0];
  });

  normalizedScene.updateMatrixWorld(true);

  const normalizedReferenceTarget = worldReferenceTarget
    .clone()
    .sub(sourceBoundsCenter)
    .multiplyScalar(scaleFactor);
  const normalizedBounds = new Box3().setFromObject(normalizedScene);
  const normalizedBoundsCenter = normalizedBounds.getCenter(new Vector3());
  const normalizedBoundsSize = normalizedBounds.getSize(new Vector3());
  const worldUp = new Vector3(0, 1, 0);
  const right = new Vector3().crossVectors(worldUp, transformedDirection);
  if (right.lengthSq() === 0) {
    right.set(1, 0, 0);
  } else {
    right.normalize();
  }
  const forward = transformedDirection.clone().multiplyScalar(-1);
  const compositionReferenceTarget = normalizedReferenceTarget
    .clone()
    .addScaledVector(
      right,
      normalizedBoundsSize.x * scene.model.composition.focusLateralFactor,
    )
    .addScaledVector(
      worldUp,
      normalizedBoundsSize.y * scene.model.composition.focusHeightFactor,
    )
    .addScaledVector(
      forward,
      normalizedBoundsSize.x * scene.model.composition.focusDepthFactor,
    );
  const compositionBaseCameraPosition = compositionReferenceTarget
    .clone()
    .addScaledVector(
      transformedDirection,
      scene.model.composition.cameraDistance,
    )
    .addScaledVector(worldUp, scene.model.composition.cameraHeightOffset)
    .addScaledVector(right, scene.model.composition.cameraLateralOffset)
    .addScaledVector(forward, scene.model.composition.cameraForwardOffset);
  const useCompositionFraming = isFirewallTargetWithinBounds(
    compositionReferenceTarget,
    normalizedBounds,
    normalizedBoundsSize,
  );
  const usedFallbackFraming = !useCompositionFraming;

  let referenceTarget = compositionReferenceTarget.clone();
  let baseCameraPosition = compositionBaseCameraPosition.clone();

  if (usedFallbackFraming) {
    const fallbackTarget = isFirewallTargetWithinBounds(
      normalizedReferenceTarget,
      normalizedBounds,
      normalizedBoundsSize,
    )
      ? normalizedReferenceTarget.clone()
      : normalizedBoundsCenter
          .clone()
          .add(new Vector3(0, normalizedBoundsSize.y * 0.18, 0));
    const fitDistance = computeFirewallFitDistance(
      normalizedBoundsSize,
      scene.model.fov,
      aspect,
    );
    const cameraDistance = Math.max(scene.model.sourceCameraDistance, fitDistance);

    referenceTarget = fallbackTarget;
    baseCameraPosition = fallbackTarget
      .clone()
      .addScaledVector(transformedDirection, cameraDistance);
    baseCameraPosition.y += scene.model.baseCameraLift;
  }

  return {
    baseCameraPosition,
    baseDirection: transformedDirection,
    compositionBaseCameraPosition,
    compositionReferenceTarget,
    normalizedBoundsCenter,
    normalizedBoundsSize,
    normalizedReferenceTarget,
    referenceTarget,
    scene: normalizedScene,
    usedFallbackFraming,
    worldReferenceTarget,
  };
}

function resolveFirewallSourceRoot(scene: Group) {
  if (scene.children.length === 1) {
    const onlyChild = scene.children[0];
    onlyChild.updateMatrixWorld(true);
    return onlyChild;
  }

  scene.updateMatrixWorld(true);
  return scene;
}

function isFirewallTargetWithinBounds(
  target: Vector3,
  bounds: Box3,
  boundsSize: Vector3,
) {
  const padding = boundsSize.clone().multiplyScalar(0.35);
  const min = bounds.min.clone().sub(padding);
  const max = bounds.max.clone().add(padding);

  return (
    target.x >= min.x &&
    target.x <= max.x &&
    target.y >= min.y &&
    target.y <= max.y &&
    target.z >= min.z &&
    target.z <= max.z
  );
}

function computeFirewallFitDistance(
  boundsSize: Vector3,
  fovDegrees: number,
  aspect: number,
) {
  const safeAspect = Math.max(aspect, 0.1);
  const verticalFov = MathUtils.degToRad(fovDegrees);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * safeAspect);
  const halfHeight = Math.max(boundsSize.y * 0.5, 0.001);
  const halfWidth = Math.max(boundsSize.x * 0.5, 0.001);
  const fitHeightDistance = halfHeight / Math.tan(verticalFov / 2);
  const fitWidthDistance = halfWidth / Math.tan(horizontalFov / 2);

  return Math.max(fitHeightDistance, fitWidthDistance) + boundsSize.z * 0.5 + 0.5;
}

function tuneFirewallMaterial(
  material: Material,
  alphaTest: number,
  maxAnisotropy: number,
) {
  const texturedMaterial = material as Material & {
    alphaTest?: number;
    color?: { convertSRGBToLinear?: () => void };
    depthWrite?: boolean;
    map?: Texture | null;
    side?: number;
    transparent?: boolean;
  };

  if (texturedMaterial.map instanceof Texture) {
    texturedMaterial.map.colorSpace = SRGBColorSpace;
    texturedMaterial.map.anisotropy = Math.max(
      texturedMaterial.map.anisotropy,
      maxAnisotropy,
    );
    texturedMaterial.map.magFilter = LinearFilter;
    texturedMaterial.map.minFilter = LinearMipmapLinearFilter;
    texturedMaterial.map.needsUpdate = true;
  }

  texturedMaterial.alphaTest = alphaTest;
  texturedMaterial.transparent = true;
  texturedMaterial.depthWrite = true;
  texturedMaterial.side = DoubleSide;
  material.needsUpdate = true;
}

function toRoundedTriplet(vector: readonly [number, number, number] | Vector3) {
  const values = vector instanceof Vector3 ? [vector.x, vector.y, vector.z] : vector;
  return values.map((value) => roundNumber(value)) as [number, number, number];
}

function roundNumber(value: number) {
  return Number(value.toFixed(4));
}

function toVectorTuple(vector: readonly [number, number, number]) {
  return [vector[0], vector[1], vector[2]] as [number, number, number];
}

function createPreparedFirewallAssetCacheKey(
  scene: FirewallShowcaseSceneConfig,
  aspect: number,
) {
  return JSON.stringify({
    aspect: Number(aspect.toFixed(4)),
    model: scene.model,
    lights: scene.lights,
  });
}
