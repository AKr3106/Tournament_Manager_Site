import BracketPanel from "./BracketPanel";

const TeamCard = ({ teams = [] }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 [@media(min-width:1024px)_and_(orientation:landscape)]:grid-cols-3 gap-6">
      {teams.map((team, idx) => (
        <BracketPanel
          key={idx}
          paddingClass="p-6"
          className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)] hover:border-[var(--accent)] transition-colors duration-200"
          cornerClass="text-[var(--accent)]"
        >
          <div className="h-[2px] w-full bg-[var(--accent)] mb-4" />
          <div className="flex justify-between items-baseline mb-5">
            <h4 className="font-display font-bold uppercase text-[1.5rem] leading-[0.95] text-[var(--foreground-on-dark)]">
              {team.name}
            </h4>
            <span
              className="uppercase text-[var(--accent)] font-bold"
              style={{ fontSize: "var(--type-eyebrow)" }}
            >
              {team.players ? `${team.players.length}/5` : "0/5"}
            </span>
          </div>

          <div className="space-y-2">
            {team.players
              ? team.players.map((player, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 bg-[var(--surface-dark)] px-3 py-2.5 rounded-lg border border-[var(--border-on-dark)]"
                  >
                    <span className="min-w-0 text-sm font-medium uppercase text-[var(--foreground-on-dark)] flex items-center gap-2">
                      <span className="truncate">{player.name}</span>
                      {player.isCaptain && (
                        <span className="shrink-0 text-sm font-bold tracking-wider text-[var(--surface-black)] bg-[var(--accent)] px-1.5 py-0.5 rounded-[3px] uppercase">
                          (C)
                        </span>
                      )}
                    </span>
                    <span className="text-sm font-bold text-[var(--accent)] uppercase tracking-wider shrink-0">
                      {player.position}
                    </span>
                  </div>
                ))
              : [...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 bg-[var(--surface-dark)]/50 px-3 py-2.5 border border-dashed border-[var(--border-on-dark)]"
                  >
                    <span className="text-sm font-bold text-[var(--foreground-on-dark-faint)]">
                      0{i + 1}
                    </span>
                    <span className="text-sm uppercase text-[var(--foreground-on-dark-faint)]">
                      LOTTERY PENDING
                    </span>
                  </div>
                ))}
          </div>
        </BracketPanel>
      ))}
    </div>
  );
};

export default TeamCard;
