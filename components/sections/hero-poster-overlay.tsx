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
          <div className="editorial-meta inline-flex rounded-full border border-white/12 bg-black/20 px-4 py-2 text-white/54 backdrop-blur">
            {hero.nav.label}
          </div>
          <p className="mt-4 text-[1.02rem] font-medium tracking-[0.01em] text-white/88 sm:text-[1.12rem]">
            {hero.nav.name}
          </p>
        </div>
        <div className="editorial-meta hidden rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-white/42 backdrop-blur lg:inline-flex">
          {sceneLabel}
        </div>
      </header>

      <div className="flex flex-1 items-end">
        <div className="max-w-[42rem]">
          <div className="mb-6 h-px w-24 bg-gradient-to-r from-white/68 to-transparent" />
          <p className="editorial-kicker text-[#a7cdfc]/78">{hero.eyebrow}</p>
          <h1 className="editorial-title editorial-title-hero mt-5 max-w-[15ch] text-white">
            {hero.headline}
          </h1>
          <p className="editorial-body editorial-body-hero mt-6 max-w-[34rem] text-white/76">
            {hero.description}
          </p>
          <p className="editorial-caption mt-7 max-w-[28rem] border-l border-white/14 pl-4 text-white/48">
            {hero.posterCaption}
          </p>
        </div>
      </div>
    </div>
  );
}
