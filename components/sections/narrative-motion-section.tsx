"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

import { clamp, mix, smoothstep } from "@/lib/scroll-motion";
import type { MotionConfig, NarrativeSectionConfig } from "@/src/config";

type NarrativeMotionSectionProps = {
  section: NarrativeSectionConfig;
  motion: MotionConfig;
};

type NarrativeLayerConfig = MotionConfig["narrative"]["pngLayers"][number];

const INITIAL_LAYER_OPACITY = 0.64;
const INITIAL_LOGO_OFFSET_PX = 8;
const INITIAL_COPY_OFFSET_PX = 8;
const INITIAL_COPY_OPACITY = 0.18;
const BOTTOM_SEAL_HEIGHT_PX = 20;
const HANDOFF_SEAM_EXTRA_HEIGHT_PX = 24;
const HANDOFF_SEAM_MAX_HEIGHT_PX = 112;
const HANDOFF_SEAM_EXTRA_OPACITY = 0.12;

export function NarrativeMotionSection({
  section,
  motion,
}: NarrativeMotionSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const topVeilRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const continuationRockRef = useRef<HTMLDivElement>(null);
  const continuationFillRef = useRef<HTMLDivElement>(null);
  const continuationStripRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<Record<NarrativeLayerConfig["id"], HTMLDivElement | null>>({
    parallax0: null,
    parallax1: null,
    parallax2: null,
    parallax3: null,
    parallax4: null,
    parallax5: null,
    parallax6: null,
    parallax7: null,
    parallax8: null,
  });
  const narrativeMotion = motion.narrative;
  const sceneWidthPx = Math.round(
    narrativeMotion.artboardHeightPx * narrativeMotion.sceneAspectRatio,
  );
  const sceneSizeStyle = {
    width: `max(100vw, ${sceneWidthPx}px)`,
    height: `${narrativeMotion.artboardHeightPx}px`,
  } as const;

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const topVeilEl = topVeilRef.current;
    const logoEl = logoRef.current;
    const copyEl = copyRef.current;
    const continuationRockEl = continuationRockRef.current;
    const continuationFillEl = continuationFillRef.current;
    const continuationStripEl = continuationStripRef.current;

    if (
      !sectionEl ||
      !topVeilEl ||
      !logoEl ||
      !copyEl ||
      !continuationRockEl ||
      !continuationFillEl ||
      !continuationStripEl
    ) {
      return;
    }

    const layerEntries = narrativeMotion.pngLayers
      .map((layer) => ({ layer, element: layerRefs.current[layer.id] }))
      .filter(
        (
          entry,
        ): entry is {
          layer: NarrativeLayerConfig;
          element: HTMLDivElement;
        } => entry.element !== null,
      );

    if (layerEntries.length !== narrativeMotion.pngLayers.length) {
      return;
    }

    const frontLayer = narrativeMotion.pngLayers[narrativeMotion.pngLayers.length - 1];
    let frame = 0;

    const update = () => {
      frame = 0;

      const rect = sectionEl.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const travel = Math.max(rect.height - viewportHeight, 1);
      const scrollPx = clamp(-rect.top, 0, travel);
      const progress = clamp(scrollPx / travel, 0, 1);
      const entryProgress = smoothstep(
        narrativeMotion.entryRange[0],
        narrativeMotion.entryRange[1],
        progress,
      );
      const travelProgress = smoothstep(
        narrativeMotion.travelRange[0],
        narrativeMotion.travelRange[1],
        progress,
      );
      const settleProgress = smoothstep(
        narrativeMotion.settleRange[0],
        narrativeMotion.settleRange[1],
        progress,
      );
      const handoffProgress = smoothstep(
        narrativeMotion.handoffRange[0],
        narrativeMotion.handoffRange[1],
        progress,
      );
      const logoReveal = smoothstep(
        narrativeMotion.logoRevealRange[0],
        narrativeMotion.logoRevealRange[1],
        progress,
      );
      const copyReveal = smoothstep(
        narrativeMotion.copyRevealRange[0],
        narrativeMotion.copyRevealRange[1],
        progress,
      );
      const stageOffset = mix(narrativeMotion.entryOffsetPx, 0, entryProgress);
      const layerOpacity = mix(INITIAL_LAYER_OPACITY, 0.96, entryProgress);
      const settledLayerOpacity = mix(layerOpacity, 1, settleProgress);

      layerEntries.forEach(({ layer, element }) => {
        const travelOffset =
          -narrativeMotion.travelDistancePx * travelProgress * (layer.speed / 100);
        element.style.transform = `translate3d(-50%, ${stageOffset + travelOffset}px, 0)`;
        element.style.opacity = `${settledLayerOpacity * (1 - handoffProgress * narrativeMotion.handoff.layerFade)}`;
      });

      const frontTravelOffset =
        -narrativeMotion.travelDistancePx * travelProgress * (frontLayer.speed / 100);
      const frontOffsetPx = stageOffset + frontTravelOffset;
      const bottomGapPx = Math.max(0, -frontOffsetPx);
      const stripHeightPx =
        bottomGapPx > 0
          ? bottomGapPx + narrativeMotion.bottomContinuationStrip.bleedPx
          : 0;

      continuationRockEl.style.transform = `translate3d(-50%, ${frontOffsetPx + narrativeMotion.bottomCoveragePx}px, 0)`;
      continuationRockEl.style.opacity = `${mix(
        narrativeMotion.bottomRockOpacity,
        1,
        handoffProgress,
      )}`;
      continuationFillEl.style.opacity = `${mix(
        narrativeMotion.bottomFillOpacity,
        Math.min(narrativeMotion.bottomFillOpacity + HANDOFF_SEAM_EXTRA_OPACITY, 0.5),
        handoffProgress,
      )}`;
      continuationFillEl.style.height = `${Math.min(
        narrativeMotion.bottomFillHeightPx + HANDOFF_SEAM_EXTRA_HEIGHT_PX * handoffProgress,
        HANDOFF_SEAM_MAX_HEIGHT_PX,
      )}px`;
      continuationStripEl.style.height = `${stripHeightPx}px`;
      continuationStripEl.style.opacity = bottomGapPx > 0 ? "1" : "0";

      topVeilEl.style.opacity = `${1 - entryProgress}`;
      logoEl.style.opacity = `${mix(0.92, 0.96, logoReveal) * (1 - handoffProgress * 0.08)}`;
      logoEl.style.transform = `translate3d(-50%, ${mix(INITIAL_LOGO_OFFSET_PX, 0, logoReveal) + handoffProgress * 4}px, 0)`;
      copyEl.style.opacity = `${mix(INITIAL_COPY_OPACITY, 0.82, copyReveal) * (1 - handoffProgress * 0.42)}`;
      copyEl.style.transform = `translate3d(0, ${mix(INITIAL_COPY_OFFSET_PX, 0, copyReveal) + handoffProgress * 10}px, 0)`;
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
  }, [narrativeMotion]);

  return (
    <section
      id={section.id}
      ref={sectionRef}
      data-next-section={section.nextSectionId}
      className="relative isolate overflow-clip border-t border-white/8 bg-[#050203] text-white"
      style={{ height: `${narrativeMotion.sectionHeightVh}vh` }}
    >
      <div
        className="sticky top-0 h-screen overflow-hidden"
        style={{ backgroundColor: narrativeMotion.baseBackgroundColor }}
      >
        {narrativeMotion.pngLayers.map((layer) => (
          <div
            key={layer.id}
            ref={(element) => {
              layerRefs.current[layer.id] = element;
            }}
            className="absolute bottom-0 left-1/2 will-change-transform"
            style={{
              ...sceneSizeStyle,
              opacity: INITIAL_LAYER_OPACITY,
              transform: `translate3d(-50%, ${narrativeMotion.entryOffsetPx}px, 0)`,
            }}
          >
            <Image
              src={layer.image}
              alt=""
              fill
              sizes="100vw"
              draggable={false}
              priority={layer.priority}
              className="pointer-events-none select-none object-fill object-bottom"
            />
          </div>
        ))}

        <div
          ref={topVeilRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20"
          style={{
            background: `linear-gradient(180deg, ${narrativeMotion.topVeilColor} 0%, rgba(7,17,29,0.86) 24%, rgba(7,17,29,0.22) 52%, rgba(7,17,29,0) 68%)`,
          }}
        />

        <div
          ref={logoRef}
          className="pointer-events-none absolute top-0 z-30 will-change-transform"
          style={{
            left: `${narrativeMotion.identity.leftPercent}%`,
            top: `${narrativeMotion.identity.topVh}vh`,
            width: `min(${narrativeMotion.identity.widthRem}rem, ${narrativeMotion.identity.maxWidthVw}vw)`,
            opacity: 0.92,
            transform: `translate3d(-50%, ${INITIAL_LOGO_OFFSET_PX}px, 0)`,
          }}
        >
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[2rem]"
            style={{
              width: `${narrativeMotion.identity.cleanupPatch.widthRem}rem`,
              height: `${narrativeMotion.identity.cleanupPatch.heightRem}rem`,
              background: narrativeMotion.identity.cleanupPatch.background,
              filter: `blur(${narrativeMotion.identity.cleanupPatch.blurPx}px)`,
              opacity: narrativeMotion.identity.cleanupPatch.opacity,
            }}
          />
          <Image
            src={narrativeMotion.identity.src}
            alt="USG Ishimura identity mark"
            width={760}
            height={176}
            unoptimized
            draggable={false}
            className="relative z-10 block h-auto w-full select-none"
          />
        </div>

        <div
          ref={continuationFillRef}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[32]"
          style={{
            height: `${narrativeMotion.bottomFillHeightPx}px`,
            background:
              "linear-gradient(180deg, rgba(5,2,3,0) 0%, rgba(5,2,3,0.08) 32%, rgba(5,2,3,0.22) 68%, rgba(5,2,3,0.54) 100%)",
            opacity: narrativeMotion.bottomFillOpacity,
          }}
        />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[33] bg-[#050203]"
          style={{ height: `${BOTTOM_SEAL_HEIGHT_PX}px` }}
        />

        <div
          ref={continuationStripRef}
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-1/2 z-[35] will-change-[height,opacity]"
          style={{
            ...sceneSizeStyle,
            height: 0,
            opacity: 0,
            backgroundImage: `url(${narrativeMotion.bottomContinuationStrip.image})`,
            backgroundPosition: "center bottom",
            backgroundRepeat: "repeat-y",
            backgroundSize: `100% ${narrativeMotion.bottomContinuationStrip.tileHeightPx}px`,
            transform: "translate3d(-50%, 0, 0)",
          }}
        />

        <div
          ref={continuationRockRef}
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-1/2 z-[36] will-change-transform"
          style={{
            ...sceneSizeStyle,
            opacity: narrativeMotion.bottomRockOpacity,
            transform: `translate3d(-50%, ${narrativeMotion.entryOffsetPx + narrativeMotion.bottomCoveragePx}px, 0)`,
          }}
        >
          <Image
            src="/png/parallax8.png"
            alt=""
            fill
            sizes="100vw"
            draggable={false}
            className="pointer-events-none select-none object-fill object-bottom"
          />
        </div>

        <div
          ref={copyRef}
          className="pointer-events-none absolute z-40 text-right"
          style={{
            right: `${narrativeMotion.copyAnchor.rightVw}vw`,
            bottom: `${narrativeMotion.copyAnchor.bottomVh}vh`,
            width: `min(${narrativeMotion.copyAnchor.widthRem}rem, 16vw)`,
            opacity: INITIAL_COPY_OPACITY,
            transform: `translate3d(0, ${INITIAL_COPY_OFFSET_PX}px, 0)`,
          }}
        >
          <div className="text-[10px] tracking-[0.34em] text-white/28">{section.eyebrow}</div>
          <div className="mt-3 text-[clamp(1.08rem,1.9vw,1.88rem)] font-semibold leading-[1.03] text-white/84">
            {section.headline}
          </div>
          <div className="mt-5 text-[10px] tracking-[0.18em] text-white/48">{section.exitHint}</div>
        </div>
      </div>
    </section>
  );
}
