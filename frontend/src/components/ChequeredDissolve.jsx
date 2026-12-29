import { useEffect, useRef } from "react";
import { useScrollTrigger } from "../lib/useMotion";

const SOLID_UNTIL = 0.16;
const LIFT = 2;
const ACCENT_SHARE = 0.06;

const clamp01 = (v) => Math.min(1, Math.max(0, v));

const noise = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

export default function ChequeredDissolve({
  carry = "light", // "light" | "dark"
  className = "z-10",
}) {
  const bandRef = useRef(null);
  const canvasRef = useRef(null);
  const latestProgress = useRef(0);

  const draw = (progress) => {
    const band = bandRef.current;
    const canvas = canvasRef.current;
    if (!band || !canvas) return;

    const width = band.clientWidth;
    const height = band.clientHeight;
    if (width <= 0 || height <= 0) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(width * ratio);
    const targetH = Math.round(height * ratio);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const style = getComputedStyle(band);
    const cell = parseFloat(style.getPropertyValue("--flag-cell")) || 24;
    const surface =
      carry === "light"
        ? style.getPropertyValue("--background").trim() || "#f7fafb"
        : style.getPropertyValue("--surface-black").trim() || "#090a0b";
    const accent = style.getPropertyValue("--accent").trim() || "#02d2e3";

    const columns = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    const lift = progress * LIFT;

    for (let y = 0; y < rows; y += 1) {
      const depth = y / Math.max(1, rows - 1) + lift;
      if (depth > 1) break;
      const solid = depth <= SOLID_UNTIL;
      const fade = clamp01(1 - (depth - SOLID_UNTIL) / (1 - SOLID_UNTIL));
      if (!solid && fade <= 0) break;

      for (let x = 0; x < columns; x += 1) {
        if (!solid) {
          if ((x + y) % 2 !== 0) continue;
          if (noise(x, y) > fade) continue;
        }
        ctx.fillStyle =
          !solid && noise(x + 101, y + 57) < ACCENT_SHARE ? accent : surface;
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  };

  useScrollTrigger(bandRef, {
    start: "top_bottom",
    end: "top_top",
    onProgress: (p) => {
      latestProgress.current = p;
      draw(p);
    },
  });

  useEffect(() => {
    const band = bandRef.current;
    if (!band) return;
    draw(latestProgress.current);
    const ro = new ResizeObserver(() => draw(latestProgress.current));
    ro.observe(band);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carry]);

  return (
    <div
      ref={bandRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 h-[34svh] ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
