import { useState, useEffect } from "react";
import API_BASE from "../api";
import BracketPanel from "../components/BracketPanel";

const MatchManager = () => {
  const [fixtures, setFixtures] = useState([]);
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [selectedMatchId, setSelectedMatchId] = useState("Match 1");

  const [score1, setScore1] = useState("");
  const [score2, setScore2] = useState("");
  const [penaltyScore1, setPenaltyScore1] = useState("");
  const [penaltyScore2, setPenaltyScore2] = useState("");
  const [coinTossWinner, setCoinTossWinner] = useState("");
  const [goals, setGoals] = useState([]);
  const [motm, setMotm] = useState("");

  const [activeScorer, setActiveScorer] = useState("");
  const [activeAssist, setActiveAssist] = useState("None");

  const [sf1Match, setSf1Match] = useState(null);
  const [sf2Match, setSf2Match] = useState(null);
  const [finalMatch, setFinalMatch] = useState(null);

  const [goldenBall, setGoldenBall] = useState("");
  const [goldenBoot, setGoldenBoot] = useState("");
  const [goldenGloves, setGoldenGloves] = useState("");

  useEffect(() => {
    const fetchFixtures = async () => {
      try {
        const res = await fetch(`${API_BASE}/fixtures/s2`);
        const data = await res.json();
        if (data.success) {
          const allFixtures = data.data;
          setFixtures(allFixtures.filter((f) => f.id.startsWith("Match")));

          const s1 = allFixtures.find((f) => f.id === "Semifinal 1");
          const s2 = allFixtures.find((f) => f.id === "Semifinal 2");
          const fin = allFixtures.find((f) => f.id === "Grand Final");

          setSf1Match(
            s1 || {
              id: "Semifinal 1",
              team1: "Winner M1",
              team2: "Winner M2",
              score1: "",
              score2: "",
              penaltyScore1: "",
              penaltyScore2: "",
              coinTossWinner: "",
              goals: [],
              motm: "",
            }
          );
          setSf2Match(
            s2 || {
              id: "Semifinal 2",
              team1: "Winner M3",
              team2: "Winner M4",
              score1: "",
              score2: "",
              penaltyScore1: "",
              penaltyScore2: "",
              coinTossWinner: "",
              goals: [],
              motm: "",
            }
          );
          setFinalMatch(
            fin || {
              id: "Grand Final",
              team1: "Winner SF1",
              team2: "Winner SF2",
              score1: "",
              score2: "",
              penaltyScore1: "",
              penaltyScore2: "",
              coinTossWinner: "",
              goals: [],
              motm: "",
            }
          );
        }
      } catch (err) {
        console.error("Error fetching fixtures:", err);
      }
    };
    fetchFixtures();

    setGoldenBall(localStorage.getItem("rkm_s2_goldenBallName") || "");
    setGoldenBoot(localStorage.getItem("rkm_s2_goldenBootName") || "");
    setGoldenGloves(localStorage.getItem("rkm_s2_goldenGlovesName") || "");

    const fetchPlayersAndTeams = async () => {
      try {
        const [pRes, tRes, lotteryRes] = await Promise.all([
          fetch(`${API_BASE}/players`),
          fetch(`${API_BASE}/teams`),
          fetch(`${API_BASE}/lottery/state`, { credentials: "include" }).catch(() => null),
        ]);
        const pData = await pRes.json();
        const tData = await tRes.json();

        if (pData.success) {
          setPlayers([...pData.players].sort((a, b) => a.name.localeCompare(b.name)));
        }
        if (tData.success) setTeams(tData.data || tData.teams || []);
        if (lotteryRes) {
          const lData = await lotteryRes.json();
          if (lData.success && lData.state) setSelectedTeams(lData.state.selectedTeams || []);
        }
      } catch (err) {
        console.error("Error fetching players and teams:", err);
      }
    };
    fetchPlayersAndTeams();
  }, []);

  useEffect(() => {
    let current = null;
    if (selectedMatchId === "Semifinal 1") current = sf1Match;
    else if (selectedMatchId === "Semifinal 2") current = sf2Match;
    else if (selectedMatchId === "Grand Final") current = finalMatch;
    else current = fixtures.find((f) => f.id === selectedMatchId);

    if (current) {
      setScore1(current.score1 !== undefined ? current.score1 : "");
      setScore2(current.score2 !== undefined ? current.score2 : "");
      setPenaltyScore1(current.penaltyScore1 !== undefined ? current.penaltyScore1 : "");
      setPenaltyScore2(current.penaltyScore2 !== undefined ? current.penaltyScore2 : "");
      setCoinTossWinner(current.coinTossWinner !== undefined ? current.coinTossWinner : "");
      setGoals(current.goals || []);
      setMotm(current.motm || "");
      setActiveScorer("");
      setActiveAssist("None");
    }
  }, [selectedMatchId, fixtures, sf1Match, sf2Match, finalMatch]);

  const handleAddGoalEvent = () => {
    if (!activeScorer) {
      alert("Please select a Goal Scorer first!");
      return;
    }
    setGoals((prev) => [...prev, { scorer: activeScorer, assist: activeAssist }]);
    setActiveScorer("");
    setActiveAssist("None");
  };

  const handleRemoveGoalEvent = (idxToRemove) => {
    setGoals((prev) => prev.filter((_, i) => i !== idxToRemove));
  };

  const handleSaveWorkspaceData = async () => {
    const payload = {
      season: "s2",
      id: selectedMatchId,
      score1,
      score2,
      penaltyScore1,
      penaltyScore2,
      coinTossWinner,
      goals,
      motm,
    };

    try {
      const res = await fetch(`${API_BASE}/fixtures/update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        const updated = data.data;
        if (selectedMatchId === "Semifinal 1") setSf1Match(updated);
        else if (selectedMatchId === "Semifinal 2") setSf2Match(updated);
        else if (selectedMatchId === "Grand Final") setFinalMatch(updated);
        else setFixtures(fixtures.map((f) => (f.id === selectedMatchId ? updated : f)));
        alert(`Records saved successfully for ${selectedMatchId}!`);
      }
    } catch (err) {
      console.error("Error saving match:", err);
      alert("Failed to save match data.");
    }
  };

  const handleSaveGlobalAwards = () => {
    localStorage.setItem("rkm_s2_goldenBallName", goldenBall);
    localStorage.setItem("rkm_s2_goldenBootName", goldenBoot);
    localStorage.setItem("rkm_s2_goldenGlovesName", goldenGloves);
    alert("Tournament-Wide Awards saved and locked!");
    window.dispatchEvent(new Event("storage"));
  };

  const handleResetGlobalAwards = () => {
    if (!window.confirm("Reset Tournament-Wide Awards?")) return;
    setGoldenBall("");
    setGoldenBoot("");
    setGoldenGloves("");
    localStorage.setItem("rkm_s2_goldenBallName", "");
    localStorage.setItem("rkm_s2_goldenBootName", "");
    localStorage.setItem("rkm_s2_goldenGlovesName", "");
    window.dispatchEvent(new Event("storage"));
  };

  const handleResetMatch = () => {
    if (!window.confirm(`Reset all stats and inputs for ${selectedMatchId}?`)) return;
    setScore1("");
    setScore2("");
    setPenaltyScore1("");
    setPenaltyScore2("");
    setCoinTossWinner("");
    setGoals([]);
    setMotm("");
  };

  const isKnockout = ["Semifinal 1", "Semifinal 2", "Grand Final"].includes(selectedMatchId);
  const showCoinToss =
    isKnockout &&
    score1 !== "" &&
    score2 !== "" &&
    parseInt(score1) === parseInt(score2) &&
    penaltyScore1 !== "" &&
    penaltyScore2 !== "" &&
    parseInt(penaltyScore1) === parseInt(penaltyScore2);

  const matchIndexMappings = [[0, 2], [1, 3], [2, 4], [3, 5], [4, 0], [5, 1]];

  const displayTeams =
    teams.length > 0
      ? selectedTeams.length > 0
        ? [...teams]
            .filter((dt) => selectedTeams.some((st) => st.index === dt.index))
            .sort((a, b) => a.index - b.index)
        : [...teams].filter((dt) => dt.index >= 1 && dt.index <= 6).sort((a, b) => a.index - b.index)
      : [];

  const getDynamicTeamName = (teamIndex) => {
    if (displayTeams && displayTeams.length > teamIndex) {
      return (
        displayTeams[teamIndex].name ||
        displayTeams[teamIndex].teamName ||
        displayTeams[teamIndex]["team-name"] ||
        `Team ${teamIndex + 1}`
      );
    }
    return `Team ${teamIndex + 1}`;
  };

  const calculateStandings = () => {
    const initialStats = {};
    displayTeams.forEach((team, idx) => {
      const group = idx % 2 === 0 ? "A" : "B";
      const safeName = team.name || team.teamName || team["team-name"] || `Team ${idx + 1}`;
      initialStats[safeName] = { name: safeName, group, points: 0, goalsFor: 0, goalsAgainst: 0 };
    });

    fixtures.forEach((match, idx) => {
      if (match.score1 !== "" && match.score2 !== "" && match.score1 !== null && match.score2 !== null) {
        const { team1, team2 } = matchIndexMappings[idx]
          ? {
              team1: getDynamicTeamName(matchIndexMappings[idx][0]),
              team2: getDynamicTeamName(matchIndexMappings[idx][1]),
            }
          : { team1: match.team1, team2: match.team2 };

        if (initialStats[team1] && initialStats[team2]) {
          const s1 = parseInt(match.score1, 10);
          const s2 = parseInt(match.score2, 10);
          initialStats[team1].goalsFor += s1;
          initialStats[team1].goalsAgainst += s2;
          initialStats[team2].goalsFor += s2;
          initialStats[team2].goalsAgainst += s1;
          if (s1 > s2) initialStats[team1].points += 3;
          else if (s1 < s2) initialStats[team2].points += 3;
          else {
            initialStats[team1].points += 1;
            initialStats[team2].points += 1;
          }
        }
      }
    });

    const sortTeams = (a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const gdA = a.goalsFor - a.goalsAgainst;
      const gdB = b.goalsFor - b.goalsAgainst;
      if (gdB !== gdA) return gdB - gdA;
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
      return a.name.localeCompare(b.name);
    };

    const standings = Object.values(initialStats);
    return {
      groupA: standings.filter((t) => t.group === "A").sort(sortTeams),
      groupB: standings.filter((t) => t.group === "B").sort(sortTeams),
    };
  };

  const { groupA, groupB } = calculateStandings();
  const resolvedTopperA = groupA[0]?.name || "Group A Topper";
  const resolvedRunnerA = groupA[1]?.name || "Group A Runner-up";
  const resolvedTopperB = groupB[0]?.name || "Group B Topper";
  const resolvedRunnerB = groupB[1]?.name || "Group B Runner-up";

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
    if (match.coinTossWinner && match.coinTossWinner !== "") return match.coinTossWinner;
    return null;
  };

  const resolvedSf1Winner = getWinner(sf1Match, resolvedTopperA, resolvedRunnerB) || "SF1 Winner";
  const resolvedSf2Winner = getWinner(sf2Match, resolvedTopperB, resolvedRunnerA) || "SF2 Winner";

  let currentTeam1 = "Team 1";
  let currentTeam2 = "Team 2";
  if (selectedMatchId === "Semifinal 1") {
    currentTeam1 = resolvedTopperA;
    currentTeam2 = resolvedRunnerB;
  } else if (selectedMatchId === "Semifinal 2") {
    currentTeam1 = resolvedTopperB;
    currentTeam2 = resolvedRunnerA;
  } else if (selectedMatchId === "Grand Final") {
    currentTeam1 = resolvedSf1Winner;
    currentTeam2 = resolvedSf2Winner;
  } else {
    const fIndex = fixtures.findIndex((fx) => fx.id === selectedMatchId);
    if (fIndex !== -1 && matchIndexMappings[fIndex]) {
      currentTeam1 = getDynamicTeamName(matchIndexMappings[fIndex][0]);
      currentTeam2 = getDynamicTeamName(matchIndexMappings[fIndex][1]);
    }
  }

  return (
    <div className="space-y-8 text-[var(--foreground-on-dark)]">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sidebar: Fixture Selector */}
        <div className="lg:col-span-1 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] p-4 space-y-6">
          <div>
            <span className="text-sm font-bold tracking-wider text-[var(--accent)] uppercase block mb-2">
              GROUP STAGE FIXTURES
            </span>
            <div className="flex flex-col gap-1.5">
              {fixtures.map((f, idx) => {
                const t1 = matchIndexMappings[idx] ? getDynamicTeamName(matchIndexMappings[idx][0]) : f.team1;
                const t2 = matchIndexMappings[idx] ? getDynamicTeamName(matchIndexMappings[idx][1]) : f.team2;
                const active = selectedMatchId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedMatchId(f.id)}
                    className={`w-full text-left px-3 py-2.5 text-sm font-bold uppercase border transition-colors cursor-pointer ${
                      active
                        ? "rounded-md bg-[var(--accent)] text-[var(--surface-black)] border-[var(--accent)]"
                        : "bg-[var(--surface-black)] text-[var(--foreground-on-dark)] border-[var(--border-on-dark)] hover:border-[var(--accent)]"
                    }`}
                  >
                    M{idx + 1}: {t1} vs {t2}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-sm font-bold tracking-wider text-[var(--accent)] uppercase block mb-2">
              PLAYOFFS KNOCKOUT
            </span>
            <div className="flex flex-col gap-1.5">
              {[
                { id: "Semifinal 1", label: "SF 1" },
                { id: "Semifinal 2", label: "SF 2" },
                { id: "Grand Final", label: "FINAL" },
              ].map((ko) => (
                <button
                  key={ko.id}
                  type="button"
                  onClick={() => setSelectedMatchId(ko.id)}
                  className={`w-full text-left px-3 py-2.5 text-sm font-bold uppercase border transition-colors cursor-pointer ${
                    selectedMatchId === ko.id
                      ? "rounded-md bg-[var(--accent)] text-[var(--surface-black)] border-[var(--accent)]"
                      : "bg-[var(--surface-black)] text-[var(--foreground-on-dark)] border-[var(--border-on-dark)] hover:border-[var(--accent)]"
                  }`}
                >
                  {ko.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Workspace */}
        <div className="lg:col-span-2">
          <BracketPanel
            paddingClass="p-6"
            className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] space-y-6"
            cornerClass="text-[var(--accent)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-on-dark)]">
              <h3 className="font-display font-bold uppercase text-2xl text-[var(--accent)]">
                MODIFYING: {selectedMatchId}
              </h3>
              <button
                type="button"
                onClick={handleResetMatch}
                className="px-3 py-1.5 border border-[var(--raw-color-orange-500)] text-[var(--raw-color-orange-500)] text-sm font-bold uppercase hover:bg-[var(--raw-color-orange-500)] hover:text-black transition-colors cursor-pointer"
              >
                RESET MATCH
              </button>
            </div>

            {/* Scores */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1.5">
                  {currentTeam1} SCORE
                </label>
                <input
                  type="number"
                  min="0"
                  value={score1}
                  onChange={(e) => setScore1(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1.5">
                  {currentTeam2} SCORE
                </label>
                <input
                  type="number"
                  min="0"
                  value={score2}
                  onChange={(e) => setScore2(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  placeholder="0"
                />
              </div>
            </div>

            {/* Knockout Penalties / Coin Toss */}
            {isKnockout && score1 !== "" && score2 !== "" && parseInt(score1) === parseInt(score2) && (
              <div className="p-4 bg-[var(--surface-black)] rounded-lg border border-[var(--accent)]/40 space-y-4">
                <span className="text-sm font-bold uppercase text-[var(--accent)] block">
                  TIE-BREAKER: PENALTY SHOOTOUT
                </span>
                <div className="grid grid-cols-2 gap-4">
                  <input
                    type="number"
                    min="0"
                    value={penaltyScore1}
                    onChange={(e) => setPenaltyScore1(e.target.value)}
                    placeholder={`${currentTeam1} PENS`}
                    className="w-full px-3 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-sm text-[var(--foreground-on-dark)]"
                  />
                  <input
                    type="number"
                    min="0"
                    value={penaltyScore2}
                    onChange={(e) => setPenaltyScore2(e.target.value)}
                    placeholder={`${currentTeam2} PENS`}
                    className="w-full px-3 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-sm text-[var(--foreground-on-dark)]"
                  />
                </div>
                {showCoinToss && (
                  <div>
                    <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1">
                      COIN TOSS WINNER
                    </label>
                    <select
                      value={coinTossWinner}
                      onChange={(e) => setCoinTossWinner(e.target.value)}
                      className="w-full px-3 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase text-[var(--foreground-on-dark)]"
                    >
                      <option value="">SELECT WINNER...</option>
                      <option value={currentTeam1}>{currentTeam1}</option>
                      <option value={currentTeam2}>{currentTeam2}</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Log Goal Event */}
            <div className="p-4 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] space-y-4">
              <span className="text-sm font-bold uppercase text-[var(--accent)] block">
                LOG GOAL EVENT
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1">
                    GOAL SCORER
                  </label>
                  <select
                    value={activeScorer}
                    onChange={(e) => setActiveScorer(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase text-[var(--foreground-on-dark)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="">SELECT SCORER...</option>
                    {players.map((p) => (
                      <option key={p.index} value={p.name}>
                        {p.name} ({p.position})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1">
                    ASSIST PROVIDER
                  </label>
                  <select
                    value={activeAssist}
                    onChange={(e) => setActiveAssist(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase text-[var(--foreground-on-dark)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="None">NONE (UNASSISTED)</option>
                    {players.map((p) => (
                      <option key={p.index} value={p.name}>
                        {p.name} ({p.position})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddGoalEvent}
                className="w-full py-2.5 rounded-lg border border-[var(--accent)] text-[var(--accent)] text-sm font-bold uppercase hover:bg-[var(--accent)] hover:text-[var(--surface-black)] transition-colors cursor-pointer"
              >
                + ADD GOAL ENTRY TO LOG
              </button>

              {goals.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  {goals.map((g, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-3 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase"
                    >
                      <span>
                        <strong className="text-[var(--accent)]">{g.scorer}</strong>
                        {g.assist && g.assist !== "None" && (
                          <span className="text-[var(--foreground-on-dark-muted)] ml-2">
                            (AST: {g.assist})
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveGoalEvent(i)}
                        className="text-[var(--raw-color-orange-500)] font-bold cursor-pointer"
                      >
                        REMOVE
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Man of the Match */}
            <div>
              <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1.5">
                MAN OF THE MATCH
              </label>
              <select
                value={motm}
                onChange={(e) => setMotm(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase text-[var(--foreground-on-dark)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">SELECT MVP...</option>
                {players.map((p) => (
                  <option key={p.index} value={p.name}>
                    {p.name} ({p.position})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleSaveWorkspaceData}
              className="w-full py-3.5 rounded-md bg-[var(--accent)] text-[var(--surface-black)] font-bold text-sm uppercase tracking-wider hover:opacity-90 transition-opacity cursor-pointer"
            >
              SAVE MATCH RECORDS & SCORES
            </button>
          </BracketPanel>
        </div>
      </div>

      {/* Tournament-Wide Awards */}
      <BracketPanel
        paddingClass="p-6"
        className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]"
        cornerClass="text-[var(--accent)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-sm font-bold uppercase text-[var(--accent)] block">
              HONORS
            </span>
            <h3 className="font-display font-bold uppercase text-2xl">
              TOURNAMENT-WIDE AWARDS (S2)
            </h3>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleResetGlobalAwards}
              className="px-4 py-2 rounded-lg border border-[var(--border-on-dark)] text-sm font-bold uppercase hover:border-[var(--raw-color-orange-500)] cursor-pointer"
            >
              RESET
            </button>
            <button
              type="button"
              onClick={handleSaveGlobalAwards}
              className="px-5 py-2 rounded-md bg-[var(--accent)] text-[var(--surface-black)] text-sm font-bold uppercase cursor-pointer"
            >
              SAVE AWARDS
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "GOLDEN BALL", val: goldenBall, set: setGoldenBall },
            { label: "GOLDEN BOOT", val: goldenBoot, set: setGoldenBoot },
            { label: "GOLDEN GLOVES", val: goldenGloves, set: setGoldenGloves },
          ].map((aw) => (
            <div key={aw.label}>
              <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1.5">
                {aw.label}
              </label>
              <select
                value={aw.val}
                onChange={(e) => aw.set(e.target.value)}
                className="w-full px-3 py-2.5 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase text-[var(--foreground-on-dark)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">SELECT PLAYER...</option>
                {players.map((p) => (
                  <option key={p.index} value={p.name}>
                    {p.name} ({p.position})
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </BracketPanel>
    </div>
  );
};

export default MatchManager;
