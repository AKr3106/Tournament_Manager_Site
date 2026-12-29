import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import API_BASE from "../api";
import ContourBackdrop from "../components/ContourBackdrop";
import BracketPanel from "../components/BracketPanel";
import ChamferButton from "../components/ChamferButton";

const SignIn = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState("user");
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const id = "google-gsi-client";
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }

    const handleCredentialResponse = async (response) => {
      try {
        const res = await fetch(`${API_BASE}/auth/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ credential: response.credential }),
          credentials: "include",
        });
        const data = await res.json();
        if (data.success) {
          localStorage.setItem("user", JSON.stringify(data.user));
          alert("Successfully logged in with Google!");
          if (!data.user.playerName) {
            alert("Please link your Player profile on the next screen to view your tournament card!");
            navigate("/profile");
          } else {
            navigate("/");
          }
        } else {
          alert(data.message || "Google Sign-In failed");
        }
      } catch (err) {
        console.error("Google Sign-In error:", err);
        alert("Google Sign-In failed to connect");
      }
    };

    const initializeGoogle = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: handleCredentialResponse,
        });
        const btnContainer = document.getElementById("googleBtn");
        if (btnContainer) {
          window.google.accounts.id.renderButton(btnContainer, {
            theme: "outline",
            size: "large",
            width: "340",
            text: "continue_with",
          });
        }
      }
    };

    script.onload = initializeGoogle;
    if (window.google) initializeGoogle();
  }, [navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (errors.server) setErrors((prev) => ({ ...prev, server: "" }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.email) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Please enter a valid email address";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emailid: formData.email, password: formData.password }),
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Invalid credentials");

      if (role === "admin" && data.user.role !== "admin") {
        try {
          await fetch(`${API_BASE}/auth/logout`, { method: "POST", credentials: "include" });
        } catch {
          // ignore
        }
        throw new Error("You are not an admin");
      }

      setIsSubmitting(false);
      localStorage.setItem("user", JSON.stringify(data.user));
      alert(`Successfully logged in as ${data.user.name}!`);
      navigate(role === "admin" ? "/admin" : "/");
    } catch (err) {
      setIsSubmitting(false);
      setErrors((prev) => ({ ...prev, server: err.message }));
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex items-center justify-center py-12 px-6 relative overflow-hidden">
      <ContourBackdrop variant="light" />

      <Link
        to="/"
        className="absolute top-6 left-6 sm:top-8 sm:left-8 uppercase font-bold text-sm tracking-wider text-[var(--foreground)] hover:text-[var(--accent)] transition-colors z-20"
      >
        <span aria-hidden="true">[ ← </span>BACK TO HOME<span aria-hidden="true"> ]</span>
      </Link>

      <div className="max-w-md w-full space-y-6 relative z-10">
        <div className="text-center">
          <p
            className="uppercase font-medium text-[var(--accent)] tracking-[-0.02em] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            RKM LEGACY LEAGUE // AUTHENTICATION
          </p>
          <h1 className="font-display font-bold uppercase text-4xl sm:text-5xl leading-[0.95]">
            WELCOME BACK
          </h1>
        </div>

        <BracketPanel
          paddingClass="p-6 sm:p-8"
          className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
          cornerClass="text-[var(--accent)]"
        >
          {/* Role Toggle */}
          <div className="grid grid-cols-2 rounded-lg border border-[var(--border-on-dark)] p-1 mb-6">
            {["user", "admin"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`py-2 text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  role === r
                    ? "rounded-md bg-[var(--accent)] text-[var(--surface-black)]"
                    : "text-[var(--foreground-on-dark-muted)] hover:text-[var(--foreground-on-dark)]"
                }`}
              >
                {r === "user" ? "PLAYER" : "ADMIN"}
              </button>
            ))}
          </div>

          {errors.server && (
            <div className="mb-4 p-3 border border-[var(--raw-color-orange-500)] bg-[var(--raw-color-orange-500)]/10 text-[var(--raw-color-orange-500)] text-sm uppercase font-bold text-center">
              {errors.server}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-bold uppercase tracking-wider text-[var(--foreground-on-dark-muted)] mb-1.5"
              >
                EMAIL ADDRESS
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                placeholder="NAME@EXAMPLE.COM"
              />
              {errors.email && <p className="text-sm text-[var(--raw-color-orange-500)] mt-1 uppercase">{errors.email}</p>}
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-sm font-bold uppercase tracking-wider text-[var(--foreground-on-dark-muted)]"
                >
                  PASSWORD
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm uppercase font-medium text-[var(--accent)] hover:underline"
                >
                  FORGOT?
                </Link>
              </div>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                placeholder="••••••••"
              />
              {errors.password && <p className="text-sm text-[var(--raw-color-orange-500)] mt-1 uppercase">{errors.password}</p>}
            </div>

            <div className="pt-2 flex justify-center">
              <ChamferButton type="submit" disabled={isSubmitting} fullWidth>
                {isSubmitting ? "SIGNING IN..." : "SIGN IN"}
              </ChamferButton>
            </div>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-[1px] flex-1 bg-[var(--border-on-dark)]" />
            <span className="text-sm uppercase tracking-widest text-[var(--foreground-on-dark-faint)]">
              OR
            </span>
            <div className="h-[1px] flex-1 bg-[var(--border-on-dark)]" />
          </div>

          <div id="googleBtn" className="flex justify-center" />

          <p className="mt-6 text-center text-sm uppercase text-[var(--foreground-on-dark-muted)]">
            NEW TO THE LEAGUE?{" "}
            <Link to="/create-account" className="text-[var(--accent)] font-bold hover:underline">
              CREATE ACCOUNT
            </Link>
          </p>
        </BracketPanel>
      </div>
    </div>
  );
};

export default SignIn;
