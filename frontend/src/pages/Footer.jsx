import { useRef } from "react";
import { Link } from "react-router-dom";
import ContourBackdrop from "../components/ContourBackdrop";
import { TextReveal, useInView } from "../lib/useMotion";
import { SPRING_CONFIGS } from "../lib/motion";

const FOOTER_LINKS = [
  { label: "HOME", to: "/" },
  { label: "ABOUT", to: "/about" },
  { label: "TOURNAMENT", to: "/tournament" },
  { label: "PLAYERS", to: "/players" },
  { label: "LEADERBOARD", to: "/leaderboard" },
  { label: "RULES", to: "/rules" },
];

const Footer = () => {
  const footerRef = useRef(null);
  const inView = useInView(footerRef, { rootMargin: "0px 0px -10% 0px", once: true });

  return (
    <footer
      ref={footerRef}
      className="bg-[var(--accent)] p-[16px] mt-auto"
    >
      <div className="relative overflow-hidden bg-[var(--surface-black)] text-[var(--foreground-on-dark)] px-6 sm:px-12 pt-16 pb-10">
        <ContourBackdrop variant="dark" />

        <div className="relative z-10 max-w-7xl mx-auto flex flex-col justify-between min-h-[26rem]">
          {/* Top Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Left Sign-off */}
            <div className="lg:col-span-7">
              <p
                className="uppercase font-medium tracking-[-0.02em] text-[var(--accent)] mb-4"
                style={{ fontSize: "var(--type-eyebrow)" }}
              >
                RKM LEGACY LEAGUE // FOOTBALL SYSTEMS
              </p>
              <h2
                className="font-display font-bold uppercase leading-[0.95] text-[var(--foreground-on-dark)] break-words"
                style={{ fontSize: "var(--type-impact)" }}
              >
                <TextReveal
                  text="KEEP PUSHING FORWARD."
                  by="word"
                  stagger={95}
                  active={inView}
                  mode="forward"
                  config={SPRING_CONFIGS.REVEAL}
                  columnGap="0.28em"
                />
              </h2>
              <p
                className="mt-6 uppercase text-[var(--foreground-on-dark-muted)] max-w-md leading-[1.3]"
                style={{ fontSize: "var(--type-body)" }}
              >
                ORGANIZED BY THE STUDENTS OF RKM. A GRAND REUNION FOOTBALL TOURNAMENT BUILT ON FAIR LOTTERY DRAFTS.
              </p>
            </div>

            {/* Right Nav Column */}
            <div className="lg:col-span-5 flex flex-col lg:items-end justify-between gap-8">
              <ul className="flex flex-col lg:items-end gap-3 list-none m-0 p-0">
                {FOOTER_LINKS.map((item, idx) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-label={item.label}
                      className="font-display font-bold uppercase leading-[0.95] text-[var(--foreground-on-dark)] hover:text-[var(--accent)] transition-colors duration-150"
                      style={{ fontSize: "var(--type-title)" }}
                    >
                      <TextReveal
                        text={item.label}
                        by="letter"
                        stagger={22}
                        delayIn={idx * 45}
                        active={inView}
                        mode="forward"
                        config={SPRING_CONFIGS.TYPE}
                        columnGap="0.02em"
                        hideSrOnly
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom Legal Row */}
          <div className="mt-16 pt-6 border-t border-[var(--border-on-dark)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <p
              className="uppercase text-[var(--foreground-on-dark-faint)] m-0"
              style={{ fontSize: "var(--type-eyebrow)" }}
            >
              &copy; {new Date().getFullYear()} RKM LEGACY LEAGUE. ALL RIGHTS RESERVED.
            </p>
            <div
              className="flex items-center gap-6 uppercase text-[var(--foreground-on-dark-muted)]"
              style={{ fontSize: "var(--type-eyebrow)" }}
            >
              <Link to="/lottery" className="hover:text-[var(--accent)] transition-colors">
                LOTTERY
              </Link>
              <Link to="/profile" className="hover:text-[var(--accent)] transition-colors">
                PROFILE
              </Link>
              <Link to="/signin" className="hover:text-[var(--accent)] transition-colors">
                SIGN IN
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
