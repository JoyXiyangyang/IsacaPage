import { HeroFallbackStage } from "@/components/three/hero-fallback-stage";
import type { HeroUnsupportedReason } from "@/lib/device-profile";
import type { HeroSceneConfig, UnsupportedHomeConfig } from "@/src/config";

type HomeUnsupportedStageProps = {
  config: UnsupportedHomeConfig;
  reason: HeroUnsupportedReason | null;
  scene: HeroSceneConfig;
};

export function HomeUnsupportedStage({
  config,
  reason,
  scene,
}: HomeUnsupportedStageProps) {
  const statusLabel =
    reason === null
      ? config.checkingLabel
      : reason === "webgl"
        ? config.webglLabel
        : config.reducedMotionLabel;
  const title = reason === null ? config.checkingTitle : config.title;
  const description =
    reason === null
      ? config.checkingDescription
      : reason === "webgl"
        ? config.webglDescription
        : config.reducedMotionDescription;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#040810] text-mist">
      <HeroFallbackStage scene={scene} />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,_rgba(4,8,16,0.42)_0%,_rgba(4,8,16,0.56)_34%,_rgba(4,8,16,0.82)_72%,_rgba(4,8,16,0.96)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_24%,rgba(127,193,255,0.14),transparent_24%),radial-gradient(circle_at_82%_26%,rgba(255,154,103,0.08),transparent_20%)]" />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-6 py-16">
        <div className="w-full max-w-3xl rounded-[2rem] border border-white/10 bg-black/35 p-8 shadow-[0_28px_90px_rgba(0,0,0,0.34)] backdrop-blur-xl sm:p-10 lg:p-12">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-white/14 px-4 py-1.5 text-[11px] uppercase tracking-[0.34em] text-white/62">
              {config.eyebrow}
            </span>
            <span className="rounded-full border border-[#7fc1ff]/24 bg-[#7fc1ff]/10 px-4 py-1.5 text-[11px] uppercase tracking-[0.28em] text-[#d7ebff]">
              {statusLabel}
            </span>
          </div>

          <div className="space-y-5">
            <h1 className="max-w-2xl text-4xl font-semibold leading-tight text-white sm:text-5xl">
              {title}
            </h1>
            <p className="max-w-2xl text-base leading-8 text-white/72 sm:text-lg">
              {description}
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-white/42">
                建议环境
              </p>
              <p className="mt-3 text-sm leading-7 text-white/76">
                {config.browserRecommendation}
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-white/42">
                动效说明
              </p>
              <p className="mt-3 text-sm leading-7 text-white/76">
                {config.reducedMotionHint}
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
