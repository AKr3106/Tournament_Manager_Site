import { useState, useEffect } from "react";
import TeamCard from "../components/TeamCard";
import SeasonButton from "../components/SeasonButton";
import PageHeader from "../components/PageHeader";
import BracketPanel from "../components/BracketPanel";
import ChamferButton from "../components/ChamferButton";
import API_BASE from "../api";

const Tournament = () => {
  const [players, setPlayers] = useState([]);
  const [dbTeams, setDbTeams] = useState([]);
  const [draftResults, setDraftResults] = useState({});
  const [lotteryStatus, setLotteryStatus] = useState("idle");
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [expandedMatchId, setExpandedMatchId] = useState(null);

  const [fixtures, setFixtures] = useState([]);
  const [sf1Match, setSf1Match] = useState({
    id: "Semifinal 1",
    team1: "Group A Topper",
    team2: "Group B Runner-up",
    score1: "",
    score2: "",
    penaltyScore1: "",
    penaltyScore2: "",
    coinTossWinner: "",
    goals: [],
    motm: "",
  });
  const [sf2Match, setSf2Match] = useState({
    id: "Semifinal 2",
    team1: "Group B Topper",
    team2: "Group A Runner-up",
    score1: "",
    score2: "",
    penaltyScore1: "",
    penaltyScore2: "",
    coinTossWinner: "",
    goals: [],
    motm: "",
  });
  const [finalMatch, setFinalMatch] = useState({
    id: "Grand Final",
    team1: "SF1 Winner",
    team2: "SF2 Winner",
    score1: "",
    score2: "",
    penaltyScore1: "",
    penaltyScore2: "",
    coinTossWinner: "",
    goals: [],
    motm: "",
  });

  const [ballAward, setBallAward] = useState("");
  const [bootAward, setBootAward] = useState("");
  const [glovesAward, setGlovesAward] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [playersRes, teamsRes, lotteryRes, fixturesRes] = await Promise.all([
          fetch(`${API_BASE}/players`),
          fetch(`${API_BASE}/teams`),
          fetch(`${API_BASE}/lottery/state`, { credentials: "include" }).catch(() => null),
          fetch(`${API_BASE}/fixtures/s2`),
        ]);

        const playersData = await playersRes.json();
        if (playersData.success) setPlayers(playersData.players);

        const teamsData = await teamsRes.json();
        if (teamsData.success) setDbTeams(teamsData.teams);

        if (lotteryRes) {
          const lotteryData = await lotteryRes.json();
          if (lotteryData.success && lotteryData.state) {
            setDraftResults(lotteryData.state.draftResults || {});
            setLotteryStatus(lotteryData.state.status || "idle");
            setSelectedTeams(lotteryData.state.selectedTeams || []);
          }
        }

        const fixturesData = await fixturesRes.json();
        if (fixturesData.success) {
          const allFixtures = fixturesData.data;
          const groupFixtures = allFixtures.filter((f) => f.id.startsWith("Match"));
          setFixtures(groupFixtures.length > 0 ? groupFixtures : []);

          const s1 = allFixtures.find((f) => f.id === "Semifinal 1");
          const s2 = allFixtures.find((f) => f.id === "Semifinal 2");
          const fin = allFixtures.find((f) => f.id === "Grand Final");

          if (s1) setSf1Match(s1);
          if (s2) setSf2Match(s2);
          if (fin) setFinalMatch(fin);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      }
    };
    fetchData();

    setBallAward(localStorage.getItem("rkm_s2_goldenBallName") || "");
    setBootAward(localStorage.getItem("rkm_s2_goldenBootName") || "");
    setGlovesAward(localStorage.getItem("rkm_s2_goldenGlovesName") || "");
  }, []);

  const isLotteryCompleted = lotteryStatus === "complete";
  const defaultTeams = [
    { teamName: "Team A" },
    { teamName: "Team B" },
    { teamName: "Team C" },
    { teamName: "Team D" },
    { teamName: "Team E" },
    { teamName: "Team F" },
  ];

  const displayTeams =
    dbTeams.length > 0
      ? selectedTeams.length > 0
        ? [...dbTeams]
            .filter((dt) => selectedTeams.some((st) => st.index === dt.index))
            .sort((a, b) => a.index - b.index)
        : [...dbTeams].filter((dt) => dt.index >= 1 && dt.index <= 6).sort((a, b) => a.index - b.index)
      : isLotteryCompleted && selectedTeams.length > 0
        ? selectedTeams
        : defaultTeams;

  const teams = displayTeams.map((t, idx) => {
    const roster = t.index ? draftResults[String(t.index)] || [] : [];
    return {
      name: t.teamName || t["team-name"] || `Team ${idx + 1}`,
      players:
        roster.length > 0
          ? roster.map((p, pIdx) => ({
              name: p.name,
              position: p.position || "FW",
              isCaptain: pIdx === 0,
            }))
          : null,
    };
  });

  const getFixtureTeams = (fixtureIndex) => {
    const mappings = [
      [0, 2],
      [1, 3],
      [2, 4],
      [3, 5],
      [4, 0],
      [5, 1],
    ];
    const map = mappings[fixtureIndex];
    if (map && teams.length >= 6) {
      return { team1: teams[map[0]]?.name, team2: teams[map[1]]?.name };
    }
    return {
      team1: `Team ${String.fromCharCode(65 + (map?.[0] || 0))}`,
      team2: `Team ${String.fromCharCode(65 + (map?.[1] || 1))}`,
    };
  };

  const calculateStandings = () => {
    const initialStats = {};
    teams.forEach((team, idx) => {
      const group = idx % 2 === 0 ? "A" : "B";
      initialStats[team.name] = {
        name: team.name,
        group,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
      };
    });

    fixtures.forEach((match, idx) => {
      const { score1, score2 } = match;
      const { team1, team2 } = getFixtureTeams(idx);
      if (
        score1 !== "" &&
        score2 !== "" &&
        score1 !== null &&
        score2 !== null &&
        initialStats[team1] &&
        initialStats[team2]
      ) {
        const s1 = parseInt(score1, 10);
        const s2 = parseInt(score2, 10);
        if (!isNaN(s1) && !isNaN(s2)) {
          initialStats[team1].played += 1;
          initialStats[team2].played += 1;
          initialStats[team1].goalsFor += s1;
          initialStats[team1].goalsAgainst += s2;
          initialStats[team2].goalsFor += s2;
          initialStats[team2].goalsAgainst += s1;

          if (s1 > s2) {
            initialStats[team1].won += 1;
            initialStats[team1].points += 3;
            initialStats[team2].lost += 1;
          } else if (s1 < s2) {
            initialStats[team2].won += 1;
            initialStats[team2].points += 3;
            initialStats[team1].lost += 1;
          } else {
            initialStats[team1].drawn += 1;
            initialStats[team1].points += 1;
            initialStats[team2].drawn += 1;
            initialStats[team2].points += 1;
          }
        }
      }
    });

    const standings = Object.values(initialStats).map((team) => ({
      ...team,
      goalDifference: team.goalsFor - team.goalsAgainst,
    }));
    const sortTeams = (a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
      return a.name.localeCompare(b.name);
    };

    return {
      groupA: standings.filter((t) => t.group === "A").sort(sortTeams),
      groupB: standings.filter((t) => t.group === "B").sort(sortTeams),
    };
  };

  const { groupA, groupB } = calculateStandings();
  const hasGroupStageStarted = fixtures.some(
    (f) => f.score1 !== "" && f.score2 !== "" && f.score1 !== null && f.score2 !== null
  );
  const resolvedTopperA = groupA[0]?.name || "Group A Topper";
  const resolvedRunnerA = groupA[1]?.name || "Group A Runner-up";
  const resolvedTopperB = groupB[0]?.name || "Group B Topper";
  const resolvedRunnerB = groupB[1]?.name || "Group B Runner-up";

  const isSf1Complete = sf1Match.score1 !== "" && sf1Match.score2 !== "";
  const isSf2Complete = sf2Match.score1 !== "" && sf2Match.score2 !== "";

  const getWinner = (match, t1, t2) => {
    if (!match || match.score1 === "" || match.score2 === "") return null;
    const s1 = parseInt(match.score1, 10);
    const s2 = parseInt(match.score2, 10);
    if (s1 > s2) return t1;
    if (s1 < s2) return t2;
    if (
      match.penaltyScore1 !== undefined &&
      match.penaltyScore2 !== undefined &&
      match.penaltyScore1 !== "" &&
      match.penaltyScore2 !== ""
    ) {
      const p1 = parseInt(match.penaltyScore1, 10);
      const p2 = parseInt(match.penaltyScore2, 10);
      if (p1 > p2) return t1;
      if (p1 < p2) return t2;
    }
    if (match.coinTossWinner && match.coinTossWinner !== "") {
      return match.coinTossWinner;
    }
    return null;
  };

  const resolvedSf1Winner = getWinner(sf1Match, resolvedTopperA, resolvedRunnerB) || "TBD";
  const resolvedSf2Winner = getWinner(sf2Match, resolvedTopperB, resolvedRunnerA) || "TBD";
  const champion = getWinner(finalMatch, resolvedSf1Winner, resolvedSf2Winner);

  const renderStatsDropdown = (match, isPlayed) => {
    if (!isPlayed) {
      return (
        <div className="text-center text-[var(--foreground-on-dark-muted)] text-sm uppercase py-3">
          MATCH STATS WILL BE AVAILABLE ONCE THE GAME IS COMPLETE.
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-sm">
        <div className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] p-4 md:col-span-8">
          <h5 className="font-bold uppercase text-[var(--accent)] mb-3">
            GOALS & ASSISTS
          </h5>
          {match.goals && match.goals.length > 0 ? (
            <div className="space-y-2">
              {match.goals.map((g, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-[var(--surface-black)] px-3 py-2 rounded-lg border border-[var(--border-on-dark)] uppercase"
                >
                  <strong className="text-[var(--foreground-on-dark)]">{g.scorer}</strong>
                  {g.assist && g.assist !== "None" && (
                    <span className="text-[var(--accent)] font-medium">
                      AST: {g.assist}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="uppercase text-[var(--foreground-on-dark-faint)]">NO GOALS RECORDED</p>
          )}
        </div>

        <div className="bg-[var(--surface-dark)] rounded-lg border border-[var(--accent)]/40 p-4 flex flex-col justify-center text-center md:col-span-4">
          <h5 className="font-bold text-[var(--accent)] mb-1 text-sm uppercase tracking-widest">
            MAN OF THE MATCH
          </h5>
          <p className="font-display font-bold uppercase text-xl text-[var(--foreground-on-dark)]">
            {match.motm || "NOT ASSIGNED"}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)] pb-24">
      <PageHeader
        eyebrow="RKM LEGACY LEAGUE // SEASON 02"
        title="TOURNAMENT CENTER"
        subtitle="LIVE STANDINGS, GROUP FIXTURES, KNOCKOUT BRACKET, AND LOTTERY-DRAFTED ROSTERS."
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-8 pt-10 space-y-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <SeasonButton activeSeason="s2" />
          <ChamferButton to="/lottery">
            {lotteryStatus === "running" || lotteryStatus === "setup"
              ? "OPEN LIVE LOTTERY"
              : "VIEW DRAFT ROOM"}
          </ChamferButton>
        </div>

        {/* Standings Tables */}
        <section>
          <p
            className="uppercase font-bold text-[var(--accent)] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            GROUP STAGE
          </p>
          <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-6">
            LEAGUE STANDINGS
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {[
              { label: "GROUP A", rows: groupA },
              { label: "GROUP B", rows: groupB },
            ].map((grp) => (
              <BracketPanel
                key={grp.label}
                paddingClass="p-6"
                className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
                cornerClass="text-[var(--accent)]"
              >
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border-on-dark)]">
                  <h3 className="font-display font-bold uppercase text-2xl text-[var(--accent)]">
                    {grp.label}
                  </h3>
                  <span className="text-sm uppercase text-[var(--foreground-on-dark-muted)]">
                    TOP 2 QUALIFY
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left uppercase text-sm">
                    <thead>
                      <tr className="text-[var(--foreground-on-dark-muted)] border-b border-[var(--border-on-dark)]">
                        <th className="py-2 pr-2">#</th>
                        <th className="py-2 pr-2">TEAM</th>
                        <th className="py-2 px-2 text-center">P</th>
                        <th className="py-2 px-2 text-center">W</th>
                        <th className="py-2 px-2 text-center">D</th>
                        <th className="py-2 px-2 text-center">L</th>
                        <th className="py-2 px-2 text-center">GD</th>
                        <th className="py-2 pl-2 text-right">PTS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grp.rows.map((t, i) => (
                        <tr
                          key={t.name}
                          className={`border-b border-[var(--border-on-dark)]/50 ${
                            i < 2 ? "text-[var(--foreground-on-dark)]" : "text-[var(--foreground-on-dark-muted)]"
                          }`}
                        >
                          <td className="py-3 pr-2 font-bold text-[var(--accent)]">
                            0{i + 1}
                          </td>
                          <td className="py-3 pr-2 font-bold">{t.name}</td>
                          <td className="py-3 px-2 text-center">{t.played}</td>
                          <td className="py-3 px-2 text-center">{t.won}</td>
                          <td className="py-3 px-2 text-center">{t.drawn}</td>
                          <td className="py-3 px-2 text-center">{t.lost}</td>
                          <td className="py-3 px-2 text-center">{t.goalDifference}</td>
                          <td className="py-3 pl-2 text-right font-display font-bold text-lg text-[var(--accent)]">
                            {t.points}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </BracketPanel>
            ))}
          </div>
        </section>

        {/* Group Fixtures */}
        <section>
          <p
            className="uppercase font-bold text-[var(--accent)] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            SCHEDULE // 6 MATCHES
          </p>
          <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-6">
            GROUP FIXTURES
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(fixtures.length > 0
              ? fixtures
              : Array.from({ length: 6 }, (_, i) => ({
                  id: `Match ${i + 1}`,
                  score1: "",
                  score2: "",
                  goals: [],
                }))
            ).map((match, idx) => {
              const { team1, team2 } = getFixtureTeams(idx);
              const isPlayed =
                match.score1 !== "" &&
                match.score2 !== "" &&
                match.score1 !== null &&
                match.score2 !== null;
              const isExpanded = expandedMatchId === match.id;

              return (
                <div
                  key={match.id}
                  className="rounded-lg border border-[var(--border-muted)] bg-[var(--background)]"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedMatchId(isExpanded ? null : match.id)}
                    className="w-full p-5 flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                  >
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-1">
                        {match.id}
                      </span>
                      <div className="flex items-center justify-between gap-2 font-display font-bold uppercase text-xl">
                        <span className="truncate">{team1}</span>
                        <span className="px-3 py-1 rounded-md bg-[var(--surface-black)] text-[var(--accent)] text-base shrink-0">
                          {isPlayed ? `${match.score1} - ${match.score2}` : "VS"}
                        </span>
                        <span className="truncate text-right">{team2}</span>
                      </div>
                    </div>
                  </button>
                  {isExpanded && (
                    <div className="p-4 bg-[var(--surface-black)] border-t border-[var(--border-on-dark)]">
                      {renderStatsDropdown(match, isPlayed)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Knockout Bracket */}
        <section>
          <p
            className="uppercase font-bold text-[var(--accent)] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            PLAYOFFS
          </p>
          <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-6">
            KNOCKOUT STAGE
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              {
                label: "SEMIFINAL 01",
                match: sf1Match,
                t1: hasGroupStageStarted ? resolvedTopperA : "GROUP A TOPPER",
                t2: hasGroupStageStarted ? resolvedRunnerB : "GROUP B RUNNER-UP",
                done: isSf1Complete,
              },
              {
                label: "SEMIFINAL 02",
                match: sf2Match,
                t1: hasGroupStageStarted ? resolvedTopperB : "GROUP B TOPPER",
                t2: hasGroupStageStarted ? resolvedRunnerA : "GROUP A RUNNER-UP",
                done: isSf2Complete,
              },
              {
                label: "GRAND FINAL",
                match: finalMatch,
                t1: resolvedSf1Winner,
                t2: resolvedSf2Winner,
                done: finalMatch.score1 !== "" && finalMatch.score2 !== "",
                highlight: true,
              },
            ].map((ko) => (
              <BracketPanel
                key={ko.label}
                paddingClass="p-6"
                className={`bg-[var(--surface-black)] text-[var(--foreground-on-dark)] border ${
                  ko.highlight ? "border-[var(--accent)]" : "border-[var(--border-on-dark)]"
                }`}
                cornerClass="text-[var(--accent)]"
              >
                <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-4">
                  {ko.label}
                </span>
                <div className="space-y-3 uppercase">
                  <div className="flex justify-between items-center p-3 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]">
                    <span className="font-bold text-sm truncate">{ko.t1}</span>
                    <span className="font-display font-bold text-xl text-[var(--accent)]">
                      {ko.done ? ko.match.score1 : "-"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]">
                    <span className="font-bold text-sm truncate">{ko.t2}</span>
                    <span className="font-display font-bold text-xl text-[var(--accent)]">
                      {ko.done ? ko.match.score2 : "-"}
                    </span>
                  </div>
                </div>
                {ko.highlight && champion && (
                  <div className="mt-4 p-3 rounded-md bg-[var(--accent)] text-[var(--surface-black)] text-center font-display font-bold uppercase text-xl">
                    CHAMPION: {champion}
                  </div>
                )}
              </BracketPanel>
            ))}
          </div>
        </section>

        {/* Season 2 Awards */}
        {(ballAward || bootAward || glovesAward) && (
          <section>
            <p
              className="uppercase font-bold text-[var(--accent)] mb-2"
              style={{ fontSize: "var(--type-eyebrow)" }}
            >
              HONORS
            </p>
            <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-6">
              SEASON 02 AWARDS
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { title: "GOLDEN BALL", winner: ballAward || "TBD" },
                { title: "GOLDEN BOOT", winner: bootAward || "TBD" },
                { title: "GOLDEN GLOVES", winner: glovesAward || "TBD" },
              ].map((a) => (
                <div
                  key={a.title}
                  className="p-6 bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--accent)]"
                >
                  <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-1">
                    {a.title}
                  </span>
                  <p className="font-display font-bold uppercase text-2xl">
                    {a.winner}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Teams Grid */}
        <section>
          <p
            className="uppercase font-bold text-[var(--accent)] mb-2"
            style={{ fontSize: "var(--type-eyebrow)" }}
          >
            ROSTERS // {players.length} PLAYERS
          </p>
          <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-6">
            CONTENDING CLUBS
          </h2>
          <TeamCard teams={teams} />
        </section>
      </div>
    </div>
  );
};

export default Tournament;
