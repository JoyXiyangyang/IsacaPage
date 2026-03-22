"use client";

import { RefObject, useEffect, useState } from "react";

import type { MotionConfig } from "@/src/config";

export type HeroLifecycleState = "active" | "cooling" | "sleeping" | "warming";

type UseHeroLifecycleOptions = {
  disabled?: boolean;
};

const INITIAL_STATE: HeroLifecycleState = "active";

export function useHeroLifecycle(
  ref: RefObject<HTMLElement | null>,
  motion: MotionConfig["hero"],
  options: UseHeroLifecycleOptions = {},
) {
  const { disabled = false } = options;
  const [state, setState] = useState<HeroLifecycleState>(INITIAL_STATE);

  useEffect(() => {
    if (disabled) {
      setState(INITIAL_STATE);
      return;
    }

    const element = ref.current;
    if (!element) {
      return;
    }

    let frame = 0;
    let lastScrollY = window.scrollY;
    let lastDirection: "up" | "down" = "down";
    let currentState: HeroLifecycleState = INITIAL_STATE;
    let wakeHoldUntil = 0;

    const commit = (next: HeroLifecycleState) => {
      if (next === currentState) {
        return;
      }

      currentState = next;
      setState(next);
    };

    const computeNextState = () => {
      const rect = element.getBoundingClientRect();
      const scrollY = window.scrollY;
      if (scrollY > lastScrollY) {
        lastDirection = "down";
      } else if (scrollY < lastScrollY) {
        lastDirection = "up";
      }
      lastScrollY = scrollY;

      const now = performance.now();
      const scrolledPastTop = rect.top < 0;
      const farPastTop = rect.bottom <= -motion.sleepEnterMarginPx;
      let next: HeroLifecycleState = "active";

      if (farPastTop) {
        next = "sleeping";
      } else if (scrolledPastTop) {
        next = lastDirection === "up" ? "warming" : "cooling";
      }

      if (next === "warming" && currentState !== "warming") {
        wakeHoldUntil = now + motion.wakeDebounceMs;
      }

      const shouldHoldWarm =
        next === "active" &&
        wakeHoldUntil > now &&
        rect.bottom > 0 &&
        rect.top < motion.wakeEnterMarginPx;

      commit(shouldHoldWarm ? "warming" : next);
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
  }, [disabled, motion.sleepEnterMarginPx, motion.wakeDebounceMs, motion.wakeEnterMarginPx, ref]);

  return state;
}
