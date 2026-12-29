import { useEffect, useRef, useState } from "react";
import { createSpring, SPRING_CONFIGS, subscribe } from "./motion";

// ─── useInView ────────────────────────────────────────────────────────────────
export function useInView(ref, { rootMargin = "0px 0px -20% 0px", once = true, threshold = 0 } = {}) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }

    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          if (once) obs.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, rootMargin, once, threshold]);

  return inView;
}

// ─── useScrollTrigger ─────────────────────────────────────────────────────────
export function useScrollTrigger(
  ref,
  { start = "top_bottom", end = "top_top", onProgress } = {}
) {
  const progressRef = useRef(0);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let inView = false;
    let tailFrames = 0;

    const obs = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) tailFrames = 10;
    });
    obs.observe(el);

    const spring = createSpring({
      from: 0,
      to: 0,
      ...SPRING_CONFIGS.TRIGGER,
      precision: 0.001,
      onUpdate: (v) => {
        progressRef.current = v;
        onProgressRef.current?.(v);
      },
    });

    const unsub = subscribe(
      () => {
        if (!inView) {
          if (tailFrames <= 0) return;
          tailFrames -= 1;
        }
        const bb = el.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const poses = {
          top_top: bb.top,
          center_top: bb.top + bb.height / 2,
          bottom_top: bb.bottom,
          top_bottom: bb.top - vh,
          center_bottom: bb.top + bb.height / 2 - vh,
          bottom_bottom: bb.bottom - vh,
          top_center: bb.top - vh / 2,
          center_center: bb.top + bb.height / 2 - vh / 2,
          bottom_center: bb.bottom - vh / 2,
        };
        const scrollStart = poses[start] ?? poses.top_bottom;
        const scrollEnd = poses[end] ?? poses.top_top;
        const length = Math.abs(scrollStart - scrollEnd) || 1;
        const p = Math.min(Math.max(0, 1 - (scrollStart + length) / length), 1);
        spring.setTarget(p);
      },
      () => 10
    );

    return () => {
      obs.disconnect();
      unsub();
      spring.destroy();
    };
  }, [ref, start, end]);

  return progressRef;
}

// ─── TextReveal ───────────────────────────────────────────────────────────────
export function TextReveal({
  text,
  by = "word", // "word" | "letter"
  stagger = by === "word" ? 110 : 26,
  delayIn = 0,
  config = by === "word" ? SPRING_CONFIGS.REVEAL : SPRING_CONFIGS.FIGURE,
  active = true,
  mode = "forward", // "once" | "forward" | "always"
  columnGap = "0.3em",
  className = "",
  style = {},
  unitClassName = "",
  hideSrOnly = false,
}) {
  const containerRef = useRef(null);
  const unitRefs = useRef([]);
  const hasPlayedRef = useRef(false);
  const scrolledDownRef = useRef(false);

  const units = by === "letter" ? Array.from(text) : text.split(" ");

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      unitRefs.current.forEach((u) => {
        if (!u) return;
        u.style.opacity = "1";
        u.style.transform = "translateY(0em)";
      });
      return;
    }

    const fromY = by === "word" ? 0.35 : 0.3;

    const springs = units.map((_, i) =>
      createSpring({
        from: 0,
        to: 0,
        tension: config.tension,
        friction: config.friction,
        precision: 0.002,
        onUpdate: (v) => {
          const node = unitRefs.current[i];
          if (!node) return;
          node.style.opacity = String(Math.min(1, Math.max(0, v)));
          node.style.transform = `translateY(${((1 - v) * fromY).toFixed(4)}em)`;
        },
      })
    );

    const updateTargets = () => {
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= 0) scrolledDownRef.current = true;
      }
      const shouldShow =
        mode === "once"
          ? active || hasPlayedRef.current
          : mode === "forward"
            ? active || scrolledDownRef.current
            : active;

      if (shouldShow && mode === "once") hasPlayedRef.current = true;

      springs.forEach((sp, i) => {
        if (shouldShow) {
          sp.setTarget(1, delayIn + i * stagger);
        } else if (mode === "always") {
          sp.setTarget(0, 0);
        }
      });
    };

    updateTargets();

    const onScroll = () => {
      if (mode === "forward" && !scrolledDownRef.current && el) {
        if (el.getBoundingClientRect().top <= 0) {
          scrolledDownRef.current = true;
          updateTargets();
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      springs.forEach((sp) => sp.destroy());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, text, by, stagger, delayIn, mode]);

  return (
    <span
      ref={containerRef}
      className={`flex flex-wrap ${className}`}
      style={{ columnGap, ...style }}
    >
      {!hideSrOnly && <span className="sr-only normal-case">{text}</span>}
      {units.map((unit, i) => (
        <span
          key={`${unit}-${i}`}
          ref={(node) => {
            unitRefs.current[i] = node;
          }}
          aria-hidden="true"
          className={`inline-block ${unitClassName}`}
          style={{
            opacity: 0,
            transform: `translateY(${by === "word" ? "0.35em" : "0.3em"})`,
            willChange: "transform, opacity",
          }}
        >
          {unit === " " ? "\u00A0" : unit}
        </span>
      ))}
    </span>
  );
}
