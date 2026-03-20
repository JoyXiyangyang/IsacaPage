import type { HeroSectionConfig } from "@/src/config";

type HeroPosterOverlayProps = {
  hero: HeroSectionConfig;
  sceneLabel: string;
};

export function HeroPosterOverlay({ hero, sceneLabel }: HeroPosterOverlayProps) {
  return (
    <div className="relative z-10 flex min-h-screen flex-col px-6 pb-20 pt-8 sm:px-10 sm:pb-24 sm:pt-10 lg:px-16 lg:pb-28">
      <header className="flex items-start justify-between gap-6">
        <div>
          <div className="inline-flex rounded-full border border-white/12 bg-black/20 px-4 py-2 text-[11px] uppercase tracking-[0.32em] text-white/58 backdrop-blur">
            {hero.nav.label}
          </div>
          <p className="mt-4 text-lg font-medium text-white sm:text-xl">{hero.nav.name}</p>
        </div>
        <div className="hidden rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-[10px] uppercase tracking-[0.34em] text-white/45 backdrop-blur lg:inline-flex">
          {sceneLabel}
        </div>
      </header>

      <div className="flex flex-1 items-end">
        <div className="max-w-[43rem]">
          <div className="mb-6 h-px w-28 bg-gradient-to-r from-white/70 to-transparent" />
          <p className="text-xs uppercase tracking-[0.36em] text-[#a7cdfc] sm:text-sm">{hero.eyebrow}</p>
          <h1 className="mt-5 max-w-[16ch] text-balance text-5xl font-semibold tracking-[-0.065em] text-white sm:text-6xl lg:text-[6.15rem] lg:leading-[0.92]">
            {hero.headline}
          </h1>
          <p className="mt-6 max-w-2xl text-balance text-lg leading-8 text-white/76 sm:text-xl">
            {hero.description}
          </p>
          <p className="mt-7 max-w-xl border-l border-white/14 pl-4 text-sm uppercase tracking-[0.26em] text-white/44 sm:text-[0.95rem]">
            {hero.posterCaption}
          </p>
        </div>
      </div>
    </div>
  );
}
