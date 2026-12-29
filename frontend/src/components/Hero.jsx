import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import API_BASE from "../api";
import Navbar from "./Navbar";
import LoadingVeil from "./LoadingVeil";
import BracketPanel from "./BracketPanel";
import ChamferButton from "./ChamferButton";
import { HeroScene } from "./HeroScene";
import { createSpring, SPRING_CONFIGS, subscribe } from "../lib/motion";
import { TextReveal } from "../lib/useMotion";

const Hero = () => {
  const [lotteryActive, setLotteryActive] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [handover, setHandover] = useState(false);

  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const metaRefs = useRef([]);
  const panelsRef = useRef(null);
  const actionsRef = useRef(null);

  // Poll lottery state
  useEffect(() => {
    const checkLotteryState = async () => {
      try {
        const res = await fetch(`${API_BASE}/lottery/state`, { credentials: "include" });
        const data = await res.json();
        if (data.success && data.state) {
          setLotteryActive(
            data.state.status === "setup" || data.state.status === "running"
          );
        }
      } catch {
        // silent fallback
      }
    };
    checkLotteryState();
    const interval = setInterval(checkLotteryState, 4000);
    return () => clearInterval(interval);
  }, []);

  // Initialize WebGL HeroScene
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const scene = new HeroScene(canvas);
    sceneRef.current = scene;
    scene.onReady = () => setSceneReady(true);

    const resize = () => {
      scene.resize(section.clientWidth, section.clientHeight);
      const w = section.clientWidth;
      const h = section.clientHeight;
      if (w < 640) {
        // Keep ball proportional to phone height & slightly higher so it never overlaps bottom panels
        if (h > 760) {
          scene.setParams({ subjectScale: 0.46, subjectY: 0.24 });
        } else {
          scene.setParams({ subjectScale: 0.51, subjectY: 0.23 });
        }
      } else if (w < 1280) {
        scene.setParams({ subjectScale: w < 900 ? 0.50 : 0.58, subjectY: 0.28 });
      } else {
        scene.setParams({ subjectScale: 1.08, subjectY: 0.08 });
      }
    };
    resize();

    let lastWidth = section.clientWidth;
    let lastCoarse = scene.tier.coarsePointer;
    const ro = new ResizeObserver(() => {
      const w = section.clientWidth;
      const coarseNow = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
      if (w !== lastWidth || coarseNow !== lastCoarse) {
        lastWidth = w;
        lastCoarse = coarseNow;
        scene.retune();
      }
      resize();
    });
    ro.observe(section);

    let inView = true;
    let tail = 10;
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) tail = 10;
    });
    io.observe(section);

    const unsubTick = subscribe(
      (time) => {
        if (document.hidden) return;
        if (window.scrollY > window.innerHeight * 1.15) return;
        if (!inView) {
          if (tail <= 0) return;
          tail -= 1;
        }
        scene.update(time);
      },
      () => scene.tier.frameInterval
    );

    const onPointerMove = (e) => {
      if (!scene.tier.pointerEnabled) return;
      scene.setPointer(
        (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1,
        (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1
      );
    };
    const onTouchMove = (e) => {
      if (!scene.tier.pointerEnabled || !e.touches?.[0]) return;
      const touch = e.touches[0];
      scene.setPointer(
        (touch.clientX / Math.max(window.innerWidth, 1)) * 2 - 1,
        (touch.clientY / Math.max(window.innerHeight, 1)) * 2 - 1
      );
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchstart", onTouchMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchstart", onTouchMove);
      unsubTick();
      io.disconnect();
      ro.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleHandover = useCallback(() => {
    setHandover(true);
    sceneRef.current?.beginRise();
  }, []);

  // Entrance springs timed from handover
  useEffect(() => {
    if (!handover) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      metaRefs.current.forEach((n) => {
        if (n) {
          n.style.opacity = "1";
          n.style.transform = "translateY(0)";
        }
      });
      if (panelsRef.current) {
        panelsRef.current.style.opacity = "1";
        panelsRef.current.style.transform = "translateY(0)";
      }
      if (actionsRef.current) {
        actionsRef.current.style.opacity = "1";
        actionsRef.current.style.transform = "translateY(0)";
      }
      return;
    }

    const springs = [];

    metaRefs.current.forEach((node, idx) => {
      if (!node) return;
      const sp = createSpring({
        from: 0,
        to: 1,
        ...SPRING_CONFIGS.REVEAL,
        precision: 0.005,
        onUpdate: (v) => {
          node.style.opacity = String(v);
          node.style.transform = `translateY(${((1 - v) * 0.75).toFixed(4)}rem)`;
        },
      });
      sp.setTarget(1, 180 + 260 + idx * 130);
      springs.push(sp);
    });

    if (panelsRef.current) {
      const sp = createSpring({
        from: 0,
        to: 1,
        ...SPRING_CONFIGS.REVEAL,
        precision: 0.005,
        onUpdate: (v) => {
          if (!panelsRef.current) return;
          panelsRef.current.style.opacity = String(v);
          panelsRef.current.style.transform = `translateY(${((1 - v) * 1.25).toFixed(4)}rem)`;
        },
      });
      sp.setTarget(1, 900);
      springs.push(sp);
    }

    if (actionsRef.current) {
      const sp = createSpring({
        from: 0,
        to: 1,
        ...SPRING_CONFIGS.REVEAL,
        precision: 0.005,
        onUpdate: (v) => {
          if (!actionsRef.current) return;
          actionsRef.current.style.opacity = String(v);
          actionsRef.current.style.transform = `translateY(${((1 - v) * 1.25).toFixed(4)}rem)`;
        },
      });
      sp.setTarget(1, 1500);
      springs.push(sp);
    }

    return () => springs.forEach((s) => s.destroy());
  }, [handover]);

  const metaRows = [
    {
      label: "STUDENT REUNION CUP",
      icon: (
        <svg viewBox="0 0 18 14" className="w-[1.125rem] h-[0.875rem] shrink-0" aria-hidden="true">
          <rect width="18" height="14" fill="var(--foreground)" />
          <circle cx="9" cy="7" r="3.5" fill="var(--accent)" />
        </svg>
      ),
    },
    {
      label: "SEASON 02_2026",
      icon: (
        <svg viewBox="0 0 16 16" className="w-[1rem] h-[1rem] shrink-0 text-[var(--accent)]" aria-hidden="true">
          <path
            d="M8 0L9.8 6.2L16 8L9.8 9.8L8 16L6.2 9.8L0 8L6.2 6.2Z"
            fill="currentColor"
          />
        </svg>
      ),
    },
    {
      label: "6-TEAM LOTTERY LEAGUE",
      icon: (
        <svg viewBox="0 0 14 14" className="w-[0.875rem] h-[0.875rem] shrink-0 text-[var(--foreground)]" aria-hidden="true">
          <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <polygon points="7,3.2 10.5,5.8 9.2,9.8 4.8,9.8 3.5,5.8" fill="currentColor" />
        </svg>
      ),
    },
  ];

  return (
    <section
      ref={sectionRef}
      data-hero=""
      className="relative isolate min-h-[100svh] xl:min-h-[100lvh] overflow-hidden bg-[var(--background)] text-[var(--foreground)]"
    >
      {/* WebGL Canvas */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          transform: "translateZ(0)",
          backfaceVisibility: "hidden",
          willChange: "transform",
        }}
      >
        <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />
      </div>

      {/* Mobile Copy Ramp (< xl) */}
      <div
        aria-hidden="true"
        className="xl:hidden pointer-events-none absolute inset-x-0 bottom-0 h-[22%] z-10"
        style={{
          backgroundImage: `linear-gradient(to bottom,
            color-mix(in srgb, var(--background) 0%, transparent) 0%,
            color-mix(in srgb, var(--background) 6%, transparent) 26%,
            color-mix(in srgb, var(--background) 20%, transparent) 46%,
            color-mix(in srgb, var(--background) 45%, transparent) 64%,
            color-mix(in srgb, var(--background) 74%, transparent) 80%,
            color-mix(in srgb, var(--background) 93%, transparent) 91%,
            var(--background) 100%)`,
        }}
      />

      {/* Loading Veil */}
      <LoadingVeil ready={sceneReady} onHandover={handleHandover} />

      {/* Content Column */}
      <div className="relative z-20 min-h-[100svh] xl:min-h-[100lvh] flex flex-col justify-between p-4 [@media(max-width:639px)_and_(min-height:760px)]:pb-16 sm:p-[1.5rem] sm:px-[2rem] md:pb-5 lg:pb-6 xl:pb-[1.5rem] short:py-3">
        <Navbar embedded />

        {/* Middle Row */}
        <div className="flex-1 flex flex-col xl:flex-row xl:items-center justify-between gap-3 sm:gap-8 md:gap-4 short:gap-2 py-2 sm:py-6 md:py-3 xl:py-6">
          {/* Left Rail: Identity */}
          <div className="relative max-w-full sm:max-w-[26.0625rem] md:max-w-full xl:max-w-[26.0625rem] flex flex-col md:flex-row md:items-center md:justify-between xl:flex-col xl:items-start gap-2 sm:gap-5 md:gap-6 xl:gap-[6.0625rem] short:gap-1 order-1 bg-[var(--background)]/75 backdrop-blur-[4px] xl:bg-transparent xl:backdrop-blur-none p-2.5 sm:p-4 xl:p-0 rounded-lg">
            <div>
              <h1
                className="font-display font-bold leading-[0.95] text-[var(--foreground)] max-w-none sm:max-w-[6em] md:max-w-none xl:max-w-[6em] text-[1.75rem] min-[390px]:text-[2.125rem] sm:text-[length:var(--type-display)] md:text-[2.75rem] lg:text-[3.75rem] xl:text-[length:var(--type-impact)]"
              >
                <TextReveal
                  text="Rkm Legacy League"
                  by="word"
                  stagger={110}
                  delayIn={180}
                  active={handover}
                  mode="once"
                  config={SPRING_CONFIGS.REVEAL}
                  columnGap="0.28em"
                  unitClassName="uppercase"
                  className="flex-nowrap sm:flex-wrap md:flex-nowrap xl:flex-wrap"
                />
              </h1>
            </div>

            <ul className="flex flex-col gap-1.5 sm:gap-[1rem] md:gap-2.5 xl:gap-[1rem] short:gap-1 list-none m-0 p-0 shrink-0">
              {metaRows.map((row, idx) => (
                <li
                  key={row.label}
                  ref={(n) => {
                    metaRefs.current[idx] = n;
                  }}
                  className="flex items-center gap-[0.5rem] uppercase leading-[0.9] text-[0.8125rem] sm:text-[length:var(--type-lead)] md:text-[16px] lg:text-[22px] xl:text-[length:var(--type-lead)]"
                  style={{
                    opacity: 0,
                    transform: "translateY(0.75rem)",
                  }}
                >
                  {row.icon}
                  <span>{row.label}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Rail: Two Bracket Panels (2-col compact on mobile & tablet, stacked on xl+) */}
          <div
            ref={panelsRef}
            data-hero-panels=""
            className="grid grid-cols-2 sm:flex sm:flex-row md:grid md:grid-cols-2 xl:flex xl:flex-col flex-wrap gap-2.5 sm:gap-[2rem] md:gap-6 w-full sm:w-auto md:w-full xl:w-[13.625rem] order-3 xl:order-2"
            style={{ opacity: 0, transform: "translateY(1.25rem)" }}
          >
            {/* Panel 1: Next Matchday / Live Lottery */}
            <BracketPanel
              paddingClass="p-2.5 sm:px-[1.375rem] sm:pt-4 sm:pb-[1.1875rem] md:p-4 lg:p-6 xl:px-[1.375rem] xl:pt-4 xl:pb-[1.1875rem]"
              className="flex-1 md:flex-none bg-[var(--background)]/75 backdrop-blur-[4px] xl:bg-transparent xl:backdrop-blur-none flex flex-col justify-between"
            >
              <p
                className="uppercase font-medium leading-[0.9] tracking-[-0.02em] text-[var(--accent)] flex items-center gap-1.5 text-[11px] sm:text-[length:var(--type-eyebrow)] md:text-[15px] lg:text-[20px] xl:text-[length:var(--type-eyebrow)]"
              >
                {lotteryActive && (
                  <span className="inline-block w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                )}
                {lotteryActive ? "LOTTERY LIVE" : "NEXT MATCHDAY"}
              </p>

              <div className="mt-2 sm:mt-[1rem] md:mt-4 flex md:flex xl:block items-center justify-between gap-2 sm:gap-4">
                <dl
                  className="flex flex-col gap-1 sm:gap-[0.375rem] md:gap-2 xl:gap-[0.375rem] uppercase leading-[0.9] m-0 text-[12px] sm:text-[length:var(--type-body)] md:text-[17px] lg:text-[22px] xl:text-[length:var(--type-body)]"
                >
                  <dt className="font-bold">
                    {lotteryActive ? "DRAFT ROOM" : "31st DECEMBER"}
                  </dt>
                  <dd className="m-0 text-[var(--foreground)]">
                    {lotteryActive ? "Live Draft" : "Inside Out Turf"}
                  </dd>
                  <dd className="m-0 text-[var(--foreground-muted)]">
                    <time dateTime="2026">SEASON 2026</time>
                  </dd>
                </dl>

                {/* Football Pitch Tactical Layout SVG */}
                <svg
                  data-hero-map=""
                  viewBox="0 0 120 76"
                  aria-hidden="true"
                  className="w-[3.25rem] h-[2.1rem] sm:w-[4.875rem] sm:h-[3.125rem] md:w-[5.75rem] md:h-[3.6rem] lg:w-[8rem] lg:h-[5rem] md:mt-0 xl:w-[4.875rem] xl:h-[3.125rem] xl:mt-[1.75rem] text-[var(--foreground)] shrink-0"
                >
                  <rect x="4" y="4" width="112" height="68" fill="none" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="60" y1="4" x2="60" y2="72" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="60" cy="38" r="11" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
                  <circle cx="60" cy="38" r="2" fill="var(--accent)" />
                  <rect x="4" y="20" width="16" height="36" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  <rect x="100" y="20" width="16" height="36" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M22 38 Q42 18 60 38 T98 38" fill="none" stroke="var(--accent)" strokeWidth="1.2" strokeDasharray="3 3" />
                </svg>
              </div>
            </BracketPanel>

            {/* Panel 2: Season Stats */}
            <BracketPanel
              paddingClass="p-2.5 sm:px-[1.375rem] sm:pt-4 sm:pb-[1.1875rem] md:p-4 lg:p-6 xl:px-[1.375rem] xl:pt-4 xl:pb-[1.1875rem]"
              className="flex-1 md:flex-none bg-[var(--background)]/75 backdrop-blur-[4px] xl:bg-transparent xl:backdrop-blur-none flex flex-col justify-between"
            >
              <p
                className="uppercase font-medium leading-[0.9] tracking-[-0.02em] text-[var(--accent)] text-[11px] sm:text-[length:var(--type-eyebrow)] md:text-[15px] lg:text-[20px] xl:text-[length:var(--type-eyebrow)]"
              >
                SEASON STATS
              </p>

              <dl
                data-hero-stats=""
                className="mt-2.5 sm:mt-[1.5rem] md:mt-4 lg:mt-5 xl:mt-[1.5rem] grid grid-cols-3 gap-1.5 sm:gap-[1rem] md:gap-3 lg:gap-4 sm:flex sm:w-[10.75rem] md:grid md:w-full xl:flex xl:w-[10.75rem] sm:justify-between m-0"
              >
                {[
                  { label: "TEAMS", value: "06" },
                  { label: "PLAYERS", value: "30" },
                  { label: "TROPHY", value: "01" },
                ].map((stat, idx) => (
                  <div key={stat.label} className="text-center">
                    <dt
                      className="uppercase leading-[0.9] tracking-[-0.04em] whitespace-nowrap text-[var(--foreground)] text-[10px] sm:text-[length:var(--type-eyebrow)] md:text-[14px] lg:text-[18px] xl:text-[length:var(--type-eyebrow)]"
                    >
                      {stat.label}
                    </dt>
                    <dd
                      className="m-0 mt-1 sm:mt-2 md:mt-2.5 lg:mt-3 xl:mt-2 font-display font-medium leading-[0.72] tracking-[-0.08em] text-[var(--foreground)] text-[1.375rem] sm:text-[length:var(--type-heading)] md:text-[3rem] lg:text-[4rem] xl:text-[length:var(--type-heading)]"
                    >
                      <TextReveal
                        text={stat.value}
                        by="letter"
                        stagger={26}
                        delayIn={900 + idx * 90}
                        active={handover}
                        mode="forward"
                        config={SPRING_CONFIGS.FIGURE}
                        columnGap="0em"
                        className="justify-center"
                      />
                    </dd>
                  </div>
                ))}
              </dl>
            </BracketPanel>
          </div>
        </div>

        {/* Foot: Actions Row */}
        <div
          ref={actionsRef}
          className="mt-2 sm:mt-0 flex flex-col sm:grid sm:grid-cols-[1fr_auto_1fr] md:grid-cols-2 lg:grid-cols-[1fr_auto_1fr] items-center sm:items-end gap-2 sm:gap-[2rem] md:gap-y-3"
          style={{ opacity: 0, transform: "translateY(1.25rem)" }}
        >
          {/* Left: Rules / Highlights */}
          <Link
            to="/rules"
            className="hidden sm:inline-flex items-center gap-[0.75rem] group justify-self-start md:order-1 lg:order-1"
          >
            <svg viewBox="0 0 32 32" className="w-[2rem] h-[2rem] shrink-0" aria-hidden="true">
              <circle cx="16" cy="16" r="15" fill="none" stroke="var(--foreground)" strokeWidth="1.2" />
              <polygon points="13,10 23,16 13,22" fill="var(--foreground)" className="group-hover:fill-[var(--accent)] transition-colors" />
            </svg>
            <span className="flex flex-col gap-[0.375rem] uppercase leading-[0.9] text-[length:var(--type-body)] md:text-[18px] lg:text-[20px] xl:text-[length:var(--type-body)]">
              <span className="font-medium group-hover:text-[var(--accent)] transition-colors whitespace-nowrap">
                MATCH RULES
              </span>
              <span className="text-[var(--foreground-muted)] whitespace-nowrap">16:00 MIN</span>
            </span>
          </Link>

          {/* Center: Chamfered CTA */}
          <div className="w-full sm:w-auto flex justify-center md:col-span-2 md:order-3 lg:col-span-1 lg:order-2">
            <ChamferButton
              to={lotteryActive ? "/lottery" : "/tournament"}
              fullWidth
            >
              {lotteryActive ? "LOTTERY IS LIVE" : "VIEW TOURNAMENT"}
            </ChamferButton>
          </div>

          {/* Mobile Quick-Access Strip (< sm only) */}
          <nav
            aria-label="Quick links"
            className="flex sm:hidden items-center justify-between w-full pt-1 text-[12px] font-bold uppercase tracking-wider"
          >
            <Link to="/rules" className="py-1 text-[var(--foreground)] active:text-[var(--accent)]">
              RULES
            </Link>
            <Link to="/players" className="py-1 text-[var(--foreground)] active:text-[var(--accent)]">
              PLAYERS
            </Link>
            <Link to="/leaderboard" className="py-1 text-[var(--foreground)] active:text-[var(--accent)]">
              TABLE
            </Link>
            <Link to="/about" className="py-1 text-[var(--foreground)] active:text-[var(--accent)]">
              ABOUT
            </Link>
          </nav>

          {/* Right: Quick Links */}
          <div
            className="hidden sm:flex items-center justify-self-end gap-[2rem] xl:gap-[3.6875rem] uppercase leading-[0.9] text-[length:var(--type-body)] md:text-[18px] lg:text-[20px] xl:text-[length:var(--type-body)] md:order-2 lg:order-3"
          >
            <Link to="/players" className="hover:text-[var(--accent)] transition-colors">
              PLAYERS
            </Link>
            <Link to="/leaderboard" className="hover:text-[var(--accent)] transition-colors">
              TABLE
            </Link>
            <Link to="/about" className="hover:text-[var(--accent)] transition-colors">
              ABOUT
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
