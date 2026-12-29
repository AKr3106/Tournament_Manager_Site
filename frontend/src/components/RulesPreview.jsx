import { useRef } from "react";
import { Link } from "react-router-dom";
import ChequeredDissolve from "./ChequeredDissolve";
import ContourBackdrop from "./ContourBackdrop";
import ChamferButton from "./ChamferButton";
import { TextReveal, useInView } from "../lib/useMotion";
import { SPRING_CONFIGS } from "../lib/motion";

const CALENDAR_ROUNDS = [
  { code: "R01", title: "DRAFT LOTTERY", date: "LIVE SELECTION", status: "active", to: "/lottery" },
  { code: "R02", title: "GROUP STAGE", date: "ROUND ROBIN", status: "upcoming", to: "/tournament" },
  { code: "R03", title: "SEMIFINALS", date: "TOP 4 PLAYOFF", status: "upcoming", to: "/tournament" },
  { code: "R04", title: "GRAND FINAL", date: "CHAMPIONSHIP", status: "upcoming", to: "/tournament" },
  { code: "R05", title: "AWARDS NIGHT", date: "BOOT & GLOVES", status: "upcoming", to: "/leaderboard" },
];

export default function RulesPreview() {
  const sectionRef = useRef(null);
  const stripRef = useRef(null);
  const inView = useInView(sectionRef, { rootMargin: "0px 0px -15% 0px", once: true });
  const stripInView = useInView(stripRef, { rootMargin: "0px 0px -20% 0px", once: true });

  return (
    <section
      ref={sectionRef}
      className="relative bg-[var(--background)] text-[var(--foreground)] overflow-hidden"
      style={{ containerType: "inline-size" }}
    >
      {/* Contour Field */}
      <ContourBackdrop variant="light" />

      {/* Chequered Dissolve from Timeline (dark) into Light */}
      <ChequeredDissolve carry="dark" className="z-30" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 pt-32 pb-20">
        <p
          className="font-medium tracking-[-0.02em] text-[var(--accent)] mb-4"
          style={{ fontSize: "var(--type-eyebrow)" }}
        >
          Matchday Protocol
        </p>

        <h2
          className="font-display font-bold uppercase leading-[0.95] text-[var(--foreground)]"
          style={{ fontSize: "var(--type-impact)" }}
        >
          <TextReveal
            text="FROM THE PITCH."
            by="word"
            stagger={100}
            active={inView}
            mode="forward"
            config={SPRING_CONFIGS.REVEAL}
            columnGap="0.28em"
          />
        </h2>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-7 space-y-6">
            <p
              className="uppercase leading-[1.25] text-[var(--foreground)] max-w-xl"
              style={{ fontSize: "var(--type-lead)" }}
            >
              REPORT BY 5:00 PM SHARP. 14-MINUTE HIGH-INTENSITY MATCHES (7+7). STRICTLY NO PRE-STACKED ROSTERS — PURE FOOTBALL CHEMISTRY DECIDED ON THE TURF.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <ChamferButton to="/rules">READ FULL RULES</ChamferButton>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {[
              { k: "5:00 PM", v: "REPORTING TIME" },
              { k: "7 + 7 MIN", v: "MATCH DURATION" },
              { k: "5 A-SIDE", v: "ACTIVE ROSTER" },
              { k: "LIMITED", v: "OUTSIDE SPECTATORS" },
            ].map((item) => (
              <div
                key={item.v}
                className="p-4 rounded-lg border border-[var(--border-muted)] bg-[var(--background)]/80"
              >
                <span
                  className="font-display font-bold leading-[0.95] block text-[var(--foreground)]"
                  style={{ fontSize: "var(--type-heading)" }}
                >
                  {item.k}
                </span>
                <span
                  className="uppercase text-[var(--foreground-muted)] mt-2 block"
                  style={{ fontSize: "var(--type-eyebrow)" }}
                >
                  {item.v}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Dark Band: 5-Round Tournament Calendar Strip */}
      <div
        ref={stripRef}
        className="relative z-10 bg-[var(--surface-black)] text-[var(--foreground-on-dark)] py-12 px-6 sm:px-8 border-t border-[var(--border-on-dark)]"
      >
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <span
              className="uppercase font-medium tracking-[-0.02em] text-[var(--accent)]"
              style={{ fontSize: "var(--type-eyebrow)" }}
            >
              SEASON 02 // TOURNAMENT CALENDAR
            </span>
            <span
              className="uppercase text-[var(--foreground-on-dark-faint)]"
              style={{ fontSize: "var(--type-eyebrow)" }}
            >
              5 STAGES
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {CALENDAR_ROUNDS.map((r, idx) => (
              <Link
                key={r.code}
                to={r.to}
                className={`group relative block p-5 rounded-lg border transition-all duration-500 hover:border-[var(--accent)] ${
                  r.status === "active"
                    ? "border-[var(--accent)] bg-[var(--surface-dark)]"
                    : "border-[var(--border-on-dark)] bg-[var(--surface-black)]"
                }`}
                style={{
                  opacity: stripInView ? 1 : 0,
                  transform: stripInView ? "translateY(0)" : "translateY(1rem)",
                  transitionDelay: `${idx * 90}ms`,
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`uppercase font-bold ${
                      r.status === "active"
                        ? "text-[var(--accent)]"
                        : "text-[var(--foreground-on-dark-muted)]"
                    }`}
                    style={{ fontSize: "var(--type-eyebrow)" }}
                  >
                    {r.code}
                  </span>
                  {r.status === "active" ? (
                    <span className="inline-flex items-center gap-1.5 text-sm uppercase text-[var(--accent)] font-bold">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                      LIVE
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="text-[var(--foreground-on-dark-muted)] group-hover:text-[var(--accent)] group-hover:translate-x-1 transition-all"
                    >
                      →
                    </span>
                  )}
                </div>
                <h3
                  className="font-display font-bold uppercase leading-[0.95] text-[var(--foreground-on-dark)] group-hover:text-[var(--accent)] transition-colors"
                  style={{ fontSize: "var(--type-title)" }}
                >
                  {r.title}
                </h3>
                <p
                  className="uppercase text-[var(--foreground-on-dark-faint)] mt-2"
                  style={{ fontSize: "var(--type-eyebrow)" }}
                >
                  {r.date}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
