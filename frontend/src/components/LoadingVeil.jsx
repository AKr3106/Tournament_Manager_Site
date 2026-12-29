import { useEffect, useRef, useState } from "react";
import { createSpring, SPRING_CONFIGS, subscribe } from "../lib/motion";

export default function LoadingVeil({ ready, onHandover }) {
  const [removed, setRemoved] = useState(false);
  const veilRef = useRef(null);
  const contentRef = useRef(null);
  const fillRef = useRef(null);
  const meterRef = useRef(null);
  const labelRef = useRef(null);
  const handoverFired = useRef(false);

  useEffect(() => {
    const labelSpring = createSpring({
      from: 0,
      to: 0,
      ...SPRING_CONFIGS.LABEL,
      precision: 0.005,
      onUpdate: (v) => {
        if (!labelRef.current) return;
        labelRef.current.style.opacity = String(v);
        labelRef.current.style.transform = `translateY(${((1 - v) * 0.6).toFixed(4)}rem)`;
      },
    });
    labelSpring.setTarget(1, 260);

    const progressSpring = createSpring({
      from: 0,
      to: 0,
      ...SPRING_CONFIGS.PROGRESS_WAIT,
      precision: 0.002,
      onUpdate: (v) => {
        if (fillRef.current) fillRef.current.style.transform = `scaleY(${v})`;
        if (meterRef.current) meterRef.current.style.transform = `scaleX(${v})`;
      },
    });
    progressSpring.setTarget(0.7, 0);

    return () => {
      labelSpring.destroy();
      progressSpring.destroy();
    };
  }, []);

  useEffect(() => {
    if (!ready || handoverFired.current) return;
    handoverFired.current = true;

    const readySpring = createSpring({
      from: 0.7,
      to: 1,
      ...SPRING_CONFIGS.PROGRESS_READY,
      precision: 0.002,
      onUpdate: (v) => {
        if (fillRef.current) fillRef.current.style.transform = `scaleY(${v})`;
        if (meterRef.current) meterRef.current.style.transform = `scaleX(${v})`;
      },
    });
    readySpring.setTarget(1, 0);

    const clearSpring = createSpring({
      from: 1,
      to: 0,
      ...SPRING_CONFIGS.CLEAR,
      precision: 0.005,
      onUpdate: (v) => {
        if (!contentRef.current) return;
        contentRef.current.style.opacity = String(v);
        contentRef.current.style.transform = `translateY(${(-(1 - v) * 0.75).toFixed(4)}rem)`;
      },
    });
    clearSpring.setTarget(0, 120);

    const veilSpring = createSpring({
      from: 1,
      to: 1,
      ...SPRING_CONFIGS.VEIL,
      precision: 0.002,
      onUpdate: (v) => {
        if (veilRef.current) veilRef.current.style.opacity = String(v);
      },
    });

    const liftTimer = setTimeout(() => {
      onHandover?.();
      veilSpring.setTarget(0, 0);
    }, 670);

    const unsubCheck = subscribe(() => {
      if (!veilRef.current) return;
      const op = parseFloat(getComputedStyle(veilRef.current).opacity);
      if (op <= 0.004) {
        setRemoved(true);
      }
    }, () => 0);

    const backstop = setTimeout(() => setRemoved(true), 3000);

    return () => {
      clearTimeout(liftTimer);
      clearTimeout(backstop);
      unsubCheck();
      readySpring.destroy();
      clearSpring.destroy();
      veilSpring.destroy();
    };
  }, [ready, onHandover]);

  if (removed) return null;

  return (
    <div
      ref={veilRef}
      role="status"
      aria-label={ready ? "Loaded" : "Loading RKM Legacy League"}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--background)] ${
        ready ? "pointer-events-none" : "pointer-events-auto"
      }`}
    >
      <div ref={contentRef} className="flex flex-col items-center">
        {/* Football / Shield Crest Silhouette filling top-to-bottom */}
        <div className="relative w-[7.2rem] h-[8.5rem]">
          <svg
            viewBox="0 0 120 140"
            className="w-full h-full"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="rkm-crest-clip">
                <path d="M60 4 L112 24 V70 C112 104 60 134 60 134 C60 134 8 104 8 70 V24 Z" />
              </clipPath>
            </defs>
            {/* Faint shell */}
            <path
              d="M60 4 L112 24 V70 C112 104 60 134 60 134 C60 134 8 104 8 70 V24 Z"
              fill="var(--foreground)"
              fillOpacity="0.12"
            />
            {/* Filling sheet */}
            <g clipPath="url(#rkm-crest-clip)">
              <rect
                ref={fillRef}
                x="0"
                y="0"
                width="120"
                height="140"
                fill="var(--foreground)"
                style={{ transformOrigin: "top", transform: "scaleY(0)" }}
              />
              {/* Football pentagon cutout accent */}
              <polygon
                points="60,46 76,58 70,76 50,76 44,58"
                fill="var(--accent)"
                fillOpacity="0.85"
              />
            </g>
          </svg>
        </div>

        <p
          ref={labelRef}
          className="mt-[1.75rem] uppercase text-[var(--foreground)] font-medium leading-[0.9] tracking-[0.18em]"
          style={{ fontSize: "var(--type-lead)", opacity: 0, transform: "translateY(0.6rem)" }}
        >
          RKM LEGACY LEAGUE
        </p>
      </div>

      {/* 4px foot meter */}
      <div className="absolute inset-x-0 bottom-0 h-[4px] bg-[var(--border-muted)]">
        <div
          ref={meterRef}
          className="w-full h-full bg-[var(--foreground)] origin-left"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
    </div>
  );
}
