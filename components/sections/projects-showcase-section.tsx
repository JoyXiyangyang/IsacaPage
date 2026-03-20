import { SectionShell } from "@/components/ui/section-shell";
import type { ProjectCardConfig, ProjectsSectionConfig } from "@/src/config";

type ProjectsShowcaseSectionProps = {
  section: ProjectsSectionConfig;
  projects: ProjectCardConfig[];
};

export function ProjectsShowcaseSection({
  section,
  projects,
}: ProjectsShowcaseSectionProps) {
  return (
    <SectionShell
      id={section.id}
      eyebrow={section.eyebrow}
      title={section.title}
      description={section.description}
    >
      <div className="grid gap-6 xl:grid-cols-3">
        {projects.map((project) => (
          <article
            key={project.slug}
            className="surface-card flex h-full flex-col gap-6 p-6"
          >
            <div className="rounded-[1.75rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(119,179,255,0.24),_transparent_34%),linear-gradient(180deg,_rgba(255,255,255,0.08),_rgba(255,255,255,0.03))] p-5">
              <div className="mb-16 text-xs uppercase tracking-[0.32em] text-white/45">
                {project.category}
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-semibold text-white">
                  {project.title}
                </h3>
                <p className="text-sm leading-6 text-white/65">
                  {project.summary}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.22em] text-white/60"
                >
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-auto flex items-center justify-between gap-4 text-sm">
              <span className="text-white/45">{project.status}</span>
              <a
                className="rounded-full border border-white/10 px-4 py-2 text-white/80 hover:border-signal/40 hover:text-white"
                href={project.href}
                target="_blank"
                rel="noreferrer"
              >
                {section.cardCtaLabel}
              </a>
            </div>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
