import { useEffect, useRef } from "react";
import { subscribe } from "../lib/motion";

export default function ContourBackdrop({
  variant = "light", // "light" | "dark"
  className = "",
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let inView = true;
    const obs = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    obs.observe(canvas);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const field = (px, py, t) => {
      let f = Math.sin(px * 1.0 + t * 0.6) * 0.5;
      f += Math.sin(py * 0.85 - t * 0.45) * 0.45;
      f += Math.sin((px + py) * 0.65 + t * 0.35) * 0.35;
      f += Math.sin((px - py) * 0.95 - t * 0.55) * 0.25;
      return f * 0.5 + 0.5;
    };

    const drawFrame = (timeMs) => {
      if (!inView || width <= 0 || height <= 0) return;
      const t = (reduced ? 0 : timeMs * 0.001) * 0.45;
      ctx.clearRect(0, 0, width, height);

      const lineColor =
        variant === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(9, 10, 11, 0.07)";
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1.25;

      const cols = 42;
      const rows = Math.max(18, Math.round((cols * height) / Math.max(1, width)));
      const cellW = width / cols;
      const cellH = height / rows;
      const aspect = width / Math.max(1, height);
      const scale = 3.2;

      const grid = new Float32Array((cols + 1) * (rows + 1));
      for (let y = 0; y <= rows; y++) {
        const ny = (y / rows) * 2 - 1;
        for (let x = 0; x <= cols; x++) {
          const nx = ((x / cols) * 2 - 1) * aspect;
          let qx = nx * scale;
          let qy = ny * scale;
          qx += Math.sin(qy * 0.8 + t * 0.7) * 0.37;
          qy += Math.cos(qx * 0.7 - t * 0.6) * 0.37;
          grid[y * (cols + 1) + x] = field(qx, qy, t) * 2.5;
        }
      }

      const levels = [0.5, 1.5, 2.5];
      ctx.beginPath();
      for (const level of levels) {
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const idx = y * (cols + 1) + x;
            const a = grid[idx];
            const b = grid[idx + 1];
            const c = grid[idx + cols + 2];
            const d = grid[idx + cols + 1];

            const pts = [];
            if ((a < level) !== (b < level)) {
              const frac = (level - a) / (b - a || 1e-5);
              pts.push([(x + frac) * cellW, y * cellH]);
            }
            if ((b < level) !== (c < level)) {
              const frac = (level - b) / (c - b || 1e-5);
              pts.push([(x + 1) * cellW, (y + frac) * cellH]);
            }
            if ((c < level) !== (d < level)) {
              const frac = (level - c) / (d - c || 1e-5);
              pts.push([(x + 1 - frac) * cellW, (y + 1) * cellH]);
            }
            if ((d < level) !== (a < level)) {
              const frac = (level - d) / (a - d || 1e-5);
              pts.push([x * cellW, (y + 1 - frac) * cellH]);
            }
            if (pts.length >= 2) {
              ctx.moveTo(pts[0][0], pts[0][1]);
              ctx.lineTo(pts[1][0], pts[1][1]);
            }
            if (pts.length === 4) {
              ctx.moveTo(pts[2][0], pts[2][1]);
              ctx.lineTo(pts[3][0], pts[3][1]);
            }
          }
        }
      }
      ctx.stroke();
    };

    const unsub = subscribe(drawFrame, () => 1000 / 30);
    return () => {
      unsub();
      obs.disconnect();
      ro.disconnect();
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}
