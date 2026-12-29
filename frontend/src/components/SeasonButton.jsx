import { Link } from "react-router-dom";

const SeasonButton = ({ activeSeason }) => {
  return (
    <div className="flex justify-center md:justify-start mb-8">
      <div className="inline-flex rounded-lg border border-[var(--border-muted)] bg-[var(--background)] p-1 gap-1">
        <Link
          to="/tournament/s1"
          className={`px-6 py-2.5 text-sm font-bold uppercase tracking-wider transition-colors duration-150 ${
            activeSeason === "s1"
              ? "rounded-md bg-[var(--surface-black)] text-[var(--accent)]"
              : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
          }`}
        >
          SEASON 01
        </Link>
        <Link
          to="/tournament"
          className={`px-6 py-2.5 text-sm font-bold uppercase tracking-wider transition-colors duration-150 ${
            activeSeason === "s2"
              ? "rounded-md bg-[var(--surface-black)] text-[var(--accent)]"
              : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
          }`}
        >
          SEASON 02
        </Link>
      </div>
    </div>
  );
};

export default SeasonButton;
