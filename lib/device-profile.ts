export type HeroRenderMode = "full" | "unsupported";
export type HeroUnsupportedReason = "webgl" | "reduced-motion";

export function resolveHeroRenderMode(hints: {
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
}): {
  renderMode: HeroRenderMode;
  unsupportedReason: HeroUnsupportedReason | null;
} {
  if (!hints.hasWebGL) {
    return {
      renderMode: "unsupported",
      unsupportedReason: "webgl",
    };
  }

  if (hints.prefersReducedMotion) {
    return {
      renderMode: "unsupported",
      unsupportedReason: "reduced-motion",
    };
  }

  return {
    renderMode: "full",
    unsupportedReason: null,
  };
}

export function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");

    return Boolean(
      canvas.getContext("webgl") || canvas.getContext("experimental-webgl"),
    );
  } catch {
    return false;
  }
}
