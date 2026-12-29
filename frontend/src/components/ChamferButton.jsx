import { Link } from "react-router-dom";

export default function ChamferButton({
  to,
  onClick,
  type = "button",
  disabled = false,
  children,
  className = "",
  fullWidth = false,
}) {
  const inner = (
    <span
      className={`group relative inline-flex items-center justify-center gap-[0.8em] px-5 sm:px-[1.4em] max-w-full min-w-0 font-sans font-medium uppercase leading-[0.9] tracking-wide select-none transition-colors duration-[250ms] text-[clamp(15px,1.2vw,20px)] md:text-[20px] xl:text-[clamp(15px,1.2vw,20px)] ${
        fullWidth ? "w-full h-[3.25rem] sm:w-auto sm:min-w-[11em] sm:h-[2.5em]" : "w-auto sm:min-w-[11em] h-[2.75rem] sm:h-[2.5em]"
      } ${className}`}
    >
      <svg
        viewBox="0 0 220 50"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <path
          d="M220 42L212.932 50H0V0H220V42Z"
          fill="#0E0F14"
        />
        <path
          d="M220 42L212.932 50H0V0H220V42Z"
          fill="var(--accent)"
          className="origin-left scale-x-0 group-hover:scale-x-100 group-active:scale-x-100 transition-transform duration-[250ms]"
          style={{ transitionTimingFunction: "var(--ease-plate)" }}
        />
        <path
          d="M220 42L212.932 50H0V0H220V42Z"
          fill="none"
          stroke="var(--accent)"
          strokeOpacity="0.25"
          strokeWidth="1"
        />
        <path
          d="M205 49.5H213L219.5 42V36 M212 0.5H219.5V7 M8 0.5H0.5V7 M7.5 49.5H0.5V42.5"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1"
        />
      </svg>

      <span className="relative z-10 text-[var(--accent)] group-hover:text-[var(--surface-black)] transition-colors duration-[250ms] whitespace-nowrap">
        {children}
      </span>

      <svg
        viewBox="0 0 13.7071 10.7071"
        aria-hidden="true"
        className="relative z-10 w-[0.65em] h-[0.5em] shrink-0 text-[var(--accent)] group-hover:text-[var(--surface-black)] group-hover:translate-x-[0.25rem] transition-all duration-[150ms]"
      >
        <path
          d="M0 5.35355H13M8 10.3536L13 5.35355L8 0.353553"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    </span>
  );

  if (to) {
    return (
      <Link to={to} className="inline-flex max-w-full justify-center focus:outline-none">
        {inner}
      </Link>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex max-w-full justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
    >
      {inner}
    </button>
  );
}
