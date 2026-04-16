"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { use, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  Box3,
  Color,
  Euler,
  Group,
  LoopRepeat,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  PointLight,
  Quaternion,
  SRGBColorSpace,
  SkinnedMesh,
  Vector2,
  Vector3,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

import { logThreeDiagnostic } from "@/lib/dev-diagnostics";
import { markScenePerformance, measureScenePerformance } from "@/lib/scene-performance";
import {
  stepAstronautInteractionState,
  useAstronautInteractionState,
} from "@/hooks/use-astronaut-interaction-state";
import {
  ASTRONAUT_INTERACTION_BONE_KEYS,
  applyAstronautLookAtOffsets,
  applyAstronautTrackArmOffsets,
  applyAstronautUpperBodyTurn,
  createAstronautBoneOffsetMap,
  createAstronautEulerFromOffset,
  resetAstronautBoneOffsetMap,
  type AstronautBoneOffsetMap,
  type AstronautInteractionBoneKey,
} from "@/lib/astronaut-showcase/bone-offsets";
import {
  getAstronautInteractionTimestamp,
  stepAstronautPointerController,
  type AstronautPointerController,
} from "@/lib/astronaut-showcase/interaction-controller";
import { smoothstep } from "@/lib/scroll-motion";
import { type AstronautShowcaseSceneConfig, type MotionConfig } from "@/src/config";

const PORTRAIT_SAMPLE_COUNT = 24;
const PORTRAIT_TARGET_HEAD_LERP = 0.72;
const PORTRAIT_WAIST_LERP = 0.34;
const PORTRAIT_RUNTIME_TARGET_CLAMP = {
  x: 0.18,
  y: 0.24,
  z: 0.1,
} as const;
const DIAGNOSTIC_INTERACTION_KEYS = ["head", "neck", "spine2"] as const;
const RESERVED_TRACK_BINDING_CHARACTERS_RE = /[\[\]\.:/]/g;
const PORTRAIT_FRAME_NODE_NAMES = {
  head: "mixamorig:Head_06",
  hips: "mixamorig:Hips_01",
  leftShoulder: "mixamorig:LeftShoulder_08",
  rightShoulder: "mixamorig:RightShoulder_031",
} as const;
const DEFAULT_VIEWPORT_ASPECT = 16 / 9;
const DEFAULT_ASTRONAUT_BINDING_URL =
  "/optimized/models/astronaut/d6ac4001ad4f45aeab498bdde1b7ec5f.gltf";
const DEFAULT_ASTRONAUT_TEXTURED_URL =
  "/optimized/models/astronaut/d6ac4001ad4f45aeab498bdde1b7ec5f_Textured.gltf";
const preparedAstronautAssetCache = new Map<string, PreparedAstronautAsset>();

type AstronautShowcaseRigProps = {
  motion: MotionConfig["astronautShowcase"];
  pointerController: AstronautPointerController;
  portraitTargetRef: MutableRefObject<Vector3>;
  preparedAsset: PreparedAstronautAsset;
  progress: number;
  scene: AstronautShowcaseSceneConfig;
};

type TextureBearingMaterial = Material & {
  alphaMap?: Texture | null;
  aoMap?: Texture | null;
  emissiveMap?: Texture | null;
  map?: Texture | null;
  metalnessMap?: Texture | null;
  normalMap?: Texture | null;
  roughnessMap?: Texture | null;
};

type LookdevCapableMaterial = TextureBearingMaterial & {
  clearcoat?: number;
  clearcoatRoughness?: number;
  color?: Color;
  emissive?: Color;
  emissiveIntensity?: number;
  envMapIntensity?: number;
  isMeshPhysicalMaterial?: boolean;
  isMeshStandardMaterial?: boolean;
  metalness?: number;
  normalScale?: Vector2;
  roughness?: number;
};

type FocusNodeBinding = {
  name: string;
  node: Object3D;
  weight: number;
};

type PortraitFrameBindings = {
  head: Object3D | null;
  hips: Object3D | null;
  leftShoulder: Object3D | null;
  rightShoulder: Object3D | null;
};

type MaterialMeshDiagnostic = {
  hasBaseColorMap: boolean;
  hasNormalMap: boolean;
  materialNames: string[];
  meshName: string;
};

type MaterialSlotBindingDiagnostic = {
  bindingMaterialName: string;
  hasBaseColorMap: boolean;
  hasNormalMap: boolean;
  meshName: string;
  slotIndex: number;
  texturedMaterialName: string | null;
};

type MaterialBindingSummary = {
  bindingDiagnostics: MaterialSlotBindingDiagnostic[];
  meshDiagnostics: MaterialMeshDiagnostic[];
  missingMeshes: string[];
  readyMeshes: number;
  totalMeshes: number;
};

type MaterialLookdevProfileName =
  keyof AstronautShowcaseSceneConfig["model"]["materials"]["lookdevProfiles"];

type MaterialLookdevSummaryEntry = {
  appliedMaterialNames: string[];
  clearcoat: number;
  clearcoatRoughness: number;
  colorMultiply: string;
  convertToPhysical: boolean;
  emissiveGain: number;
  envMapIntensity: number;
  normalScale: number;
  profileName: MaterialLookdevProfileName;
};

type MaterialSourceReferenceEntry =
  AstronautShowcaseSceneConfig["model"]["materials"]["sourceReference"][string];

type MaterialSourceSummaryEntry = {
  convertToPhysical: boolean;
  emissiveEnabled: boolean | null;
  finalEmissiveIntensity: number | null;
  finalEnvMapIntensity: number | null;
  materialName: string;
  profileName: MaterialLookdevProfileName | null;
  sourceMetalness: number | null;
  sourceRoughness: number | null;
};

type PortraitBindingSummary = {
  missingFocusNodes: string[];
  missingFrameNodes: string[];
  resolvedFocusNodes: string[];
  resolvedFrameNodes: string[];
  skeletonBoneCount: number;
};

export type PreparedAstronautPortraitState = {
  autoFitDistance: number;
  portraitBaseTarget: Vector3;
  portraitHeight: number;
  resolvedCameraDistance: number;
  portraitWidth: number;
  resolvedStartTime: number;
  shoulderMid: Vector3;
  waistAnchor: Vector3;
};

type PracticalLightBinding = {
  node: Object3D | null;
  offset: Vector3;
};

type PreparedPortraitBindings = {
  focusBindings: FocusNodeBinding[];
  frameBindings: PortraitFrameBindings;
  summary: PortraitBindingSummary;
};

type InteractionBindingResolutionSource =
  | "missing"
  | "sceneFallback"
  | "skeletonBone";

type InteractionBindingSummary = {
  fallbackOnlyNodes: string[];
  missingNodes: string[];
  resolutionSources: Partial<
    Record<AstronautInteractionBoneKey, InteractionBindingResolutionSource>
  >;
  resolvedNodes: string[];
};

type InteractionBoneBindings = Partial<
  Record<AstronautInteractionBoneKey, Object3D | null>
>;

type PreparedInteractionBindings = {
  bindings: InteractionBoneBindings;
  summary: InteractionBindingSummary;
};

type AstronautNodeLookups = {
  sceneByExactName: ReadonlyMap<string, Object3D>;
  sceneBySanitizedName: ReadonlyMap<string, Object3D>;
  skeletonByExactName: ReadonlyMap<string, Object3D>;
  skeletonBySanitizedName: ReadonlyMap<string, Object3D>;
};

type InteractionBindingAuditClassification =
  | "missing"
  | "sameNameDifferentInstance"
  | "unreferenced"
  | "visibleSkinnedBone";

type InteractionBindingAuditEntry = {
  classification: InteractionBindingAuditClassification;
  key: AstronautInteractionBoneKey;
  parentChain: string[];
  requestedName: string;
  resolutionSource: InteractionBindingResolutionSource;
  resolvedName: string | null;
  resolvedUuid: string | null;
  sameNameDifferentInstanceMeshNames: string[];
  visibleMeshNames: string[];
};

type InteractionBindingAuditSummary = {
  entries: InteractionBindingAuditEntry[];
  visibleSkinnedMeshCount: number;
};

type ResolvedPortraitFrame = {
  head: Vector3;
  hips: Vector3;
  leftShoulder: Vector3;
  rightShoulder: Vector3;
  shoulderMid: Vector3;
  waistAnchor: Vector3;
};

type LoadedAstronautGLTF = {
  animations: AnimationClip[];
  parser: {
    getDependencies(type: "material"): Promise<Material[]>;
  };
  scene: Group;
};

type MaterialLookdevTarget = {
  profile: AstronautShowcaseSceneConfig["model"]["materials"]["lookdevProfiles"][MaterialLookdevProfileName];
  profileName: MaterialLookdevProfileName;
};

export type PreparedAstronautAsset = {
  interactionBindingSummary: InteractionBindingSummary;
  interactionBindings: InteractionBoneBindings;
  portraitFrameBindings: PortraitFrameBindings;
  materialBindingSummary: MaterialBindingSummary;
  materialLookdevSummary: MaterialLookdevSummaryEntry[];
  materialSourceSummary: MaterialSourceSummaryEntry[];
  portraitBindingSummary: PortraitBindingSummary;
  portraitFocusBindings: readonly FocusNodeBinding[];
  portraitState: PreparedAstronautPortraitState;
  practicalLightBindings: readonly PracticalLightBinding[];
  preparedScene: Group;
  sanitizedAnimations: AnimationClip[];
};

useGLTF.preload(DEFAULT_ASTRONAUT_BINDING_URL);
useGLTF.preload(DEFAULT_ASTRONAUT_TEXTURED_URL);

export function usePreparedAstronautAsset(scene: AstronautShowcaseSceneConfig) {
  const bindingGltf = useGLTF(scene.model.bindingUrl) as LoadedAstronautGLTF;
  const texturedGltf = useGLTF(scene.model.texturedUrl) as LoadedAstronautGLTF;
  const texturedMaterialsPromise = useMemo(() => {
    return texturedGltf.parser.getDependencies("material");
  }, [texturedGltf.parser]);
  const texturedMaterials = use(texturedMaterialsPromise);

  return useMemo(() => {
    const cacheKey = createPreparedAstronautAssetCacheKey(scene);
    const cachedAsset = preparedAstronautAssetCache.get(cacheKey);
    if (cachedAsset) {
      return cachedAsset;
    }

    markScenePerformance("astronaut", "prepare-start");
    const preparedAsset = prepareAstronautAsset(
      bindingGltf.scene,
      texturedMaterials,
      bindingGltf.animations,
      scene,
    );
    preparedAstronautAssetCache.set(cacheKey, preparedAsset);
    markScenePerformance("astronaut", "prepare-ready");
    measureScenePerformance(
      "astronaut",
      "prepare-duration",
      "prepare-start",
      "prepare-ready",
    );
    return preparedAsset;
  }, [bindingGltf.animations, bindingGltf.scene, scene, texturedMaterials]);
}

export function AstronautShowcaseRig({
  motion,
  pointerController,
  portraitTargetRef,
  preparedAsset,
  progress,
  scene,
}: AstronautShowcaseRigProps) {
  const presentationRef = useRef<Group>(null);
  const animationRootRef = useRef<Group>(null);
  const practicalLightRefs = useRef<(PointLight | null)[]>([]);
  const interactionStateRef = useAstronautInteractionState();
  const mixerRef = useRef<AnimationMixer | null>(null);
  const baseActionRef = useRef<AnimationAction | null>(null);
  const resolvedClipRef = useRef<AnimationClip | null>(null);
  const boneOffsets = useMemo(() => createAstronautBoneOffsetMap(), []);
  const baseBoneQuaternionsRef = useRef(createAstronautQuaternionMap());
  const offsetEuler = useMemo(() => new Euler(), []);
  const offsetQuaternion = useMemo(() => new Quaternion(), []);
  const worldSample = useMemo(() => new Vector3(), []);
  const localLightPosition = useMemo(() => new Vector3(), []);
  const runtimePortraitFrame = useMemo(() => createResolvedPortraitFrame(), []);
  const runtimePortraitTarget = useMemo(() => new Vector3(), []);
  const runtimePortraitTargetDelta = useMemo(() => new Vector3(), []);
  const interactionBindingSummaryLoggedRef = useRef(false);
  const interactionBindingAuditLoggedRef = useRef(false);
  const mixerDiagnosticLoggedRef = useRef(false);
  const pointerEnterDiagnosticLoggedRef = useRef(false);
  const pointerTrackDiagnosticLoggedRef = useRef(false);
  const previousPointerInsideRef = useRef(false);
  const runtimeTargetSummaryLoggedRef = useRef(false);
  const runtimeBustLockWarnedRef = useRef(false);
  const portraitTargetBias = useMemo(() => {
    return new Vector3(...scene.stage.portraitTargetBias);
  }, [scene.stage.portraitTargetBias]);
  const resolvedBaseClip = useMemo(() => {
    const matchedClip = preparedAsset.sanitizedAnimations.find((clip) => {
      return clip.name === scene.model.animation.clipName;
    });
    const clip = matchedClip ?? preparedAsset.sanitizedAnimations[0] ?? null;

    return {
      clip,
      clipName: clip?.name ?? null,
    };
  }, [preparedAsset.sanitizedAnimations, scene.model.animation.clipName]);

  useEffect(() => {
    interactionBindingSummaryLoggedRef.current = false;
    interactionBindingAuditLoggedRef.current = false;
    mixerDiagnosticLoggedRef.current = false;
    pointerEnterDiagnosticLoggedRef.current = false;
    pointerTrackDiagnosticLoggedRef.current = false;
    previousPointerInsideRef.current = false;
    runtimeTargetSummaryLoggedRef.current = false;
    runtimeBustLockWarnedRef.current = false;
  }, [preparedAsset]);

  useEffect(() => {
    interactionStateRef.current = {
      ...interactionStateRef.current,
      headLook: interactionStateRef.current.headLook.set(0, 0),
      neckLook: interactionStateRef.current.neckLook.set(0, 0),
      spineLook: interactionStateRef.current.spineLook.set(0, 0),
      status: "idle",
      statusEnteredAt: 0,
      turnX: 0,
    };
  }, [interactionStateRef, preparedAsset]);

  useEffect(() => {
    const animationRoot = animationRootRef.current;
    const clip = resolvedBaseClip.clip;

    if (!animationRoot || !clip) {
      mixerRef.current = null;
      baseActionRef.current = null;
      resolvedClipRef.current = null;

      if (process.env.NODE_ENV !== "production" && !mixerDiagnosticLoggedRef.current) {
        mixerDiagnosticLoggedRef.current = true;
        logThreeDiagnostic("warn", "Astronaut explicit mixer missing base clip", {
          configuredClipName: scene.model.animation.clipName,
          availableClipNames: preparedAsset.sanitizedAnimations.map((candidate) => {
            return candidate.name;
          }),
        });
      }

      return;
    }

    const mixer = new AnimationMixer(animationRoot);
    const action = mixer.clipAction(clip, animationRoot);
    const duration = clip.duration || 0;

    action.reset();
    action.fadeIn(scene.model.animation.fadeInSeconds);
    action.setLoop(LoopRepeat, Infinity);
    action.clampWhenFinished = false;
    action.enabled = true;
    action.timeScale = scene.model.animation.timeScale;
    action.time = duration
      ? preparedAsset.portraitState.resolvedStartTime % duration
      : preparedAsset.portraitState.resolvedStartTime;
    action.play();

    mixerRef.current = mixer;
    baseActionRef.current = action;
    resolvedClipRef.current = clip;

    if (process.env.NODE_ENV !== "production" && !mixerDiagnosticLoggedRef.current) {
      mixerDiagnosticLoggedRef.current = true;
      logThreeDiagnostic("info", "Astronaut explicit mixer ready", {
        clipName: resolvedBaseClip.clipName,
        mixerReady: true,
        timeScale: scene.model.animation.timeScale,
      });
    }

    return () => {
      action.fadeOut(0.2);
      action.stop();
      mixer.stopAllAction();
      mixer.uncacheClip(clip);
      mixer.uncacheRoot(animationRoot);

      if (mixerRef.current === mixer) {
        mixerRef.current = null;
      }
      if (baseActionRef.current === action) {
        baseActionRef.current = null;
      }
      if (resolvedClipRef.current === clip) {
        resolvedClipRef.current = null;
      }
    };
  }, [
    preparedAsset.portraitState.resolvedStartTime,
    preparedAsset.sanitizedAnimations,
    resolvedBaseClip.clip,
    resolvedBaseClip.clipName,
    scene.model.animation.clipName,
    scene.model.animation.fadeInSeconds,
    scene.model.animation.timeScale,
  ]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" || interactionBindingSummaryLoggedRef.current) {
      return;
    }

    interactionBindingSummaryLoggedRef.current = true;

    logThreeDiagnostic("info", "Astronaut interaction binding summary", {
      fallbackOnlyNodes: preparedAsset.interactionBindingSummary.fallbackOnlyNodes,
      missingNodes: preparedAsset.interactionBindingSummary.missingNodes,
      resolutionSources: preparedAsset.interactionBindingSummary.resolutionSources,
      resolvedNodes: preparedAsset.interactionBindingSummary.resolvedNodes,
    });

    if (
      preparedAsset.interactionBindingSummary.missingNodes.length > 0 ||
      preparedAsset.interactionBindingSummary.fallbackOnlyNodes.length > 0
    ) {
      logThreeDiagnostic(
        "warn",
        "Astronaut interaction binding missing nodes",
        preparedAsset.interactionBindingSummary,
      );
    }
  }, [preparedAsset]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" || interactionBindingAuditLoggedRef.current) {
      return;
    }

    interactionBindingAuditLoggedRef.current = true;

    const bindingAudit = createInteractionBindingAudit(
      preparedAsset.preparedScene,
      preparedAsset.interactionBindings,
      preparedAsset.interactionBindingSummary,
      scene,
    );

    logThreeDiagnostic("info", "Astronaut interaction binding audit", bindingAudit);

    const degradedEntries = bindingAudit.entries.filter((entry) => {
      return entry.classification !== "visibleSkinnedBone";
    });

    if (degradedEntries.length > 0) {
      logThreeDiagnostic("warn", "Astronaut interaction binding degraded", degradedEntries);
    }
  }, [preparedAsset, scene]);

  // Keep this at the default/non-positive priority: a positive priority would
  // take over rendering in the current fiber version and disable auto-rendering.
  // This rig owns both mixer.update(...) and additive offsets in one pass.
  useFrame((state, delta) => {
    if (!presentationRef.current || !animationRootRef.current) {
      return;
    }

    const revealProgress = smoothstep(
      motion.revealRange[0],
      motion.revealRange[1],
      progress,
    );
    const exitProgress = smoothstep(
      motion.exitRange[0],
      motion.exitRange[1],
      progress,
    );
    const elapsed = state.clock.elapsedTime;
    const floatX =
      Math.sin(elapsed * motion.modelFloat.positionSpeed[0]) *
      motion.modelFloat.positionAmplitude[0];
    const floatY =
      Math.sin(elapsed * motion.modelFloat.positionSpeed[1] + 0.8) *
      motion.modelFloat.positionAmplitude[1];
    const floatZ =
      Math.cos(elapsed * motion.modelFloat.positionSpeed[2] + 0.4) *
      motion.modelFloat.positionAmplitude[2];
    const rotationX =
      Math.sin(elapsed * 0.72) * motion.modelFloat.rotationAmplitude[0];
    const rotationY =
      Math.cos(elapsed * 0.58 + 0.4) * motion.modelFloat.rotationAmplitude[1];
    const rotationZ =
      Math.sin(elapsed * 0.66 + 1.1) * motion.modelFloat.rotationAmplitude[2];

    const targetX = scene.stage.modelPosition[0] + floatX;
    const targetY = scene.stage.modelPosition[1] + floatY;
    const targetZ = scene.stage.modelPosition[2] + floatZ;
    const targetScale = MathUtils.lerp(
      scene.stage.revealScale,
      1,
      revealProgress,
    ) * MathUtils.lerp(1, 0.992, exitProgress);

    presentationRef.current.position.x = MathUtils.damp(
      presentationRef.current.position.x,
      targetX,
      4.6,
      delta,
    );
    presentationRef.current.position.y = MathUtils.damp(
      presentationRef.current.position.y,
      targetY,
      4.6,
      delta,
    );
    presentationRef.current.position.z = MathUtils.damp(
      presentationRef.current.position.z,
      targetZ,
      4.6,
      delta,
    );
    presentationRef.current.rotation.x = MathUtils.damp(
      presentationRef.current.rotation.x,
      scene.stage.modelRotation[0] + rotationX,
      4.2,
      delta,
    );
    presentationRef.current.rotation.y = MathUtils.damp(
      presentationRef.current.rotation.y,
      scene.stage.modelRotation[1] + rotationY,
      4.2,
      delta,
    );
    presentationRef.current.rotation.z = MathUtils.damp(
      presentationRef.current.rotation.z,
      scene.stage.modelRotation[2] + rotationZ,
      4.2,
      delta,
    );

    const currentScale = presentationRef.current.scale.x;
    const nextScale = MathUtils.damp(currentScale, targetScale, 4.8, delta);
    presentationRef.current.scale.setScalar(nextScale);
    presentationRef.current.updateMatrixWorld(true);
    mixerRef.current?.update(delta);
    animationRootRef.current.updateMatrixWorld(true);

    const timestamp = getAstronautInteractionTimestamp();
    const pointerSnapshot = stepAstronautPointerController(
      pointerController,
      motion.pointer,
      delta,
      timestamp,
    );

    if (
      process.env.NODE_ENV !== "production" &&
      pointerSnapshot.inside &&
      !previousPointerInsideRef.current &&
      !pointerEnterDiagnosticLoggedRef.current
    ) {
      pointerEnterDiagnosticLoggedRef.current = true;
      logThreeDiagnostic("info", "Astronaut pointer interaction entered", {
        raw: pointerSnapshot.raw.toArray(),
        smoothed: pointerSnapshot.smoothed.toArray(),
        stageUv: pointerSnapshot.stageUv.toArray(),
      });
    }
    if (
      process.env.NODE_ENV !== "production" &&
      pointerSnapshot.inside &&
      !pointerTrackDiagnosticLoggedRef.current
    ) {
      pointerTrackDiagnosticLoggedRef.current = true;
      logThreeDiagnostic("info", "Astronaut pointer track sample", {
        smoothed: pointerSnapshot.smoothed.toArray(),
      });
    }
    previousPointerInsideRef.current = pointerSnapshot.inside;

    stepAstronautInteractionState(
      interactionStateRef.current,
      pointerSnapshot,
      motion,
      delta,
      timestamp,
    );
    resetAstronautBoneOffsetMap(boneOffsets);
    applyAstronautLookAtOffsets(
      boneOffsets,
      interactionStateRef.current,
      motion,
      1,
    );
    applyAstronautUpperBodyTurn(
      boneOffsets,
      interactionStateRef.current,
      motion,
      1,
    );
    applyAstronautTrackArmOffsets(
      boneOffsets,
      pointerSnapshot,
      motion,
      1,
    );
    applyAstronautInteractionBoneOffsets(
      preparedAsset.interactionBindings,
      boneOffsets,
      baseBoneQuaternionsRef.current,
      offsetEuler,
      offsetQuaternion,
    );
    animationRootRef.current.updateMatrixWorld(true);

    const hasRuntimePortraitTarget = updatePortraitTarget(
      preparedAsset.portraitFrameBindings,
      preparedAsset.portraitState.portraitBaseTarget,
      portraitTargetBias,
      portraitTargetRef,
      runtimePortraitFrame,
      runtimePortraitTarget,
      runtimePortraitTargetDelta,
      delta,
    );
    if (process.env.NODE_ENV !== "production" && hasRuntimePortraitTarget) {
      const runtimeTargetDeltaY = runtimePortraitTargetDelta.y;

      if (!runtimeTargetSummaryLoggedRef.current) {
        runtimeTargetSummaryLoggedRef.current = true;
        logThreeDiagnostic("info", "Astronaut runtime portrait target", {
          portraitBaseTarget: preparedAsset.portraitState.portraitBaseTarget.toArray(),
          runtimePortraitTarget: runtimePortraitTarget.toArray(),
          runtimeTargetDelta: runtimePortraitTargetDelta.toArray(),
          runtimeTargetDeltaY,
        });
      }

      if (runtimeTargetDeltaY < -0.08 && !runtimeBustLockWarnedRef.current) {
        runtimeBustLockWarnedRef.current = true;
        logThreeDiagnostic("warn", "Astronaut runtime bust lock drifted below portrait solver", {
          portraitBaseTarget: preparedAsset.portraitState.portraitBaseTarget.toArray(),
          runtimePortraitTarget: runtimePortraitTarget.toArray(),
          runtimeTargetDeltaY,
        });
      }
    }
    updatePracticalLights(
      animationRootRef.current,
      preparedAsset.practicalLightBindings,
      practicalLightRefs.current,
      localLightPosition,
      worldSample,
    );
  });

  return (
    <group
      ref={presentationRef}
      position={scene.stage.modelPosition}
      rotation={scene.stage.modelRotation}
      scale={scene.stage.revealScale}
    >
      <group ref={animationRootRef}>
        <primitive object={preparedAsset.preparedScene} dispose={null} />

        {scene.lights.practical.map((light, index) => (
          <pointLight
            key={`${scene.sceneLabel}-practical-${index}`}
            ref={(node) => {
              practicalLightRefs.current[index] = node;
            }}
            color={light.color}
            decay={light.decay}
            distance={light.distance}
            intensity={light.intensity}
          />
        ))}
      </group>
    </group>
  );
}

function prepareAstronautAsset(
  sourceBindingScene: Group,
  sourceTexturedMaterials: readonly Material[],
  sourceAnimations: AnimationClip[],
  scene: AstronautShowcaseSceneConfig,
): PreparedAstronautAsset {
  const preparedScene = normalizeAstronautScene(sourceBindingScene, scene);
  const materialPreparation = mergeAstronautBindingAndTexturedMaterials(
    preparedScene,
    sourceTexturedMaterials,
    scene.model.materials,
  );
  const sanitizedAnimations = sanitizeAstronautAnimations(sourceAnimations, scene);
  const nodeLookups = buildAstronautNodeLookups(preparedScene);
  const portraitBindings = bindPortraitSkeleton(nodeLookups, scene);
  const interactionBindings = bindAstronautInteractionNodes(nodeLookups, scene);
  const portraitState = resolvePortraitState(
    preparedScene,
    sanitizedAnimations,
    portraitBindings,
    scene,
  );
  const hasPortraitBindingBlockers =
    portraitBindings.summary.missingFrameNodes.length > 0;

  preparedScene.updateMatrixWorld(true);

  return {
    interactionBindingSummary: interactionBindings.summary,
    interactionBindings: interactionBindings.bindings,
    portraitFrameBindings: portraitBindings.frameBindings,
    materialBindingSummary: materialPreparation.materialBindingSummary,
    materialLookdevSummary: materialPreparation.materialLookdevSummary,
    materialSourceSummary: materialPreparation.materialSourceSummary,
    portraitBindingSummary: portraitBindings.summary,
    portraitFocusBindings: hasPortraitBindingBlockers
      ? []
      : portraitBindings.focusBindings,
    portraitState,
    practicalLightBindings: bindPracticalLights(nodeLookups, scene),
    preparedScene,
    sanitizedAnimations,
  };
}

function sanitizeAstronautAnimations(
  sourceClips: AnimationClip[],
  scene: AstronautShowcaseSceneConfig,
) {
  const strippedNodes = new Set(
    scene.model.animation.stripTranslationNodes.flatMap((name) => {
      const lowerName = name.toLowerCase();
      const sanitizedLowerName = sanitizeAstronautRuntimeNodeName(name).toLowerCase();

      return lowerName === sanitizedLowerName
        ? [lowerName]
        : [lowerName, sanitizedLowerName];
    }),
  );

  return sourceClips.map((clip) => {
    const sanitizedClip = clip.clone();

    sanitizedClip.tracks = clip.tracks
      .filter((track) => {
        const trackName = track.name.toLowerCase();
        const [nodeName, propertyName] = trackName.split(".");

        return !(propertyName === "position" && strippedNodes.has(nodeName));
      })
      .map((track) => track.clone());

    sanitizedClip.resetDuration();
    return sanitizedClip;
  });
}

function normalizeAstronautScene(
  sourceScene: Group,
  scene: AstronautShowcaseSceneConfig,
) {
  const clonedScene = clone(sourceScene) as Group;
  const bounds = new Box3().setFromObject(clonedScene);
  const size = bounds.getSize(new Vector3());
  const focusPoint = new Vector3(
    bounds.min.x + size.x * scene.stage.focusAnchor[0],
    bounds.min.y + size.y * scene.stage.focusAnchor[1],
    bounds.min.z + size.z * scene.stage.focusAnchor[2],
  );
  const maxAxis = Math.max(size.x, size.y, size.z) || 1;
  const scaleReference = size.y || maxAxis;
  const scaleFactor = scene.stage.modelTargetSize / scaleReference;

  clonedScene.position.sub(focusPoint);
  clonedScene.scale.setScalar(scaleFactor);
  clonedScene.updateMatrixWorld(true);

  clonedScene.traverse((object) => {
    const mesh = object as Mesh;

    if (!mesh.isMesh) {
      return;
    }

    mesh.castShadow = scene.rendering.shadows.enabled;
    mesh.frustumCulled = false;
    mesh.receiveShadow = scene.rendering.shadows.enabled;
  });

  return clonedScene;
}

function mergeAstronautBindingAndTexturedMaterials(
  preparedScene: Group,
  texturedMaterials: readonly Material[],
  materialsConfig: AstronautShowcaseSceneConfig["model"]["materials"],
): {
  materialBindingSummary: MaterialBindingSummary;
  materialLookdevSummary: MaterialLookdevSummaryEntry[];
  materialSourceSummary: MaterialSourceSummaryEntry[];
} {
  const bindingDiagnostics: MaterialSlotBindingDiagnostic[] = [];
  const meshDiagnostics: MaterialMeshDiagnostic[] = [];
  const missingMeshes: string[] = [];
  const lookdevSummaryMap = createMaterialLookdevSummaryMap(
    materialsConfig.lookdevProfiles,
  );
  const sourceSummaryMap = new Map<string, MaterialSourceSummaryEntry>();
  const texturedMaterialMap = new Map<string, Material>();
  const lookdevProfileMap = buildMaterialLookdevProfileMap(
    materialsConfig.lookdevProfiles,
  );
  let totalMeshes = 0;
  let readyMeshes = 0;

  texturedMaterials.forEach((material) => {
    if (!material.name) {
      return;
    }

    texturedMaterialMap.set(material.name, material);
  });

  preparedScene.traverse((object) => {
    const mesh = object as Mesh;

    if (!mesh.isMesh) {
      return;
    }

    totalMeshes += 1;

    if (!mesh.material) {
      missingMeshes.push(`${mesh.name} -> (missing material)`);
      mesh.visible = false;
      return;
    }

    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

    if (materials.length === 0) {
      missingMeshes.push(`${mesh.name} -> (empty material array)`);
      mesh.visible = false;
      return;
    }

    let meshHasMissingTexturedMaterial = false;
    const resolvedMaterials = materials.map((bindingMaterial, slotIndex) => {
      const bindingMaterialName =
        bindingMaterial.name || `(unnamed binding material ${slotIndex})`;
      const texturedMaterial = bindingMaterial.name
        ? texturedMaterialMap.get(bindingMaterial.name)
        : undefined;
      const resolvedMaterial = prepareResolvedMaterial(
        (texturedMaterial ?? bindingMaterial).clone(),
        materialsConfig.textureAnisotropy,
        lookdevProfileMap,
        materialsConfig.sourceReference,
        lookdevSummaryMap,
        sourceSummaryMap,
      );

      if (!texturedMaterial) {
        meshHasMissingTexturedMaterial = true;
        missingMeshes.push(
          `${mesh.name} -> ${bindingMaterialName} (missing textured material match)`,
        );
      }

      bindingDiagnostics.push({
        bindingMaterialName,
        hasBaseColorMap: Boolean((resolvedMaterial as TextureBearingMaterial).map),
        hasNormalMap: Boolean((resolvedMaterial as TextureBearingMaterial).normalMap),
        meshName: mesh.name,
        slotIndex,
        texturedMaterialName: texturedMaterial?.name ?? null,
      });

      return resolvedMaterial;
    });

    mesh.material = Array.isArray(mesh.material)
      ? resolvedMaterials
      : resolvedMaterials[0];

    meshDiagnostics.push({
      hasBaseColorMap: resolvedMaterials.some((material) => {
        return Boolean((material as TextureBearingMaterial).map);
      }),
      hasNormalMap: resolvedMaterials.some((material) => {
        return Boolean((material as TextureBearingMaterial).normalMap);
      }),
      materialNames: resolvedMaterials.map((material) => material.name || "(unnamed)"),
      meshName: mesh.name,
    });
    mesh.visible = true;
    readyMeshes += meshHasMissingTexturedMaterial ? 0 : 1;
  });

  return {
    materialBindingSummary: {
      bindingDiagnostics,
      meshDiagnostics,
      missingMeshes,
      readyMeshes,
      totalMeshes,
    },
    materialLookdevSummary: Array.from(lookdevSummaryMap.values()),
    materialSourceSummary: Array.from(sourceSummaryMap.values()).sort((left, right) =>
      left.materialName.localeCompare(right.materialName),
    ),
  };
}

function createMaterialLookdevSummaryMap(
  lookdevProfiles: AstronautShowcaseSceneConfig["model"]["materials"]["lookdevProfiles"],
) {
  const profileNames = Object.keys(lookdevProfiles) as MaterialLookdevProfileName[];

  return new Map<MaterialLookdevProfileName, MaterialLookdevSummaryEntry>(
    profileNames.map((profileName) => {
      const profile = lookdevProfiles[profileName];

      return [
        profileName,
        {
          appliedMaterialNames: [],
          clearcoat: profile.clearcoat,
          clearcoatRoughness: profile.clearcoatRoughness,
          colorMultiply: profile.colorMultiply,
          convertToPhysical: profile.convertToPhysical,
          emissiveGain: profile.emissiveGain,
          envMapIntensity: profile.envMapIntensity,
          normalScale: profile.normalScale,
          profileName,
        },
      ];
    }),
  );
}

function buildMaterialLookdevProfileMap(
  lookdevProfiles: AstronautShowcaseSceneConfig["model"]["materials"]["lookdevProfiles"],
) {
  const profileMap = new Map<string, MaterialLookdevTarget>();
  const profileNames = Object.keys(lookdevProfiles) as MaterialLookdevProfileName[];

  profileNames.forEach((profileName) => {
    const profile = lookdevProfiles[profileName];

    profile.materialNames.forEach((materialName) => {
      profileMap.set(materialName, {
        profile,
        profileName,
      });
    });
  });

  return profileMap;
}

function prepareResolvedMaterial(
  material: Material,
  anisotropy: number,
  lookdevProfileMap: ReadonlyMap<string, MaterialLookdevTarget>,
  sourceReference: AstronautShowcaseSceneConfig["model"]["materials"]["sourceReference"],
  lookdevSummaryMap: Map<MaterialLookdevProfileName, MaterialLookdevSummaryEntry>,
  sourceSummaryMap: Map<string, MaterialSourceSummaryEntry>,
) {
  const lookdevTarget = material.name
    ? lookdevProfileMap.get(material.name)
    : undefined;
  const sourceReferenceEntry = resolveMaterialSourceReference(
    sourceReference,
    material.name,
  );
  const sourcePreparedMaterial = applyMaterialSourceReference(
    material,
    sourceReferenceEntry,
  );
  const preparedMaterial = applyMaterialLookdevProfile(
    sourcePreparedMaterial,
    lookdevTarget,
    lookdevSummaryMap,
  ) as TextureBearingMaterial;

  registerMaterialSourceSummary(
    sourceSummaryMap,
    preparedMaterial,
    sourceReferenceEntry,
    lookdevTarget,
  );

  preparedMaterial.needsUpdate = true;
  applyTextureColorSpace(preparedMaterial, anisotropy);
  return preparedMaterial;
}

function resolveMaterialSourceReference(
  sourceReference: AstronautShowcaseSceneConfig["model"]["materials"]["sourceReference"],
  materialName?: string,
) {
  if (!materialName) {
    return null;
  }

  const exactMatch = sourceReference[materialName];

  if (exactMatch) {
    return exactMatch;
  }

  const shortName = materialName.split(":").pop();

  if (!shortName) {
    return null;
  }

  return sourceReference[shortName] ?? null;
}

function applyMaterialSourceReference(
  material: Material,
  sourceReference: MaterialSourceReferenceEntry | null,
) {
  if (!sourceReference) {
    return material;
  }

  const capableMaterial = material as LookdevCapableMaterial;

  if (
    capableMaterial.isMeshStandardMaterial ||
    capableMaterial.isMeshPhysicalMaterial
  ) {
    capableMaterial.roughness = sourceReference.roughness;
    capableMaterial.metalness = sourceReference.metalness;
    capableMaterial.needsUpdate = true;
  }

  return material;
}

function registerMaterialSourceSummary(
  sourceSummaryMap: Map<string, MaterialSourceSummaryEntry>,
  material: Material,
  sourceReference: MaterialSourceReferenceEntry | null,
  lookdevTarget: MaterialLookdevTarget | undefined,
) {
  const materialName = material.name;

  if (!materialName || sourceSummaryMap.has(materialName)) {
    return;
  }

  const capableMaterial = material as LookdevCapableMaterial;
  const finalEnvMapIntensity =
    capableMaterial.isMeshStandardMaterial || capableMaterial.isMeshPhysicalMaterial
      ? capableMaterial.envMapIntensity ?? null
      : null;
  const finalEmissiveIntensity =
    typeof capableMaterial.emissiveIntensity === "number"
      ? capableMaterial.emissiveIntensity
      : null;

  sourceSummaryMap.set(materialName, {
    convertToPhysical: Boolean(capableMaterial.isMeshPhysicalMaterial),
    emissiveEnabled: sourceReference?.emissiveEnabled ?? null,
    finalEmissiveIntensity,
    finalEnvMapIntensity,
    materialName,
    profileName: lookdevTarget?.profileName ?? null,
    sourceMetalness: sourceReference?.metalness ?? null,
    sourceRoughness: sourceReference?.roughness ?? null,
  });
}

function applyMaterialLookdevProfile(
  material: Material,
  lookdevTarget: MaterialLookdevTarget | undefined,
  lookdevSummaryMap: Map<MaterialLookdevProfileName, MaterialLookdevSummaryEntry>,
) {
  if (!lookdevTarget) {
    return material;
  }

  const lookdevSummary = lookdevSummaryMap.get(lookdevTarget.profileName);

  if (lookdevSummary && !lookdevSummary.appliedMaterialNames.includes(material.name)) {
    lookdevSummary.appliedMaterialNames.push(material.name);
  }

  const lookdevMaterial = ensureLookdevMaterialClass(
    material,
    lookdevTarget.profile.convertToPhysical,
  );
  const capableMaterial = lookdevMaterial as LookdevCapableMaterial;
  const colorMultiply = new Color(lookdevTarget.profile.colorMultiply);

  if (capableMaterial.color) {
    capableMaterial.color.multiply(colorMultiply);
  }

  if (
    capableMaterial.isMeshStandardMaterial ||
    capableMaterial.isMeshPhysicalMaterial
  ) {
    capableMaterial.envMapIntensity = lookdevTarget.profile.envMapIntensity;
  }

  if (capableMaterial.normalMap) {
    const normalScale = capableMaterial.normalScale ?? new Vector2(1, 1);

    normalScale.set(
      lookdevTarget.profile.normalScale,
      lookdevTarget.profile.normalScale,
    );
    capableMaterial.normalScale = normalScale;
  }

  if (typeof capableMaterial.emissiveIntensity === "number") {
    if (materialHasMeaningfulEmissive(capableMaterial)) {
      capableMaterial.emissiveIntensity = lookdevTarget.profile.emissiveGain;
    } else {
      capableMaterial.emissiveIntensity = 0;
      if (capableMaterial.emissive) {
        capableMaterial.emissive.setRGB(0, 0, 0);
      }
    }
  }

  if (capableMaterial.isMeshPhysicalMaterial) {
    capableMaterial.clearcoat = lookdevTarget.profile.clearcoat;
    capableMaterial.clearcoatRoughness = lookdevTarget.profile.clearcoatRoughness;
  }

  applyMaterialResponseTuning(capableMaterial, lookdevTarget);
  capableMaterial.needsUpdate = true;
  return lookdevMaterial;
}

function applyMaterialResponseTuning(
  material: LookdevCapableMaterial,
  lookdevTarget: MaterialLookdevTarget,
) {
  if (
    material.isMeshStandardMaterial ||
    material.isMeshPhysicalMaterial
  ) {
    material.envMapIntensity = lookdevTarget.profile.envMapIntensity;
  }

  if (material.isMeshPhysicalMaterial) {
    material.clearcoat = lookdevTarget.profile.clearcoat;
    material.clearcoatRoughness = lookdevTarget.profile.clearcoatRoughness;
  }

  switch (lookdevTarget.profileName) {
    case "visor":
      if (typeof material.roughness === "number") {
        material.roughness = Math.max(material.roughness, 0.08);
      }
      break;
    case "whiteShellMetallic":
      if (typeof material.roughness === "number") {
        material.roughness = Math.min(1, material.roughness + 0.04);
      }
      if (typeof material.metalness === "number") {
        material.metalness *= 0.85;
      }
      break;
    case "darkHard":
      if (typeof material.roughness === "number") {
        material.roughness = Math.min(1, material.roughness + 0.03);
      }
      break;
    default:
      break;
  }
}

function ensureLookdevMaterialClass(material: Material, convertToPhysical: boolean) {
  const capableMaterial = material as LookdevCapableMaterial;

  if (
    !convertToPhysical ||
    capableMaterial.isMeshPhysicalMaterial ||
    !capableMaterial.isMeshStandardMaterial
  ) {
    return material;
  }

  const physicalMaterial = new MeshPhysicalMaterial();
  const standardMaterial = material as MeshStandardMaterial;

  MeshStandardMaterial.prototype.copy.call(physicalMaterial, standardMaterial);
  physicalMaterial.name = material.name;
  return physicalMaterial;
}

function materialHasMeaningfulEmissive(material: LookdevCapableMaterial) {
  return Boolean(
    material.emissiveMap ||
      (material.emissive &&
        (material.emissive.r > 0 || material.emissive.g > 0 || material.emissive.b > 0)),
  );
}

function bindPortraitSkeleton(
  nodeLookups: AstronautNodeLookups,
  scene: AstronautShowcaseSceneConfig,
): PreparedPortraitBindings {
  const missingFocusNodes: string[] = [];
  const resolvedFocusNodes: string[] = [];
  const focusBindings = scene.stage.focusNodes
    .map((nodeName, index) => {
      const weight = scene.stage.focusWeights[index] ?? 0;
      const node = resolvePortraitNode(nodeLookups, nodeName);

      if (!node) {
        missingFocusNodes.push(nodeName);
        return null;
      }

      if (weight <= 0) {
        return null;
      }

      resolvedFocusNodes.push(nodeName);
      return {
        name: nodeName,
        node,
        weight,
      } satisfies FocusNodeBinding;
    })
    .filter((binding): binding is FocusNodeBinding => binding !== null);

  const frameBindings: PortraitFrameBindings = {
    head: resolvePortraitNode(nodeLookups, PORTRAIT_FRAME_NODE_NAMES.head),
    hips: resolvePortraitNode(nodeLookups, PORTRAIT_FRAME_NODE_NAMES.hips),
    leftShoulder: resolvePortraitNode(
      nodeLookups,
      PORTRAIT_FRAME_NODE_NAMES.leftShoulder,
    ),
    rightShoulder: resolvePortraitNode(
      nodeLookups,
      PORTRAIT_FRAME_NODE_NAMES.rightShoulder,
    ),
  };
  const missingFrameNodes = Object.entries(frameBindings)
    .filter(([, node]) => !node)
    .map(([key]) => PORTRAIT_FRAME_NODE_NAMES[key as keyof PortraitFrameBindings]);
  const resolvedFrameNodes = Object.entries(frameBindings)
    .filter(([, node]) => Boolean(node))
    .map(([key]) => PORTRAIT_FRAME_NODE_NAMES[key as keyof PortraitFrameBindings]);

  return {
    focusBindings,
    frameBindings,
    summary: {
      missingFocusNodes,
      missingFrameNodes,
      resolvedFocusNodes,
      resolvedFrameNodes,
      skeletonBoneCount: nodeLookups.skeletonByExactName.size,
    },
  };
}

function bindAstronautInteractionNodes(
  nodeLookups: AstronautNodeLookups,
  scene: AstronautShowcaseSceneConfig,
): PreparedInteractionBindings {
  const bindings = {} as InteractionBoneBindings;
  const fallbackOnlyNodes: string[] = [];
  const missingNodes: string[] = [];
  const resolutionSources = {} as Partial<
    Record<AstronautInteractionBoneKey, InteractionBindingResolutionSource>
  >;
  const resolvedNodes: string[] = [];

  ASTRONAUT_INTERACTION_BONE_KEYS.forEach((key) => {
    const nodeName = scene.model.interactionNodes[key];
    const skeletonNode = resolveAstronautSkeletonNode(nodeLookups, nodeName);
    const fallbackNode = resolveAstronautSceneNode(nodeLookups, nodeName);
    const resolutionSource: InteractionBindingResolutionSource = skeletonNode
      ? "skeletonBone"
      : fallbackNode
        ? "sceneFallback"
        : "missing";

    bindings[key] = skeletonNode;
    resolutionSources[key] = resolutionSource;

    if (!skeletonNode) {
      missingNodes.push(nodeName);

      if (fallbackNode) {
        fallbackOnlyNodes.push(nodeName);
      }

      return;
    }

    resolvedNodes.push(nodeName);
  }, 1);

  return {
    bindings,
    summary: {
      fallbackOnlyNodes,
      missingNodes,
      resolutionSources,
      resolvedNodes,
    },
  };
}

function buildAstronautNodeLookups(preparedScene: Group): AstronautNodeLookups {
  const skeletonByExactName = new Map<string, Object3D>();
  const skeletonBySanitizedName = new Map<string, Object3D>();
  const sceneByExactName = new Map<string, Object3D>();
  const sceneBySanitizedName = new Map<string, Object3D>();

  preparedScene.traverse((object) => {
    rememberAstronautNamedNode(sceneByExactName, sceneBySanitizedName, object);

    const skinnedMesh = object as SkinnedMesh;

    if (!skinnedMesh.isSkinnedMesh) {
      return;
    }

    skinnedMesh.skeleton.bones.forEach((bone) => {
      rememberAstronautNamedNode(skeletonByExactName, skeletonBySanitizedName, bone);
    });
  });

  return {
    sceneByExactName,
    sceneBySanitizedName,
    skeletonByExactName,
    skeletonBySanitizedName,
  };
}

function resolvePortraitNode(
  nodeLookups: AstronautNodeLookups,
  nodeName: string,
) {
  return (
    resolveAstronautSkeletonNode(nodeLookups, nodeName) ??
    resolveAstronautSceneNode(nodeLookups, nodeName)
  );
}

function resolvePortraitState(
  preparedScene: Group,
  sanitizedAnimations: readonly AnimationClip[],
  portraitBindings: PreparedPortraitBindings,
  scene: AstronautShowcaseSceneConfig,
): PreparedAstronautPortraitState {
  const portraitTargetBias = createPortraitTargetBias(scene);
  const fallbackTarget = new Vector3(
    scene.stage.modelPosition[0] + scene.stage.compositionOffset[0],
    scene.stage.modelPosition[1] + scene.stage.compositionOffset[1],
    scene.stage.modelPosition[2] + scene.stage.compositionOffset[2],
  ).add(portraitTargetBias);
  const fallbackHeight = scene.stage.modelTargetSize * 0.56;
  const fallbackWidth = fallbackHeight * 0.72;
  const fallbackShoulderMid = fallbackTarget.clone();
  const fallbackWaistAnchor = fallbackTarget.clone().add(
    new Vector3(0, -(fallbackHeight * 0.5), 0),
  );
  const clip =
    sanitizedAnimations.find(
      (candidate) => candidate.name === scene.model.animation.clipName,
    ) ?? sanitizedAnimations[0];
  const hasBindingBlockers =
    portraitBindings.summary.missingFrameNodes.length > 0;
  const fallbackDistance = computeAutoFitDistance(
    fallbackHeight,
    fallbackWidth,
    scene.camera.fov,
    scene.stage.portraitFillRatio,
    DEFAULT_VIEWPORT_ASPECT,
    scene.camera.distanceBias,
  );

  if (
    !clip ||
    hasBindingBlockers ||
    !portraitBindings.frameBindings.head ||
    !portraitBindings.frameBindings.hips
  ) {
    return {
      autoFitDistance: fallbackDistance,
      portraitBaseTarget: fallbackTarget,
      portraitHeight: fallbackHeight,
      resolvedCameraDistance: fallbackDistance,
      portraitWidth: fallbackWidth,
      resolvedStartTime: scene.model.animation.startTime,
      shoulderMid: fallbackShoulderMid,
      waistAnchor: fallbackWaistAnchor,
    };
  }

  const presentationBasis = createPresentationBasis(scene);
  const mixer = new AnimationMixer(preparedScene);
  const action = mixer.clipAction(clip);
  const duration = clip.duration || 0;
  const preferredTime = duration
    ? scene.model.animation.startTime % duration
    : scene.model.animation.startTime;
  let resolvedStartTime = preferredTime;
  let bestScore = Number.NEGATIVE_INFINITY;

  action.play();

  if (duration > 0) {
    for (let index = 0; index < PORTRAIT_SAMPLE_COUNT; index += 1) {
      const sampleTime = (duration * index) / PORTRAIT_SAMPLE_COUNT;

      mixer.setTime(sampleTime);
      preparedScene.updateMatrixWorld(true);

      const score = scorePortraitPose(
        sampleTime,
        preferredTime,
        portraitBindings,
        presentationBasis,
        scene,
      );

      if (score > bestScore) {
        bestScore = score;
        resolvedStartTime = sampleTime;
      }
    }
  }

  mixer.setTime(resolvedStartTime);
  preparedScene.updateMatrixWorld(true);

  return {
    autoFitDistance: fallbackDistance,
    portraitBaseTarget: fallbackTarget,
    portraitHeight: fallbackHeight,
    resolvedCameraDistance: fallbackDistance,
    portraitWidth: fallbackWidth,
    resolvedStartTime,
    shoulderMid: fallbackShoulderMid,
    waistAnchor: fallbackWaistAnchor,
  };
}

function createPresentationBasis(scene: AstronautShowcaseSceneConfig) {
  const presentationBasis = new Group();

  presentationBasis.position.set(...scene.stage.modelPosition);
  presentationBasis.rotation.set(...scene.stage.modelRotation);
  presentationBasis.scale.setScalar(scene.stage.revealScale);
  presentationBasis.updateMatrixWorld(true);

  return presentationBasis;
}

function scorePortraitPose(
  sampleTime: number,
  preferredTime: number,
  portraitBindings: PreparedPortraitBindings,
  presentationBasis: Group,
  scene: AstronautShowcaseSceneConfig,
) {
  const resolvedFrame = resolvePortraitFrameWorld(
    portraitBindings.frameBindings,
    presentationBasis,
  );

  if (!resolvedFrame) {
    return Number.NEGATIVE_INFINITY;
  }

  const portraitHeight = Math.max(
    resolvedFrame.head.y - resolvedFrame.waistAnchor.y,
    0.0001,
  );
  const shoulderDirection = resolvedFrame.rightShoulder
    .clone()
    .sub(resolvedFrame.leftShoulder)
    .normalize();
  const torsoUp = resolvedFrame.head
    .clone()
    .sub(resolvedFrame.waistAnchor)
    .normalize();
  const cameraDirection = new Vector3(
    scene.camera.lateralOffset,
    scene.camera.verticalOffset,
    1,
  ).normalize();
  const torsoNormal = shoulderDirection.clone().cross(torsoUp).normalize();
  const shoulderSpread = 1 - Math.abs(shoulderDirection.dot(cameraDirection));
  const shoulderLevel =
    1 -
    Math.min(
      1,
      Math.abs(
        resolvedFrame.leftShoulder.y - resolvedFrame.rightShoulder.y,
      ) / portraitHeight,
    );
  const torsoFacing = Math.abs(torsoNormal.dot(cameraDirection));
  const headLift = Math.min(
    1,
    Math.max(
      0,
      (resolvedFrame.head.y - resolvedFrame.shoulderMid.y) /
        (portraitHeight * 0.22),
    ),
  );
  const timeDistance = Math.abs(sampleTime - preferredTime);
  const timeProximity =
    portraitHeight > 0 && scene.model.animation.timeScale >= 0
      ? 1 - Math.min(1, timeDistance / Math.max(0.1, 0.5))
      : 1;
  const shoulderSpreadScore = scorePortraitPoseCloseness(
    shoulderSpread,
    0.86,
    0.22,
  );
  const torsoFacingScore = scorePortraitPoseCloseness(
    torsoFacing,
    0.82,
    0.24,
  );

  return (
    shoulderSpreadScore * 0.34 +
    shoulderLevel * 0.14 +
    torsoFacingScore * 0.3 +
    headLift * 0.18 +
    timeProximity * 0.04
  );
}

function scorePortraitPoseCloseness(
  value: number,
  target: number,
  tolerance: number,
) {
  return 1 - Math.min(1, Math.abs(value - target) / Math.max(tolerance, 0.0001));
}

function bindPracticalLights(
  nodeLookups: AstronautNodeLookups,
  scene: AstronautShowcaseSceneConfig,
) {
  return scene.lights.practical.map((light) => ({
    node:
      resolveAstronautSkeletonNode(nodeLookups, light.nodeName) ??
      resolveAstronautSceneNode(nodeLookups, light.nodeName),
    offset: new Vector3(...light.offset),
  })) satisfies PracticalLightBinding[];
}

function writePortraitTargetWorld(
  target: Vector3,
  frame: ResolvedPortraitFrame,
  portraitTargetBias: Vector3,
) {
  return target
    .copy(frame.waistAnchor)
    .lerp(frame.head, PORTRAIT_TARGET_HEAD_LERP)
    .add(portraitTargetBias);
}

function computeAutoFitDistance(
  portraitHeight: number,
  portraitWidth: number,
  fov: number,
  portraitFillRatio: number,
  aspect: number,
  distanceBias: number,
) {
  const safeFillRatio = Math.max(0.2, portraitFillRatio);
  const safeAspect = Math.max(aspect, 0.1);
  const halfVerticalFov = MathUtils.degToRad(fov) * 0.5;
  const halfHorizontalFov = Math.atan(Math.tan(halfVerticalFov) * safeAspect);
  const verticalDistance =
    portraitHeight / (2 * Math.tan(halfVerticalFov) * safeFillRatio);
  const horizontalDistance =
    portraitWidth / (2 * Math.tan(halfHorizontalFov) * safeFillRatio);

  return Math.max(verticalDistance, horizontalDistance) + distanceBias;
}

export function resolveAstronautPortraitCameraDistance(
  portraitState: PreparedAstronautPortraitState,
  scene: AstronautShowcaseSceneConfig,
  aspect: number,
) {
  return computeAutoFitDistance(
    portraitState.portraitHeight,
    portraitState.portraitWidth,
    scene.camera.fov,
    scene.stage.portraitFillRatio,
    aspect,
    scene.camera.distanceBias,
  );
}

function createPortraitTargetBias(scene: AstronautShowcaseSceneConfig) {
  return new Vector3(...scene.stage.portraitTargetBias);
}

function createResolvedPortraitFrame(): ResolvedPortraitFrame {
  return {
    head: new Vector3(),
    hips: new Vector3(),
    leftShoulder: new Vector3(),
    rightShoulder: new Vector3(),
    shoulderMid: new Vector3(),
    waistAnchor: new Vector3(),
  };
}

function resolvePortraitFrameWorld(
  frameBindings: PortraitFrameBindings,
  presentationBasis: Group,
) {
  if (
    !frameBindings.head ||
    !frameBindings.hips ||
    !frameBindings.leftShoulder ||
    !frameBindings.rightShoulder
  ) {
    return null;
  }

  const resolvedFrame = createResolvedPortraitFrame();
  getPresentationWorldPosition(frameBindings.head, presentationBasis, resolvedFrame.head);
  getPresentationWorldPosition(frameBindings.hips, presentationBasis, resolvedFrame.hips);
  getPresentationWorldPosition(
    frameBindings.leftShoulder,
    presentationBasis,
    resolvedFrame.leftShoulder,
  );
  getPresentationWorldPosition(
    frameBindings.rightShoulder,
    presentationBasis,
    resolvedFrame.rightShoulder,
  );
  resolvedFrame.shoulderMid
    .copy(resolvedFrame.leftShoulder)
    .lerp(resolvedFrame.rightShoulder, 0.5);
  resolvedFrame.waistAnchor
    .copy(resolvedFrame.shoulderMid)
    .lerp(resolvedFrame.hips, PORTRAIT_WAIST_LERP);

  return resolvedFrame;
}

function getPresentationWorldPosition(
  node: Object3D,
  presentationBasis: Group,
  target: Vector3,
) {
  return node.getWorldPosition(target).applyMatrix4(presentationBasis.matrixWorld);
}

function resolvePortraitFrameRuntimeWorld(
  frameBindings: PortraitFrameBindings,
  resolvedFrame: ResolvedPortraitFrame,
) {
  if (
    !frameBindings.head ||
    !frameBindings.hips ||
    !frameBindings.leftShoulder ||
    !frameBindings.rightShoulder
  ) {
    return null;
  }

  frameBindings.head.getWorldPosition(resolvedFrame.head);
  frameBindings.hips.getWorldPosition(resolvedFrame.hips);
  frameBindings.leftShoulder.getWorldPosition(resolvedFrame.leftShoulder);
  frameBindings.rightShoulder.getWorldPosition(resolvedFrame.rightShoulder);
  resolvedFrame.shoulderMid
    .copy(resolvedFrame.leftShoulder)
    .lerp(resolvedFrame.rightShoulder, 0.5);
  resolvedFrame.waistAnchor
    .copy(resolvedFrame.shoulderMid)
    .lerp(resolvedFrame.hips, PORTRAIT_WAIST_LERP);

  return resolvedFrame;
}

function updatePortraitTarget(
  portraitFrameBindings: PortraitFrameBindings,
  fallbackTarget: Vector3,
  portraitTargetBias: Vector3,
  portraitTargetRef: MutableRefObject<Vector3>,
  runtimePortraitFrame: ResolvedPortraitFrame,
  runtimePortraitTarget: Vector3,
  runtimePortraitTargetDelta: Vector3,
  delta: number,
) {
  const resolvedRuntimeFrame = resolvePortraitFrameRuntimeWorld(
    portraitFrameBindings,
    runtimePortraitFrame,
  );

  if (!resolvedRuntimeFrame) {
    portraitTargetRef.current.lerp(fallbackTarget, 1 - Math.exp(-delta * 8));
    return false;
  }

  writePortraitTargetWorld(
    runtimePortraitTarget,
    resolvedRuntimeFrame,
    portraitTargetBias,
  );
  runtimePortraitTargetDelta
    .copy(runtimePortraitTarget)
    .sub(fallbackTarget);
  runtimePortraitTargetDelta.x = MathUtils.clamp(
    runtimePortraitTargetDelta.x,
    -PORTRAIT_RUNTIME_TARGET_CLAMP.x,
    PORTRAIT_RUNTIME_TARGET_CLAMP.x,
  );
  runtimePortraitTargetDelta.y = MathUtils.clamp(
    runtimePortraitTargetDelta.y,
    -PORTRAIT_RUNTIME_TARGET_CLAMP.y,
    PORTRAIT_RUNTIME_TARGET_CLAMP.y,
  );
  runtimePortraitTargetDelta.z = MathUtils.clamp(
    runtimePortraitTargetDelta.z,
    -PORTRAIT_RUNTIME_TARGET_CLAMP.z,
    PORTRAIT_RUNTIME_TARGET_CLAMP.z,
  );
  runtimePortraitTarget.copy(fallbackTarget).add(runtimePortraitTargetDelta);
  portraitTargetRef.current.lerp(
    runtimePortraitTarget,
    1 - Math.exp(-delta * 10),
  );
  return true;
}

function updatePracticalLights(
  animationRoot: Group,
  bindings: readonly PracticalLightBinding[],
  lightRefs: readonly (PointLight | null)[],
  localLightPosition: Vector3,
  worldSample: Vector3,
) {
  bindings.forEach(({ node, offset }, index) => {
    const light = lightRefs[index];

    if (!light) {
      return;
    }

    if (!node) {
      light.visible = false;
      return;
    }

    node.getWorldPosition(worldSample);
    localLightPosition.copy(worldSample);
    animationRoot.worldToLocal(localLightPosition);
    localLightPosition.add(offset);

    light.visible = true;
    light.position.copy(localLightPosition);
  });
}

function createAstronautQuaternionMap() {
  return ASTRONAUT_INTERACTION_BONE_KEYS.reduce(
    (accumulator, key) => {
      accumulator[key] = new Quaternion();
      return accumulator;
    },
    {} as Record<AstronautInteractionBoneKey, Quaternion>,
    );
}

function createInteractionBindingAudit(
  preparedScene: Group,
  bindings: InteractionBoneBindings,
  summary: InteractionBindingSummary,
  scene: AstronautShowcaseSceneConfig,
): InteractionBindingAuditSummary {
  const skinnedMeshes = collectVisibleSkinnedMeshBoneUsage(preparedScene);
  const entries = DIAGNOSTIC_INTERACTION_KEYS.map((key) => {
    const requestedName = scene.model.interactionNodes[key];
    const sanitizedRequestedName = sanitizeAstronautRuntimeNodeName(requestedName);
    const node = bindings[key] ?? null;
    const visibleMeshNames: string[] = [];
    const sameNameDifferentInstanceMeshNames: string[] = [];

    skinnedMeshes.forEach((meshUsage) => {
      if (node && meshUsage.boneUuids.has(node.uuid)) {
        visibleMeshNames.push(meshUsage.meshName);
        return;
      }

      if (
        meshUsage.boneNames.has(requestedName) ||
        meshUsage.boneNames.has(sanitizedRequestedName)
      ) {
        sameNameDifferentInstanceMeshNames.push(meshUsage.meshName);
      }
    });

    const classification: InteractionBindingAuditClassification = !node
      ? "missing"
      : visibleMeshNames.length > 0
        ? "visibleSkinnedBone"
        : sameNameDifferentInstanceMeshNames.length > 0
          ? "sameNameDifferentInstance"
          : "unreferenced";

    return {
      classification,
      key,
      parentChain: node ? createObjectParentChain(node) : [],
      requestedName,
      resolutionSource: summary.resolutionSources[key] ?? "missing",
      resolvedName: node?.name ?? null,
      resolvedUuid: node?.uuid ?? null,
      sameNameDifferentInstanceMeshNames,
      visibleMeshNames,
    } satisfies InteractionBindingAuditEntry;
  });

  return {
    entries,
    visibleSkinnedMeshCount: skinnedMeshes.length,
  };
}

function collectVisibleSkinnedMeshBoneUsage(preparedScene: Group) {
  const usage: Array<{
    boneNames: Set<string>;
    boneUuids: Set<string>;
    meshName: string;
  }> = [];

  preparedScene.traverse((object) => {
    const skinnedMesh = object as SkinnedMesh;

    if (!skinnedMesh.isSkinnedMesh || !skinnedMesh.visible) {
      return;
    }

    usage.push({
      boneNames: new Set(
        skinnedMesh.skeleton.bones.map((bone) => {
          return bone.name;
        }),
      ),
      boneUuids: new Set(
        skinnedMesh.skeleton.bones.map((bone) => {
          return bone.uuid;
        }),
      ),
      meshName: skinnedMesh.name || "(unnamed skinned mesh)",
    });
  });

  return usage;
}

function sanitizeAstronautRuntimeNodeName(name: string) {
  return name
    .replace(/\s/g, "_")
    .replace(RESERVED_TRACK_BINDING_CHARACTERS_RE, "");
}

function rememberAstronautNamedNode(
  exactLookup: Map<string, Object3D>,
  sanitizedLookup: Map<string, Object3D>,
  node: Object3D,
) {
  if (!node.name) {
    return;
  }

  if (!exactLookup.has(node.name)) {
    exactLookup.set(node.name, node);
  }

  const sanitizedName = sanitizeAstronautRuntimeNodeName(node.name);

  if (sanitizedName && !sanitizedLookup.has(sanitizedName)) {
    sanitizedLookup.set(sanitizedName, node);
  }
}

function resolveAstronautSkeletonNode(
  nodeLookups: AstronautNodeLookups,
  nodeName: string,
) {
  return (
    nodeLookups.skeletonByExactName.get(nodeName) ??
    nodeLookups.skeletonBySanitizedName.get(
      sanitizeAstronautRuntimeNodeName(nodeName),
    ) ??
    null
  );
}

function resolveAstronautSceneNode(
  nodeLookups: AstronautNodeLookups,
  nodeName: string,
) {
  return (
    nodeLookups.sceneByExactName.get(nodeName) ??
    nodeLookups.sceneBySanitizedName.get(
      sanitizeAstronautRuntimeNodeName(nodeName),
    ) ??
    null
  );
}

function createObjectParentChain(node: Object3D) {
  const parentChain: string[] = [];
  let current: Object3D | null = node;
  let depth = 0;

  while (current && depth < 8) {
    parentChain.push(current.name || current.type);
    current = current.parent;
    depth += 1;
  }

  return parentChain;
}

function applyAstronautInteractionBoneOffsets(
  bindings: InteractionBoneBindings,
  offsets: AstronautBoneOffsetMap,
  baseQuaternions: Record<AstronautInteractionBoneKey, Quaternion>,
  offsetEuler: Euler,
  offsetQuaternion: Quaternion,
) {
  ASTRONAUT_INTERACTION_BONE_KEYS.forEach((key) => {
    const node = bindings[key];

    if (!node) {
      return;
    }

    baseQuaternions[key].copy(node.quaternion);
    offsetQuaternion.setFromEuler(
      createAstronautEulerFromOffset(offsets[key], offsetEuler),
    );
    node.quaternion.copy(baseQuaternions[key]).multiply(offsetQuaternion);
  });
}

function applyTextureColorSpace(
  material: TextureBearingMaterial,
  anisotropy: number,
) {
  const colorTextures = [material.map, material.emissiveMap];
  const dataTextures = [
    material.alphaMap,
    material.aoMap,
    material.metalnessMap,
    material.normalMap,
    material.roughnessMap,
  ];

  colorTextures.forEach((texture) => {
    if (!texture) {
      return;
    }

    texture.anisotropy = anisotropy;
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
  });

  dataTextures.forEach((texture) => {
    if (!texture) {
      return;
    }

    texture.anisotropy = anisotropy;
    texture.colorSpace = NoColorSpace;
    texture.needsUpdate = true;
  });
}

function createPreparedAstronautAssetCacheKey(scene: AstronautShowcaseSceneConfig) {
  return JSON.stringify({
    sceneLabel: scene.sceneLabel,
    camera: scene.camera,
    model: {
      animation: scene.model.animation,
      bindingUrl: scene.model.bindingUrl,
      interactionNodes: scene.model.interactionNodes,
      materials: scene.model.materials,
      texturedUrl: scene.model.texturedUrl,
    },
    stage: scene.stage,
  });
}
