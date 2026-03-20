import type { HeroSceneConfig } from "@/src/config";

type HeroFallbackStageProps = {
  scene: HeroSceneConfig;
};

export function HeroFallbackStage({ scene }: HeroFallbackStageProps) {
  const { palette } = scene;

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 18% 26%, ${palette.posterGlow}18 0%, transparent 18%), radial-gradient(circle at 70% 18%, ${palette.nebulaC}48 0%, transparent 18%), radial-gradient(circle at 58% 76%, ${palette.nebulaB}82 0%, transparent 34%), linear-gradient(180deg, ${palette.background} 0%, ${palette.fog} 100%)`,
        }}
      />
      <div className="absolute inset-0 bg-grid-fade bg-[size:6rem_6rem] opacity-[0.03]" />
      <div className="absolute inset-0 opacity-55 [background-image:radial-gradient(circle_at_10%_18%,rgba(255,255,255,0.9)_0,rgba(255,255,255,0.9)_0.7px,transparent_1px),radial-gradient(circle_at_24%_48%,rgba(120,211,255,0.78)_0,rgba(120,211,255,0.78)_0.8px,transparent_1.3px),radial-gradient(circle_at_72%_20%,rgba(255,214,165,0.78)_0,rgba(255,214,165,0.78)_0.8px,transparent_1.3px),radial-gradient(circle_at_84%_62%,rgba(189,234,255,0.72)_0,rgba(189,234,255,0.72)_0.6px,transparent_1.2px)] [background-size:28rem_28rem,34rem_34rem,42rem_42rem,30rem_30rem]" />

      <div className="absolute left-[-10%] top-[8%] h-[38rem] w-[38rem] rounded-full border border-[#7eefff]/16 bg-[radial-gradient(circle_at_32%_28%,rgba(255,255,255,0.98),rgba(122,196,255,0.92)_12%,rgba(42,108,168,0.96)_24%,rgba(33,96,84,0.88)_38%,rgba(16,45,82,0.98)_58%,rgba(2,10,22,0)_74%)] shadow-[0_0_140px_rgba(92,196,255,0.24)]" />
      <div className="absolute left-[4%] top-[17%] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle_at_40%_38%,rgba(255,255,255,0.34),rgba(255,255,255,0.04)_62%,rgba(255,255,255,0)_72%)] opacity-80 mix-blend-screen blur-sm" />
      <div className="absolute left-[12%] top-[60%] h-48 w-96 -rotate-[16deg] rounded-full opacity-34 blur-3xl" style={{ background: palette.nebulaA }} />
      <div className="absolute right-[8%] top-[26%] h-36 w-80 rotate-[10deg] rounded-full opacity-24 blur-3xl" style={{ background: palette.nebulaC }} />
      <div className="absolute right-[22%] top-[18%] h-28 w-[34rem] rotate-[18deg] rounded-full bg-[linear-gradient(90deg,rgba(255,255,255,0),rgba(126,240,255,0.16),rgba(255,255,255,0))] opacity-58 blur-xl" />

      <div className="absolute right-[6%] top-[18%] h-[30rem] w-[38rem] rotate-[-22deg] opacity-92">
        <div className="absolute left-[11%] top-[30%] h-16 w-28 rounded-[2rem] border border-white/12 bg-white/[0.06]" />
        <div className="absolute left-[34%] top-[22%] h-40 w-20 rounded-full border border-white/14 bg-white/[0.04]" />
        <div className="absolute left-[60%] top-[21%] h-40 w-20 rounded-full border border-white/14 bg-white/[0.04]" />
        <div className="absolute left-[0%] top-[22%] h-9 w-28 skew-x-[-18deg] rounded-sm bg-[#223f64]/90 shadow-[0_0_36px_rgba(64,129,255,0.26)]" />
        <div className="absolute left-[0%] top-[37%] h-9 w-32 skew-x-[-18deg] rounded-sm bg-[#223f64]/90 shadow-[0_0_36px_rgba(64,129,255,0.26)]" />
        <div className="absolute right-[0%] top-[22%] h-9 w-28 skew-x-[18deg] rounded-sm bg-[#223f64]/90 shadow-[0_0_36px_rgba(64,129,255,0.26)]" />
        <div className="absolute right-[-2%] top-[37%] h-9 w-32 skew-x-[18deg] rounded-sm bg-[#223f64]/90 shadow-[0_0_36px_rgba(64,129,255,0.26)]" />
        <div className="absolute left-[20%] top-[63%] h-6 w-44 rounded-full bg-white/[0.08]" />
        <div className="absolute left-[30%] top-[70%] h-5 w-24 rounded-full bg-white/[0.08]" />
      </div>
    </div>
  );
}
