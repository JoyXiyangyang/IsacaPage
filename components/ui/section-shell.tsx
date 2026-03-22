import type { ComponentPropsWithoutRef, ReactNode } from "react";

type SectionShellProps = ComponentPropsWithoutRef<"section"> & {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  headerClassName?: string;
};

export function SectionShell({
  id,
  eyebrow,
  title,
  description,
  children,
  className,
  contentClassName,
  headerClassName,
  ...props
}: SectionShellProps) {
  return (
    <section
      id={id}
      {...props}
      className={[
        "relative isolate overflow-hidden border-t border-white/10 px-6 py-24 sm:px-10 lg:px-16 lg:py-28",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={["mx-auto flex w-full max-w-7xl flex-col gap-12", contentClassName]
          .filter(Boolean)
          .join(" ")}
      >
        <header
          className={["max-w-3xl space-y-5", headerClassName]
            .filter(Boolean)
            .join(" ")}
        >
          <p className="text-sm font-semibold uppercase tracking-[0.36em] text-signal/80">
            {eyebrow}
          </p>
          <h2 className="text-balance text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
            {title}
          </h2>
          <p className="max-w-2xl text-base leading-8 text-white/70 sm:text-lg">
            {description}
          </p>
        </header>
        {children}
      </div>
    </section>
  );
}
