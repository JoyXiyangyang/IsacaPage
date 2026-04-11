import { MathUtils, Vector2 } from "three";

import { clamp, mapRange } from "@/lib/scroll-motion";
import type { MotionConfig } from "@/src/config";

export type AstronautPointerDwellZone = "none" | "head" | "chest";

export type AstronautInteractionStatus = "idle" | "track" | "recover";

export type AstronautPointerSnapshot = {
  dwellZone: AstronautPointerDwellZone;
  fastSweep: boolean;
  inside: boolean;
  raw: Vector2;
  smoothed: Vector2;
  stageUv: Vector2;
  timeInZone: number;
  timeSinceEnter: number;
  timeSinceLeave: number;
  timeSinceMove: number;
  velocity: Vector2;
};

export type AstronautPointerController = {
  dwellZone: AstronautPointerDwellZone;
  enteredAt: number;
  inside: boolean;
  lastFastSweepAt: number;
  lastMoveAt: number;
  leftAt: number;
  previousSmoothed: Vector2;
  raw: Vector2;
  smoothed: Vector2;
  stageUv: Vector2;
  velocity: Vector2;
  zoneEnteredAt: number;
};

type PointerConfig = MotionConfig["astronautShowcase"]["pointer"];

export function createAstronautPointerController(): AstronautPointerController {
  const timestamp = getAstronautInteractionTimestamp();

  return {
    dwellZone: "none",
    enteredAt: 0,
    inside: false,
    lastFastSweepAt: Number.NEGATIVE_INFINITY,
    lastMoveAt: timestamp,
    leftAt: 0,
    previousSmoothed: new Vector2(),
    raw: new Vector2(),
    smoothed: new Vector2(),
    stageUv: new Vector2(0.5, 0.5),
    velocity: new Vector2(),
    zoneEnteredAt: timestamp,
  };
}

export function getAstronautInteractionTimestamp() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now() / 1000;
  }

  return Date.now() / 1000;
}

export function markAstronautPointerEnter(
  controller: AstronautPointerController,
  timestamp = getAstronautInteractionTimestamp(),
) {
  controller.inside = true;
  controller.enteredAt = timestamp;
  controller.leftAt = 0;
}

export function markAstronautPointerLeave(
  controller: AstronautPointerController,
  timestamp = getAstronautInteractionTimestamp(),
) {
  controller.inside = false;
  controller.leftAt = timestamp;
  controller.dwellZone = "none";
  controller.zoneEnteredAt = timestamp;
}

export function updateAstronautPointerFromClientPosition(
  controller: AstronautPointerController,
  clientX: number,
  clientY: number,
  rect: DOMRect,
  config: PointerConfig,
  timestamp = getAstronautInteractionTimestamp(),
) {
  const width = Math.max(rect.width, 1);
  const height = Math.max(rect.height, 1);
  const stageX = clamp((clientX - rect.left) / width, 0, 1);
  const stageY = clamp((clientY - rect.top) / height, 0, 1);
  const mappedX = clamp(
    mapRange(stageX, config.focusWindow.x[0], config.focusWindow.x[1], -1, 1),
    -1,
    1,
  );
  const mappedY = clamp(
    mapRange(stageY, config.focusWindow.y[0], config.focusWindow.y[1], 1, -1),
    -1,
    1,
  );

  controller.stageUv.set(stageX, stageY);
  controller.raw.set(mappedX, mappedY);
  controller.lastMoveAt = timestamp;
}

export function stepAstronautPointerController(
  controller: AstronautPointerController,
  config: PointerConfig,
  delta: number,
  timestamp = getAstronautInteractionTimestamp(),
) {
  const damping = controller.inside ? config.trackingDamping : config.recoverDamping;
  const targetX = controller.inside ? applyPointerDeadZone(controller.raw.x, config.deadZone[0]) : 0;
  const targetY = controller.inside ? applyPointerDeadZone(controller.raw.y, config.deadZone[1]) : 0;

  controller.smoothed.x = MathUtils.damp(controller.smoothed.x, targetX, damping, delta);
  controller.smoothed.y = MathUtils.damp(controller.smoothed.y, targetY, damping, delta);

  const nextVelocityX =
    delta > 0 ? (controller.smoothed.x - controller.previousSmoothed.x) / delta : 0;
  const nextVelocityY =
    delta > 0 ? (controller.smoothed.y - controller.previousSmoothed.y) / delta : 0;
  const velocityLerp = 1 - Math.exp(-delta * config.velocitySmoothing);

  controller.velocity.x = MathUtils.lerp(controller.velocity.x, nextVelocityX, velocityLerp);
  controller.velocity.y = MathUtils.lerp(controller.velocity.y, nextVelocityY, velocityLerp);
  controller.previousSmoothed.copy(controller.smoothed);

  const dwellZone = controller.inside
    ? resolveAstronautPointerDwellZone(controller.smoothed, config)
    : "none";

  if (dwellZone !== controller.dwellZone) {
    controller.dwellZone = dwellZone;
    controller.zoneEnteredAt = timestamp;
  }

  const fastSweep =
    controller.inside &&
    Math.abs(controller.velocity.x) >= config.fastSweepVelocity &&
    timestamp - controller.lastFastSweepAt >= config.fastSweepCooldownMs / 1000;

  if (fastSweep) {
    controller.lastFastSweepAt = timestamp;
  }

  return readAstronautPointerSnapshot(controller, timestamp, fastSweep);
}

export function readAstronautPointerSnapshot(
  controller: AstronautPointerController,
  timestamp = getAstronautInteractionTimestamp(),
  fastSweep = false,
): AstronautPointerSnapshot {
  return {
    dwellZone: controller.dwellZone,
    fastSweep,
    inside: controller.inside,
    raw: controller.raw,
    smoothed: controller.smoothed,
    stageUv: controller.stageUv,
    timeInZone:
      controller.dwellZone === "none" ? 0 : Math.max(0, timestamp - controller.zoneEnteredAt),
    timeSinceEnter:
      controller.enteredAt > 0
        ? Math.max(0, timestamp - controller.enteredAt)
        : Number.POSITIVE_INFINITY,
    timeSinceLeave:
      controller.leftAt > 0
        ? Math.max(0, timestamp - controller.leftAt)
        : Number.POSITIVE_INFINITY,
    timeSinceMove:
      controller.lastMoveAt > 0
        ? Math.max(0, timestamp - controller.lastMoveAt)
        : Number.POSITIVE_INFINITY,
    velocity: controller.velocity,
  };
}

function applyPointerDeadZone(value: number, deadZone: number) {
  const magnitude = Math.abs(value);

  if (magnitude <= deadZone) {
    return 0;
  }

  return Math.sign(value) * mapRange(magnitude, deadZone, 1, 0, 1);
}

function resolveAstronautPointerDwellZone(
  value: Vector2,
  config: PointerConfig,
): AstronautPointerDwellZone {
  if (isPointerWithinZone(value, config.headZone)) {
    return "head";
  }

  if (isPointerWithinZone(value, config.chestZone)) {
    return "chest";
  }

  return "none";
}

function isPointerWithinZone(
  value: Vector2,
  zone: PointerConfig["headZone"] | PointerConfig["chestZone"],
) {
  return (
    value.x >= zone.x[0] &&
    value.x <= zone.x[1] &&
    value.y >= zone.y[0] &&
    value.y <= zone.y[1]
  );
}
