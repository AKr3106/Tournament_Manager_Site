import { useState, useEffect } from "react";
import PageHeader from "../components/PageHeader";
import BracketPanel from "../components/BracketPanel";
import ChamferButton from "../components/ChamferButton";
import API_BASE from "../api";

const buildStats = (fixtures) => {
  const goalsMap = {};
  const assistsMap = {};

  const process = (match) => {
    if (!match || !match.goals) return;
    match.goals.forEach((g) => {
      const scorerName = g.scorer;
      if (scorerName) {
        if (!goalsMap[scorerName]) {
          goalsMap[scorerName] = { name: scorerName, position: "FW", count: 0 };
        }
        goalsMap[scorerName].count += 1;
      }
      const assistName = g.assist;
      if (assistName && assistName !== "None") {
        if (!assistsMap[assistName]) {
          assistsMap[assistName] = { name: assistName, position: "FW", count: 0 };
        }
        assistsMap[assistName].count += 1;
      }
    });
  };

  fixtures.forEach(process);
  const toRanked = (map) => Object.values(map).sort((a, b) => b.count - a.count);
  return { goalsList: toRanked(goalsMap), assistsList: toRanked(assistsMap) };
};

const StatTable = ({ title, data, players, showFull }) => {
  const enriched = data.map((row) => {
    const found = players.find((p) => p.name === row.name);
    return { ...row, position: found?.position || row.position };
  });

  const filteredData = enriched.filter((row) => row.count > 0);
  const displayedData = showFull ? filteredData : filteredData.slice(0, 5);

  return (
    <BracketPanel
      paddingClass="p-6"
      className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
      cornerClass="text-[var(--accent)]"
    >
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-on-dark)]">
        <h2 className="font-display font-bold uppercase text-2xl text-[var(--accent)]">
          {title}
        </h2>
        <span className="text-sm uppercase text-[var(--foreground-on-dark-muted)]">
          {displayedData.length} / {filteredData.length}
        </span>
      </div>

      {displayedData.length === 0 ? (
        <div className="py-12 text-center uppercase text-sm text-[var(--foreground-on-dark-muted)]">
          NO RECORDED DATA YET.
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-on-dark)]/60">
          {displayedData.map((row, idx) => {
            const rank = idx + 1;
            return (
              <div
                key={row.name}
                className={`flex items-center gap-4 py-3.5 ${
                  rank === 1 ? "bg-[var(--accent)]/10 px-3 -mx-3" : ""
                }`}
              >
                <span className="w-8 font-display font-bold text-xl text-[var(--accent)]">
                  #{String(rank).padStart(2, "0")}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold uppercase text-sm text-[var(--foreground-on-dark)] truncate">
                    {row.name}
                  </p>
                  <span className="text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)]">
                    {row.position}
                  </span>
                </div>
                <div className="font-display font-bold text-3xl text-[var(--accent)]">
                  {row.count}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </BracketPanel>
  );
};

const Leaderboard = () => {
  const [selectedSeason, setSelectedSeason] = useState("s2");
  const [showFullLeaderboard, setShowFullLeaderboard] = useState(false);
  const [players, setPlayers] = useState([]);
  const [goalsList, setGoalsList] = useState([]);
  const [assistsList, setAssistsList] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/players`)
      .then((r) => r.json())
      .then((d) => d.success && setPlayers(d.players))
      .catch(console.error);

    if (selectedSeason === "s1") {
      setGoalsList([]);
      setAssistsList([]);
      return;
    }

    fetch(`${API_BASE}/fixtures/s2`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          const { goalsList: g, assistsList: a } = buildStats(data.data);
          setGoalsList(g);
          setAssistsList(a);
        }
      })
      .catch(console.error);
  }, [selectedSeason]);

  const totalGoals = goalsList.reduce((s, r) => s + r.count, 0);
  const totalAssists = assistsList.reduce((s, r) => s + r.count, 0);

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)] pb-24">
      <PageHeader
        eyebrow="STATISTICS // SEASON 02 LIVE"
        title="LEADERBOARD"
        subtitle="REAL-TIME GOAL SCORERS AND PLAYMAKER ASSIST LEADERS TRACKED ACROSS EVERY MATCH."
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-8 pt-10 space-y-10">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-lg border border-[var(--border-muted)] bg-[var(--background)] p-1 gap-1">
            <button
              type="button"
              disabled
              className="px-4 py-2 text-sm font-bold uppercase text-[var(--foreground-muted)] cursor-not-allowed opacity-50"
            >
              SEASON 01 (LOCKED)
            </button>
            <button
              type="button"
              onClick={() => setSelectedSeason("s2")}
              className="px-5 py-2 text-sm font-bold uppercase rounded-md bg-[var(--surface-black)] text-[var(--accent)] cursor-pointer"
            >
              SEASON 02 (LIVE)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFullLeaderboard(!showFullLeaderboard)}
            className="px-5 py-2.5 border border-[var(--foreground)] text-sm font-bold uppercase hover:bg-[var(--surface-black)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            {showFullLeaderboard ? "SHOW TOP 5 ONLY" : "VIEW FULL LEADERBOARD"}
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "GOALS SCORED", value: totalGoals },
            { label: "ASSISTS MADE", value: totalAssists },
            { label: "TOP SCORER", value: goalsList[0]?.name || "—" },
            { label: "TOP ASSIST", value: assistsList[0]?.name || "—" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-5 bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
            >
              <span className="font-display font-bold uppercase text-2xl sm:text-3xl text-[var(--accent)] block truncate">
                {stat.value}
              </span>
              <span
                className="uppercase text-[var(--foreground-on-dark-muted)] mt-1 block"
                style={{ fontSize: "var(--type-eyebrow)" }}
              >
                {stat.label}
              </span>
            </div>
          ))}
        </div>

        {/* Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <StatTable
            title="TOP SCORERS"
            data={goalsList}
            players={players}
            showFull={showFullLeaderboard}
          />
          <StatTable
            title="TOP ASSISTS"
            data={assistsList}
            players={players}
            showFull={showFullLeaderboard}
          />
        </div>

        <div className="flex justify-center pt-4">
          <ChamferButton to="/players">VIEW ALL PLAYERS</ChamferButton>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
