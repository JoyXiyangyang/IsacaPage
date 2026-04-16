"use client";

import { RefObject, useEffect, useState } from "react";

import { markScenePerformance } from "@/lib/scene-performance";
import type { MotionConfig } from "@/src/config";

export type AstronautShowcaseLifecycleState = "active" | "sleeping";

type UseAstronautShowcaseLifecycleOptions = {
  disabled?: boolean;
};

const INITIAL_STATE: AstronautShowcaseLifecycleState = "sleeping";

export function useAstronautShowcaseLifecycle(
  ref: RefObject<HTMLElement | null>,
  motion: MotionConfig["astronautShowcase"],
  options: UseAstronautShowcaseLifecycleOptions = {},
) {
  const { disabled = false } = options;
  const [state, setState] = useState<AstronautShowcaseLifecycleState>(INITIAL_STATE);

  useEffect(() => {
    if (disabled) {
      setState("active");
      return;
    }

    const element = ref.current;
    if (!element) {
      return;
    }

    let frame = 0;
    let currentState: AstronautShowcaseLifecycleState = INITIAL_STATE;

    const commit = (next: AstronautShowcaseLifecycleState) => {
      if (next === currentState) {
        return;
      }

      if (currentState === "sleeping" && next === "active") {
        markScenePerformance("astronaut", "wake-start");
      }

      if (currentState === "active" && next === "sleeping") {
        markScenePerformance("astronaut", "sleep-start");
      }

      currentState = next;
      setState(next);
    };

    const computeNextState = () => {
      const rect = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const sleepMargin = motion.lifecycle.sleepEnterMarginPx;
      const wakeMargin = motion.lifecycle.wakeEnterMarginPx;
      const hasSleptPastViewport =
        rect.bottom <= -sleepMargin || rect.top >= viewportHeight + sleepMargin;
      const hasReturnedNearViewport =
        rect.bottom > -wakeMargin && rect.top < viewportHeight + wakeMargin;

      if (currentState === "sleeping") {
        commit(hasReturnedNearViewport ? "active" : "sleeping");
        return;
      }

      commit(hasSleptPastViewport ? "sleeping" : "active");
    };

    const scheduleUpdate = () => {
      if (frame !== 0) {
        return;
      }

      frame = window.requestAnimationFrame(() => {
        frame = 0;
        computeNextState();
      });
    };

    computeNextState();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }

      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [disabled, motion.lifecycle.sleepEnterMarginPx, motion.lifecycle.wakeEnterMarginPx, ref]);

  return state;
}
