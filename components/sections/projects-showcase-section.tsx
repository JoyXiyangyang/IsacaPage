"use client";

import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { useEffect, useMemo, useRef } from "react";
import Image from "next/image";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useSectionScrollProgress } from "@/hooks/use-section-scroll-progress";
import { mix, smoothstep } from "@/lib/scroll-motion";
import { ParticleScanner } from "@/lib/showcase/particle-scanner-system";
import {
  STREAM_CENTER_INDEX,
  STREAM_REPEAT_COUNT,
  TrackStreamController,
} from "@/lib/showcase/track-stream-controller";
import type { TrackScanSnapshot } from "@/lib/showcase/track-stream-controller";
import type {
  MotionConfig,
  ShowcaseConfig,
  ShowcaseGroupConfig,
  ShowcaseItem,
  ShowcaseItemType,
} from "@/src/config";

type ProjectsShowcaseSectionProps = {
  showcase: ShowcaseConfig;
  motion: MotionConfig;
};

type ShowcaseMotion = MotionConfig["showcase"];

type ShowcaseStyleVars = CSSProperties & Record<`--${string}`, string | number>;

type StageCardInstance = {
  instanceKey: string;
  cycleIndex: number;
  item: ShowcaseItem;
  group: ShowcaseGroupConfig | undefined;
  keyboardAccessible: boolean;
};

type ShowcaseTrackMotion = ShowcaseMotion["tracks"][number];

const SHOWCASE_TYPE_LABELS: Record<ShowcaseItemType, string> = {
  project: "Project",
  achievement: "Proof",
  social: "Link",
};

function resolveNavigationTarget(item: ShowcaseItem) {
  if (item.target) {
    return item.target;
  }

  if (
    item.href.startsWith("#") ||
    item.href.startsWith("/") ||
    item.href.startsWith("mailto:")
  ) {
    return "_self";
  }

  return "_blank";
}

function navigateToItem(item: ShowcaseItem) {
  const target = resolveNavigationTarget(item);

  if (target === "_blank") {
    window.open(item.href, "_blank", "noopener,noreferrer");
    return;
  }

  window.location.assign(item.href);
}

function formatSurfaceLabel(serial: string) {
  const tokens = serial
    .split("//")
    .map((token) => normalizeCodeToken(token).replace(/\s+/g, "-"))
    .filter(Boolean);

  if (tokens.length === 0) {
    return "ARCHIVE / READY";
  }

  return tokens.join(" / ");
}

function normalizeCodeToken(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

type FooterRecordConfig = ShowcaseConfig["section"]["footer"]["icpRecord"];
type FooterRecordWithIconConfig =
  ShowcaseConfig["section"]["footer"]["publicSecurityRecord"];

function ShowcaseFooterRecordItem({
  iconSrc,
  muted = false,
  record,
}: {
  iconSrc?: string;
  muted?: boolean;
  record: FooterRecordConfig | FooterRecordWithIconConfig;
}) {
  const className = [
    "showcase-pen__footer-bar-text",
    muted ? "showcase-pen__footer-bar-text--muted" : "",
    record.href ? "showcase-pen__footer-bar-link" : "",
    iconSrc ? "showcase-pen__footer-bar-text--with-icon" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      {iconSrc ? (
        <Image
          alt=""
          aria-hidden="true"
          className="showcase-pen__footer-record-icon"
          src={iconSrc}
          height={16}
          width={16}
        />
      ) : null}
      <span>{record.label}</span>
    </>
  );

  if (record.href) {
    return (
      <a
        className={className}
        href={record.href}
        rel="noreferrer"
        target="_blank"
      >
        {content}
      </a>
    );
  }

  return <span className={className}>{content}</span>;
}

function resolveCardBrand(item: ShowcaseItem, group: ShowcaseGroupConfig | undefined) {
  if (item.type === "social") {
    return item.platform;
  }

  if (item.type === "project") {
    return item.tags[0] ?? group?.label ?? "Project";
  }

  return group?.label ?? "Proof";
}

function resolveCardMeta(item: ShowcaseItem) {
  if (item.type === "project") {
    return item.role;
  }

  if (item.type === "achievement") {
    return item.metric;
  }

  return item.handle;
}

function resolveCoverLead(item: ShowcaseItem, brand: string) {
  const tagLead = item.tags
    .slice(0, 2)
    .map((tag) => normalizeCodeToken(tag))
    .filter(Boolean)
    .join(" / ");

  if (tagLead) {
    return tagLead;
  }

  if (item.type === "social") {
    return `${item.platform} / ${item.handle}`;
  }

  return brand;
}

export function ProjectsShowcaseSection({
  showcase,
  motion,
}: ProjectsShowcaseSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const scannerCanvasRef = useRef<HTMLCanvasElement>(null);
  const lineRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const cycleRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const scannerRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const cardRefs = useRef<Record<string, Array<HTMLAnchorElement | null>>>({});
  const asciiRefs = useRef<Record<string, Array<HTMLPreElement | null>>>({});
  const controllerRefs = useRef<Record<string, TrackStreamController | null>>({});
  const pointerIdsRef = useRef<Record<string, number | null>>({});
  const { progress, isActive } = useSectionScrollProgress(sectionRef);
  const prefersReducedMotion = usePrefersReducedMotion();
  const reducedMotion = prefersReducedMotion === true;

  const sortedItems = useMemo(
    () => [...showcase.items].sort((left, right) => left.order - right.order),
    [showcase.items],
  );
  const groupsById = useMemo(
    () => new Map(showcase.groups.map((group) => [group.id, group])),
    [showcase.groups],
  );
  const initialSnapshots = useMemo(
    () =>
      Object.fromEntries(
        motion.showcase.tracks.map((track) => [
          track.id,
          {
            trackId: track.id,
            activeCount: 0,
            maxProgress: 0,
            scannerX: 0,
            scannerTop: 0,
            scannerWidth: motion.showcase.scannerWidth,
            scannerHeight: motion.showcase.scannerHeight,
            seams: [],
          } satisfies TrackScanSnapshot,
        ]),
      ) as Record<string, TrackScanSnapshot>,
    [
      motion.showcase.scannerHeight,
      motion.showcase.scannerWidth,
      motion.showcase.tracks,
    ],
  );
  const scanSnapshotsRef = useRef<Record<string, TrackScanSnapshot>>(initialSnapshots);

  useEffect(() => {
    scanSnapshotsRef.current = initialSnapshots;
  }, [initialSnapshots]);

  const trackLanes = useMemo<
    Array<{ config: ShowcaseTrackMotion; stageItems: StageCardInstance[] }>
  >(
    () =>
      motion.showcase.tracks.map((trackConfig, trackIndex) => {
        const laneItems = sortedItems.filter(
          (_, itemIndex) => itemIndex % motion.showcase.tracks.length === trackIndex,
        );

        return {
          config: trackConfig,
          stageItems: Array.from({ length: STREAM_REPEAT_COUNT }).flatMap((_, cycleIndex) =>
            laneItems.map((item) => ({
              instanceKey: `${trackConfig.id}-${item.slug}-${cycleIndex}`,
              cycleIndex,
              item,
              group: groupsById.get(item.groupId),
              keyboardAccessible: cycleIndex === STREAM_CENTER_INDEX,
            } satisfies StageCardInstance)),
          ),
        };
      }),
    [groupsById, motion.showcase.tracks, sortedItems],
  );

  const revealProgress = isActive
    ? smoothstep(
        motion.showcase.stageRevealRange[0],
        motion.showcase.stageRevealRange[1],
        Math.min(progress + motion.showcase.stageRevealRange[1], 1),
      )
    : 0;



  const trackHeight = Math.max(
    motion.showcase.cardHeight + 48,
    motion.showcase.scannerHeight + 40,
  );
  const sectionStyle: ShowcaseStyleVars = {
    "--showcase-pen-card-width": `${motion.showcase.cardWidth}px`,
    "--showcase-pen-card-height": `${motion.showcase.cardHeight}px`,
    "--showcase-pen-card-gap": `${motion.showcase.cardGap}px`,
    "--showcase-pen-track-height": `${trackHeight}px`,
    "--showcase-pen-scanner-width": `${motion.showcase.scannerWidth}px`,
    "--showcase-pen-scanner-height": `${motion.showcase.scannerHeight}px`,
    "--showcase-pen-copy-opacity": mix(0.34, 1, revealProgress),
    "--showcase-pen-copy-left": motion.showcase.copyDesktopAnchor.leftPercent,
    "--showcase-pen-copy-center-offset-y": `${motion.showcase.copyDesktopAnchor.centerOffsetY}px`,
    "--showcase-pen-copy-max-width": `${motion.showcase.copyDesktopAnchor.maxWidthRem}rem`,
    "--showcase-pen-copy-mobile-top": `${motion.showcase.copyMobileAnchor.topRem}rem`,
    "--showcase-pen-copy-mobile-left": `${motion.showcase.copyMobileAnchor.leftRem}rem`,
    "--showcase-pen-copy-mobile-max-width": `${motion.showcase.copyMobileAnchor.maxWidthRem}rem`,
    "--showcase-pen-bg-glow-opacity": motion.showcase.backgroundGlowOpacity,
    "--showcase-pen-bg-glow-scale": motion.showcase.backgroundGlowScale,
    "--showcase-pen-bg-glow-cycle": `${motion.showcase.backgroundGlowCycleS}s`,

  };

  useEffect(() => {
    if (!isActive) {
      return;
    }

    const viewport = viewportRef.current;
    const particleCanvas = particleCanvasRef.current;
    const scannerCanvas = scannerCanvasRef.current;

    if (!viewport || !particleCanvas || !scannerCanvas) {
      return;
    }

    const laneEntries = trackLanes.map((lane) => {
      const line = lineRefs.current[lane.config.id];
      const cycleWidthNode = cycleRefs.current[lane.config.id];
      const scanner = scannerRefs.current[lane.config.id];
      const cards = (cardRefs.current[lane.config.id] ?? []).filter(
        (card): card is HTMLAnchorElement => Boolean(card),
      );
      const asciiNodes = (asciiRefs.current[lane.config.id] ?? []).filter(
        (node): node is HTMLPreElement => Boolean(node),
      );

      if (
        !line ||
        !cycleWidthNode ||
        !scanner ||
        cards.length === 0 ||
        asciiNodes.length === 0
      ) {
        return null;
      }

      return {
        lane,
        line,
        cycleWidthNode,
        scanner,
        cards,
        asciiNodes,
      };
    });

    if (laneEntries.some((entry) => entry === null)) {
      return;
    }

    scanSnapshotsRef.current = initialSnapshots;

    const controllerStore = controllerRefs.current;
    const controllers = laneEntries
      .filter((entry): entry is NonNullable<(typeof laneEntries)[number]> => entry !== null)
      .map((entry) => {
        const controller = new TrackStreamController({
          trackId: entry.lane.config.id,
          defaultDirection: entry.lane.config.defaultDirection,
          viewport,
          cardLine: entry.line,
          cycleWidthNode: entry.cycleWidthNode,
          scanner: entry.scanner,
          cards: entry.cards,
          asciiNodes: entry.asciiNodes,
          surfaces: entry.lane.stageItems.map((stageItem) => stageItem.item.surface),
          asciiRevealSide: entry.lane.config.asciiRevealSide,
          seamSide: entry.lane.config.seamSide,
          motion: motion.showcase,
          reducedMotion,
          onSnapshotChange: (snapshot) => {
            scanSnapshotsRef.current = {
              ...scanSnapshotsRef.current,
              [snapshot.trackId]: snapshot,
            };
          },
        });

        controllerStore[entry.lane.config.id] = controller;
        return controller;
      });

    const particleScanner = new ParticleScanner({
      particleCanvas,
      scannerCanvas,
      viewport,
      motion: motion.showcase,
      reducedMotion,
      getSnapshots: () => Object.values(scanSnapshotsRef.current),
    });

    return () => {
      controllers.forEach((controller) => controller.destroy());
      particleScanner.destroy();
      motion.showcase.tracks.forEach((track) => {
        controllerStore[track.id] = null;
      });
    };
  }, [initialSnapshots, isActive, motion.showcase, reducedMotion, trackLanes]);

  const handlePointerDown =
    (trackId: string) => (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }

      pointerIdsRef.current[trackId] = event.pointerId;
      controllerRefs.current[trackId]?.beginPointer(event.clientX);
    };

  const handlePointerMove =
    (trackId: string) => (event: ReactPointerEvent<HTMLDivElement>) => {
      if (pointerIdsRef.current[trackId] !== event.pointerId) {
        return;
      }

      const didDrag = controllerRefs.current[trackId]?.movePointer(event.clientX) ?? false;
      if (didDrag && !event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    };

  const releasePointer =
    (trackId: string) => (event: ReactPointerEvent<HTMLDivElement>) => {
      if (pointerIdsRef.current[trackId] !== event.pointerId) {
        return;
      }

      pointerIdsRef.current[trackId] = null;
      controllerRefs.current[trackId]?.endPointer();
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    };

  const handleCardKeyDown = (
    event: KeyboardEvent<HTMLAnchorElement>,
    item: ShowcaseItem,
  ) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    navigateToItem(item);
  };

  const handleCardClick = (
    event: ReactMouseEvent<HTMLAnchorElement>,
    item: ShowcaseItem,
    trackId: string,
  ) => {
    if (controllerRefs.current[trackId]?.consumeClickSuppression()) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (event.defaultPrevented || event.detail === 0) {
      return;
    }

    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    navigateToItem(item);
  };
  return (
    <section
      id={showcase.section.id}
      ref={sectionRef}
      className="showcase-pen"
      style={sectionStyle}
      aria-labelledby={`${showcase.section.id}-title`}
    >
      <div className="showcase-pen__layer showcase-pen__layer--base" aria-hidden="true" />
      <div className="showcase-pen__layer showcase-pen__layer--ambient" aria-hidden="true" />

      <canvas
        ref={particleCanvasRef}
        className="showcase-pen__particle-canvas"
        aria-hidden="true"
      />
      <canvas
        ref={scannerCanvasRef}
        className="showcase-pen__scanner-canvas"
        aria-hidden="true"
      />

      <div className="showcase-pen__copy">
        <div className="showcase-pen__copy-title">
          <h2 id={`${showcase.section.id}-title`} className="showcase-pen__title">
            {showcase.section.title}
          </h2>
        </div>
      </div>

      <div
        className="showcase-pen__center-copy"
        aria-label={`${showcase.section.eyebrow} ${showcase.section.description}`}
      >
        <span className="showcase-pen__center-copy-text showcase-pen__center-copy-text--eyebrow">
          {showcase.section.eyebrow}
        </span>
        <span className="showcase-pen__center-copy-divider" aria-hidden="true" />
        <span
          className="showcase-pen__center-copy-text showcase-pen__center-copy-text--description"
          title={showcase.section.description}
        >
          {showcase.section.description}
        </span>
      </div>

      <div
        className="showcase-pen__footer-bar"
        aria-label={`${showcase.section.footer.copyright} ${showcase.section.footer.icpRecord.label} ${showcase.section.footer.publicSecurityRecord.label}`}
      >
        <span className="showcase-pen__footer-bar-text">
          {showcase.section.footer.copyright}
        </span>
        <span className="showcase-pen__footer-bar-divider" aria-hidden="true" />
        <ShowcaseFooterRecordItem
          muted
          record={showcase.section.footer.icpRecord}
        />
        <span className="showcase-pen__footer-bar-divider" aria-hidden="true" />
        <ShowcaseFooterRecordItem
          iconSrc={showcase.section.footer.publicSecurityRecord.iconSrc}
          muted
          record={showcase.section.footer.publicSecurityRecord}
        />
      </div>

      <div ref={viewportRef} className="showcase-pen__viewport">
        <div className="showcase-pen__tracks">
          {trackLanes.map((lane) => {
            const trackStyle: ShowcaseStyleVars = {
              "--showcase-pen-track-offset": `${lane.config.laneOffsetY}px`,
            };
            const scannerStyle: ShowcaseStyleVars = {
              "--showcase-pen-scanner-offset": `${lane.config.scannerOffsetPercent}%`,
            };
            const cycleGroups = Array.from({ length: STREAM_REPEAT_COUNT }, (_, cycleIndex) =>
              lane.stageItems.filter((stageItem) => stageItem.cycleIndex === cycleIndex),
            );

            return (
              <div
                key={lane.config.id}
                className="showcase-pen__track"
                data-track={lane.config.id}
                style={trackStyle}
                onPointerDown={handlePointerDown(lane.config.id)}
                onPointerMove={handlePointerMove(lane.config.id)}
                onPointerUp={releasePointer(lane.config.id)}
                onPointerCancel={releasePointer(lane.config.id)}
              >
                <div
                  ref={(node) => {
                    scannerRefs.current[lane.config.id] = node;
                  }}
                  className="showcase-pen__scanner scanner"
                  style={scannerStyle}
                  aria-hidden="true"
                >
                  <span className="showcase-pen__scanner-glow" />
                  <span className="showcase-pen__scanner-core" />
                  <span className="showcase-pen__scanner-noise" />
                </div>

                <div className="showcase-pen__stream card-stream">
                  <div
                    ref={(node) => {
                      lineRefs.current[lane.config.id] = node;
                    }}
                    className="showcase-pen__line card-line"
                  >
                    {cycleGroups.map((cycleItems, cycleIndex) => (
                      <div
                        key={`${lane.config.id}-cycle-${cycleIndex}`}
                        ref={(node) => {
                          if (cycleIndex === STREAM_CENTER_INDEX) {
                            cycleRefs.current[lane.config.id] = node;
                          }
                        }}
                        className="showcase-pen__cycle"
                      >
                        {cycleItems.map((stageItem, cycleItemIndex) => {
                          const flatIndex = cycleIndex * cycleItems.length + cycleItemIndex;
                          const { item, group } = stageItem;
                          const brand = resolveCardBrand(item, group);
                          const meta = resolveCardMeta(item);
                          const typeLabel = SHOWCASE_TYPE_LABELS[item.type];
                          const coverLead = resolveCoverLead(item, brand);
                          const systemLabel = formatSurfaceLabel(item.surface.serial);
                          const footerLeft =
                            item.type === "achievement" ? item.proof : item.status;
                          const footerRight =
                            item.type === "social" ? item.metric : item.timeframe;
                          const ctaLabel =
                            item.ctaLabel ?? showcase.section.defaultCtaLabels[item.type];
                          const navigationTarget = resolveNavigationTarget(item);
                          const rel = navigationTarget === "_blank" ? "noreferrer" : undefined;
                          const cardStyle: ShowcaseStyleVars = {
                            "--surface-base": item.surface.palette.base,
                            "--surface-panel": item.surface.palette.panel,
                            "--surface-accent": item.surface.palette.accent,
                            "--surface-secondary": item.surface.palette.secondary,
                            "--surface-glow": item.surface.palette.glow,
                            "--surface-code": item.surface.palette.code,
                            "--surface-ink": item.surface.palette.ink,
                          };

                          return (
                            <a
                              key={stageItem.instanceKey}
                              ref={(node) => {
                                cardRefs.current[lane.config.id] ??= [];
                                cardRefs.current[lane.config.id][flatIndex] = node;
                              }}
                              className="showcase-pen__card-wrap card-wrapper"
                              data-layout={item.layout ?? "standard"}
                              data-variant={item.surface.variant}
                              data-ascii-side={lane.config.asciiRevealSide}
                              data-seam-side={lane.config.seamSide}
                              href={item.href}
                              target={navigationTarget}
                              rel={rel}
                              tabIndex={stageItem.keyboardAccessible ? 0 : -1}
                              aria-hidden={stageItem.keyboardAccessible ? undefined : true}
                              aria-label={`${item.title} · ${item.status}`}
                              draggable={false}
                              style={cardStyle}
                              onKeyDown={(event) => {
                                handleCardKeyDown(event, item);
                              }}
                              onClick={(event) => {
                                handleCardClick(event, item, lane.config.id);
                              }}
                            >
                              <div className="showcase-pen__card card card-normal" aria-hidden="true">
                                <span className="showcase-pen__surface-base" />
                                <span className="showcase-pen__surface-texture" />
                                <span className="showcase-pen__surface-gradient showcase-pen__surface-gradient--a" />
                                <span className="showcase-pen__surface-gradient showcase-pen__surface-gradient--b" />
                                <span className="showcase-pen__surface-gradient showcase-pen__surface-gradient--c" />
                                <span className="showcase-pen__surface-band" />
                                <span className="showcase-pen__surface-gloss" />
                                <span className="showcase-pen__surface-outline" />

                                <div className="showcase-pen__normal-top">
                                  <span className="showcase-pen__brand">{brand}</span>
                                  <span className="showcase-pen__type">{typeLabel}</span>
                                </div>

                                <div className="showcase-pen__headline">
                                  <p className="showcase-pen__system-label">{systemLabel}</p>
                                  <p className="showcase-pen__holder">{item.title}</p>
                                  <p className="showcase-pen__meta">{meta}</p>
                                </div>

                                <div className="showcase-pen__normal-bottom">
                                  <div className="showcase-pen__footer-copy showcase-pen__footer-copy--left">
                                    <span className="showcase-pen__footer-line showcase-pen__footer-line--eyebrow">
                                      {coverLead}
                                    </span>
                                    <span className="showcase-pen__footer-line showcase-pen__footer-line--muted">
                                      {footerLeft}
                                    </span>
                                  </div>
                                  <div className="showcase-pen__footer-copy">
                                    <span className="showcase-pen__footer-line">{footerRight}</span>
                                    <span className="showcase-pen__footer-line showcase-pen__footer-line--muted">
                                      {ctaLabel}
                                    </span>
                                  </div>
                                </div>

                              </div>

                              <div className="showcase-pen__card card card-ascii" aria-hidden="true">
                                <pre
                                  ref={(node) => {
                                    asciiRefs.current[lane.config.id] ??= [];
                                    asciiRefs.current[lane.config.id][flatIndex] = node;
                                  }}
                                  className="ascii-content"
                                />
                              </div>

                              <span className="showcase-pen__card-seam" />
                              <span className="showcase-pen__scan-effect scan-effect" />
                            </a>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

