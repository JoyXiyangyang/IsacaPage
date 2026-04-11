import { Euler, MathUtils } from "three";

import type { MotionConfig } from "@/src/config";

export const ASTRONAUT_INTERACTION_BONE_KEYS = [
  "head",
  "neck",
  "spine",
  "spine1",
  "spine2",
  "leftShoulder",
  "rightShoulder",
  "leftArm",
  "rightArm",
  "leftForeArm",
  "rightForeArm",
  "leftHand",
  "rightHand",
] as const;

export type AstronautInteractionBoneKey =
  (typeof ASTRONAUT_INTERACTION_BONE_KEYS)[number];

export type AstronautBoneRotationOffset = {
  pitch: number;
  roll: number;
  yaw: number;
};

export type AstronautBoneOffsetMap = Record<
  AstronautInteractionBoneKey,
  AstronautBoneRotationOffset
>;

type MotionConfigSlice = MotionConfig["astronautShowcase"];

type TrackPoseState = {
  headLook: { x: number; y: number };
  neckLook: { x: number; y: number };
  spineLook: { x: number; y: number };
  turnX: number;
};

type PointerLike = {
  inside: boolean;
  smoothed: { x: number; y: number };
};

const LOOK_YAW_SIGN = 1;
const LOOK_PITCH_SIGN = -1;
const TRACK_ARM_SIGN = -1;
const TRACK_ARM_CENTER_FADE_START = 0.08;
const TRACK_ARM_CENTER_FADE_END = 0.24;

export function createAstronautBoneOffsetMap(): AstronautBoneOffsetMap {
  return ASTRONAUT_INTERACTION_BONE_KEYS.reduce((accumulator, key) => {
    accumulator[key] = createZeroAstronautBoneOffset();
    return accumulator;
  }, {} as AstronautBoneOffsetMap);
}

export function resetAstronautBoneOffsetMap(offsets: AstronautBoneOffsetMap) {
  ASTRONAUT_INTERACTION_BONE_KEYS.forEach((key) => {
    const offset = offsets[key];
    offset.pitch = 0;
    offset.roll = 0;
    offset.yaw = 0;
  });
}

export function copyAstronautBoneOffsetMap(
  target: AstronautBoneOffsetMap,
  source: AstronautBoneOffsetMap,
) {
  ASTRONAUT_INTERACTION_BONE_KEYS.forEach((key) => {
    const sourceOffset = source[key];
    const targetOffset = target[key];
    targetOffset.pitch = sourceOffset.pitch;
    targetOffset.yaw = sourceOffset.yaw;
    targetOffset.roll = sourceOffset.roll;
  });
}

export function blendAstronautBoneOffsetMaps(
  target: AstronautBoneOffsetMap,
  from: AstronautBoneOffsetMap,
  to: AstronautBoneOffsetMap,
  weight: number,
) {
  const blendWeight = MathUtils.clamp(weight, 0, 1);
  ASTRONAUT_INTERACTION_BONE_KEYS.forEach((key) => {
    const fromOffset = from[key];
    const toOffset = to[key];
    const targetOffset = target[key];
    targetOffset.pitch = MathUtils.lerp(fromOffset.pitch, toOffset.pitch, blendWeight);
    targetOffset.yaw = MathUtils.lerp(fromOffset.yaw, toOffset.yaw, blendWeight);
    targetOffset.roll = MathUtils.lerp(fromOffset.roll, toOffset.roll, blendWeight);
  });
}

export function applyAstronautLookAtOffsets(
  offsets: AstronautBoneOffsetMap,
  trackPose: TrackPoseState,
  motion: MotionConfigSlice,
  weight = 1,
) {
  addAstronautBoneOffset(
    offsets,
    "head",
    degToRad(trackPose.headLook.y * motion.look.head.pitchDeg * LOOK_PITCH_SIGN * weight),
    degToRad(trackPose.headLook.x * motion.look.head.yawDeg * LOOK_YAW_SIGN * weight),
    0,
  );
  addAstronautBoneOffset(
    offsets,
    "neck",
    degToRad(trackPose.neckLook.y * motion.look.neck.pitchDeg * LOOK_PITCH_SIGN * weight),
    degToRad(trackPose.neckLook.x * motion.look.neck.yawDeg * LOOK_YAW_SIGN * weight),
    0,
  );
  addAstronautBoneOffset(
    offsets,
    "spine2",
    degToRad(
      trackPose.spineLook.y * motion.look.upperSpine.pitchDeg * LOOK_PITCH_SIGN * weight,
    ),
    degToRad(
      trackPose.spineLook.x * motion.look.upperSpine.yawDeg * LOOK_YAW_SIGN * weight,
    ),
    0,
  );

  const shoulderFollow = trackPose.spineLook.x * motion.look.shoulderYawDeg * weight;
  const shoulderRoll = trackPose.headLook.x * motion.look.shoulderRollDeg * weight;

  addAstronautBoneOffset(
    offsets,
    "leftShoulder",
    0,
    degToRad(-shoulderFollow * 0.45),
    degToRad(shoulderRoll * 0.55),
  );
  addAstronautBoneOffset(
    offsets,
    "rightShoulder",
    0,
    degToRad(-shoulderFollow * 0.25),
    degToRad(shoulderRoll * -0.55),
  );
}

export function applyAstronautUpperBodyTurn(
  offsets: AstronautBoneOffsetMap,
  trackPose: TrackPoseState,
  motion: MotionConfigSlice,
  weight = 1,
) {
  const turnAbs = Math.abs(trackPose.turnX);

  if (turnAbs <= motion.turn.activateThreshold) {
    return;
  }

  const turnProgress = smoothEdge(
    motion.turn.activateThreshold,
    1,
    turnAbs,
  );
  const signedTurn = Math.sign(trackPose.turnX) * turnProgress;
  const turnYaw = degToRad(signedTurn * motion.turn.maxYawDeg * weight);

  addAstronautBoneOffset(
    offsets,
    "spine",
    0,
    turnYaw * motion.turn.spineWeights[0],
    0,
  );
  addAstronautBoneOffset(
    offsets,
    "spine1",
    degToRad(-turnProgress * motion.turn.forwardLeanDeg * 0.35 * weight),
    turnYaw * motion.turn.spineWeights[1],
    0,
  );
  addAstronautBoneOffset(
    offsets,
    "spine2",
    degToRad(-turnProgress * motion.turn.forwardLeanDeg * weight),
    turnYaw * motion.turn.spineWeights[2],
    0,
  );
  addAstronautBoneOffset(
    offsets,
    "leftShoulder",
    0,
    turnYaw * -motion.turn.shoulderWeight,
    turnYaw * 0.12,
  );
  addAstronautBoneOffset(
    offsets,
    "rightShoulder",
    0,
    turnYaw * -motion.turn.shoulderWeight,
    turnYaw * -0.12,
  );
}

export function applyAstronautTrackArmOffsets(
  offsets: AstronautBoneOffsetMap,
  pointer: PointerLike,
  motion: MotionConfigSlice,
  trackWeight: number,
) {
  if (!pointer.inside || trackWeight <= 0.0001) {
    return;
  }

  const centerBlend = smoothEdge(
    TRACK_ARM_CENTER_FADE_START,
    TRACK_ARM_CENTER_FADE_END,
    Math.abs(pointer.smoothed.x),
  );
  const rightBlend = smoothEdge(
    -TRACK_ARM_CENTER_FADE_END,
    TRACK_ARM_CENTER_FADE_END,
    pointer.smoothed.x,
  );
  const rightWeight = rightBlend * centerBlend * trackWeight;
  const leftWeight = (1 - rightBlend) * centerBlend * trackWeight;

  applyTrackedAstronautArmOffsets(
    offsets,
    "right",
    pointer.smoothed.x,
    pointer.smoothed.y,
    motion,
    rightWeight,
  );
  applyTrackedAstronautArmOffsets(
    offsets,
    "left",
    pointer.smoothed.x,
    pointer.smoothed.y,
    motion,
    leftWeight,
  );
}

function applyTrackedAstronautArmOffsets(
  offsets: AstronautBoneOffsetMap,
  side: "left" | "right",
  pointerX: number,
  pointerY: number,
  motion: MotionConfigSlice,
  weight: number,
) {
  if (weight <= 0.0001) {
    return;
  }

  const sideSign = side === "right" ? 1 : -1;
  const shoulderKey = side === "right" ? "rightShoulder" : "leftShoulder";
  const armKey = side === "right" ? "rightArm" : "leftArm";
  const foreArmKey = side === "right" ? "rightForeArm" : "leftForeArm";
  const shoulderYaw = degToRad(pointerX * motion.turn.armFollowDeg * -0.42);
  const shoulderRoll = degToRad(sideSign * motion.turn.armFollowDeg * 0.18);
  const armPitch = degToRad(Math.abs(pointerY) * motion.turn.armFollowDeg * -0.28);
  const foreArmPitch = degToRad(Math.abs(pointerX) * motion.turn.armFollowDeg * 0.22);

  addAstronautBoneOffset(
    offsets,
    shoulderKey,
    armPitch * weight * 0.55,
    shoulderYaw * weight,
    shoulderRoll * weight,
  );
  addAstronautBoneOffset(
    offsets,
    armKey,
    armPitch * weight,
    shoulderYaw * weight * TRACK_ARM_SIGN,
    shoulderRoll * weight * 0.75,
  );
  addAstronautBoneOffset(
    offsets,
    foreArmKey,
    foreArmPitch * weight,
    shoulderYaw * weight * 0.22,
    shoulderRoll * weight * 0.16,
  );
}

export function createAstronautEulerFromOffset(
  offset: AstronautBoneRotationOffset,
  target = new Euler(),
) {
  return target.set(offset.pitch, offset.yaw, offset.roll, "YXZ");
}

export function addAstronautBoneOffset(
  offsets: AstronautBoneOffsetMap,
  key: AstronautInteractionBoneKey,
  pitch = 0,
  yaw = 0,
  roll = 0,
) {
  const offset = offsets[key];
  offset.pitch += pitch;
  offset.yaw += yaw;
  offset.roll += roll;
}

function createZeroAstronautBoneOffset(): AstronautBoneRotationOffset {
  return {
    pitch: 0,
    roll: 0,
    yaw: 0,
  };
}

function degToRad(value: number) {
  return MathUtils.degToRad(value);
}

function smoothEdge(start: number, end: number, value: number) {
  const progress = MathUtils.clamp((value - start) / Math.max(end - start, 0.0001), 0, 1);
  return progress * progress * (3 - progress * 2);
}
