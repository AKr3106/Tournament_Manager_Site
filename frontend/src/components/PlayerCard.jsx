import BracketPanel from "./BracketPanel";

const PlayerCard = ({ player }) => {
  if (!player) {
    return (
      <div className="rounded-lg border border-[var(--border-muted)] bg-[var(--background)] p-6 animate-pulse">
        <div className="w-12 h-12 bg-[var(--surface-soft)] mb-4" />
        <div className="h-5 bg-[var(--surface-soft)] w-2/3 mb-2" />
        <div className="h-3 bg-[var(--surface-soft)] w-1/3" />
      </div>
    );
  }

  const { index, name, position } = player;
  const posUpper = position?.toUpperCase();
  const posLabel =
    posUpper === "FW"
      ? "FORWARD"
      : posUpper === "DF"
        ? "DEFENDER"
        : posUpper === "GK"
          ? "GOALKEEPER"
          : posUpper || "PLAYER";

  const formattedIndex = index ? String(index).padStart(2, "0") : "00";

  return (
    <BracketPanel
      paddingClass="p-4 sm:p-6"
      className="group bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)] hover:border-[var(--accent)] transition-colors duration-200"
      cornerClass="text-[var(--accent)]"
    >
      <div className="flex items-center justify-between mb-3 sm:mb-6">
        <span
          className="uppercase font-medium text-[var(--accent)] tracking-[-0.02em] text-[11px] sm:text-[length:var(--type-eyebrow)]"
        >
          PLAYER_{formattedIndex}
        </span>
        <span className="px-1.5 py-0.5 sm:px-2 text-xs sm:text-sm font-bold uppercase tracking-wider bg-[var(--accent)]/15 text-[var(--accent)] rounded-lg border border-[var(--accent)]/30">
          {posUpper || "PL"}
        </span>
      </div>

      <div className="flex items-center gap-3 sm:gap-4">
        <div className="w-9 h-9 sm:w-12 sm:h-12 shrink-0 rounded-lg border border-[var(--border-on-dark)] bg-[var(--surface-dark)] flex items-center justify-center text-[var(--accent)] group-hover:border-[var(--accent)] transition-colors">
          <svg className="w-4 h-4 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        <div className="min-w-0">
          <h3 className="font-display font-bold uppercase text-[1.15rem] sm:text-[1.5rem] leading-[0.95] text-[var(--foreground-on-dark)] group-hover:text-[var(--accent)] transition-colors truncate">
            {name}
          </h3>
          <p
            className="uppercase text-[var(--foreground-on-dark-muted)] mt-1 sm:mt-1.5 leading-[0.9] text-[11px] sm:text-[length:var(--type-eyebrow)]"
          >
            {posLabel}
          </p>
        </div>
      </div>
    </BracketPanel>
  );
};

export default PlayerCard;
