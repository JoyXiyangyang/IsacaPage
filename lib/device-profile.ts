export type HeroRenderMode = "full" | "unsupported";
export type HeroUnsupportedReason = "device" | "webgl" | "reduced-motion";

type HeroRenderHints = {
  isDesktopDevice: boolean;
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
};

const MOBILE_OR_TABLET_USER_AGENT =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|Kindle|PlayBook/i;

export function resolveHeroRenderMode(
  hints: HeroRenderHints,
): {
  renderMode: HeroRenderMode;
  unsupportedReason: HeroUnsupportedReason | null;
} {
  if (!hints.isDesktopDevice) {
    return {
      renderMode: "unsupported",
      unsupportedReason: "device",
    };
  }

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

export function supportsDesktopExperience() {
  try {
    const userAgent = navigator.userAgent;
    const maxTouchPoints =
      typeof navigator.maxTouchPoints === "number"
        ? navigator.maxTouchPoints
        : 0;
    const isTouchMac = /\bMacintosh\b/i.test(userAgent) && maxTouchPoints > 1;
    const isMobileOrTablet = MOBILE_OR_TABLET_USER_AGENT.test(userAgent);
    const hasDesktopPointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    const hasDesktopViewport = window.matchMedia("(min-width: 1024px)").matches;

    return (
      !isMobileOrTablet &&
      !isTouchMac &&
      hasDesktopPointer &&
      hasDesktopViewport
    );
  } catch {
    return false;
  }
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
