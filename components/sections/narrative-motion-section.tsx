import { SectionShell } from "@/components/ui/section-shell";
import type { MotionConfig, NarrativeSectionConfig } from "@/src/config";

type NarrativeMotionSectionProps = {
  section: NarrativeSectionConfig;
  motion: MotionConfig;
};

export function NarrativeMotionSection({
  section,
  motion,
}: NarrativeMotionSectionProps) {
  return (
    <SectionShell
      id={section.id}
      eyebrow={section.eyebrow}
      title={section.title}
      description={section.description}
    >
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="grid gap-4">
          {section.beats.map((beat, index) => (
            <article
              key={beat.title}
              className="surface-card relative overflow-hidden p-6"
            >
              <div className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-signal via-aurora to-ember" />
              <div className="space-y-3 pl-4">
                <p className="text-xs uppercase tracking-[0.3em] text-white/45">
                  节点 {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="text-2xl font-semibold text-white">{beat.title}</h3>
                <p className="text-base leading-7 text-white/70">
                  {beat.description}
                </p>
              </div>
            </article>
          ))}
        </div>

        <aside className="surface-card flex flex-col gap-8 p-6">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.3em] text-white/45">
              动效层配置
            </p>
            <h3 className="text-2xl font-semibold text-white">
              {section.sidePanel.title}
            </h3>
            <p className="leading-7 text-white/70">
              {section.sidePanel.description}
            </p>
          </div>

          <div className="grid gap-3">
            {motion.narrative.layers.map((layer) => (
              <div
                key={layer.name}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-base font-medium text-white">{layer.name}</p>
                    <p className="mt-2 text-sm leading-6 text-white/65">
                      {layer.description}
                    </p>
                  </div>
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.26em] text-white/50">
                    {layer.mode}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </SectionShell>
  );
}
