import { useState, useEffect } from "react";
import TeamCard from "../components/TeamCard";
import SeasonButton from "../components/SeasonButton";
import PlayerCard from "../components/PlayerCard";
import PageHeader from "../components/PageHeader";
import API_BASE from "../api";

const TournamentS1 = () => {
  const [players, setPlayers] = useState([]);
  const [teamNames, setTeamNames] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const playersRes = await fetch(`${API_BASE}/players`);
        const playersData = await playersRes.json();
        if (playersData.success) setPlayers(playersData.players);

        setTeamNames([
          { "team-name": "Dream Makers" },
          { "team-name": "Goal Digger FC" },
          { "team-name": "Gladiator FC" },
          { "team-name": "Victorious Five" },
          { "team-name": "Pancha Pandav" },
          { "team-name": "Atletico FC" },
        ]);
      } catch (err) {
        console.error("Error fetching data:", err);
      }
    };
    fetchData();
  }, []);

  const goldenBallBootPlayer = players.find((p) => p.index === 16);
  const goldenGlovesPlayer = players.find((p) => p.index === 17);

  const teams = teamNames.map((t, idx) => {
    const startIdx = idx * 5;
    const teamPlayers = players.slice(startIdx, startIdx + 5).map((player) => ({
      ...player,
      isCaptain: [1, 6, 11, 16, 21, 26].includes(player.index),
    }));

    return {
      name: t["team-name"],
      players: teamPlayers,
    };
  });

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)] pb-24">
      <PageHeader
        eyebrow="RKM LEGACY LEAGUE // SEASON 01 ARCHIVE"
        title="SEASON 01 RECAP"
        subtitle="THE INAUGURAL EDITION OF RKM LEGACY LEAGUE — ARCHIVED ROSTERS AND AWARD WINNERS."
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-8 pt-10 space-y-16">
        <SeasonButton activeSeason="s1" />

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: "CONTENDING TEAMS", value: "06" },
            { label: "REGISTERED PLAYERS", value: "30" },
            { label: "CHAMPIONSHIP FORMAT", value: "KNOCKOUT" },
          ].map((s) => (
            <div
              key={s.label}
              className="p-8 bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
            >
              <span className="font-display font-bold text-4xl text-[var(--accent)] block">
                {s.value}
              </span>
              <span
                className="uppercase text-[var(--foreground-on-dark-muted)] mt-2 block"
                style={{ fontSize: "var(--type-eyebrow)" }}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Season 1 Awards */}
        {(goldenBallBootPlayer || goldenGlovesPlayer) && (
          <section>
            <p
              className="uppercase font-bold text-[var(--accent)] mb-2"
              style={{ fontSize: "var(--type-eyebrow)" }}
            >
              HALL OF FAME
            </p>
            <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-6">
              SEASON 01 AWARDS
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {goldenBallBootPlayer && (
                <div>
                  <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-2">
                    GOLDEN BALL & GOLDEN BOOT
                  </span>
                  <PlayerCard player={goldenBallBootPlayer} />
                </div>
              )}
              {goldenGlovesPlayer && (
                <div>
                  <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-2">
                    GOLDEN GLOVES
                  </span>
                  <PlayerCard player={goldenGlovesPlayer} />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Teams */}
        <section>
          <p
            className="uppercase font-bold text-[var(--accent)] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            ARCHIVE ROSTERS
          </p>
          <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-6">
            SEASON 01 CLUBS
          </h2>
          <TeamCard teams={teams} />
        </section>
      </div>
    </div>
  );
};

export default TournamentS1;
