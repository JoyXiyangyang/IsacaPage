"use client";

import { RefObject, useEffect, useState } from "react";

import { clamp } from "@/lib/scroll-motion";

type SectionScrollProgress = {
  progress: number;
  isActive: boolean;
  viewportHeight: number;
};

type UseSectionScrollProgressOptions = {
  disabled?: boolean;
};

const INITIAL_STATE: SectionScrollProgress = {
  progress: 0,
  isActive: false,
  viewportHeight: 0,
};

export function useSectionScrollProgress(
  ref: RefObject<HTMLElement | null>,
  options: UseSectionScrollProgressOptions = {},
) {
  const { disabled = false } = options;
  const [state, setState] = useState<SectionScrollProgress>(INITIAL_STATE);

  useEffect(() => {
    if (disabled) {
      setState(INITIAL_STATE);
      return;
    }

    let frame = 0;

    const update = () => {
      frame = 0;
      const element = ref.current;
      if (!element) {
        return;
      }

      const rect = element.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const travel = Math.max(rect.height - viewportHeight, 1);
      const progress = clamp(-rect.top / travel, 0, 1);
      const isActive = rect.bottom > 0 && rect.top < viewportHeight;

      setState((current) => {
        if (
          Math.abs(current.progress - progress) < 0.001 &&
          current.isActive === isActive &&
          current.viewportHeight === viewportHeight
        ) {
          return current;
        }

        return {
          progress,
          isActive,
          viewportHeight,
        };
      });
    };

    const scheduleUpdate = () => {
      if (frame !== 0) {
        return;
      }

      frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      if (frame !== 0) {
        window.cancelAnimationFrame(frame);
      }

      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [disabled, ref]);

  return state;
}
