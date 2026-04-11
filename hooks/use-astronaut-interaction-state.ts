"use client";

import { useRef } from "react";
import { MathUtils, Vector2 } from "three";

import type {
  AstronautInteractionStatus,
  AstronautPointerSnapshot,
} from "@/lib/astronaut-showcase/interaction-controller";
import type { MotionConfig } from "@/src/config";

export type AstronautInteractionRuntime = {
  headLook: Vector2;
  neckLook: Vector2;
  spineLook: Vector2;
  status: AstronautInteractionStatus;
  statusEnteredAt: number;
  turnX: number;
};

export function useAstronautInteractionState() {
  return useRef(createAstronautInteractionRuntime());
}

export function createAstronautInteractionRuntime(): AstronautInteractionRuntime {
  return {
    headLook: new Vector2(),
    neckLook: new Vector2(),
    spineLook: new Vector2(),
    status: "idle",
    statusEnteredAt: 0,
    turnX: 0,
  };
}

export function stepAstronautInteractionState(
  runtime: AstronautInteractionRuntime,
  pointer: AstronautPointerSnapshot,
  motion: MotionConfig["astronautShowcase"],
  delta: number,
  timestamp: number,
) {
  const targetX = pointer.inside ? pointer.smoothed.x : 0;
  const targetY = pointer.inside ? pointer.smoothed.y : 0;

  runtime.headLook.x = MathUtils.damp(
    runtime.headLook.x,
    targetX,
    motion.look.head.damping,
    delta,
  );
  runtime.headLook.y = MathUtils.damp(
    runtime.headLook.y,
    targetY,
    motion.look.head.damping,
    delta,
  );
  runtime.neckLook.x = MathUtils.damp(
    runtime.neckLook.x,
    targetX,
    motion.look.neck.damping,
    delta,
  );
  runtime.neckLook.y = MathUtils.damp(
    runtime.neckLook.y,
    targetY,
    motion.look.neck.damping,
    delta,
  );
  runtime.spineLook.x = MathUtils.damp(
    runtime.spineLook.x,
    targetX,
    motion.look.upperSpine.damping,
    delta,
  );
  runtime.spineLook.y = MathUtils.damp(
    runtime.spineLook.y,
    targetY,
    motion.look.upperSpine.damping,
    delta,
  );
  runtime.turnX = MathUtils.damp(runtime.turnX, targetX, motion.turn.damping, delta);

  let nextStatus: AstronautInteractionStatus;

  if (pointer.inside) {
    nextStatus = "track";
  } else if (pointer.timeSinceLeave < motion.pointer.recoverWindowSeconds) {
    nextStatus = "recover";
  } else {
    nextStatus = "idle";
  }

  if (runtime.status !== nextStatus) {
    runtime.status = nextStatus;
    runtime.statusEnteredAt = timestamp;
  }

  return runtime.status;
}
