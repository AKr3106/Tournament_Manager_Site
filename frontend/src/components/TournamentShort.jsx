import { useEffect, useRef, useState } from "react";
import ChequeredDissolve from "./ChequeredDissolve";
import { TextReveal, useInView } from "../lib/useMotion";
import { SPRING_CONFIGS, subscribe } from "../lib/motion";

// ─── Tournament Journey Path ──────────────────────────────────────────────────
//
// Rules enforced:
//   1. Starts at LEFT  goal mouth (180, 400) — LOTTERY DRAW
//   2. Ends   at RIGHT goal mouth (1260, 400) — GRAND FINAL
//   3. Every point's X is STRICTLY GREATER than the point before it.
//      → the spline only ever moves rightward, so it can never cross itself.
//   4. Y alternates high / low to produce a smooth wave across the pitch.
//   5. All named stops sit on the wave peaks/valleys so labels are legible.
//
// X layout (every value unique, strictly increasing):
//   180  260  330  400  470  540  610  680  720  760  830  900  970  1040
//   1100 1160 1210 1260
//
// Y wave (alternating top / bottom within pitch interior y=130..670):
//   400  150  610  150  610  150  610  400  400  610  150  610  150  610
//   150  610  400
// ─────────────────────────────────────────────────────────────────────────────

const WAYPOINTS = [
  // Phase 0 — Lottery: left goal mouth (centre of left goal line)
  { x:  180, y: 400, code: "LOTTERY", label: "LOTTERY DRAW", sub: "30 PLAYERS POOLED",       stage: "PRE-SEASON DRAFT", detail: "6 BALANCED TEAMS FORMED VIA RANDOMIZED LOTTERY" },

  // Phase 1 — Group A (left third, x 260–680)
  { x:  260, y: 150, code: null,      label: null,           sub: null,                      stage: null,               detail: null },
  { x:  340, y: 620, code: "M1",      label: "MATCH 1",      sub: "TEAM 1 vs TEAM 3",        stage: "GROUP A · R1",     detail: "OPENING FIXTURE · 3 PTS FOR WIN" },
  { x:  420, y: 150, code: null,      label: null,           sub: null,                      stage: null,               detail: null },
  { x:  510, y: 620, code: "M2",      label: "MATCH 2",      sub: "TEAM 2 vs TEAM 4",        stage: "GROUP A · R2",     detail: "GROUP A CLASH · TOP 2 QUALIFY" },
  { x:  600, y: 150, code: "M3",      label: "MATCH 3",      sub: "TEAM 3 vs TEAM 5",        stage: "GROUP A · R3",     detail: "GROUP A DECIDER · GOAL DIFFERENCE COUNTS" },

  // Halfway crossing (x=720, back to centre height so wave re-centres)
  { x:  680, y: 400, code: null,      label: null,           sub: null,                      stage: null,               detail: null },
  { x:  720, y: 400, code: null,      label: null,           sub: null,                      stage: null,               detail: null },
  { x:  760, y: 400, code: null,      label: null,           sub: null,                      stage: null,               detail: null },

  // Phase 2 — Group B (right third, x 830–1100)
  { x:  840, y: 620, code: "M4",      label: "MATCH 4",      sub: "TEAM 4 vs TEAM 6",        stage: "GROUP B · R1",     detail: "GROUP B OPENER · 3 PTS FOR WIN" },
  { x:  930, y: 150, code: null,      label: null,           sub: null,                      stage: null,               detail: null },
  { x: 1010, y: 620, code: "M5",      label: "MATCH 5",      sub: "TEAM 5 vs TEAM 1",        stage: "GROUP B · R2",     detail: "GROUP B CLASH · TOP 2 QUALIFY" },
  { x: 1090, y: 150, code: "M6",      label: "MATCH 6",      sub: "TEAM 6 vs TEAM 2",        stage: "GROUP B · R3",     detail: "GROUP B DECIDER · SEMIFINAL SEEDING" },

  // Phase 3 — Knockouts (x 1140–1260)
  { x: 1150, y: 580, code: "SF1",     label: "SEMIFINAL 1",  sub: "A TOPPER vs B RUNNER-UP", stage: "KNOCKOUT · SF1",   detail: "SINGLE-LEG ELIMINATOR · WINNER TO FINAL" },
  { x: 1210, y: 210, code: "SF2",     label: "SEMIFINAL 2",  sub: "B TOPPER vs A RUNNER-UP", stage: "KNOCKOUT · SF2",   detail: "SINGLE-LEG ELIMINATOR · WINNER TO FINAL" },

  // Phase 4 — Grand Final: right goal mouth
  { x: 1260, y: 400, code: "FINAL",   label: "GRAND FINAL",  sub: "CHAMPION DECIDED HERE",   stage: "CHAMPIONSHIP",     detail: "01 MATCH DECIDES ALL · RKM LEGACY CUP" },
];

const NAMED_INDICES = WAYPOINTS.reduce((acc, wp, idx) => {
  if (wp.label) acc.push(idx);
  return acc;
}, []);

// ─── Centripetal Catmull-Rom spline ──────────────────────────────────────────
// Passes smoothly through every waypoint. alpha=0.5 prevents cusps.
// `steps` sub-samples per segment → more steps = smoother curve.
function buildCatmullRom(wps, steps = 32, alpha = 0.5) {
  if (wps.length < 2) return wps.map((p) => [p.x, p.y]);

  // Phantom points so the curve starts/ends exactly on the first/last waypoint
  const ext = [
    { x: 2 * wps[0].x - wps[1].x,                       y: 2 * wps[0].y - wps[1].y                       },
    ...wps,
    { x: 2 * wps[wps.length-1].x - wps[wps.length-2].x, y: 2 * wps[wps.length-1].y - wps[wps.length-2].y },
  ];

  const knotDist = (a, b) =>
    Math.pow((b.x - a.x) ** 2 + (b.y - a.y) ** 2, alpha * 0.5);

  const result = [];

  for (let i = 1; i < ext.length - 2; i++) {
    const p0 = ext[i - 1], p1 = ext[i], p2 = ext[i + 1], p3 = ext[i + 2];
    const t0 = 0;
    const t1 = t0 + knotDist(p0, p1);
    const t2 = t1 + knotDist(p1, p2);
    const t3 = t2 + knotDist(p2, p3);

    const count = i === ext.length - 3 ? steps + 1 : steps;
    for (let s = 0; s < count; s++) {
      const t = t1 + (s / steps) * (t2 - t1);

      // Barry–Goldman recursive evaluation
      const seg = (u, v, ta, tb) => tb !== ta ? ((tb - t) * u + (t - ta) * v) / (tb - ta) : (u + v) / 2;

      const A1x = seg(p0.x, p1.x, t0, t1), A1y = seg(p0.y, p1.y, t0, t1);
      const A2x = seg(p1.x, p2.x, t1, t2), A2y = seg(p1.y, p2.y, t1, t2);
      const A3x = seg(p2.x, p3.x, t2, t3), A3y = seg(p2.y, p3.y, t2, t3);
      const B1x = seg(A1x,  A2x,  t0, t2), B1y = seg(A1y,  A2y,  t0, t2);
      const B2x = seg(A2x,  A3x,  t1, t3), B2y = seg(A2y,  A3y,  t1, t3);

      result.push([seg(B1x, B2x, t1, t2), seg(B1y, B2y, t1, t2)]);
    }
  }
  return result;
}

const PATH_PTS = buildCatmullRom(WAYPOINTS);

// Pre-compute cumulative arc-lengths for the full path so we can seek by
// distance (gives constant visual speed rather than speed-by-segment).
const CUMULATIVE = PATH_PTS.reduce((acc, pt, i) => {
  if (i === 0) return [0];
  const prev = PATH_PTS[i - 1];
  acc.push(acc[i - 1] + Math.hypot(pt[0] - prev[0], pt[1] - prev[1]));
  return acc;
}, []);
const TOTAL_LEN = CUMULATIVE[CUMULATIVE.length - 1];

// For each named waypoint work out what distance along PATH_PTS it falls at.
const WAYPOINT_DISTS = WAYPOINTS.map((wp) => {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < PATH_PTS.length; i++) {
    const d = Math.hypot(PATH_PTS[i][0] - wp.x, PATH_PTS[i][1] - wp.y);
    if (d < bestD) { bestD = d; best = CUMULATIVE[i]; }
  }
  return best;
});

// ─── Component ────────────────────────────────────────────────────────────────

export default function TournamentShort() {
  const sectionRef      = useRef(null);
  const pitchBoxRef     = useRef(null);
  const stageRef        = useRef(null);
  const dotsCanvasRef   = useRef(null);
  const traceCanvasRef  = useRef(null);
  const plateRef        = useRef(null);
  const ruleRef         = useRef(null);
  const globeMeridianRef = useRef(null);
  const pingRef         = useRef(null);

  const inView  = useInView(sectionRef, { rootMargin: "0px 0px -15% 0px", once: true });
  const [lapArmed, setLapArmed] = useState(false);

  // Active waypoint index during trace; selectedWP overrides when user clicks a node
  const [activeWP, setActiveWP] = useState(0);
  const [selectedWP, setSelectedWP] = useState(null);
  const [isTabletLayout, setIsTabletLayout] = useState(() => {
    if (typeof window === "undefined") return false;
    const w = window.innerWidth;
    const h = window.innerHeight;
    return (w >= 640 && w < 1024) || (w >= 1024 && w < 1280 && h > w);
  });
  const selectedWPRef = useRef(null);
  const viewModeRef = useRef("desktop");

  useEffect(() => {
    selectedWPRef.current = selectedWP;
  }, [selectedWP]);

  const displayWP = selectedWP ?? activeWP;
  const displayNode = WAYPOINTS[displayWP]?.label
    ? WAYPOINTS[displayWP]
    : WAYPOINTS.slice(0, displayWP + 1).reverse().find((w) => w.label) || WAYPOINTS[0];

  // Trigger journey trace once when ≥25% of section is visible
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
      ruleRef.current.style.transform  = "scaleX(1)";
      ruleRef.current.style.opacity    = "1";
    }
    if (plateRef.current) {
      plateRef.current.style.transition = "transform 600ms cubic-bezier(0.2, 0, 0, 1) 260ms, opacity 500ms ease 260ms";
      plateRef.current.style.transform  = "translateY(0)";
      plateRef.current.style.opacity    = "1";
    }
  }, [inView]);

  // Fit 1440×800 stage inside the dedicated pitchBox container
  useEffect(() => {
    const pitchBox = pitchBoxRef.current;
    const stage    = stageRef.current;
    if (!pitchBox || !stage) return;

    const fit = () => {
      const w = pitchBox.clientWidth;
      const h = pitchBox.clientHeight;
      const winW = window.innerWidth;
      const winH = window.innerHeight;
      const tablet = (winW >= 640 && winW < 1024) || (winW >= 1024 && winW < 1280 && winH > winW);
      setIsTabletLayout(tablet);
      viewModeRef.current = winW < 640 ? "mobile" : tablet ? "tablet" : "desktop";
      const scale = Math.min(w / 1440, h / 800);
      const tx = (w - 1440 * scale) / 2;
      const ty = (h - 800 * scale) / 2;
      stage.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(pitchBox);
    window.addEventListener("resize", fit, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  // Halftone dot field + cursor reticle
  useEffect(() => {
    const canvas  = dotsCanvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width  = 1440;
    canvas.height = 800;

    const pitchX = 22;
    const pitchY = 22;
    const cols = Math.floor(1440 / pitchX);
    const rows = Math.floor(800  / pitchY);

    const resting = document.createElement("canvas");
    resting.width  = 1440;
    resting.height = 800;
    const rCtx = resting.getContext("2d");
    if (rCtx) {
      rCtx.fillStyle = "#4d4d4d";
      rCtx.beginPath();
      for (let r = 2; r < rows - 2; r++) {
        for (let c = 3; c < cols - 3; c++) {
          const x  = c * pitchX;
          const y  = r * pitchY;
          const dx = (x - 720) / 560;
          const dy = (y - 400) / 310;
          if (dx * dx + dy * dy > 1.0) continue;
          rCtx.moveTo(x + 1.5, y);
          rCtx.arc(x, y, 1.5, 0, Math.PI * 2);
        }
      }
      rCtx.fill();
    }

    ctx.drawImage(resting, 0, 0);

    let isVisible = false;
    const io = new IntersectionObserver(([e]) => { isVisible = e.isIntersecting; });
    io.observe(section);

    const target = { x: -999, y: -999, active: false };
    const smooth = { x: -999, y: -999, alpha: 0 };

    const updateCoords = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const inside =
        clientX >= rect.left && clientX <= rect.right &&
        clientY >= rect.top  && clientY <= rect.bottom;
      if (inside) {
        const nx = ((clientX - rect.left)  / rect.width)  * 1440;
        const ny = ((clientY - rect.top)   / rect.height) * 800;
        if (!target.active) { smooth.x = nx; smooth.y = ny; }
        target.x = nx; target.y = ny;
      }
      target.active = inside;
    };

    const onPointerMove = (e) => updateCoords(e.clientX, e.clientY);
    const onTouchMove   = (e) => { if (e.touches?.[0]) updateCoords(e.touches[0].clientX, e.touches[0].clientY); };
    const onLeave       = () => { target.active = false; };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart",  onTouchMove,   { passive: true });
    window.addEventListener("touchmove",   onTouchMove,   { passive: true });
    window.addEventListener("touchend",    onLeave,       { passive: true });
    window.addEventListener("blur", onLeave);

    let needsClear = false;
    const drawDots = () => {
      if (!isVisible) return;
      const goalAlpha = target.active ? 1 : 0;
      smooth.alpha += (goalAlpha - smooth.alpha) * 0.22;

      if (smooth.alpha < 0.01) {
        if (needsClear) {
          ctx.clearRect(0, 0, 1440, 800);
          ctx.drawImage(resting, 0, 0);
          needsClear = false;
        }
        return;
      }

      smooth.x += (target.x - smooth.x) * 0.28;
      smooth.y += (target.y - smooth.y) * 0.28;
      needsClear = true;

      ctx.clearRect(0, 0, 1440, 800);
      ctx.drawImage(resting, 0, 0);

      const pCol = Math.round(smooth.x / pitchX);
      const pRow = Math.round(smooth.y / pitchY);
      const rMin = Math.max(2, pRow - 11);
      const rMax = Math.min(rows - 3, pRow + 11);
      const cMin = Math.max(3, pCol - 11);
      const cMax = Math.min(cols - 4, pCol + 11);

      for (let r = rMin; r <= rMax; r++) {
        for (let c = cMin; c <= cMax; c++) {
          if ((c + r) % 2 !== 0) continue;
          const x  = c * pitchX;
          const y  = r * pitchY;
          const dx = (x - 720) / 560;
          const dy = (y - 400) / 310;
          if (dx * dx + dy * dy > 1.0) continue;

          const dist  = Math.hypot(x - smooth.x, y - smooth.y);
          const onArm = (c === pCol || r === pRow) && dist < 240;
          const lit   = Math.max(0, 1 - dist / 150) * smooth.alpha;

          if (lit > 0.2 || onArm) {
            const size = 4 + lit * 8;
            ctx.clearRect(x - size / 2 - 1, y - size / 2 - 1, size + 2, size + 2);
            ctx.fillStyle = lit > 0.45 ? "#02d2e3" : "#7a7a7a";
            ctx.fillRect(x - size / 2, y - size / 2, size, size);
          }
        }
      }
    };

    const unsub = subscribe(drawDots, () => 1000 / 60 - 2);
    return () => {
      unsub();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchstart",  onTouchMove);
      window.removeEventListener("touchmove",   onTouchMove);
      window.removeEventListener("touchend",    onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);

  // Globe meridian + hub ping animations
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
        const v     = (elapsed % 4.2) / 4.2;
        const eased = 1 - (1 - v) * (1 - v);
        pingRef.current.setAttribute("r",       (10.6 + eased * 86).toFixed(2));
        pingRef.current.setAttribute("opacity", (0.4 * (1 - eased) * (1 - eased)).toFixed(3));
      }
    }, () => 1000 / 45);
    return () => unsub();
  }, []);

  // ── Tournament journey trace ──────────────────────────────────────────────
  // The line travels the full tournament path in 9 s, dwell-pausing ~0.4 s at
  // each named waypoint so the viewer has time to read the label.  After it
  // completes the trace it stays visible (no fade-out), so the full route acts
  // as a permanent infographic while the section is in view.
  useEffect(() => {
    if (!lapArmed) return;
    const canvas = traceCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width  = 1440;
    canvas.height = 800;

    const JOURNEY_MS   = 9000; // total travel time
    const DWELL_MS     = 400;  // extra pause at named waypoints

    // Build a timeline: for each waypoint compute when the tip "arrives" at it,
    // adding DWELL_MS of extra time proportionally.
    const namedCount = WAYPOINTS.filter((w) => w.label).length;
    const travelMs   = JOURNEY_MS - namedCount * DWELL_MS;

    // For each point in PATH_PTS map raw distance → adjusted time
    const adjustedTime = PATH_PTS.map((_, i) => {
      const dist = CUMULATIVE[i];
      let dwellAccum = 0;
      for (let wi = 0; wi < WAYPOINTS.length; wi++) {
        if (!WAYPOINTS[wi].label) continue;
        if (dist > WAYPOINT_DISTS[wi]) dwellAccum += DWELL_MS;
      }
      return (dist / TOTAL_LEN) * travelMs + dwellAccum;
    });
    const totalAdjMs = adjustedTime[adjustedTime.length - 1];

    const startTime = performance.now();
    let finished = false;
    let lastDrawnMode = null;
    let lastDrawnSelected = null;

    const unsub = subscribe((now) => {
      const mode = viewModeRef.current;
      const sel = selectedWPRef.current;
      if (finished && lastDrawnMode === mode && lastDrawnSelected === sel) return;
      lastDrawnMode = mode;
      lastDrawnSelected = sel;

      const elapsed = now - startTime;
      const rawProgress = Math.min(1, elapsed / totalAdjMs);

      // Map elapsed time back to a path index via adjusted timeline
      let ptIdx = PATH_PTS.length - 1;
      for (let i = 0; i < adjustedTime.length; i++) {
        if (adjustedTime[i] >= elapsed) { ptIdx = i; break; }
      }

      const pts = PATH_PTS.slice(0, ptIdx + 1);

      // Decide which waypoint the tip is currently at / just passed
      let currentWP = 0;
      for (let wi = WAYPOINTS.length - 1; wi >= 0; wi--) {
        if (CUMULATIVE[ptIdx] >= WAYPOINT_DISTS[wi]) { currentWP = wi; break; }
      }
      setActiveWP(currentWP);

      ctx.clearRect(0, 0, 1440, 800);

      if (pts.length > 1) {
        ctx.lineCap  = "round";
        ctx.lineJoin = "round";

        // Additive glow
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(2, 210, 227, 0.14)";
        ctx.lineWidth   = 14;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();
        ctx.restore();

        // Crisp cyan line
        ctx.strokeStyle = "#02d2e3";
        ctx.lineWidth   = 4.5;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();

        // Hot filament tip (fades out after journey complete)
        if (rawProgress < 1) {
          const tip = pts[pts.length - 1];
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const grad = ctx.createRadialGradient(tip[0], tip[1], 0, tip[0], tip[1], 18);
          grad.addColorStop(0, "rgba(255, 255, 255, 0.9)");
          grad.addColorStop(0.4, "rgba(2, 210, 227, 0.55)");
          grad.addColorStop(1, "rgba(2, 210, 227, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(tip[0], tip[1], 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw reached waypoint markers + compact clickable node tags
      const isMobile = mode === "mobile";
      const isTablet = mode === "tablet";

      for (let wi = 0; wi < WAYPOINTS.length; wi++) {
        const wp = WAYPOINTS[wi];
        if (!wp.label) continue;
        const reached = CUMULATIVE[ptIdx] >= WAYPOINT_DISTS[wi];
        const isSel = sel === wi;
        if (!reached && !isSel) continue;

        // Outer ring
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, isSel ? 15 : 10, 0, Math.PI * 2);
        ctx.strokeStyle = "#02d2e3";
        ctx.lineWidth   = isSel ? 2.2 : 1.5;
        ctx.globalAlpha = isSel ? 0.9 : 0.45;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Filled dot
        ctx.beginPath();
        ctx.arc(wp.x, wp.y, isSel ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? "#ffffff" : "#02d2e3";
        ctx.fill();

        // Compact node tag so the smaller pitch stays uncluttered on all screens
        const tag = wp.code || wp.label;
        const tagFont = isMobile
          ? "700 26px 'Space Grotesk', sans-serif"
          : isTablet
            ? "700 20px 'Space Grotesk', sans-serif"
            : "700 17px 'Space Grotesk', sans-serif";

        ctx.font = tagFont;
        const tagW = ctx.measureText(tag).width;
        const padX = isMobile ? 11 : 10;
        const padY = isMobile ? 7 : 6;
        const tagH = isMobile ? 26 : isTablet ? 20 : 18;
        const boxW = tagW + padX * 2;
        const boxH = tagH + padY * 2;

        let boxX = wp.x - boxW / 2;
        let boxY = wp.y > 400 ? wp.y + 18 : wp.y - boxH - 18;

        if (wp.label === "LOTTERY DRAW") {
          boxX = wp.x + 14;
          boxY = wp.y + 14;
        } else if (wp.label === "GRAND FINAL") {
          boxX = wp.x - boxW - 14;
          boxY = wp.y + 14;
        }

        boxX = Math.max(180, Math.min(1260 - boxW, boxX));

        ctx.save();
        ctx.fillStyle   = isSel ? "#02d2e3" : "rgba(9, 10, 11, 0.92)";
        ctx.strokeStyle = isSel ? "#ffffff" : "rgba(2, 210, 227, 0.55)";
        ctx.lineWidth   = isSel ? 2 : 1.4;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 5);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign    = "left";
        ctx.textBaseline = "top";
        ctx.font         = tagFont;
        ctx.fillStyle    = isSel ? "#090a0b" : "#02d2e3";
        ctx.fillText(tag, boxX + padX, boxY + padY);
        ctx.restore();
      }

      if (rawProgress >= 1 && !finished) finished = true;
    }, () => 1000 / 60);

    return () => unsub();
  }, [lapArmed]);

  // Plate content driven by selected or active waypoint
  const plateRows = (() => {
    if (displayWP === 0) return [
      { k: "30",   v: "PLAYERS POOLED"  },
      { k: "06",   v: "TEAMS FORMED"    },
      { k: "LIVE", v: "LOTTERY DRAW"    },
    ];
    // Group A — WP 1 to 5
    if (displayWP >= 1 && displayWP <= 5) return [
      { k: "03",   v: "TEAMS IN GROUP A" },
      { k: "03",   v: "MATCHES PLAYED"   },
      { k: "TOP2", v: "QUALIFY"          },
    ];
    // Halfway transit — WP 6–8
    if (displayWP >= 6 && displayWP <= 8) return [
      { k: "06",   v: "CONTENDING TEAMS" },
      { k: "05",   v: "PLAYERS / TEAM"   },
      { k: "30",   v: "DRAFT POOL"       },
    ];
    // Group B — WP 9 to 12
    if (displayWP >= 9 && displayWP <= 12) return [
      { k: "03",   v: "TEAMS IN GROUP B" },
      { k: "03",   v: "MATCHES PLAYED"   },
      { k: "TOP2", v: "QUALIFY"          },
    ];
    // Semis — WP 13–14
    if (displayWP === 13 || displayWP === 14) return [
      { k: "04",   v: "TEAMS REMAIN"     },
      { k: "02",   v: "SEMIFINALS"       },
      { k: "WIN",  v: "OR GO HOME"       },
    ];
    // Grand Final — WP 15
    return [
      { k: "01",   v: "MATCH DECIDES ALL" },
      { k: "01",   v: "CHAMPION CROWNED"  },
      { k: "RKM",  v: "LEGACY SEASON"     },
    ];
  })();

  const stepNode = (dir) => {
    const curPos = NAMED_INDICES.indexOf(displayWP);
    const base = curPos === -1 ? 0 : curPos;
    const nextPos = (base + dir + NAMED_INDICES.length) % NAMED_INDICES.length;
    setSelectedWP(NAMED_INDICES[nextPos]);
  };

  return (
    <section
      ref={sectionRef}
      data-season=""
      className="relative isolate min-h-[var(--season-h,100lvh)] overflow-hidden bg-[var(--surface-black)] text-[var(--foreground-on-dark)]"
      style={{ containerType: "inline-size" }}
    >
      {/* Chequered Dissolve Seam */}
      <ChequeredDissolve carry="light" className="z-10 !h-[12svh] sm:!h-[18svh] lg:!h-[24svh]" />

      {/* Copy + Pitch + Bottom Details */}
      <div
        className={`relative z-20 min-h-[var(--season-h,100lvh)] flex flex-col px-[1.5rem] sm:px-[var(--season-gutter)] ${
          isTabletLayout
            ? "justify-evenly gap-6 pt-[12svh] pb-[6rem]"
            : "justify-between lg:justify-start gap-4 sm:gap-6 lg:gap-5 pt-[7svh] sm:pt-[15svh] lg:pt-[3.75rem] pb-[4.5rem] sm:pb-[5rem] lg:pb-[7.5rem]"
        }`}
      >

        {/* Upper Area: Vertical on mobile/tablet, Centered pair (Title Left + Pitch Right) on PC */}
        <div
          className={`flex flex-col ${
            isTabletLayout
              ? "gap-6"
              : "lg:flex-row lg:items-center lg:justify-center gap-4 lg:gap-10 xl:gap-14"
          }`}
        >
          {/* Left Rail */}
          <div className={isTabletLayout ? "max-w-3xl" : "max-w-xl lg:w-[270px] xl:w-[310px] shrink-0"}>
            <h2
              className={`font-display font-bold uppercase leading-[0.95] text-[var(--accent)] ${
                isTabletLayout
                  ? "text-[3.75rem] md:text-[4.25rem]"
                  : "text-[2.25rem] sm:text-[length:max(3.4cqw,var(--head-min,0px))]"
              }`}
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
              className="w-[1.6667cqw] min-w-[18px] h-[0.1389cqw] min-h-[2px] bg-[var(--accent)] mt-3 origin-left"
              style={{ transform: "scaleX(0)", opacity: 0 }}
            />

            <p
              className={`uppercase leading-[1.3] mt-3 text-[var(--foreground-on-dark-muted)] ${
                isTabletLayout
                  ? "w-full max-w-[640px] text-[20px]"
                  : "w-full max-w-[300px] sm:max-w-[440px] lg:max-w-none text-[13px] sm:text-[16px] lg:text-[15px]"
              }`}
            >
              <TextReveal
                text="TRACE THE FULL TOURNAMENT JOURNEY — CLICK ANY POINT ON THE PITCH TO INSPECT."
                by="word"
                stagger={28}
                delayIn={350}
                active={inView}
                mode="forward"
                config={SPRING_CONFIGS.COPY_FAST}
                columnGap="0.22em"
              />
            </p>
          </div>

          {/* Interactive Tactical Pitch (Larger on PC & full-width centered on Tablet, 1440×800 aspect) */}
          <div
            ref={pitchBoxRef}
            className={`relative aspect-[9/5] overflow-hidden rounded-[8px] ${
              isTabletLayout
                ? "mx-auto w-full max-w-[920px]"
                : "mx-auto lg:mx-0 w-full max-w-[740px] lg:max-w-[min(920px,calc(58vh*1.8))]"
            }`}
          >
          <div
            ref={stageRef}
            aria-hidden="true"
            className="absolute left-0 top-0 w-[1440px] h-[800px] origin-top-left pointer-events-none"
          >
            <canvas ref={dotsCanvasRef} className="absolute inset-0 w-full h-full" />

            {/* Pitch vector markings */}
            <svg
              viewBox="0 0 1440 800"
              className="absolute inset-0 w-full h-full overflow-visible"
            >
              {/* Dashed tactical grid */}
              <g stroke="var(--map-grid)" strokeWidth="1.2" strokeDasharray="8 6">
                <line x1="360"  y1="-200" x2="360"  y2="1000" />
                <line x1="720"  y1="-200" x2="720"  y2="1000" />
                <line x1="1080" y1="-200" x2="1080" y2="1000" />
                <line x1="-200" y1="400"  x2="1640" y2="400"  />
              </g>

              {/* Pitch outline */}
              <g fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="2">
                <rect x="180"  y="110" width="1080" height="580" />
                <line x1="720" y1="110" x2="720" y2="690" />
                <rect x="180"  y="250" width="140"  height="300" />
                <rect x="1120" y="250" width="140"  height="300" />
                <rect x="180"  y="325" width="55"   height="150" />
                <rect x="1205" y="325" width="55"   height="150" />
              </g>

              {/* Center hub rings + radar ping */}
              <circle cx="720" cy="400" r="42"  fill="none" stroke="var(--map-grid)"       strokeWidth="1.8" />
              <circle cx="720" cy="400" r="190" fill="none" stroke="var(--map-grid-ghost)" strokeWidth="1.2" />
              <circle cx="720" cy="400" r="245" fill="none" stroke="var(--map-grid-ghost)" strokeWidth="1.2" />
              <circle ref={pingRef} cx="720" cy="400" r="10.6" fill="none" stroke="var(--accent)" strokeWidth="1.4" opacity="0.4" />
              <circle cx="720" cy="400" r="6" fill="var(--map-mark)" />
            </svg>

            <canvas ref={traceCanvasRef} className="absolute inset-0 w-full h-full" />
          </div>

          {/* Interactive Node Hit-Targets */}
          <div className="absolute inset-0 z-10">
            {NAMED_INDICES.map((wi) => {
              const wp = WAYPOINTS[wi];
              const isSelected = displayWP === wi;
              return (
                <button
                  key={wp.label}
                  type="button"
                  onClick={() => setSelectedWP(wi)}
                  aria-label={`${wp.label}: ${wp.sub}`}
                  aria-pressed={isSelected}
                  style={{
                    left: `${(wp.x / 1440) * 100}%`,
                    top: `${(wp.y / 800) * 100}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] group"
                >
                  <span
                    className={`block w-full h-full rounded-full transition-transform duration-150 ${
                      isSelected
                        ? "scale-100 ring-2 ring-[var(--accent)]/70 bg-[var(--accent)]/15"
                        : "scale-75 group-hover:scale-100 group-hover:bg-[var(--accent)]/15"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
        </div>

        {/* Bottom Details Row (Below the Ground) */}
        <div
          className={`flex flex-col justify-between gap-4 ${
            isTabletLayout ? "md:flex-row md:items-end" : "lg:flex-row lg:items-end"
          }`}
        >

          {/* Clicked / Active Node Details Card */}
          <div
            className={`w-full rounded-[8px] border border-[var(--accent)]/40 bg-[var(--surface-black)]/95 flex items-center justify-between gap-4 ${
              isTabletLayout
                ? "md:flex-1 px-5 py-4"
                : "lg:max-w-[560px] px-4 py-3 sm:px-5 sm:py-3.5"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className={`inline-block px-2 py-0.5 rounded-[4px] bg-[var(--accent)]/15 text-[var(--accent)] font-bold uppercase tracking-[0.08em] ${
                    isTabletLayout ? "text-[14px]" : "text-[10px] sm:text-[12px]"
                  }`}
                >
                  {displayNode.stage}
                </span>
                <span
                  className={`uppercase tracking-[0.06em] text-[var(--foreground-on-dark-muted)] ${
                    isTabletLayout ? "text-[14px]" : "text-[10px] sm:text-[11px]"
                  }`}
                >
                  {selectedWP !== null ? "SELECTED NODE" : "LIVE TRACE"}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <h3
                  className={`font-display font-bold uppercase text-[var(--accent)] leading-none ${
                    isTabletLayout ? "text-[28px]" : "text-[20px] sm:text-[24px]"
                  }`}
                >
                  {displayNode.label}
                </h3>
                <span
                  className={`uppercase font-medium text-[var(--foreground-on-dark)] ${
                    isTabletLayout ? "text-[20px]" : "text-[13px] sm:text-[16px]"
                  }`}
                >
                  {displayNode.sub}
                </span>
              </div>
              <p
                className={`mt-1.5 uppercase tracking-[0.04em] text-[var(--foreground-on-dark-muted)] ${
                  isTabletLayout ? "text-[15px]" : "text-[11px] sm:text-[12px]"
                }`}
              >
                {displayNode.detail}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => stepNode(-1)}
                aria-label="Previous stage"
                className={`rounded-[5px] border border-[var(--border-on-dark)] hover:border-[var(--accent)] text-[var(--foreground-on-dark)] hover:text-[var(--accent)] flex items-center justify-center transition-colors cursor-pointer ${
                  isTabletLayout ? "w-10 h-10 text-xl" : "w-8 h-8"
                }`}
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => stepNode(1)}
                aria-label="Next stage"
                className={`rounded-[5px] border border-[var(--border-on-dark)] hover:border-[var(--accent)] text-[var(--foreground-on-dark)] hover:text-[var(--accent)] flex items-center justify-center transition-colors cursor-pointer ${
                  isTabletLayout ? "w-10 h-10 text-xl" : "w-8 h-8"
                }`}
              >
                ›
              </button>
            </div>
          </div>

          {/* Bottom-Right Live Stage Plate */}
          <div
            className={`self-end flex flex-col items-end w-full ${
              isTabletLayout ? "max-w-[440px]" : "max-w-[290px] sm:max-w-[400px]"
            }`}
          >
            <div
              ref={plateRef}
              className={`relative grid grid-cols-[32%_68%] sm:grid-cols-[30%_70%] w-full ${
                isTabletLayout
                  ? "min-h-[128px] py-3.5"
                  : "min-h-[78px] sm:min-h-[104px] py-2 sm:py-2.5"
              }`}
              style={{ opacity: 0, transform: "translateY(0.75rem)" }}
            >
            <svg
              viewBox="0 0 277 78"
              preserveAspectRatio="none"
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
                x1="83" y1="0.5" x2="83" y2="77.5"
                stroke="var(--accent)"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Stage Badge Cell */}
            <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 px-1.5 sm:px-2">
              <svg
                viewBox="0 0 37 23"
                aria-hidden="true"
                className="w-[32px] h-[20px] sm:w-[40px] sm:h-[25px]"
              >
                <ellipse cx="18.5" cy="11.5" rx="18" ry="11" fill="none" stroke="var(--accent)" strokeWidth="1" />
                <line x1="0.5" y1="11.5" x2="36.5" y2="11.5" stroke="var(--accent)" strokeWidth="1" />
                <ellipse ref={globeMeridianRef} cx="18.5" cy="11.5" rx="9" ry="11" fill="none" stroke="var(--accent)" strokeWidth="1" />
              </svg>
              <div
                className={`flex items-center gap-[0.2em] uppercase leading-[0.8] tracking-[-0.02em] whitespace-nowrap ${
                  isTabletLayout ? "text-[20px]" : "text-[11.5px] sm:text-[18px]"
                }`}
              >
                <span className="text-[var(--foreground-on-dark)]">RKM</span>
                <span className="text-[var(--accent)]">/2026</span>
              </div>
            </div>

            {/* Live Stage Stats Cell */}
            <dl
              className={`relative z-10 flex flex-col justify-center pl-3 sm:pl-4 pr-2 sm:pr-3 gap-1 sm:gap-1.5 uppercase leading-[0.9] m-0 ${
                isTabletLayout ? "text-[20px]" : "text-[11.5px] sm:text-[17px]"
              }`}
            >
              {plateRows.map((row, idx) => (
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
        </div>
      </div>
    </section>
  );
}
