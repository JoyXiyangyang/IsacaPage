import { clamp } from "@/lib/scroll-motion";
import type { MotionConfig } from "@/src/config";

import type { ScanSeam, TrackScanSnapshot } from "./track-stream-controller";

type ShowcaseMotion = MotionConfig["showcase"];

type RailParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  originalAlpha: number;
  decay: number;
  life: number;
  time: number;
  twinkleSpeed: number;
  twinkleAmount: number;
};

type TrackDrifter = {
  x: number;
  y: number;
  baseY: number;
  vx: number;
  radius: number;
  alpha: number;
  phase: number;
  amplitude: number;
  twinkleSpeed: number;
};

type TransitionParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  decay: number;
};

type SourceStyleSeamParticle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  originalAlpha: number;
  decay: number;
  life: number;
  time: number;
  startX: number;
  twinkleSpeed: number;
  twinkleAmount: number;
};

type SourceStyleSeamState = {
  particles: SourceStyleSeamParticle[];
  count: number;
  maxParticles: number;
  intensity: number;
  fadeZone: number;
  lightBarX: number;
  lightBarWidth: number;
  bandTop: number;
  height: number;
  scanningActive: boolean;
  baseIntensity: number;
  baseMaxParticles: number;
  baseFadeZone: number;
  scanTargetIntensity: number;
  scanTargetParticles: number;
  scanTargetFadeZone: number;
  currentIntensity: number;
  currentMaxParticles: number;
  currentFadeZone: number;
  currentGlowIntensity: number;
  transitionSpeed: number;
  seamSide: "left" | "right";
};

type TrackLaneState = {
  trackId: string;
  railParticles: RailParticle[];
  drifters: TrackDrifter[];
  transitionParticles: TransitionParticle[];
  scanningActive: boolean;
  currentIntensity: number;
  currentMaxParticles: number;
  currentFadeZone: number;
  intensity: number;
  maxParticles: number;
  fadeZone: number;
  lightBarX: number;
  lightBarWidth: number;
  bandTop: number;
  height: number;
};

export type ParticleScannerOptions = {
  particleCanvas: HTMLCanvasElement;
  scannerCanvas: HTMLCanvasElement;
  viewport: HTMLDivElement;
  motion: ShowcaseMotion;
  reducedMotion: boolean;
  getSnapshots: () => TrackScanSnapshot[];
};

export class ParticleScanner {
  private readonly particleCanvas: HTMLCanvasElement;
  private readonly scannerCanvas: HTMLCanvasElement;
  private readonly seamPassCanvas: HTMLCanvasElement;
  private readonly viewport: HTMLDivElement;
  private readonly motion: ShowcaseMotion;
  private readonly reducedMotion: boolean;
  private readonly getSnapshots: () => TrackScanSnapshot[];
  private readonly laneStates = new Map<string, TrackLaneState>();
  private particleContext: CanvasRenderingContext2D | null = null;
  private scannerContext: CanvasRenderingContext2D | null = null;
  private seamPassContext: CanvasRenderingContext2D | null = null;
  private gradientCanvas: HTMLCanvasElement | null = null;
  private drifterCanvas: HTMLCanvasElement | null = null;
  private sourceGradientCanvas: HTMLCanvasElement | null = null;
  private readonly sourceStyleSeams = new Map<string, SourceStyleSeamState>();
  private w = 0;
  private viewportHeight = 0;
  private readonly baseIntensity: number;
  private readonly baseMaxParticles: number;
  private readonly baseFadeZone: number;
  private readonly scanTargetIntensity: number;
  private readonly scanTargetParticles: number;
  private readonly scanTargetFadeZone: number;
  private readonly transitionSpeed: number;
  private frame = 0;
  private readonly handleResize = () => {
    this.setupCanvas();
    this.syncTrackStates(this.getSnapshots());
  };

  constructor(options: ParticleScannerOptions) {
    this.particleCanvas = options.particleCanvas;
    this.scannerCanvas = options.scannerCanvas;
    this.seamPassCanvas = document.createElement("canvas");
    this.viewport = options.viewport;
    this.motion = options.motion;
    this.reducedMotion = options.reducedMotion;
    this.getSnapshots = options.getSnapshots;
    this.baseIntensity = this.motion.railBaseIntensity;
    this.baseMaxParticles = this.motion.railBaseParticles;
    this.baseFadeZone = this.motion.railBaseFadeZonePx;
    this.scanTargetIntensity = this.motion.railScanIntensity;
    this.scanTargetParticles = this.motion.railScanParticles;
    this.scanTargetFadeZone = this.motion.railScanFadeZonePx;
    this.transitionSpeed = this.motion.railTransitionSpeed;

    this.particleContext = this.particleCanvas.getContext("2d");
    this.scannerContext = this.scannerCanvas.getContext("2d");
    this.seamPassContext = this.seamPassCanvas.getContext("2d");

    if (
      !this.particleContext ||
      !this.scannerContext ||
      !this.seamPassContext ||
      this.reducedMotion
    ) {
      return;
    }

    this.createGradientCache();
    this.setupCanvas();
    this.syncTrackStates(this.getSnapshots());
    window.addEventListener("resize", this.handleResize);
    this.frame = window.requestAnimationFrame(this.animate);
  }

  destroy() {
    window.cancelAnimationFrame(this.frame);
    window.removeEventListener("resize", this.handleResize);
  }

  private setupCanvas() {
    const particleContext = this.particleContext;
    const scannerContext = this.scannerContext;
    const seamPassContext = this.seamPassContext;
    if (!particleContext || !scannerContext || !seamPassContext) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = this.viewport.clientWidth;
    this.viewportHeight = this.viewport.clientHeight;

    for (const canvas of [this.particleCanvas, this.scannerCanvas]) {
      canvas.width = Math.round(this.w * dpr);
      canvas.height = Math.round(this.viewportHeight * dpr);
      canvas.style.width = `${this.w}px`;
      canvas.style.height = `${this.viewportHeight}px`;
    }

    this.seamPassCanvas.width = Math.round(this.w * dpr);
    this.seamPassCanvas.height = Math.round(this.viewportHeight * dpr);

    particleContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    scannerContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    seamPassContext.setTransform(dpr, 0, 0, dpr, 0, 0);
    particleContext.clearRect(0, 0, this.w, this.viewportHeight);
    scannerContext.clearRect(0, 0, this.w, this.viewportHeight);
    seamPassContext.clearRect(0, 0, this.w, this.viewportHeight);
  }

  private createGradientCache() {
    this.gradientCanvas = document.createElement("canvas");
    const gradientContext = this.gradientCanvas.getContext("2d");
    this.gradientCanvas.width = 18;
    this.gradientCanvas.height = 18;
    if (gradientContext) {
      const half = this.gradientCanvas.width / 2;
      const gradient = gradientContext.createRadialGradient(half, half, 0, half, half, half);
      gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
      gradient.addColorStop(0.3, "rgba(228, 199, 255, 0.88)");
      gradient.addColorStop(0.7, "rgba(153, 74, 255, 0.42)");
      gradient.addColorStop(1, "transparent");
      gradientContext.fillStyle = gradient;
      gradientContext.beginPath();
      gradientContext.arc(half, half, half, 0, Math.PI * 2);
      gradientContext.fill();
    }

    this.sourceGradientCanvas = document.createElement("canvas");
    const sourceGradientContext = this.sourceGradientCanvas.getContext("2d");
    this.sourceGradientCanvas.width = 16;
    this.sourceGradientCanvas.height = 16;
    if (sourceGradientContext) {
      const half = this.sourceGradientCanvas.width / 2;
      const gradient = sourceGradientContext.createRadialGradient(half, half, 0, half, half, half);
      gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
      gradient.addColorStop(0.3, "rgba(196, 181, 253, 0.8)");
      gradient.addColorStop(0.7, "rgba(139, 92, 246, 0.4)");
      gradient.addColorStop(1, "transparent");
      sourceGradientContext.fillStyle = gradient;
      sourceGradientContext.beginPath();
      sourceGradientContext.arc(half, half, half, 0, Math.PI * 2);
      sourceGradientContext.fill();
    }

    this.drifterCanvas = document.createElement("canvas");
    const drifterContext = this.drifterCanvas.getContext("2d");
    this.drifterCanvas.width = 10;
    this.drifterCanvas.height = 10;
    if (drifterContext) {
      const half = this.drifterCanvas.width / 2;
      const gradient = drifterContext.createRadialGradient(half, half, 0, half, half, half);
      gradient.addColorStop(0, "rgba(238, 247, 255, 1)");
      gradient.addColorStop(0.24, "rgba(162, 214, 255, 0.96)");
      gradient.addColorStop(0.52, "rgba(72, 146, 255, 0.32)");
      gradient.addColorStop(1, "transparent");
      drifterContext.fillStyle = gradient;
      drifterContext.beginPath();
      drifterContext.arc(half, half, half, 0, Math.PI * 2);
      drifterContext.fill();
    }
  }

  private randomFloat(min: number, max: number) {
    return Math.random() * (max - min) + min;
  }

  private getDrifterCount() {
    return Math.max(48, this.motion.trackDrifterCount);
  }

  private syncTrackStates(snapshots: TrackScanSnapshot[]) {
    snapshots.forEach((snapshot) => {
      const state = this.ensureLaneState(snapshot);
      state.bandTop = snapshot.scannerTop;
      state.height = snapshot.scannerHeight || this.motion.scannerHeight;
      state.lightBarX = snapshot.scannerX;
      state.lightBarWidth = snapshot.scannerWidth;
    });
  }

  private ensureLaneState(snapshot: TrackScanSnapshot) {
    let state = this.laneStates.get(snapshot.trackId);

    if (!state) {
      state = {
        trackId: snapshot.trackId,
        railParticles: [],
        drifters: [],
        transitionParticles: [],
        scanningActive: false,
        currentIntensity: this.baseIntensity,
        currentMaxParticles: this.baseMaxParticles,
        currentFadeZone: this.baseFadeZone,
        intensity: this.baseIntensity,
        maxParticles: this.baseMaxParticles,
        fadeZone: this.baseFadeZone,
        lightBarX: snapshot.scannerX,
        lightBarWidth: snapshot.scannerWidth,
        bandTop: snapshot.scannerTop,
        height: snapshot.scannerHeight || this.motion.scannerHeight,
      };
      this.laneStates.set(snapshot.trackId, state);
    }

    state.bandTop = snapshot.scannerTop;
    state.height = snapshot.scannerHeight || this.motion.scannerHeight;
    state.lightBarX = snapshot.scannerX;
    state.lightBarWidth = snapshot.scannerWidth;

    if (state.railParticles.length === 0) {
      for (let index = 0; index < this.scanTargetParticles; index += 1) {
        const particle = this.createParticle(state);
        particle.originalAlpha = particle.alpha;
        state.railParticles.push(particle);
      }
    }

    const drifterCount = this.getDrifterCount();
    if (state.drifters.length !== drifterCount) {
      this.resetDrifters(state, drifterCount);
    }

    return state;
  }

  private createParticle(state: TrackLaneState) {
    const intensityRatio = state.intensity / this.baseIntensity;
    const speedMultiplier = 1 + (intensityRatio - 1) * 1.2;
    const sizeMultiplier = 1 + (intensityRatio - 1) * 0.7;

    return {
      x: state.lightBarX + this.randomFloat(-state.lightBarWidth / 2, state.lightBarWidth / 2),
      y: this.randomFloat(0, state.height),
      vx: this.randomFloat(0.2, 1.0) * speedMultiplier,
      vy: this.randomFloat(-0.15, 0.15) * speedMultiplier,
      radius: this.randomFloat(0.4, 1) * sizeMultiplier,
      alpha: this.randomFloat(0.6, 1),
      originalAlpha: 0,
      decay: this.randomFloat(0.005, 0.025) * (2 - intensityRatio * 0.5),
      life: 1,
      time: 0,
      twinkleSpeed: this.randomFloat(0.02, 0.08) * speedMultiplier,
      twinkleAmount: this.randomFloat(0.1, 0.25),
    } satisfies RailParticle;
  }

  private updateParticle(state: TrackLaneState, particle: RailParticle) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.time += 1;
    particle.alpha =
      particle.originalAlpha * particle.life +
      Math.sin(particle.time * particle.twinkleSpeed) * particle.twinkleAmount;
    particle.life -= particle.decay;

    if (particle.x > this.w + 12 || particle.life <= 0) {
      this.resetParticle(state, particle);
    }
  }

  private resetParticle(state: TrackLaneState, particle: RailParticle) {
    const intensityRatio = state.intensity / this.baseIntensity;
    const speedMultiplier = 1 + (intensityRatio - 1) * 1.2;
    const sizeMultiplier = 1 + (intensityRatio - 1) * 0.7;

    particle.x =
      state.lightBarX + this.randomFloat(-state.lightBarWidth / 2, state.lightBarWidth / 2);
    particle.y = this.randomFloat(0, state.height);
    particle.vx = this.randomFloat(0.2, 1.0) * speedMultiplier;
    particle.vy = this.randomFloat(-0.15, 0.15) * speedMultiplier;
    particle.radius = this.randomFloat(0.4, 1) * sizeMultiplier;
    particle.alpha = this.randomFloat(0.6, 1);
    particle.originalAlpha = particle.alpha;
    particle.decay = this.randomFloat(0.005, 0.025) * (2 - intensityRatio * 0.5);
    particle.life = 1;
    particle.time = 0;
  }

  private drawParticle(state: TrackLaneState, particle: RailParticle) {
    const particleContext = this.particleContext;
    if (!particleContext || !this.gradientCanvas || particle.life <= 0) {
      return;
    }

    let fadeAlpha = 1;
    if (particle.y < state.fadeZone) {
      fadeAlpha = particle.y / state.fadeZone;
    } else if (particle.y > state.height - state.fadeZone) {
      fadeAlpha = (state.height - particle.y) / state.fadeZone;
    }

    fadeAlpha = clamp(fadeAlpha, 0, 1);
    particleContext.globalAlpha = particle.alpha * fadeAlpha;
    particleContext.drawImage(
      this.gradientCanvas,
      particle.x - particle.radius,
      state.bandTop + particle.y - particle.radius,
      particle.radius * 2,
      particle.radius * 2,
    );
  }

  private createTrackDrifter(state: TrackLaneState) {
    return {
      x: this.randomFloat(-18, this.w + 18),
      y: state.bandTop + state.height / 2,
      baseY: this.randomFloat(
        -this.motion.trackDrifterBandHeightPx / 2,
        this.motion.trackDrifterBandHeightPx / 2,
      ),
      vx: this.randomFloat(0.55, 1.8),
      radius: this.randomFloat(0.7, 1.8),
      alpha: this.randomFloat(0.22, 0.55),
      phase: this.randomFloat(0, Math.PI * 2),
      amplitude: this.randomFloat(1, 5),
      twinkleSpeed: this.randomFloat(0.0024, 0.0058),
    } satisfies TrackDrifter;
  }

  private resetDrifters(state: TrackLaneState, count: number) {
    state.drifters.length = 0;
    for (let index = 0; index < count; index += 1) {
      state.drifters.push(this.createTrackDrifter(state));
    }
  }

  private createTransitionParticle(seam: ScanSeam, strength: number) {
    const sideSign = seam.side === "right" ? 1 : -1;

    return {
      x: seam.x + sideSign * this.randomFloat(0, 12),
      y: seam.y + this.randomFloat(0, seam.height),
      vx: sideSign * this.randomFloat(0.45, 1.35 + strength * 1.1),
      vy: this.randomFloat(-0.34, 0.34) * (1 + strength * 0.28),
      radius: this.randomFloat(0.7, 1.8 + strength * 0.85),
      alpha: this.randomFloat(0.28, 0.62),
      life: 1,
      decay: this.randomFloat(0.03, 0.068),
    } satisfies TransitionParticle;
  }

  // Adapted from CodePen azZyGOp ParticleScanner for the seam renderer.
  private ensureSourceStyleSeam(snapshot: TrackScanSnapshot) {
    let state = this.sourceStyleSeams.get(snapshot.trackId);

    if (!state) {
      state = {
        particles: [],
        count: 0,
        maxParticles: 800,
        intensity: 0.8,
        fadeZone: 60,
        lightBarX: snapshot.scannerX,
        lightBarWidth: Math.max(snapshot.scannerWidth, 3),
        bandTop: snapshot.scannerTop,
        height: snapshot.scannerHeight || this.motion.scannerHeight,
        scanningActive: false,
        baseIntensity: 0.8,
        baseMaxParticles: 800,
        baseFadeZone: 60,
        scanTargetIntensity: 1.8,
        scanTargetParticles: 2500,
        scanTargetFadeZone: 35,
        currentIntensity: 0.8,
        currentMaxParticles: 800,
        currentFadeZone: 60,
        currentGlowIntensity: 1,
        transitionSpeed: 0.05,
        seamSide: snapshot.seams[0]?.side ?? 'right',
      };

      this.sourceStyleSeams.set(snapshot.trackId, state);
    }

    state.bandTop = snapshot.scannerTop;
    state.height = snapshot.scannerHeight || this.motion.scannerHeight;
    state.lightBarX = snapshot.scannerX;
    state.lightBarWidth = Math.max(snapshot.scannerWidth, 3);
    state.scanningActive = snapshot.activeCount > 0;
    state.seamSide = snapshot.seams[0]?.side ?? state.seamSide;

    if (state.count === 0) {
      for (let index = 0; index < state.maxParticles; index += 1) {
        const particle = this.createSourceStyleParticle(state);
        particle.originalAlpha = particle.alpha;
        particle.startX = particle.x;
        state.particles.push(particle);
        state.count += 1;
      }
    }

    return state;
  }

  private createSourceStyleParticle(state: SourceStyleSeamState) {
    const intensityRatio = state.intensity / state.baseIntensity;
    const speedMultiplier = 1 + (intensityRatio - 1) * 1.2;
    const sizeMultiplier = 1 + (intensityRatio - 1) * 0.7;
    const sideSign = state.seamSide === "right" ? 1 : -1;
    const offsetMin = state.seamSide === "right" ? 0 : -12;
    const offsetMax = state.seamSide === "right" ? 12 : 0;

    return {
      x: state.lightBarX + this.randomFloat(offsetMin, offsetMax),
      y: this.randomFloat(0, state.height),
      vx: sideSign * this.randomFloat(0.2, 1.0) * speedMultiplier,
      vy: this.randomFloat(-0.15, 0.15) * speedMultiplier,
      radius: this.randomFloat(0.4, 1) * sizeMultiplier,
      alpha: this.randomFloat(0.6, 1),
      originalAlpha: 0,
      decay: this.randomFloat(0.005, 0.025) * (2 - intensityRatio * 0.5),
      life: 1,
      time: 0,
      startX: 0,
      twinkleSpeed: this.randomFloat(0.02, 0.08) * speedMultiplier,
      twinkleAmount: this.randomFloat(0.1, 0.25),
    } satisfies SourceStyleSeamParticle;
  }

  private updateSourceStyleParticle(
    state: SourceStyleSeamState,
    particle: SourceStyleSeamParticle,
  ) {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.time += 1;
    particle.alpha =
      particle.originalAlpha * particle.life +
      Math.sin(particle.time * particle.twinkleSpeed) * particle.twinkleAmount;
    particle.life -= particle.decay;

    const isOutOfBounds =
      state.seamSide === "right" ? particle.x > this.w + 10 : particle.x < -10;

    if (isOutOfBounds || particle.life <= 0) {
      this.resetSourceStyleParticle(state, particle);
    }
  }

  private resetSourceStyleParticle(
    state: SourceStyleSeamState,
    particle: SourceStyleSeamParticle,
  ) {
    const intensityRatio = state.intensity / state.baseIntensity;
    const speedMultiplier = 1 + (intensityRatio - 1) * 1.2;
    const sizeMultiplier = 1 + (intensityRatio - 1) * 0.7;
    const sideSign = state.seamSide === "right" ? 1 : -1;
    const offsetMin = state.seamSide === "right" ? 0 : -12;
    const offsetMax = state.seamSide === "right" ? 12 : 0;

    particle.x = state.lightBarX + this.randomFloat(offsetMin, offsetMax);
    particle.y = this.randomFloat(0, state.height);
    particle.vx = sideSign * this.randomFloat(0.2, 1.0) * speedMultiplier;
    particle.vy = this.randomFloat(-0.15, 0.15) * speedMultiplier;
    particle.radius = this.randomFloat(0.4, 1) * sizeMultiplier;
    particle.alpha = this.randomFloat(0.6, 1);
    particle.originalAlpha = particle.alpha;
    particle.decay = this.randomFloat(0.005, 0.025) * (2 - intensityRatio * 0.5);
    particle.life = 1;
    particle.time = 0;
    particle.startX = particle.x;
  }

  private drawSourceStyleParticle(
    state: SourceStyleSeamState,
    particle: SourceStyleSeamParticle,
    targetContext: CanvasRenderingContext2D,
  ) {
    const sourceGradientCanvas = this.sourceGradientCanvas;
    if (!sourceGradientCanvas || particle.life <= 0) {
      return;
    }

    let fadeAlpha = 1;
    if (particle.y < state.fadeZone) {
      fadeAlpha = particle.y / state.fadeZone;
    } else if (particle.y > state.height - state.fadeZone) {
      fadeAlpha = (state.height - particle.y) / state.fadeZone;
    }

    fadeAlpha = clamp(fadeAlpha, 0, 1);
    targetContext.globalAlpha = particle.alpha * fadeAlpha;
    targetContext.drawImage(
      sourceGradientCanvas,
      particle.x - particle.radius,
      state.bandTop + particle.y - particle.radius,
      particle.radius * 2,
      particle.radius * 2,
    );
  }

  private drawSourceStyleLightBar(
    state: SourceStyleSeamState,
    targetContext: CanvasRenderingContext2D,
  ) {
    const verticalGradient = targetContext.createLinearGradient(
      0,
      state.bandTop,
      0,
      state.bandTop + state.height,
    );
    verticalGradient.addColorStop(0, "rgba(255, 255, 255, 0)");
    verticalGradient.addColorStop(
      clamp(state.fadeZone / Math.max(state.height, 1), 0, 1),
      "rgba(255, 255, 255, 1)",
    );
    verticalGradient.addColorStop(
      clamp(1 - state.fadeZone / Math.max(state.height, 1), 0, 1),
      "rgba(255, 255, 255, 1)",
    );
    verticalGradient.addColorStop(1, "rgba(255, 255, 255, 0)");

    targetContext.save();
    targetContext.globalCompositeOperation = "lighter";

    const targetGlowIntensity = state.scanningActive ? 3.5 : 1;
    state.currentGlowIntensity +=
      (targetGlowIntensity - state.currentGlowIntensity) * state.transitionSpeed;
    const glowIntensity = state.currentGlowIntensity;
    const lineWidth = state.lightBarWidth;
    const glow1Alpha = state.scanningActive ? 1 : 0.8;
    const glow2Alpha = state.scanningActive ? 0.8 : 0.6;
    const glow3Alpha = state.scanningActive ? 0.6 : 0.4;

    const coreGradient = targetContext.createLinearGradient(
      state.lightBarX - lineWidth / 2,
      0,
      state.lightBarX + lineWidth / 2,
      0,
    );
    coreGradient.addColorStop(0, "rgba(255, 255, 255, 0)");
    coreGradient.addColorStop(0.3, `rgba(255, 255, 255, ${0.9 * glowIntensity})`);
    coreGradient.addColorStop(0.5, `rgba(255, 255, 255, ${1 * glowIntensity})`);
    coreGradient.addColorStop(0.7, `rgba(255, 255, 255, ${0.9 * glowIntensity})`);
    coreGradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    targetContext.globalAlpha = 1;
    targetContext.fillStyle = coreGradient;
    targetContext.beginPath();
    targetContext.roundRect(
      state.lightBarX - lineWidth / 2,
      state.bandTop,
      lineWidth,
      state.height,
      15,
    );
    targetContext.fill();

    const glow1Gradient = targetContext.createLinearGradient(
      state.lightBarX - lineWidth * 2,
      0,
      state.lightBarX + lineWidth * 2,
      0,
    );
    glow1Gradient.addColorStop(0, "rgba(139, 92, 246, 0)");
    glow1Gradient.addColorStop(0.5, `rgba(196, 181, 253, ${0.8 * glowIntensity})`);
    glow1Gradient.addColorStop(1, "rgba(139, 92, 246, 0)");
    targetContext.globalAlpha = glow1Alpha;
    targetContext.fillStyle = glow1Gradient;
    targetContext.beginPath();
    targetContext.roundRect(
      state.lightBarX - lineWidth * 2,
      state.bandTop,
      lineWidth * 4,
      state.height,
      25,
    );
    targetContext.fill();

    const glow2Gradient = targetContext.createLinearGradient(
      state.lightBarX - lineWidth * 4,
      0,
      state.lightBarX + lineWidth * 4,
      0,
    );
    glow2Gradient.addColorStop(0, "rgba(139, 92, 246, 0)");
    glow2Gradient.addColorStop(0.5, `rgba(139, 92, 246, ${0.4 * glowIntensity})`);
    glow2Gradient.addColorStop(1, "rgba(139, 92, 246, 0)");
    targetContext.globalAlpha = glow2Alpha;
    targetContext.fillStyle = glow2Gradient;
    targetContext.beginPath();
    targetContext.roundRect(
      state.lightBarX - lineWidth * 4,
      state.bandTop,
      lineWidth * 8,
      state.height,
      35,
    );
    targetContext.fill();

    if (state.scanningActive) {
      const glow3Gradient = targetContext.createLinearGradient(
        state.lightBarX - lineWidth * 8,
        0,
        state.lightBarX + lineWidth * 8,
        0,
      );
      glow3Gradient.addColorStop(0, "rgba(139, 92, 246, 0)");
      glow3Gradient.addColorStop(0.5, "rgba(139, 92, 246, 0.2)");
      glow3Gradient.addColorStop(1, "rgba(139, 92, 246, 0)");
      targetContext.globalAlpha = glow3Alpha;
      targetContext.fillStyle = glow3Gradient;
      targetContext.beginPath();
      targetContext.roundRect(
        state.lightBarX - lineWidth * 8,
        state.bandTop,
        lineWidth * 16,
        state.height,
        45,
      );
      targetContext.fill();
    }

    targetContext.globalCompositeOperation = "destination-in";
    targetContext.globalAlpha = 1;
    targetContext.fillStyle = verticalGradient;
    targetContext.fillRect(0, state.bandTop, this.w, state.height);
    targetContext.restore();
  }

  private renderSourceStyleSeam(
    snapshot: TrackScanSnapshot,
    targetContext: CanvasRenderingContext2D,
  ) {
    const state = this.ensureSourceStyleSeam(snapshot);
    const targetIntensity = state.scanningActive
      ? state.scanTargetIntensity
      : state.baseIntensity;
    const targetMaxParticles = state.scanningActive
      ? state.scanTargetParticles
      : state.baseMaxParticles;
    const targetFadeZone = state.scanningActive
      ? state.scanTargetFadeZone
      : state.baseFadeZone;
    state.currentIntensity += (targetIntensity - state.currentIntensity) * state.transitionSpeed;
    state.currentMaxParticles +=
      (targetMaxParticles - state.currentMaxParticles) * state.transitionSpeed;
    state.currentFadeZone += (targetFadeZone - state.currentFadeZone) * state.transitionSpeed;
    state.intensity = state.currentIntensity;
    state.maxParticles = Math.floor(state.currentMaxParticles);
    state.fadeZone = state.currentFadeZone;

    this.drawSourceStyleLightBar(state, targetContext);

    targetContext.globalCompositeOperation = "lighter";
    for (let index = 0; index < state.count; index += 1) {
      const particle = state.particles[index];
      if (!particle) {
        continue;
      }
      this.updateSourceStyleParticle(state, particle);
      this.drawSourceStyleParticle(state, particle, targetContext);
    }

    const currentIntensity = state.intensity;
    const currentMaxParticles = state.maxParticles;
    if (Math.random() < currentIntensity && state.count < currentMaxParticles) {
      const particle = this.createSourceStyleParticle(state);
      particle.originalAlpha = particle.alpha;
      particle.startX = particle.x;
      state.particles.push(particle);
      state.count += 1;
    }

    const intensityRatio = state.intensity / state.baseIntensity;
    if (intensityRatio > 1.1 && Math.random() < (intensityRatio - 1.0) * 1.2) {
      const particle = this.createSourceStyleParticle(state);
      particle.originalAlpha = particle.alpha;
      particle.startX = particle.x;
      state.particles.push(particle);
      state.count += 1;
    }
    if (intensityRatio > 1.3 && Math.random() < (intensityRatio - 1.3) * 1.4) {
      const particle = this.createSourceStyleParticle(state);
      particle.originalAlpha = particle.alpha;
      particle.startX = particle.x;
      state.particles.push(particle);
      state.count += 1;
    }
    if (intensityRatio > 1.5 && Math.random() < (intensityRatio - 1.5) * 1.8) {
      const particle = this.createSourceStyleParticle(state);
      particle.originalAlpha = particle.alpha;
      particle.startX = particle.x;
      state.particles.push(particle);
      state.count += 1;
    }
    if (intensityRatio > 2 && Math.random() < (intensityRatio - 2.0) * 2.0) {
      const particle = this.createSourceStyleParticle(state);
      particle.originalAlpha = particle.alpha;
      particle.startX = particle.x;
      state.particles.push(particle);
      state.count += 1;
    }
    if (state.count > currentMaxParticles + 200) {
      const excessCount = Math.min(15, state.count - currentMaxParticles);
      for (let index = 0; index < excessCount; index += 1) {
        state.particles.pop();
      }
      state.count = state.particles.length;
    }
  }

  private drawLightBar(state: TrackLaneState) {
    const particleContext = this.particleContext;
    if (!particleContext) {
      return;
    }

    const lineWidth = Math.max(state.lightBarWidth, 1);
    const intensityRatio = clamp(
      (state.intensity - this.baseIntensity) /
        Math.max(this.scanTargetIntensity - this.baseIntensity, 0.001),
      0,
      1,
    );
    const glowBoost = 1 + intensityRatio * 0.18;
    const coreAlpha = 0.86 + intensityRatio * 0.08;
    const glowAlpha = 0.38 + intensityRatio * 0.18;
    const bloomAlpha = 0.16 + intensityRatio * 0.1;
    const verticalGradient = particleContext.createLinearGradient(
      0,
      state.bandTop,
      0,
      state.bandTop + state.height,
    );
    verticalGradient.addColorStop(0, "rgba(255,255,255,0)");
    verticalGradient.addColorStop(0.16, "rgba(255,255,255,0.88)");
    verticalGradient.addColorStop(0.5, "rgba(243,214,255,1)");
    verticalGradient.addColorStop(0.84, "rgba(255,255,255,0.88)");
    verticalGradient.addColorStop(1, "rgba(255,255,255,0)");

    particleContext.save();
    particleContext.globalCompositeOperation = "lighter";

    particleContext.globalAlpha = coreAlpha;
    particleContext.fillStyle = verticalGradient;
    particleContext.fillRect(
      state.lightBarX - lineWidth / 2,
      state.bandTop,
      lineWidth,
      state.height,
    );

    const innerGlow = particleContext.createLinearGradient(
      state.lightBarX - lineWidth * 1.3,
      0,
      state.lightBarX + lineWidth * 1.3,
      0,
    );
    innerGlow.addColorStop(0, "rgba(197, 92, 255, 0)");
    innerGlow.addColorStop(0.5, "rgba(220, 154, 255, 0.34)");
    innerGlow.addColorStop(1, "rgba(197, 92, 255, 0)");
    particleContext.globalAlpha = glowAlpha * glowBoost;
    particleContext.fillStyle = innerGlow;
    particleContext.beginPath();
    particleContext.roundRect(
      state.lightBarX - lineWidth * 2,
      state.bandTop,
      lineWidth * 4,
      state.height,
      36,
    );
    particleContext.fill();

    const outerGlow = particleContext.createLinearGradient(
      state.lightBarX - lineWidth * 6,
      0,
      state.lightBarX + lineWidth * 6,
      0,
    );
    outerGlow.addColorStop(0, "rgba(139, 92, 246, 0)");
    outerGlow.addColorStop(0.5, "rgba(139, 92, 246, 0.2)");
    outerGlow.addColorStop(1, "rgba(139, 92, 246, 0)");
    particleContext.globalAlpha = bloomAlpha * glowBoost;
    particleContext.fillStyle = outerGlow;
    particleContext.beginPath();
    particleContext.roundRect(
      state.lightBarX - lineWidth * 8,
      state.bandTop,
      lineWidth * 16,
      state.height,
      45,
    );
    particleContext.fill();

    particleContext.globalCompositeOperation = "destination-in";
    particleContext.globalAlpha = 1;
    particleContext.fillStyle = verticalGradient;
    particleContext.fillRect(0, state.bandTop, this.w, state.height);
    particleContext.restore();
  }

  private renderSourceStyleTransition(
    snapshot: TrackScanSnapshot,
    targetContext: CanvasRenderingContext2D,
  ) {
    const transitionSprite = this.sourceGradientCanvas ?? this.gradientCanvas;
    if (!transitionSprite) {
      return;
    }

    const state = this.ensureLaneState(snapshot);

    const activity = clamp(snapshot.activeCount * 0.24 + snapshot.maxProgress * 0.64, 0, 1);

    snapshot.seams.forEach((seam) => {
      const seamActivity = Math.max(activity, 0.42);
      const emissionRate = Math.round(
        (0.14 + seam.progress * 0.56) * seamActivity * this.motion.transitionBurstStrength,
      );

      for (let index = 0; index < emissionRate; index += 1) {
        if (state.transitionParticles.length < this.motion.transitionParticleCount * 2) {
          state.transitionParticles.push(this.createTransitionParticle(seam, seamActivity));
        }
      }

      targetContext.save();
      targetContext.globalCompositeOperation = "lighter";
      const seamGlowWidth = 2.4 + seamActivity * 2 + seam.flash * 1.2;
      const glowStart = seam.side === "right" ? seam.x : seam.x - seamGlowWidth;
      const glowEnd = seam.side === "right" ? seam.x + seamGlowWidth : seam.x;
      const glow = targetContext.createLinearGradient(glowStart, 0, glowEnd, 0);
      if (seam.side === "right") {
        glow.addColorStop(0, `rgba(228, 196, 255, ${0.1 + seamActivity * 0.08})`);
        glow.addColorStop(1, "rgba(176, 80, 255, 0)");
      } else {
        glow.addColorStop(0, "rgba(176, 80, 255, 0)");
        glow.addColorStop(1, `rgba(228, 196, 255, ${0.1 + seamActivity * 0.08})`);
      }
      targetContext.fillStyle = glow;
      targetContext.fillRect(glowStart, seam.y - 1, seamGlowWidth, seam.height + 2);

      if (seam.flash > 0.01) {
        const flashWidth = 3 + seam.flash * 4;
        const flashStart = seam.side === "right" ? seam.x : seam.x - flashWidth;
        const flashEnd = seam.side === "right" ? seam.x + flashWidth : seam.x;
        const flash = targetContext.createLinearGradient(flashStart, 0, flashEnd, 0);
        if (seam.side === "right") {
          flash.addColorStop(0, `rgba(255, 240, 255, ${seam.flash * 0.14})`);
          flash.addColorStop(1, "rgba(255, 236, 255, 0)");
        } else {
          flash.addColorStop(0, "rgba(255, 236, 255, 0)");
          flash.addColorStop(1, `rgba(255, 240, 255, ${seam.flash * 0.14})`);
        }
        targetContext.fillStyle = flash;
        targetContext.fillRect(flashStart, seam.y - 1, flashWidth, seam.height + 2);
      }

      targetContext.restore();
    });

    for (let index = state.transitionParticles.length - 1; index >= 0; index -= 1) {
      const particle = state.transitionParticles[index];
      particle.x += particle.vx;
      particle.y += particle.vy;
      particle.life -= particle.decay;

      if (particle.life <= 0) {
        state.transitionParticles.splice(index, 1);
        continue;
      }

      targetContext.save();
      targetContext.globalCompositeOperation = "lighter";
      targetContext.globalAlpha = particle.alpha * particle.life;
      targetContext.drawImage(
        transitionSprite,
        particle.x - particle.radius * 4,
        particle.y - particle.radius * 4,
        particle.radius * 8,
        particle.radius * 8,
      );
      targetContext.restore();
    }
  }

  private renderTransition(snapshots: TrackScanSnapshot[]) {
    const scannerContext = this.scannerContext;
    const seamPassContext = this.seamPassContext;
    if (!scannerContext || !seamPassContext) {
      return;
    }

    scannerContext.clearRect(0, 0, this.w, this.viewportHeight);
    snapshots.forEach((snapshot) => {
      seamPassContext.globalCompositeOperation = "source-over";
      seamPassContext.globalAlpha = 1;
      seamPassContext.clearRect(0, 0, this.w, this.viewportHeight);
      this.renderSourceStyleSeam(snapshot, seamPassContext);
      this.renderSourceStyleTransition(snapshot, seamPassContext);
      scannerContext.globalCompositeOperation = "source-over";
      scannerContext.globalAlpha = 1;
      scannerContext.drawImage(this.seamPassCanvas, 0, 0, this.w, this.viewportHeight);
    });
  }

  private animate = () => {
    const particleContext = this.particleContext;
    const scannerContext = this.scannerContext;
    if (!particleContext || !scannerContext) {
      return;
    }

    const snapshots = this.getSnapshots().filter(
      (snapshot) => snapshot.scannerWidth > 0 && snapshot.scannerHeight > 0,
    );
    particleContext.globalCompositeOperation = "source-over";
    particleContext.clearRect(0, 0, this.w, this.viewportHeight);

    if (snapshots.length === 0) {
      scannerContext.clearRect(0, 0, this.w, this.viewportHeight);
      this.frame = window.requestAnimationFrame(this.animate);
      return;
    }

    const time = performance.now();

    snapshots.forEach((snapshot) => {
      this.ensureLaneState(snapshot);
    });

    const drifterCanvas = this.drifterCanvas;
    if (drifterCanvas) {
      snapshots.forEach((snapshot) => {
        const state = this.laneStates.get(snapshot.trackId);
        if (!state) {
          return;
        }

        for (const drifter of state.drifters) {
          drifter.x += drifter.vx;
          if (drifter.x > this.w + 36) {
            Object.assign(drifter, this.createTrackDrifter(state), { x: -42 });
          }

          const driftY =
            state.bandTop +
            state.height / 2 +
            drifter.baseY +
            Math.sin(time * drifter.twinkleSpeed + drifter.phase) * drifter.amplitude;
          const twinkle =
            0.84 + (Math.sin(time * drifter.twinkleSpeed + drifter.phase) + 1) * 0.22;
          const size = drifter.radius * 3.1;
          particleContext.save();
          particleContext.globalCompositeOperation = "lighter";
          particleContext.globalAlpha = drifter.alpha * twinkle;
          particleContext.drawImage(
            drifterCanvas,
            drifter.x - size / 2,
            driftY - size / 2,
            size,
            size,
          );
          particleContext.restore();
        }
      });
    }

    this.renderTransition(snapshots);
    this.frame = window.requestAnimationFrame(this.animate);
  };
}








