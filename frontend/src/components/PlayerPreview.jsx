import { useState, useEffect, useRef } from "react";
import API_BASE from "../api";
import ChequeredDissolve from "./ChequeredDissolve";
import ChamferButton from "./ChamferButton";
import { TextReveal, useInView } from "../lib/useMotion";
import { SPRING_CONFIGS, subscribe } from "../lib/motion";

const DEFAULT_MILESTONES = [
  { tag: "2024", title: "FOUNDING KICKOFF", role: "ALUMNI REUNION" },
  { tag: "2025", title: "SEASON 01 CHAMPIONS", role: "6-TEAM KNOCKOUT" },
  { tag: "FW", title: "STRIKER DRAFT POOL", role: "HIGH-PRESS ATTACK" },
  { tag: "DF", title: "DEFENSIVE ANCHORS", role: "BACKLINE WALL" },
  { tag: "GK", title: "SHOT STOPPERS", role: "CLEAN SHEET HUNTERS" },
  { tag: "2026", title: "SEASON 02 LOTTERY", role: "LIVE RANDOMIZED DRAFT" },
];

export default function PlayerPreview() {
  const [players, setPlayers] = useState([]);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const sectionRef = useRef(null);
  const threadRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        const res = await fetch(`${API_BASE}/players`);
        const data = await res.json();
        if (data.success && Array.isArray(data.players)) {
          setPlayers(data.players);
        }
      } catch {
        // silent fallback
      }
    };
    fetchPlayers();
  }, []);

  // Rail thread & rotating square marker driven by scroll
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const unsub = subscribe(() => {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = Math.max(1, rect.height - vh * 0.4);
      const p = Math.min(1, Math.max(0, (vh * 0.6 - rect.top) / total));
      if (threadRef.current) {
        threadRef.current.style.height = `${(p * 100).toFixed(2)}%`;
      }
      if (markerRef.current) {
        markerRef.current.style.top = `${(p * 100).toFixed(2)}%`;
        markerRef.current.style.transform = `translate(-50%, -50%) rotate(${(p * 5 * 90).toFixed(1)}deg)`;
      }
    }, () => 16);

    return () => unsub();
  }, []);

  const rows =
    players.length > 0
      ? players.slice(0, 6).map((p, i) => ({
          tag: p.position || `P0${i + 1}`,
          title: p.name,
          role: p.position === "GK" ? "GOALKEEPER" : p.position === "DF" ? "DEFENDER" : "FORWARD",
          sub: p.batch ? `BATCH ${p.batch}` : "DRAFT POOL_S02",
        }))
      : DEFAULT_MILESTONES.map((m) => ({
          tag: m.tag,
          title: m.title,
          role: m.role,
          sub: "RKM LEGACY",
        }));

  return (
    <section
      ref={sectionRef}
      className="relative bg-[var(--surface-black)] text-[var(--foreground-on-dark)] overflow-hidden"
      style={{ containerType: "inline-size" }}
    >
      <ChequeredDissolve carry="light" className="z-30" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-8 pt-28 pb-24">
        {/* Section Header */}
        <div className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p
              className="font-medium tracking-[-0.02em] text-[var(--accent)] mb-3 text-[length:var(--type-eyebrow)] md:text-[20px] xl:text-[length:var(--type-eyebrow)]"
            >
              Draft Pool
            </p>
            <h2
              className="font-display font-bold uppercase leading-[0.95]"
              style={{ fontSize: "var(--type-display)" }}
            >
              FROM KICKOFF <span className="text-[var(--accent)]">TO GLORY</span>.
            </h2>
          </div>
          <p
            className="uppercase text-[var(--foreground-on-dark-muted)] max-w-sm leading-[1.25] text-[length:var(--type-body)] md:text-[20px] xl:text-[length:var(--type-body)]"
          >
            30 REGISTERED PLAYER ENTERS THE COMMON LOTTERY POOL. NO PRE-STACKED ROSTERS.
          </p>
        </div>

        {/* Timeline Rows with Rail (left-aligned pipeline on mobile, centered on md+) */}
        <div className="relative pl-8 md:pl-0">
          {/* Vertical Rail */}
          <div
            aria-hidden="true"
            className="block absolute left-3 md:left-1/2 top-0 bottom-0 w-[1px] -translate-x-1/2 bg-[var(--timeline-rail)]"
          >
            <div
              ref={threadRef}
              className="w-full bg-[var(--foreground-on-dark)]"
              style={{ height: "0%" }}
            />
            <div
              ref={markerRef}
              className="absolute left-1/2 w-3 h-3 bg-[var(--accent)] border border-[var(--foreground-on-dark)]"
              style={{ top: "0%", transform: "translate(-50%, -50%)" }}
            />
          </div>

          <div className="flex flex-col">
            {rows.map((row, idx) => (
              <TimelineRow
                key={`${row.title}-${idx}`}
                row={row}
                idx={idx}
                dimmed={hoveredIdx !== null && hoveredIdx !== idx}
                onEnter={() => setHoveredIdx(idx)}
                onLeave={() => setHoveredIdx(null)}
              />
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-16 flex justify-center w-full">
          <ChamferButton to="/players">
            ALL {players.length || 30} PLAYERS
          </ChamferButton>
        </div>
      </div>
    </section>
  );
}

function TimelineRow({ row, idx, dimmed, onEnter, onLeave }) {
  const rowRef = useRef(null);
  const inView = useInView(rowRef, { rootMargin: "0px 0px -25% 0px", once: true });
  const isLeft = idx % 2 === 0;

  return (
    <div
      ref={rowRef}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className={`relative grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-16 py-6 md:py-8 border-b border-[var(--border-on-dark)]/50 transition-opacity duration-300 ${
        dimmed ? "opacity-35" : "opacity-100"
      }`}
    >
      {/* Mobile Pipeline Node Tick */}
      <span
        aria-hidden="true"
        className="md:hidden absolute -left-[22px] top-9 w-4 h-[1px] bg-[var(--accent)]/60"
      />
      {/* Year / Tag side */}
      <div
        className={`flex items-center ${
          isLeft ? "md:justify-end md:text-right" : "md:order-2 md:justify-start"
        }`}
      >
        <div
          className="font-display font-bold uppercase leading-[0.9] text-[var(--foreground-on-dark)]/20"
          style={{ fontSize: "var(--type-title)" }}
        >
          <TextReveal
            text={row.tag}
            by="letter"
            stagger={28}
            delayIn={0}
            active={inView}
            mode="once"
            config={SPRING_CONFIGS.YEAR}
            columnGap="0.02em"
          />
        </div>
      </div>

      {/* Stepped-corner plate side */}
      <div className={isLeft ? "" : "md:order-1 md:text-right"}>
        <div className="relative p-6 bg-[var(--timeline-fill)] rounded-lg border border-[var(--timeline-outline)] hover:border-[var(--accent)] transition-colors duration-200">
          <span
            className="uppercase font-medium tracking-[-0.02em] text-[var(--accent)] block mb-2 text-[length:var(--type-eyebrow)] md:text-[20px] xl:text-[length:var(--type-eyebrow)]"
          >
            {row.role} // {row.sub}
          </span>
          <h3
            className="font-display font-bold uppercase leading-[0.95] text-[var(--foreground-on-dark)]"
            style={{ fontSize: "var(--type-title)" }}
          >
            {row.title}
          </h3>
        </div>
      </div>
    </div>
  );
}
