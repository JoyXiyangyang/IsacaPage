import { clamp } from "@/lib/scroll-motion";
import type { MotionConfig, ShowcaseSurfaceConfig } from "@/src/config";

type ShowcaseMotion = MotionConfig["showcase"];
type ShowcaseTrackMotion = ShowcaseMotion["tracks"][number];

export type DragDirection = -1 | 1;
export type SeamSide = "left" | "right";

export type ScanSeam = {
  x: number;
  y: number;
  height: number;
  progress: number;
  flash: number;
  side: SeamSide;
};

export type TrackScanSnapshot = {
  trackId: string;
  activeCount: number;
  maxProgress: number;
  scannerX: number;
  scannerTop: number;
  scannerWidth: number;
  scannerHeight: number;
  seams: ScanSeam[];
};

type CardScanState = {
  hasCrossed: boolean;
  flash: number;
};

export type TrackStreamControllerOptions = {
  trackId: string;
  defaultDirection: DragDirection;
  viewport: HTMLDivElement;
  cardLine: HTMLDivElement;
  cycleWidthNode: HTMLDivElement;
  scanner: HTMLDivElement;
  cards: HTMLAnchorElement[];
  asciiNodes: HTMLPreElement[];
  surfaces: ShowcaseSurfaceConfig[];
  asciiRevealSide: ShowcaseTrackMotion["asciiRevealSide"];
  seamSide: SeamSide;
  motion: ShowcaseMotion;
  reducedMotion: boolean;
  onSnapshotChange: (snapshot: TrackScanSnapshot) => void;
};

export const STREAM_REPEAT_COUNT = 5;
export const STREAM_CENTER_INDEX = Math.floor(STREAM_REPEAT_COUNT / 2);
const DRAG_CLICK_THRESHOLD_PX = 10;

function normalizeCodeToken(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function hashString(value: string) {
  let hash = 0;

  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) % 2147483647;
  }

  return hash || 1;
}

function createSeededRandom(seedValue: string) {
  let seed = hashString(seedValue);

  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}

function buildCodeLibrary(surface: ShowcaseSurfaceConfig) {
  const variantTokens = {
    "mist-white": ["surface.theme = mist_white", "flare.diffuse = silk"],
    "split-band": ["surface.theme = split_band", "panel.band = anchored"],
    "blue-orb": ["surface.theme = blue_orb", "orb.channel = high"],
    "sunrise-fade": ["surface.theme = sunrise_fade", "gradient.warmth = lifted"],
    "ember-black": ["surface.theme = ember_black", "thermal.edge = active"],
    "obsidian-top": ["surface.theme = obsidian_top", "top.band = dense"],
    "platinum-mono": ["surface.theme = platinum_mono", "finish.brushed = true"],
    "ice-halo": ["surface.theme = ice_halo", "halo.edge = cool"],
  } as const;

  const header = [
    "// compiled preview • scanner demo",
    "/* generated for visual effect – not executed */",
    "const SCAN_WIDTH = 8;",
    "const FADE_ZONE = 35;",
    "const MAX_PARTICLES = 2500;",
    "const TRANSITION = 0.05;",
  ];
  const helpers = [
    "function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }",
    "function lerp(a, b, t) { return a + (b - a) * t; }",
    "const now = () => performance.now();",
    "function rng(min, max) { return Math.random() * (max - min) + min; }",
    "class Particle { constructor(x, y, vx, vy, r, a) { this.x = x; this.y = y; } }",
  ];
  const scannerBlock = [
    ...variantTokens[surface.variant],
    `accent=${surface.palette.accent}`,
    `glow=${surface.palette.glow}`,
    `code=${surface.palette.code}`,
    "scanner.active = true",
    "scanner.lightBarX = window.innerWidth / 2",
    "scanner.fadeZone = 35",
    "scanner.glow += 0.01",
  ];
  const loopBlock = [
    ...surface.codeRows.map(normalizeCodeToken),
    normalizeCodeToken(surface.serial),
    "particle.field = live",
    "transcode.edge = open",
    "ctx.globalCompositeOperation = 'lighter'",
    "render.card(surface)",
    "requestAnimationFrame(loop)",
  ];
  const misc = [
    "const state = { intensity: 1.2, particles: MAX_PARTICLES };",
    "const bounds = { w: window.innerWidth, h: 300 };",
    "const gradient = document.createElement('canvas');",
    "const ctx = gradient.getContext('2d');",
    "ctx.globalCompositeOperation = 'lighter';",
    "// ascii overlay is masked with a 3-phase gradient",
  ];

  return [...header, ...helpers, ...scannerBlock, ...loopBlock, ...misc];
}

function calculateCodeDimensions(node: HTMLElement) {
  const computedStyle = window.getComputedStyle(node);
  const fontSize = Number.parseFloat(computedStyle.fontSize) || 11;
  const lineHeight = Number.parseFloat(computedStyle.lineHeight) || 13;
  const paddingX =
    (Number.parseFloat(computedStyle.paddingLeft) || 0) +
    (Number.parseFloat(computedStyle.paddingRight) || 0);
  const paddingY =
    (Number.parseFloat(computedStyle.paddingTop) || 0) +
    (Number.parseFloat(computedStyle.paddingBottom) || 0);
  const contentWidth = Math.max(1, node.clientWidth - paddingX);
  const contentHeight = Math.max(1, node.clientHeight - paddingY);
  const charWidth = 6;
  const width = Math.max(32, Math.floor(contentWidth / charWidth));
  const height = Math.max(14, Math.floor(contentHeight / lineHeight));

  return { width, height, fontSize, lineHeight };
}

function generateCode(surface: ShowcaseSurfaceConfig, width: number, height: number) {
  const library = buildCodeLibrary(surface).map(normalizeCodeToken).filter(Boolean);
  const random = createSeededRandom(`${surface.serial}:${surface.variant}`);
  const totalChars = width * height;
  let flow = library.join(" ").replace(/\s+/g, " ").trim();

  while (flow.length < totalChars + width) {
    const extra = library[Math.floor(random() * library.length)] ?? surface.serial;
    flow += ` ${extra}`;
  }

  let output = "";
  let offset = 0;

  for (let row = 0; row < height; row += 1) {
    let line = flow.slice(offset, offset + width);
    if (line.length < width) {
      line = line + " ".repeat(width - line.length);
    }
    output += line + (row < height - 1 ? "\n" : "");
    offset += width;
  }

  return output;
}


export class TrackStreamController {
  private readonly trackId: string;
  private readonly defaultDirection: DragDirection;
  private readonly viewport: HTMLDivElement;
  private readonly cardLine: HTMLDivElement;
  private readonly cycleWidthNode: HTMLDivElement;
  private readonly scanner: HTMLDivElement;
  private readonly cards: HTMLAnchorElement[];
  private readonly asciiNodes: HTMLPreElement[];
  private readonly surfaces: ShowcaseSurfaceConfig[];
  private readonly asciiRevealSide: ShowcaseTrackMotion["asciiRevealSide"];
  private readonly seamSide: ScanSeam["side"];
  private readonly motion: ShowcaseMotion;
  private readonly reducedMotion: boolean;
  private readonly onSnapshotChange: (snapshot: TrackScanSnapshot) => void;
  private readonly cardStates: CardScanState[] = [];
  private frame = 0;
  private cycleWidth = 0;
  private position = 0;
  private velocity = 0;
  private direction: DragDirection;
  private isAnimating = true;
  private isDragging = false;
  private isPointerPending = false;
  private pendingPointerStartX: number | null = null;
  private lastTime = performance.now();
  private lastPointerX = 0;
  private pointerVelocity = 0;
  private dragDistance = 0;
  private suppressClick = false;
  private readonly handleResize = () => {
    this.calculateDimensions();
    this.syncAsciiContent();
    this.updateCardPosition(0);
  };

  constructor(options: TrackStreamControllerOptions) {
    this.trackId = options.trackId;
    this.defaultDirection = options.defaultDirection;
    this.viewport = options.viewport;
    this.cardLine = options.cardLine;
    this.cycleWidthNode = options.cycleWidthNode;
    this.scanner = options.scanner;
    this.cards = options.cards;
    this.asciiNodes = options.asciiNodes;
    this.surfaces = options.surfaces;
    this.asciiRevealSide = options.asciiRevealSide;
    this.seamSide = options.seamSide;
    this.motion = options.motion;
    this.reducedMotion = options.reducedMotion;
    this.onSnapshotChange = options.onSnapshotChange;
    this.direction = this.defaultDirection;
    this.velocity = this.motion.streamBaseSpeed;

    this.calculateDimensions();
    this.syncAsciiContent();
    this.position = this.cycleWidth > 0 ? -this.cycleWidth * STREAM_CENTER_INDEX : 0;
    this.updateCardPosition(0);
    window.addEventListener("resize", this.handleResize);
    this.frame = window.requestAnimationFrame(this.animate);
  }

  beginPointer(clientX: number) {
    this.isPointerPending = true;
    this.pendingPointerStartX = clientX;
    this.lastPointerX = clientX;
    this.pointerVelocity = 0;
    this.dragDistance = 0;
    this.suppressClick = false;
  }

  movePointer(clientX: number) {
    if (this.isPointerPending && !this.isDragging) {
      const dragDistance = Math.abs(clientX - (this.pendingPointerStartX ?? clientX));
      if (dragDistance > DRAG_CLICK_THRESHOLD_PX) {
        this.activateDrag(clientX, dragDistance);
      } else {
        return false;
      }
    }

    if (!this.isDragging) {
      return false;
    }

    this.onDrag(clientX);
    return true;
  }

  endPointer() {
    this.isPointerPending = false;
    this.pendingPointerStartX = null;

    if (!this.isDragging) {
      this.suppressClick = false;
      return;
    }

    this.endDrag();
  }

  private activateDrag(clientX: number, initialDragDistance: number) {
    this.isPointerPending = false;
    this.isDragging = true;
    this.isAnimating = false;
    this.pointerVelocity = 0;
    this.dragDistance = initialDragDistance;
    this.suppressClick = initialDragDistance > DRAG_CLICK_THRESHOLD_PX;

    const transform = window.getComputedStyle(this.cardLine).transform;
    if (transform !== "none") {
      const matrix = new DOMMatrix(transform);
      this.position = matrix.m41;
    }

    this.lastPointerX = this.pendingPointerStartX ?? clientX;
    this.pendingPointerStartX = null;
    this.cardLine.classList.add("dragging");
  }

  private onDrag(clientX: number) {
    if (!this.isDragging) {
      return;
    }

    const deltaX = clientX - this.lastPointerX;
    this.position += deltaX;
    this.pointerVelocity = deltaX * 60;
    this.lastPointerX = clientX;
    this.dragDistance += Math.abs(deltaX);
    this.suppressClick = this.dragDistance > DRAG_CLICK_THRESHOLD_PX;
    this.updateCardPosition(0);
  }

  private endDrag() {
    if (!this.isDragging) {
      return;
    }

    this.isDragging = false;
    this.cardLine.classList.remove("dragging");

    if (Math.abs(this.pointerVelocity) > this.motion.streamMinCruiseSpeed) {
      this.velocity = clamp(
        Math.abs(this.pointerVelocity),
        this.motion.streamMinCruiseSpeed,
        this.motion.streamMaxReleaseSpeed,
      );
      this.direction = this.pointerVelocity > 0 ? 1 : -1;
    } else {
      this.velocity = Math.max(
        this.motion.streamBaseSpeed,
        this.motion.streamMinCruiseSpeed,
      );
    }

    this.isAnimating = !this.reducedMotion;
  }
  consumeClickSuppression() {
    const shouldSuppress = this.suppressClick;
    this.suppressClick = false;
    return shouldSuppress;
  }

  destroy() {
    window.cancelAnimationFrame(this.frame);
    window.removeEventListener("resize", this.handleResize);
  }

  private calculateDimensions() {
    const lineStyle = window.getComputedStyle(this.cardLine);
    const lineGap =
      Number.parseFloat(lineStyle.columnGap || lineStyle.gap || "0") || 0;

    this.cycleWidth = this.cycleWidthNode.offsetWidth + lineGap;
    if (!Number.isFinite(this.cycleWidth) || this.cycleWidth <= 0) {
      this.cycleWidth = this.cardLine.scrollWidth / STREAM_REPEAT_COUNT;
    }
    if (!Number.isFinite(this.cycleWidth) || this.cycleWidth <= 0) {
      this.cycleWidth = this.cardLine.scrollWidth;
    }
  }

  private syncAsciiContent() {
    this.asciiNodes.forEach((node, index) => {
      const surface = this.surfaces[index];
      if (!node || !surface) {
        return;
      }

      const { width, height } = calculateCodeDimensions(node);
      node.textContent = generateCode(surface, width, height);
    });
  }

  private animate = (time: number) => {
    const deltaTime = Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;

    if (this.isAnimating && !this.isDragging && !this.reducedMotion) {
      if (this.velocity > this.motion.streamMinCruiseSpeed) {
        this.velocity *= this.motion.dragFriction;
      } else {
        this.velocity = Math.max(this.motion.streamMinCruiseSpeed, this.velocity);
      }

      this.position += this.velocity * this.direction * deltaTime;
    }

    this.updateCardPosition(deltaTime);
    this.frame = window.requestAnimationFrame(this.animate);
  };

  private updateCardPosition(deltaTime: number) {
    if (this.cycleWidth > 0) {
      const minWrap = -this.cycleWidth * (STREAM_CENTER_INDEX + 1);
      const maxWrap = -this.cycleWidth * (STREAM_CENTER_INDEX - 1);

      while (this.position <= minWrap) {
        this.position += this.cycleWidth;
      }
      while (this.position > maxWrap) {
        this.position -= this.cycleWidth;
      }
    }

    this.cardLine.style.transform = `translateX(${this.position}px)`;
    this.updateCardClipping(deltaTime);
  }

  private setClipVars(
    wrapper: HTMLAnchorElement,
    values: {
      normalLeft: number;
      normalRight: number;
      asciiLeft: number;
      asciiRight: number;
      scanPosition: number;
      scanned: boolean;
      active: boolean;
      flash: number;
    },
  ) {
    wrapper.style.setProperty("--normal-clip-left", `${values.normalLeft}%`);
    wrapper.style.setProperty("--normal-clip-right", `${values.normalRight}%`);
    wrapper.style.setProperty("--ascii-clip-left", `${values.asciiLeft}%`);
    wrapper.style.setProperty("--ascii-clip-right", `${values.asciiRight}%`);
    wrapper.style.setProperty("--scan-line-position", `${values.scanPosition}%`);
    wrapper.style.setProperty("--scan-active", values.active ? "1" : "0");
    wrapper.style.setProperty("--scan-flash", values.flash.toFixed(3));
    wrapper.dataset.scanned = values.scanned ? "true" : "false";
    wrapper.dataset.seamSide = this.seamSide;
  }

  private applyResetState(wrapper: HTMLAnchorElement) {
    if (this.asciiRevealSide === "right") {
      this.setClipVars(wrapper, {
        normalLeft: 0,
        normalRight: 0,
        asciiLeft: 100,
        asciiRight: 0,
        scanPosition: 0,
        scanned: false,
        active: false,
        flash: 0,
      });
      return;
    }

    this.setClipVars(wrapper, {
      normalLeft: 0,
      normalRight: 0,
      asciiLeft: 0,
      asciiRight: 100,
      scanPosition: 100,
      scanned: false,
      active: false,
      flash: 0,
    });
  }

  private updateCardClipping(deltaTime: number) {
    const scannerRect = this.scanner.getBoundingClientRect();
    const viewportRect = this.viewport.getBoundingClientRect();
    const scannerX = scannerRect.left - viewportRect.left + scannerRect.width / 2;
    const scannerLeft = scannerX - scannerRect.width / 2;
    const scannerRight = scannerX + scannerRect.width / 2;
    const scannerWidth = Math.max(scannerRect.width, 1);
    const scannerHeight = Math.max(scannerRect.height, this.motion.scannerHeight);
    let maxProgress = 0;
    const seams: ScanSeam[] = [];

    this.cards.forEach((wrapper, index) => {
      const rect = wrapper.getBoundingClientRect();
      const cardLeft = rect.left - viewportRect.left;
      const cardRight = rect.right - viewportRect.left;
      const cardWidth = rect.width;
      const state =
        this.cardStates[index] ??
        (this.cardStates[index] = { hasCrossed: false, flash: 0 });
      state.flash = Math.max(0, state.flash - deltaTime * 3.4);

      if (cardLeft < scannerRight && cardRight > scannerLeft) {
        const scannerIntersectLeft = Math.max(scannerLeft - cardLeft, 0);
        const scannerIntersectRight = Math.min(scannerRight - cardLeft, cardWidth);
        const split = clamp((scannerX - cardLeft) / cardWidth, 0, 1);
        const seamProgress = clamp(
          (scannerIntersectRight - scannerIntersectLeft) / scannerWidth,
          0,
          1,
        );

        const normalClipLeft = this.asciiRevealSide === "left" ? split * 100 : 0;
        const normalClipRight = this.asciiRevealSide === "right" ? (1 - split) * 100 : 0;
        const asciiClipLeft = this.asciiRevealSide === "right" ? split * 100 : 0;
        const asciiClipRight = this.asciiRevealSide === "left" ? (1 - split) * 100 : 0;

        this.setClipVars(wrapper, {
          normalLeft: normalClipLeft,
          normalRight: normalClipRight,
          asciiLeft: asciiClipLeft,
          asciiRight: asciiClipRight,
          scanPosition: split * 100,
          scanned: true,
          active: true,
          flash: state.flash,
        });

        maxProgress = Math.max(maxProgress, seamProgress);
        seams.push({
          x: scannerX,
          y: rect.top - viewportRect.top,
          height: rect.height,
          progress: seamProgress,
          flash: state.flash,
          side: this.seamSide,
        });

        if (!state.hasCrossed && scannerIntersectLeft > 0 && scannerIntersectRight < cardWidth) {
          state.hasCrossed = true;
          state.flash = 1;
          wrapper.dataset.scanPulse = "true";
          window.setTimeout(() => {
            if (wrapper.isConnected) {
              delete wrapper.dataset.scanPulse;
            }
          }, 420);
          wrapper.style.setProperty("--scan-flash", state.flash.toFixed(3));
        }

        return;
      }

      const isFullyAscii =
        this.asciiRevealSide === "right"
          ? cardLeft >= scannerRight
          : cardRight <= scannerLeft;
      const isReset =
        this.asciiRevealSide === "right"
          ? cardRight <= scannerLeft
          : cardLeft >= scannerRight;

      if (isFullyAscii) {
        if (this.asciiRevealSide === "right") {
          this.setClipVars(wrapper, {
            normalLeft: 0,
            normalRight: 100,
            asciiLeft: 0,
            asciiRight: 0,
            scanPosition: 100,
            scanned: true,
            active: false,
            flash: state.flash,
          });
        } else {
          this.setClipVars(wrapper, {
            normalLeft: 100,
            normalRight: 0,
            asciiLeft: 0,
            asciiRight: 0,
            scanPosition: 0,
            scanned: true,
            active: false,
            flash: state.flash,
          });
        }
        state.hasCrossed = true;
        return;
      }

      if (isReset) {
        this.applyResetState(wrapper);
        state.hasCrossed = false;
        wrapper.style.setProperty("--scan-flash", state.flash.toFixed(3));
        return;
      }

      wrapper.style.setProperty("--scan-active", "0");
      wrapper.style.setProperty("--scan-flash", state.flash.toFixed(3));
    });

    this.onSnapshotChange({
      trackId: this.trackId,
      activeCount: seams.length,
      maxProgress,
      scannerX,
      scannerTop: scannerRect.top - viewportRect.top,
      scannerWidth,
      scannerHeight,
      seams,
    });
  }
}

