import Lenis from "lenis";

// ─── Shared rAF Ticker ────────────────────────────────────────────────────────
const subscribers = new Map();
let rafId = null;
let lenisInstance = null;

function loop(time) {
  if (subscribers.size === 0) {
    rafId = null;
    return;
  }
  const snapshot = Array.from(subscribers.entries());
  for (const [cb, entry] of snapshot) {
    const interval = entry.getFramerate ? entry.getFramerate() : 0;
    if (time - entry.last > interval) {
      entry.last = time;
      cb(time);
    }
  }
  rafId = requestAnimationFrame(loop);
}

export function subscribe(callback, getFramerate = () => 0) {
  subscribers.set(callback, { getFramerate, last: -Infinity });
  if (rafId === null) {
    rafId = requestAnimationFrame(loop);
  }
  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0 && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
}

// Initialize Lenis once on desktop/non-reduced-motion
export function initLenis() {
  if (lenisInstance) return lenisInstance;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return null;

  lenisInstance = new Lenis({ smoothWheel: true });
  subscribe((time) => {
    lenisInstance?.raf(time);
  }, () => 0);

  return lenisInstance;
}

export function getLenis() {
  return lenisInstance;
}

// ─── Root font-size scaler above 1920px ──────────────────────────────────────
export function bindRootFontScale() {
  const apply = () => {
    if (window.innerWidth > 1920) {
      document.documentElement.style.fontSize = `${(16 * window.innerWidth) / 1920}px`;
    } else {
      document.documentElement.style.fontSize = "";
    }
  };
  apply();
  window.addEventListener("resize", apply);
  return () => window.removeEventListener("resize", apply);
}

// ─── Spring Configs (react-spring damped spring, mass: 1) ────────────────────
export const SPRING_CONFIGS = {
  REVEAL: { tension: 90, friction: 26 },
  ITEM: { tension: 170, friction: 24 },
  SHEET: { tension: 190, friction: 26 },
  FIGURE: { tension: 200, friction: 24 },
  TYPE: { tension: 210, friction: 24 },
  YEAR: { tension: 190, friction: 24 },
  COPY: { tension: 110, friction: 26 },
  COPY_FAST: { tension: 150, friction: 24 },
  NAME: { tension: 190, friction: 24 },
  VEIL: { tension: 70, friction: 24 },
  CLEAR: { tension: 140, friction: 26 },
  LABEL: { tension: 110, friction: 26 },
  PROGRESS_WAIT: { tension: 10, friction: 30 },
  PROGRESS_READY: { tension: 170, friction: 26 },
  YEAR_SETTLE: { tension: 32, friction: 26 },
  TRIGGER: { tension: 140, friction: 30 },
};

// ─── Hand-written Damped Spring Solver ────────────────────────────────────────
export function createSpring({
  from = 0,
  to = 0,
  tension = 170,
  friction = 26,
  precision = 0.01,
  onUpdate,
  onRest,
} = {}) {
  let value = from;
  let velocity = 0;
  let target = to;
  let lastTime = null;
  let unsub = null;
  let delayTimer = null;

  const step = (time) => {
    if (lastTime === null) {
      lastTime = time;
      return;
    }
    const dtMs = Math.min(64, Math.max(0, time - lastTime));
    lastTime = time;

    const steps = Math.max(1, Math.ceil(dtMs));
    const h = dtMs / steps / 1000;

    for (let i = 0; i < steps; i++) {
      const force = -tension * (value - target);
      const damping = -friction * velocity;
      const acceleration = force + damping;
      velocity += acceleration * h;
      value += velocity * h;
    }

    onUpdate?.(value);

    if (Math.abs(velocity) < precision && Math.abs(target - value) < precision) {
      value = target;
      velocity = 0;
      onUpdate?.(value);
      stop();
      onRest?.(value);
    }
  };

  const start = () => {
    if (unsub) return;
    lastTime = null;
    unsub = subscribe(step, () => 0);
  };

  const stop = () => {
    if (unsub) {
      unsub();
      unsub = null;
    }
  };

  const setTarget = (nextTarget, delayMs = 0) => {
    if (delayTimer) {
      clearTimeout(delayTimer);
      delayTimer = null;
    }
    if (delayMs > 0) {
      delayTimer = setTimeout(() => {
        target = nextTarget;
        start();
      }, delayMs);
    } else {
      target = nextTarget;
      start();
    }
  };

  const setImmediate = (val) => {
    if (delayTimer) {
      clearTimeout(delayTimer);
      delayTimer = null;
    }
    stop();
    value = val;
    target = val;
    velocity = 0;
    onUpdate?.(value);
  };

  const destroy = () => {
    if (delayTimer) clearTimeout(delayTimer);
    stop();
  };

  return {
    setTarget,
    setImmediate,
    destroy,
    getValue: () => value,
  };
}
