"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import type { HomeCurtainLoaderConfig, MotionConfig } from "@/src/config";

export type HomeCurtainLoaderPhase =
  | "counting"
  | "waiting-ready"
  | "exiting"
  | "unmounted";

type CurtainLoaderRuntimePhase = Exclude<HomeCurtainLoaderPhase, "unmounted">;

type CurtainCssProperties = CSSProperties & {
  [key: `--${string}`]: string | number;
};

type HomeCurtainLoaderProps = {
  copy: HomeCurtainLoaderConfig;
  heroReady: boolean;
  motion: MotionConfig["curtainLoader"];
  onPhaseChange?: (phase: HomeCurtainLoaderPhase) => void;
};

const COUNTDOWN_EXIT_MS = 150;
const EXIT_GRACE_MS = 160;

function formatCountdown(remainingMs: number, decimals: number) {
  const clamped = Math.max(0, remainingMs);
  const value = (clamped / 1000).toFixed(decimals);
  const [major, minor = "0"] = value.split(".");

  return {
    major,
    minor,
    full: value,
  };
}

function resolvePanoramaPosition(index: number, panelCount: number) {
  if (panelCount <= 1) {
    return "0%";
  }

  return `${(index / (panelCount - 1)) * 100}%`;
}

export function HomeCurtainLoader({
  copy,
  heroReady,
  motion,
  onPhaseChange,
}: HomeCurtainLoaderProps) {
  const [remainingMs, setRemainingMs] = useState(motion.minimumCountdownMs);
  const [minimumElapsed, setMinimumElapsed] = useState(false);
  const [phase, setPhase] = useState<CurtainLoaderRuntimePhase>("counting");
  const [mounted, setMounted] = useState(true);
  const reportedPhaseRef = useRef<HomeCurtainLoaderPhase | null>(null);
  const panelCount = motion.panelProfiles.length;
  const countdownQuantumMs = 1000 / 10 ** motion.countdownDecimals;
  const maxExitMs = Math.max(
    ...motion.panelProfiles.map((profile) => profile.delayMs + profile.durationMs),
    0,
  );

  useEffect(() => {
    const nextPhase: HomeCurtainLoaderPhase = mounted ? phase : "unmounted";
    if (reportedPhaseRef.current === nextPhase) {
      return;
    }

    reportedPhaseRef.current = nextPhase;
    onPhaseChange?.(nextPhase);
  }, [mounted, onPhaseChange, phase]);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [mounted]);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    let frame = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.min(now - start, motion.minimumCountdownMs);
      const quantizedElapsed = Math.floor(elapsed / countdownQuantumMs) * countdownQuantumMs;
      const nextRemaining = Math.max(0, motion.minimumCountdownMs - quantizedElapsed);

      setRemainingMs((current) => (current === nextRemaining ? current : nextRemaining));

      if (elapsed >= motion.minimumCountdownMs) {
        setRemainingMs(0);
        setMinimumElapsed(true);
        return;
      }

      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [countdownQuantumMs, motion.minimumCountdownMs, mounted]);

  useEffect(() => {
    if (!minimumElapsed) {
      return;
    }

    setPhase(heroReady ? "exiting" : "waiting-ready");
  }, [heroReady, minimumElapsed]);

  useEffect(() => {
    if (phase !== "exiting") {
      return;
    }

    const unmountTimer = window.setTimeout(() => {
      setMounted(false);
    }, maxExitMs + EXIT_GRACE_MS);

    return () => {
      window.clearTimeout(unmountTimer);
    };
  }, [maxExitMs, phase]);

  if (!mounted) {
    return null;
  }

  const curtainStyle: CurtainCssProperties = {
    "--curtain-panel-count": panelCount,
    "--curtain-exit-ease": motion.exitEasing,
    "--curtain-countdown-exit": `${COUNTDOWN_EXIT_MS}ms`,
  };
  const countdown = formatCountdown(remainingMs, motion.countdownDecimals);
  const statusLabel = phase === "waiting-ready" ? copy.waitingLabel : copy.countdownLabel;

  return (
    <div
      aria-atomic="true"
      aria-label={copy.ariaLabel}
      aria-live="polite"
      className="home-curtain-loader"
      data-phase={phase}
      role="status"
      style={curtainStyle}
    >
      <div className="home-curtain-loader__panels" aria-hidden="true">
        {motion.panelProfiles.map((profile, panelIndex) => (
          <div
            className="home-curtain-loader__panel"
            key={panelIndex}
            style={
              {
                "--curtain-panel-delay": `${profile.delayMs}ms`,
                "--curtain-panel-duration": `${profile.durationMs}ms`,
                "--curtain-panel-lift": `${profile.liftPercent}vh`,
                "--curtain-panorama-position": resolvePanoramaPosition(panelIndex, panelCount),
              } as CurtainCssProperties
            }
          >
            <div className="home-curtain-loader__panel-panorama" />
          </div>
        ))}
      </div>
      <div className="home-curtain-loader__countdown">
        <span className="home-curtain-loader__status">
          {statusLabel} {countdown.full}
        </span>
        <span aria-hidden="true" className="home-curtain-loader__number">
          <span className="home-curtain-loader__number-major">{countdown.major}</span>
          <span className="home-curtain-loader__number-minor">.{countdown.minor}</span>
        </span>
      </div>
    </div>
  );
}
