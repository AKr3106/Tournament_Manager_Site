import { useEffect, useRef, useState } from "react";
import ChequeredDissolve from "./ChequeredDissolve";
import { TextReveal, useInView } from "../lib/useMotion";
import { SPRING_CONFIGS, subscribe } from "../lib/motion";

// Football tactical passing path in 1440x800 authoring space (clockwise from kickoff)
const PITCH_PASS_PATH = [
  [720, 400], [660, 400], [590, 380], [510, 340], [430, 290], [360, 240],
  [300, 195], [270, 175], [260, 210], [265, 270], [275, 340], [285, 410],
  [310, 480], [355, 545], [415, 595], [485, 620], [565, 610], [645, 580],
  [730, 545], [815, 515], [900, 495], [985, 485], [1065, 495], [1135, 520],
  [1180, 550], [1185, 500], [1180, 430], [1170, 355], [1155, 285], [1125, 225],
  [1070, 185], [1000, 175], [920, 195], [845, 235], [785, 290], [745, 345],
  [720, 400],
];

const PITCH_MARKERS = [
  { x: 270, y: 175, idx: 7 },
  { x: 485, y: 620, idx: 15 },
  { x: 1180, y: 550, idx: 24 },
  { x: 1070, y: 185, idx: 30 },
];

const CUMULATIVE = PITCH_PASS_PATH.reduce((acc, pt, i) => {
  if (i === 0) return [0];
  const prev = PITCH_PASS_PATH[i - 1];
  acc.push(acc[i - 1] + Math.hypot(pt[0] - prev[0], pt[1] - prev[1]));
  return acc;
}, []);
const TOTAL_LEN = CUMULATIVE[CUMULATIVE.length - 1];

export default function TournamentShort() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const dotsCanvasRef = useRef(null);
  const traceCanvasRef = useRef(null);
  const plateRef = useRef(null);
  const ruleRef = useRef(null);
  const globeMeridianRef = useRef(null);
  const pingRef = useRef(null);

  const inView = useInView(sectionRef, { rootMargin: "0px 0px -15% 0px", once: true });
  const [lapArmed, setLapArmed] = useState(false);

  // Trigger 6s tactical lap once when arriving
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
          setLapArmed(true);
          obs.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Animate plate + cyan rule on arrival
  useEffect(() => {
    if (!inView) return;
    if (ruleRef.current) {
      ruleRef.current.style.transition = "transform 500ms cubic-bezier(0.2, 0, 0, 1) 260ms, opacity 400ms ease 260ms";
      ruleRef.current.style.transform = "scaleX(1)";
      ruleRef.current.style.opacity = "1";
    }
    if (plateRef.current) {
      plateRef.current.style.transition = "transform 600ms cubic-bezier(0.2, 0, 0, 1) 260ms, opacity 500ms ease 260ms";
      plateRef.current.style.transform = "translateY(0)";
      plateRef.current.style.opacity = "1";
    }
  }, [inView]);

  // Fit 1440x800 stage to container
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const fit = () => {
      const w = section.clientWidth;
      const h = section.clientHeight;
      const scale = Math.max(w / 1440, h / 800);
      const tx = (w - 1440 * scale) / 2;
      const ty = (h - 800 * scale) / 2;
      stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(section);
    return () => ro.disconnect();
  }, []);

  // Halftone stadium/pitch dots + cursor reticle
  useEffect(() => {
    const canvas = dotsCanvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 1440;
    canvas.height = 800;

    const pitchX = 22;
    const pitchY = 22;
    const pointer = { x: -999, y: -999, active: false };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((e.clientX - rect.left) / rect.width) * 1440;
      const y = ((e.clientY - rect.top) / rect.height) * 800;
      pointer.x = x;
      pointer.y = y;
      pointer.active =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
    };
    const onLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("blur", onLeave);

    const drawDots = () => {
      ctx.clearRect(0, 0, 1440, 800);
      const cols = Math.floor(1440 / pitchX);
      const rows = Math.floor(800 / pitchY);

      const pCol = Math.round(pointer.x / pitchX);
      const pRow = Math.round(pointer.y / pitchY);

      for (let r = 2; r < rows - 2; r++) {
        for (let c = 3; c < cols - 3; c++) {
          const x = c * pitchX;
          const y = r * pitchY;

          // Stadium oval mask
          const dx = (x - 720) / 560;
          const dy = (y - 400) / 310;
          if (dx * dx + dy * dy > 1.0) continue;

          const dist = pointer.active ? Math.hypot(x - pointer.x, y - pointer.y) : 9999;
          const onArm = pointer.active && (c === pCol || r === pRow) && dist < 240;
          const lit = pointer.active ? Math.max(0, 1 - dist / 150) : 0;

          if (lit > 0.25 || onArm) {
            const size = 4 + lit * 8;
            if ((c + r) % 2 === 0) {
              ctx.fillStyle = lit > 0.5 ? "#02d2e3" : "#7a7a7a";
              ctx.fillRect(x - size / 2, y - size / 2, size, size);
            }
          } else {
            ctx.fillStyle = "#4d4d4d";
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    const unsub = subscribe(drawDots, () => 1000 / 30);
    return () => {
      unsub();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  // Globe meridian & hub ping animations
  useEffect(() => {
    const start = performance.now();
    const unsub = subscribe((now) => {
      const elapsed = (now - start) / 1000;
      if (globeMeridianRef.current) {
        const turn = ((elapsed % 10) / 10) * Math.PI * 2;
        const rx = Math.max(0.5, Math.abs(Math.cos(turn)) * 18);
        globeMeridianRef.current.setAttribute("rx", rx.toFixed(2));
      }
      if (pingRef.current) {
        const v = (elapsed % 4.2) / 4.2;
        const eased = 1 - (1 - v) * (1 - v);
        pingRef.current.setAttribute("r", (10.6 + eased * 86).toFixed(2));
        pingRef.current.setAttribute("opacity", (0.4 * (1 - eased) * (1 - eased)).toFixed(3));
      }
    }, () => 1000 / 45);
    return () => unsub();
  }, []);

  // 6-second tactical pass trace
  useEffect(() => {
    if (!lapArmed) return;
    const canvas = traceCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 1440;
    canvas.height = 800;

    const startTime = performance.now();
    const LAP_MS = 6000;
    const COOL_MS = 800;

    const unsub = subscribe((now) => {
      const elapsed = now - startTime;
      const rawLap = Math.min(1, elapsed / LAP_MS);
      const lap = 0.5 - 0.5 * Math.cos(Math.PI * rawLap);
      const heat =
        elapsed <= LAP_MS
          ? 1
          : Math.max(0, 1 - Math.pow((elapsed - LAP_MS) / COOL_MS, 0.33));

      const targetDist = lap * TOTAL_LEN;
      const pts = [];
      for (let i = 0; i < PITCH_PASS_PATH.length; i++) {
        if (CUMULATIVE[i] <= targetDist) {
          pts.push(PITCH_PASS_PATH[i]);
        } else {
          const prev = PITCH_PASS_PATH[i - 1];
          const cur = PITCH_PASS_PATH[i];
          const ratio = (targetDist - CUMULATIVE[i - 1]) / (CUMULATIVE[i] - CUMULATIVE[i - 1] || 1);
          pts.push([
            prev[0] + (cur[0] - prev[0]) * ratio,
            prev[1] + (cur[1] - prev[1]) * ratio,
          ]);
          break;
        }
      }

      ctx.clearRect(0, 0, 1440, 800);
      if (pts.length > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Outer additive glow
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(2, 210, 227, 0.14)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();
        ctx.restore();

        // Crisp cyan line
        ctx.strokeStyle = "#02d2e3";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();

        // Hot filament tip
        if (heat > 0.01) {
          const tip = pts[pts.length - 1];
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const grad = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], 18);
          grad.addColorStop(0, `rgba(255, 255, 255, ${0.9 * heat})`);
          grad.addColorStop(0.4, `rgba(2, 210, 227, ${0.55 * heat})`);
          grad.addColorStop(1, "rgba(2, 210, 227, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(tip[0], tip[1], 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Light up 4 tactical zone markers
      for (const m of PITCH_MARKERS) {
        if (targetDist >= CUMULATIVE[m.idx]) {
          ctx.fillStyle = "#02d2e3";
          ctx.beginPath();
          ctx.arc(m.x, m.y, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }, () => 1000 / 60);

    return () => unsub();
  }, [lapArmed]);

  return (
    <section
      ref={sectionRef}
      data-season=""
      className="relative isolate min-h-[var(--season-h,100lvh)] overflow-hidden bg-[var(--surface-black)] text-[var(--foreground-on-dark)]"
      style={{ containerType: "inline-size" }}
    >
      {/* Tactical Pitch Stage (1440x800) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none"
        style={{
          maskImage: "linear-gradient(to bottom, transparent 0, #000 10%, #000 90%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 10%, #000 90%, transparent 100%)",
        }}
      >
        <div
          ref={stageRef}
          className="absolute left-0 top-0 w-[1440px] h-[800px] origin-top-left"
        >
          <canvas ref={dotsCanvasRef} className="absolute inset-0 w-full h-full" />

          {/* Football Pitch Vector Markings + Grid + Ping */}
          <svg
            viewBox="0 0 1440 800"
            className="absolute inset-0 w-full h-full overflow-visible"
          >
            {/* Dashed tactical grid */}
            <g stroke="var(--map-grid)" strokeWidth="1.2" strokeDasharray="8 6">
              <line x1="360" y1="-200" x2="360" y2="1000" />
              <line x1="720" y1="-200" x2="720" y2="1000" />
              <line x1="1080" y1="-200" x2="1080" y2="1000" />
              <line x1="-200" y1="400" x2="1640" y2="400" />
            </g>

            {/* Pitch outline */}
            <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2">
              <rect x="180" y="110" width="1080" height="580" />
              <line x1="720" y1="110" x2="720" y2="690" />
              <rect x="180" y="250" width="140" height="300" />
              <rect x="1120" y="250" width="140" height="300" />
              <rect x="180" y="325" width="55" height="150" />
              <rect x="1205" y="325" width="55" height="150" />
            </g>

            {/* Center hub rings + radar ping */}
            <circle cx="720" cy="400" r="42" fill="none" stroke="var(--map-grid)" strokeWidth="1.8" />
            <circle cx="720" cy="400" r="190" fill="none" stroke="var(--map-grid-ghost)" strokeWidth="1.2" />
            <circle cx="720" cy="400" r="245" fill="none" stroke="var(--map-grid-ghost)" strokeWidth="1.2" />
            <circle ref={pingRef} cx="720" cy="400" r="10.6" fill="none" stroke="var(--accent)" strokeWidth="1.4" opacity="0.4" />
            <circle cx="720" cy="400" r="6" fill="var(--map-mark)" />

            {/* Corner ticks */}
            {[
              [40, 45],
              [1390, 45],
              [40, 520],
              [1390, 520],
              [40, 745],
              [650, 745],
            ].map(([x, y], i) => (
              <rect key={i} x={x} y={y} width="9" height="9" fill="var(--map-mark)" />
            ))}
          </svg>

          <canvas ref={traceCanvasRef} className="absolute inset-0 w-full h-full" />
        </div>
      </div>

      {/* Chequered Dissolve Seam */}
      <ChequeredDissolve carry="light" className="z-10 !h-[18svh] lg:!h-[34svh]" />

      {/* Copy Column */}
      <div className="relative z-20 min-h-[var(--season-h,100lvh)] flex flex-col justify-between gap-10 lg:gap-16 pt-[20svh] lg:pt-[4.8611cqw] px-[1.5rem] sm:px-[var(--season-gutter)] pb-[2rem] sm:pb-[var(--season-gutter)]">
        {/* Left Rail */}
        <div className="max-w-xl">
          <h2
            className="font-display font-bold uppercase leading-[0.95] text-[var(--accent)]"
            style={{ fontSize: "max(3.8194cqw, var(--head-min, 0px))" }}
          >
            <TextReveal
              text="THE SEASON"
              by="word"
              stagger={110}
              delayIn={0}
              active={inView}
              mode="forward"
              config={SPRING_CONFIGS.REVEAL}
              columnGap="0.28em"
            />
            <span className="flex items-baseline">
              <TextReveal
                text="SO FAR"
                by="word"
                stagger={110}
                delayIn={130}
                active={inView}
                mode="forward"
                config={SPRING_CONFIGS.REVEAL}
                columnGap="0.28em"
              />
              <span className="text-[var(--foreground-on-dark)]">.</span>
            </span>
          </h2>

          <div
            ref={ruleRef}
            className="w-[1.6667cqw] min-w-[18px] h-[0.1389cqw] min-h-[2px] bg-[var(--accent)] mt-[max(1.9444cqw,var(--head-air,0px))] origin-left"
            style={{ transform: "scaleX(0)", opacity: 0 }}
          />

          <p
            className="uppercase leading-[1.1] mt-[max(2.0833cqw,var(--head-air,0px))] w-[max(16.1111cqw,var(--copy-min-w,15rem))]"
            style={{ fontSize: "max(1.25cqw, var(--copy-min-size, 1rem))" }}
          >
            <TextReveal
              text="EVERY MATCH IS A STEP FORWARD. HERE'S HOW THE LEAGUE IS SHAPING UP."
              by="word"
              stagger={34}
              delayIn={350}
              active={inView}
              mode="forward"
              config={SPRING_CONFIGS.COPY_FAST}
              columnGap="0.22em"
            />
          </p>
        </div>

        {/* Bottom-Right Standings Plate */}
        <div
          ref={plateRef}
          className="relative self-end grid grid-cols-[var(--plate-cell,5.7639cqw)_1fr] w-[max(21.5cqw,310px)] h-[max(5.8cqw,86px)]"
          style={{ opacity: 0, transform: "translateY(0.75rem)" }}
        >
          <svg
            viewBox="0 0 277 78"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <path
              d="M0.5 0.5H276.5V69L268 77.5H0.5Z"
              fill="var(--surface-black)"
              stroke="var(--accent)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="83"
              y1="0.5"
              x2="83"
              y2="77.5"
              stroke="var(--accent)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Badge Cell */}
          <div className="relative z-10 flex flex-col items-center justify-center gap-[var(--plate-badge-gap,0.7639cqw)]">
            <svg
              viewBox="0 0 37 23"
              aria-hidden="true"
              className="w-[var(--plate-globe-w,2.5694cqw)] h-[var(--plate-globe-h,1.5972cqw)]"
            >
              <ellipse cx="18.5" cy="11.5" rx="18" ry="11" fill="none" stroke="var(--accent)" strokeWidth="1" />
              <line x1="0.5" y1="11.5" x2="36.5" y2="11.5" stroke="var(--accent)" strokeWidth="1" />
              <ellipse ref={globeMeridianRef} cx="18.5" cy="11.5" rx="9" ry="11" fill="none" stroke="var(--accent)" strokeWidth="1" />
            </svg>
            <div
              className="flex items-center gap-[0.3em] uppercase leading-[0.72] tracking-[-0.02em]"
              style={{ fontSize: "var(--plate-eyebrow, max(0.8333cqw, var(--type-min, 12px)))" }}
            >
              <span className="text-[var(--foreground-on-dark)]">RKM</span>
              <span className="text-[var(--accent)]">/ 2026</span>
            </div>
          </div>

          {/* Stats Cell */}
          <dl
            className="relative z-10 flex flex-col justify-center pl-[var(--plate-stats-left,1.1111cqw)] gap-[var(--plate-stats-gap,0.5556cqw)] uppercase leading-[0.72] m-0"
            style={{ fontSize: "var(--plate-body, max(0.9722cqw, var(--type-min, 13px)))" }}
          >
            {[
              { k: "06", v: "CONTENDING TEAMS" },
              { k: "05", v: "PLAYERS / TEAM" },
              { k: "30", v: "DRAFT POOL." },
            ].map((row, idx) => (
              <div key={row.v} className="flex items-baseline gap-[0.45em] whitespace-nowrap">
                <dt className="text-[var(--accent)] font-bold shrink-0">
                  <TextReveal
                    text={row.k}
                    by="letter"
                    stagger={22}
                    delayIn={430 + idx * 110}
                    active={inView}
                    mode="forward"
                    config={SPRING_CONFIGS.TYPE}
                    columnGap="0em"
                    className="!flex-nowrap whitespace-nowrap"
                  />
                </dt>
                <dd className="m-0 text-[var(--foreground-on-dark)] whitespace-nowrap">
                  <TextReveal
                    text={row.v}
                    by="letter"
                    stagger={18}
                    delayIn={500 + idx * 110}
                    active={inView}
                    mode="forward"
                    config={SPRING_CONFIGS.TYPE}
                    columnGap="0.2em"
                    className="!flex-nowrap whitespace-nowrap"
                  />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
