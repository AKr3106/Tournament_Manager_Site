import { useEffect, useRef } from "react";
import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Tournament from "./pages/Tournament";
import TournamentS1 from "./pages/TournamentS1";
import TournamentShort from "./components/TournamentShort";
import SignIn from "./pages/SignIn";
import CreateAccount from "./pages/CreateAccount";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import About from "./pages/About";
import Players from "./pages/Players";
import PlayerPreview from "./components/PlayerPreview";
import RulesPreview from "./components/RulesPreview";
import Rules from "./pages/Rules";
import Footer from "./pages/Footer";
import Error from "./pages/Error";
import Admin from "./pages/Admin";
import Lottery from "./pages/Lottery";
import Profile from "./pages/Profile";
import Leaderboard from "./pages/Leaderboard";
import ContourBackdrop from "./components/ContourBackdrop";
import { bindRootFontScale, initLenis } from "./lib/motion";

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const savedUser = localStorage.getItem("user");
  let user = null;
  if (savedUser) {
    try {
      user = JSON.parse(savedUser);
    } catch {
      user = null;
    }
  }

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children;
};

function HomePage() {
  const heroLayerRef = useRef(null);
  const heroInnerRef = useRef(null);
  const heroShadeRef = useRef(null);
  const seasonLayerRef = useRef(null);
  const seasonInnerRef = useRef(null);
  const seasonShadeRef = useRef(null);
  const timelineLayerRef = useRef(null);

  useEffect(() => {
    const RECEDE_SCALE = 0.9;
    const RECEDE_SHADE = 0.55;
    const phone = window.matchMedia("(max-width: 639px)");
    let raf = null;

    const apply = () => {
      raf = null;
      const view = window.innerHeight || 1;
      const shrink = phone.matches ? 0 : 1 - RECEDE_SCALE;

      const pairs = [
        {
          inner: heroInnerRef.current,
          shade: heroShadeRef.current,
          next: seasonLayerRef.current,
        },
        {
          inner: seasonInnerRef.current,
          shade: seasonShadeRef.current,
          next: timelineLayerRef.current,
        },
      ];

      for (const { inner, shade, next } of pairs) {
        if (!inner || !shade || !next) continue;
        const p = Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / view));
        inner.style.transform = p > 0 && shrink > 0 ? `scale(${1 - shrink * p})` : "";
        inner.style.willChange = p > 0 && shrink > 0 ? "transform" : "";
        shade.style.opacity = `${RECEDE_SHADE * p}`;
        inner.style.visibility = p >= 1 ? "hidden" : "visible";
      }
    };

    const onScroll = () => {
      if (raf === null) raf = requestAnimationFrame(apply);
    };

    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      {/* Sticky Stack: Hero -> Season -> Timeline */}
      <div className="relative bg-[var(--surface-black)]">
        <div ref={heroLayerRef} className="sticky top-0 z-0">
          <div ref={heroInnerRef} className="origin-center">
            <Hero />
          </div>
          <div
            ref={heroShadeRef}
            className="pointer-events-none absolute inset-0 bg-[var(--surface-black)]"
            style={{ opacity: 0 }}
          />
        </div>

        <div ref={seasonLayerRef} className="sticky top-0 z-10">
          <div ref={seasonInnerRef} className="origin-center">
            <TournamentShort />
          </div>
          <div
            ref={seasonShadeRef}
            className="pointer-events-none absolute inset-0 bg-[var(--surface-black)]"
            style={{ opacity: 0 }}
          />
        </div>

        <div ref={timelineLayerRef} className="relative z-20">
          <PlayerPreview />
        </div>
      </div>

      <RulesPreview />
    </>
  );
}

const App = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const unbindScale = bindRootFontScale();
    initLenis();
    return () => unbindScale();
  }, []);

  const isHome = location.pathname === "/";
  const isAuthPage = [
    "/signin",
    "/create-account",
    "/forgot-password",
    "/reset-password",
  ].includes(location.pathname);

  const showNavbar = !isHome && !isAuthPage;
  const showFooter = !isAuthPage;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--foreground)] font-sans selection:bg-[var(--accent)]/30 relative">
      {!isHome && !isAuthPage && (
        <ContourBackdrop
          variant="light"
          className="!fixed inset-0 z-0 pointer-events-none"
        />
      )}
      {showNavbar && <Navbar />}

      <main className="grow relative z-10">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/tournament"
            element={
              <ProtectedRoute>
                <Tournament />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tournament/s1"
            element={
              <ProtectedRoute>
                <TournamentS1 />
              </ProtectedRoute>
            }
          />
          <Route path="/about" element={<About />} />
          <Route
            path="/players"
            element={
              <ProtectedRoute>
                <Players />
              </ProtectedRoute>
            }
          />
          <Route path="/rules" element={<Rules />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/create-account" element={<CreateAccount />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <Admin />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lottery"
            element={
              <ProtectedRoute>
                <Lottery />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/leaderboard"
            element={
              <ProtectedRoute>
                <Leaderboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Error />} />
        </Routes>
      </main>

      {showFooter && <Footer />}
    </div>
  );
};

export default App;
