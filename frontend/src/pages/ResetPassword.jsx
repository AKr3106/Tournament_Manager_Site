import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import API_BASE from "../api";
import ContourBackdrop from "../components/ContourBackdrop";
import BracketPanel from "../components/BracketPanel";
import ChamferButton from "../components/ChamferButton";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      setError("No reset token provided. Please request a new password reset link.");
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setIsSubmitting(true);
    setError("");
    setMessage("");

    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage("Password has been reset successfully! Redirecting...");
        setTimeout(() => navigate("/signin"), 2000);
      } else {
        setError(data.message || "Failed to reset password");
      }
    } catch {
      setError("Failed to connect to authentication server");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] flex items-center justify-center py-12 px-6 relative overflow-hidden">
      <ContourBackdrop variant="light" />

      <Link
        to="/signin"
        className="absolute top-6 left-6 sm:top-8 sm:left-8 uppercase font-bold text-sm tracking-wider text-[var(--foreground)] hover:text-[var(--accent)] transition-colors z-20"
      >
        <span aria-hidden="true">[ ← </span>BACK TO SIGN IN<span aria-hidden="true"> ]</span>
      </Link>

      <div className="max-w-md w-full space-y-6 relative z-10">
        <div className="text-center">
          <p
            className="uppercase font-medium text-[var(--accent)] tracking-[-0.02em] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            SECURITY UPDATE
          </p>
          <h1 className="font-display font-bold uppercase text-4xl sm:text-5xl leading-[0.95]">
            NEW PASSWORD
          </h1>
        </div>

        <BracketPanel
          paddingClass="p-6 sm:p-8"
          className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
          cornerClass="text-[var(--accent)]"
        >
          {error && (
            <div className="mb-4 p-3 border border-[var(--raw-color-orange-500)] bg-[var(--raw-color-orange-500)]/10 text-[var(--raw-color-orange-500)] text-sm uppercase font-bold text-center">
              {error}
            </div>
          )}
          {message && (
            <div className="mb-4 p-3 rounded-lg border border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)] text-sm uppercase font-bold text-center">
              {message}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="newPassword"
                className="block text-sm font-bold uppercase tracking-wider text-[var(--foreground-on-dark-muted)] mb-1.5"
              >
                NEW PASSWORD
              </label>
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={!token || isSubmitting}
                className="w-full px-3.5 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-bold uppercase tracking-wider text-[var(--foreground-on-dark-muted)] mb-1.5"
              >
                CONFIRM PASSWORD
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={!token || isSubmitting}
                className="w-full px-3.5 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                placeholder="••••••••"
              />
            </div>

            <div className="pt-2 flex justify-center">
              <ChamferButton type="submit" disabled={!token || isSubmitting} fullWidth>
                {isSubmitting ? "UPDATING..." : "UPDATE PASSWORD"}
              </ChamferButton>
            </div>
          </form>
        </BracketPanel>
      </div>
    </div>
  );
};

export default ResetPassword;
