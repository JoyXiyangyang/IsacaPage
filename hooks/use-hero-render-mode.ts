"use client";

import { startTransition, useEffect, useState } from "react";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import {
  resolveHeroRenderMode,
  supportsDesktopExperience,
  supportsWebGL,
  type HeroRenderMode,
  type HeroUnsupportedReason,
} from "@/lib/device-profile";

export function useHeroRenderMode() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [renderMode, setRenderMode] = useState<HeroRenderMode | null>(null);
  const [unsupportedReason, setUnsupportedReason] =
    useState<HeroUnsupportedReason | null>(null);

  useEffect(() => {
    if (prefersReducedMotion === null) {
      return;
    }

    const nextState = resolveHeroRenderMode({
      isDesktopDevice: supportsDesktopExperience(),
      prefersReducedMotion,
      hasWebGL: supportsWebGL(),
    });

    startTransition(() => {
      setRenderMode(nextState.renderMode);
      setUnsupportedReason(nextState.unsupportedReason);
    });
  }, [prefersReducedMotion]);

  return {
    renderMode,
    unsupportedReason,
  };
}
