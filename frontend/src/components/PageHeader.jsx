import ContourBackdrop from "./ContourBackdrop";
import { TextReveal } from "../lib/useMotion";
import { SPRING_CONFIGS } from "../lib/motion";

export default function PageHeader({
  eyebrow,
  title,
  subtitle,
  dark = false,
  children,
}) {
  return (
    <section
      className={`relative overflow-hidden border-b ${
        dark
          ? "bg-[var(--surface-black)] text-[var(--foreground-on-dark)] border-[var(--border-on-dark)]"
          : "bg-transparent text-[var(--foreground)] border-[var(--border-muted)]"
      }`}
    >
      {dark && <ContourBackdrop variant="dark" />}
      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 py-14 sm:py-20">
        {eyebrow && (
          <p
            className="uppercase font-medium tracking-[-0.02em] leading-[0.9] text-[var(--accent)] mb-3"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            {eyebrow}
          </p>
        )}
        <h1 className="font-display font-bold uppercase leading-[0.95] tracking-tight text-[2.25rem] sm:text-[3.5rem] xl:text-[5.5rem]">
          <TextReveal
            text={title}
            by="word"
            stagger={90}
            config={SPRING_CONFIGS.REVEAL}
            mode="once"
          />
        </h1>
        {subtitle && (
          <p
            className={`mt-5 max-w-2xl uppercase leading-[1.3] ${
              dark
                ? "text-[var(--foreground-on-dark-muted)]"
                : "text-[var(--foreground-muted)]"
            }`}
            style={{ fontSize: "var(--type-body)" }}
          >
            {subtitle}
          </p>
        )}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}
