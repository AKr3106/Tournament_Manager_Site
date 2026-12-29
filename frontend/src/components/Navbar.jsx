import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import API_BASE from "../api";
import { createSpring, getLenis, SPRING_CONFIGS } from "../lib/motion";

export function RkmCrest({ className = "h-[2rem] w-auto" }) {
  return (
    <svg
      viewBox="0 0 290 56"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6 5H42L47 10V30C47 42 26.5 51 26.5 51C26.5 51 6 42 6 30V5Z"
        fill="currentColor"
      />
      <path d="M2 12V2H12" fill="none" stroke="var(--accent)" strokeWidth="2" />
      <path d="M41 2H51V12" fill="none" stroke="var(--accent)" strokeWidth="2" />
      <circle cx="26.5" cy="25.5" r="11" fill="none" stroke="var(--background)" strokeWidth="1.2" strokeOpacity="0.4" />
      <polygon
        points="26.5,18 33.5,23 30.8,31.5 22.2,31.5 19.5,23"
        fill="var(--accent)"
      />
      <text
        x="62"
        y="28"
        fill="currentColor"
        fontFamily="Oswald, Impact, sans-serif"
        fontWeight="700"
        fontSize="24"
        letterSpacing="1.2"
      >
        RKM LEGACY
      </text>
      <rect x="62" y="35" width="18" height="2.5" fill="var(--accent)" />
      <text
        x="86"
        y="43"
        fill="currentColor"
        fontFamily="'Space Grotesk', system-ui, sans-serif"
        fontWeight="700"
        fontSize="11.5"
        letterSpacing="4"
      >
        LEAGUE
      </text>
    </svg>
  );
}

const Navbar = ({ embedded = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const sheetRef = useRef(null);
  const closeBtnRef = useRef(null);
  const itemRefs = useRef([]);

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("user");
      setUser(saved ? JSON.parse(saved) : null);
    } catch {
      setUser(null);
    }
  }, [location]);

  // Close sheet on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  // Close automatically if viewport crosses 1280
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const onChange = () => {
      if (mq.matches) setIsOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Lock scroll & animate full-screen sheet
  useEffect(() => {
    if (!isOpen) {
      document.documentElement.style.position = "";
      document.documentElement.style.overflow = "";
      document.documentElement.style.height = "";
      getLenis()?.start?.();
      return;
    }

    getLenis()?.stop?.();
    document.documentElement.style.position = "relative";
    document.documentElement.style.overflow = "hidden";
    document.documentElement.style.height = "100%";
    closeBtnRef.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKey);

    const sheetSpring = createSpring({
      from: 0,
      to: 1,
      ...SPRING_CONFIGS.SHEET,
      precision: 0.005,
      onUpdate: (v) => {
        if (sheetRef.current) sheetRef.current.style.opacity = String(v);
      },
    });
    sheetSpring.setTarget(1, 0);

    const itemSprings = itemRefs.current.map((node, i) => {
      if (!node) return null;
      const sp = createSpring({
        from: 0,
        to: 1,
        ...SPRING_CONFIGS.ITEM,
        precision: 0.005,
        onUpdate: (v) => {
          node.style.opacity = String(v);
          node.style.transform = `translateY(${((1 - v) * 0.75).toFixed(4)}rem)`;
        },
      });
      sp.setTarget(1, 120 + i * 55);
      return sp;
    });

    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.position = "";
      document.documentElement.style.overflow = "";
      document.documentElement.style.height = "";
      getLenis()?.start?.();
      sheetSpring.destroy();
      itemSprings.forEach((s) => s?.destroy());
    };
  }, [isOpen]);

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Logout API call failed:", err);
    }
    localStorage.removeItem("user");
    setUser(null);
    setIsOpen(false);
    navigate("/");
  };

  const navLinks = [
    { label: "Home", to: "/" },
    { label: "About", to: "/about" },
    { label: "Tournament", to: "/tournament" },
    { label: "Players", to: "/players" },
    { label: "Leaderboard", to: "/leaderboard" },
    { label: "Rules", to: "/rules" },
  ];
  if (user && user.role === "admin") {
    navLinks.push({ label: "Admin", to: "/admin" });
  }

  return (
    <>
      <header
        className={
          embedded
            ? "relative z-30 flex items-center justify-between w-full"
            : "sticky top-4 z-40 mt-4 mx-4 sm:mx-8 flex items-center justify-between px-6 py-4 sm:px-8 rounded-lg border border-[var(--border-muted)] bg-[var(--background)]/85 backdrop-blur-md"
        }
      >
        <Link
          to="/"
          aria-label="RKM Legacy League"
          className="inline-flex items-center text-[var(--foreground)] hover:text-[var(--accent)] transition-colors duration-[150ms]"
        >
          <RkmCrest className="h-[2.25rem] w-auto" />
        </Link>

        {/* Centered Desktop Nav (xl+) */}
        <nav
          aria-label="Primary"
          className="hidden xl:block absolute left-1/2 -translate-x-1/2"
        >
          <ul className="flex items-center gap-[3rem] list-none m-0 p-0">
            {navLinks.map((item) => {
              const active = location.pathname === item.to;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={`uppercase leading-[0.9] transition-colors duration-[150ms] ease-[cubic-bezier(0.2,0,0,1)] ${
                      active
                        ? "text-[var(--accent)] font-bold"
                        : "text-[var(--foreground)] hover:text-[var(--accent)] font-normal"
                    }`}
                    style={{ fontSize: "var(--type-label)" }}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Right Action (xl+) */}
        <div className="hidden xl:flex items-center gap-6">
          {user ? (
            <>
              <Link
                to="/profile"
                className="uppercase font-bold leading-[0.9] text-[var(--foreground)] hover:text-[var(--accent)] transition-colors duration-[150ms]"
                style={{ fontSize: "var(--type-label)" }}
              >
                <span aria-hidden="true">[ </span>
                {user.name || "Profile"}
                <span aria-hidden="true"> → ]</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="uppercase font-medium leading-[0.9] text-[var(--foreground-muted)] hover:text-[var(--accent)] transition-colors duration-[150ms] cursor-pointer"
                style={{ fontSize: "var(--type-eyebrow)" }}
              >
                LOGOUT
              </button>
            </>
          ) : (
            <Link
              to="/signin"
              className="uppercase font-bold leading-[0.9] text-[var(--foreground)] hover:text-[var(--accent)] transition-colors duration-[150ms]"
              style={{ fontSize: "var(--type-label)" }}
            >
              <span aria-hidden="true">[ </span>
              Sign In
              <span aria-hidden="true"> → ]</span>
            </Link>
          )}
        </div>

        {/* Mobile Burger (< xl) */}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open navigation menu"
          className="xl:hidden p-2 -mr-2 flex flex-col justify-center gap-[0.3125rem] cursor-pointer"
        >
          <span className="block w-[1.5rem] h-[1px] bg-[var(--foreground)]" />
          <span className="block w-[1.5rem] h-[1px] bg-[var(--foreground)]" />
        </button>
      </header>

      {/* Half-screen Top Sheet + Blurred Backdrop (< xl) */}
      {isOpen &&
        createPortal(
          <div
            ref={sheetRef}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-50 bg-[var(--foreground)]/25 backdrop-blur-md flex flex-col"
            style={{ opacity: 0 }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full min-h-[50dvh] max-h-[65dvh] bg-[var(--background)] border-b border-[var(--border-muted)] shadow-2xl px-6 sm:px-8 py-5 flex flex-col justify-between rounded-b-2xl overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <Link
                  to="/"
                  onClick={() => setIsOpen(false)}
                  aria-label="RKM Legacy League"
                  className="text-[var(--foreground)]"
                >
                  <RkmCrest className="h-[2.25rem] w-auto" />
                </Link>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close navigation menu"
                  className="relative w-8 h-8 flex items-center justify-center cursor-pointer"
                >
                  <span className="absolute w-[1.5rem] h-[1px] bg-[var(--foreground)] rotate-45" />
                  <span className="absolute w-[1.5rem] h-[1px] bg-[var(--foreground)] -rotate-45" />
                </button>
              </div>

              <nav className="flex-1 flex flex-col justify-center py-4">
                <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:gap-y-4 list-none m-0 p-0">
                  {[
                    ...navLinks,
                    user
                      ? { label: `Profile (${user.name})`, to: "/profile" }
                      : { label: "Sign In", to: "/signin" },
                  ].map((item, idx) => (
                    <li
                      key={item.to}
                      ref={(node) => {
                        itemRefs.current[idx] = node;
                      }}
                      style={{ opacity: 0, transform: "translateY(0.75rem)" }}
                    >
                      <Link
                        to={item.to}
                        onClick={() => setIsOpen(false)}
                        className="font-display font-bold uppercase leading-[0.95] text-[var(--foreground)] hover:text-[var(--accent)] transition-colors duration-[150ms] text-[1.35rem] sm:text-[1.85rem] block truncate"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                  {user && (
                    <li
                      ref={(node) => {
                        itemRefs.current[navLinks.length + 1] = node;
                      }}
                      style={{ opacity: 0, transform: "translateY(0.75rem)" }}
                    >
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="font-display font-bold uppercase leading-[0.95] text-[var(--foreground-muted)] hover:text-[var(--accent)] transition-colors duration-[150ms] text-[1.2rem] sm:text-[1.5rem] cursor-pointer"
                      >
                        Logout
                      </button>
                    </li>
                  )}
                </ul>
              </nav>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default Navbar;
