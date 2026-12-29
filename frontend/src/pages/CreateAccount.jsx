import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import API_BASE from "../api";
import ContourBackdrop from "../components/ContourBackdrop";
import BracketPanel from "../components/BracketPanel";
import ChamferButton from "../components/ChamferButton";

const CreateAccount = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    playerName: "",
  });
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
            text: "signup_with",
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
    if (!formData.name.trim()) newErrors.name = "Username is required";
    if (!formData.playerName.trim()) newErrors.playerName = "Player Name is required";
    if (!formData.email) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Please enter a valid email address";
    if (!formData.mobile) newErrors.mobile = "Mobile number is required";
    else if (!/^\d{10}$/.test(formData.mobile.replace(/\D/g, "")))
      newErrors.mobile = "Please enter a valid 10-digit mobile number";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Passwords do not match";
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
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          emailid: formData.email,
          password: formData.password,
          phonenumber: formData.mobile,
          playerName: formData.playerName.trim(),
        }),
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Registration failed");
      setIsSubmitting(false);
      alert("Successfully created account!");
      navigate("/signin");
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

      <div className="max-w-md w-full space-y-6 relative z-10 mt-10">
        <div className="text-center">
          <p
            className="uppercase font-medium text-[var(--accent)] tracking-[-0.02em] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            RKM LEGACY LEAGUE // REGISTRATION
          </p>
          <h1 className="font-display font-bold uppercase text-4xl sm:text-5xl leading-[0.95]">
            CREATE ACCOUNT
          </h1>
        </div>

        <BracketPanel
          paddingClass="p-6 sm:p-8"
          className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
          cornerClass="text-[var(--accent)]"
        >
          {errors.server && (
            <div className="mb-4 p-3 border border-[var(--raw-color-orange-500)] bg-[var(--raw-color-orange-500)]/10 text-[var(--raw-color-orange-500)] text-sm uppercase font-bold text-center">
              {errors.server}
            </div>
          )}

          <form className="space-y-3.5" onSubmit={handleSubmit}>
            {[
              { id: "name", label: "USERNAME", type: "text", placeholder: "YOUR NAME" },
              { id: "playerName", label: "PLAYER NAME (DRAFT POOL)", type: "text", placeholder: "EXACT PLAYER NAME" },
              { id: "email", label: "EMAIL ADDRESS", type: "email", placeholder: "NAME@EXAMPLE.COM" },
              { id: "mobile", label: "MOBILE NUMBER", type: "tel", placeholder: "10-DIGIT NUMBER" },
              { id: "password", label: "PASSWORD", type: "password", placeholder: "••••••••" },
              { id: "confirmPassword", label: "CONFIRM PASSWORD", type: "password", placeholder: "••••••••" },
            ].map((f) => (
              <div key={f.id}>
                <label
                  htmlFor={f.id}
                  className="block text-sm font-bold uppercase tracking-wider text-[var(--foreground-on-dark-muted)] mb-1"
                >
                  {f.label}
                </label>
                <input
                  id={f.id}
                  name={f.id}
                  type={f.type}
                  value={formData[f.id]}
                  onChange={handleInputChange}
                  className="w-full px-3.5 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  placeholder={f.placeholder}
                />
                {errors[f.id] && (
                  <p className="text-sm text-[var(--raw-color-orange-500)] mt-1 uppercase">{errors[f.id]}</p>
                )}
              </div>
            ))}

            <div className="pt-2 flex justify-center">
              <ChamferButton type="submit" disabled={isSubmitting} fullWidth>
                {isSubmitting ? "CREATING..." : "REGISTER"}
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
            ALREADY REGISTERED?{" "}
            <Link to="/signin" className="text-[var(--accent)] font-bold hover:underline">
              SIGN IN
            </Link>
          </p>
        </BracketPanel>
      </div>
    </div>
  );
};

export default CreateAccount;
