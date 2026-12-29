import { useState, useEffect, useRef } from "react";
import API_BASE from "../api";
import BracketPanel from "../components/BracketPanel";

function runRollAnimation(pool, finalPlayer, setRollingName, setIsRolling, onComplete) {
  const ticks = [45, 45, 60, 80, 110, 150, 200, 260, 340, 430, 530];
  let step = 0;
  const safePick = pool.length > 0 ? pool : [finalPlayer];
  const tick = () => {
    if (step < ticks.length) {
      const idx = Math.floor(Math.random() * safePick.length);
      setRollingName(safePick[idx].name);
      setTimeout(tick, ticks[step++]);
    } else {
      setRollingName(finalPlayer.name);
      setIsRolling(false);
      onComplete();
    }
  };
  tick();
}

const AdminLottery = () => {
  const [selectedSeason, setSelectedSeason] = useState("s2");
  const [allPlayers, setAllPlayers] = useState([]);
  const [allTeams, setAllTeams] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const [lotteryState, setLotteryState] = useState({
    status: "idle",
    selectedPlayers: [],
    playersPerTeam: 5,
    draftResults: {},
    draftLog: [],
    currentPick: null,
    draftPool: [],
  });

  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [playerSearchQuery, setPlayerSearchQuery] = useState("");
  const [filterPosition, setFilterPosition] = useState("ALL");
  const [selectedSlotToLoad, setSelectedSlotToLoad] = useState("");

  const MAX_PLAYERS_PER_TEAM = 5;

  const [isRolling, setIsRolling] = useState(false);
  const [rollingName, setRollingName] = useState("");
  const [fadingOutId, setFadingOutId] = useState(null);
  const [visiblePool, setVisiblePool] = useState([]);
  const isRollingRef = useRef(false);

  useEffect(() => {
    if (selectedSeason === "s1") {
      setAllPlayers([]);
      setAllTeams([]);
      setSlots([]);
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        const [playersRes, teamsRes, slotsRes, stateRes] = await Promise.all([
          fetch(`${API_BASE}/players`, { credentials: "include" }),
          fetch(`${API_BASE}/teams`, { credentials: "include" }),
          fetch(`${API_BASE}/slots`, { credentials: "include" }),
          fetch(`${API_BASE}/lottery/state`, { credentials: "include" }),
        ]);

        const playersData = await playersRes.json();
        if (playersData.success) setAllPlayers(playersData.players);

        const teamsData = await teamsRes.json();
        if (teamsData.success) {
          setAllTeams(teamsData.teams);
          setSelectedTeams(teamsData.teams);
        }

        const slotsData = await slotsRes.json();
        if (slotsData.success) setSlots(slotsData.slots);

        const stateData = await stateRes.json();
        if (stateData.success && stateData.state) {
          setLotteryState(stateData.state);
          if (stateData.state.status !== "idle") {
            setSelectedPlayers(stateData.state.selectedPlayers || []);
            if (stateData.state.selectedTeams?.length > 0) {
              setSelectedTeams(stateData.state.selectedTeams);
            }
          }
        }
      } catch (err) {
        console.error("Error loading admin lottery data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedSeason]);

  useEffect(() => {
    let intervalId;
    if (lotteryState.status === "running" && selectedSeason === "s2") {
      intervalId = setInterval(async () => {
        try {
          if (isRollingRef.current) return;
          const [res, slotsRes] = await Promise.all([
            fetch(`${API_BASE}/lottery/state`, { credentials: "include" }),
            fetch(`${API_BASE}/slots`, { credentials: "include" }),
          ]);
          const data = await res.json();
          if (data.success && data.state) setLotteryState(data.state);
          const slotsData = await slotsRes.json();
          if (slotsData.success) setSlots(slotsData.slots);
        } catch (err) {
          console.error("Error polling lottery state:", err);
        }
      }, 2000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [lotteryState.status, selectedSeason]);

  useEffect(() => {
    if (!isRolling) {
      setVisiblePool(lotteryState.draftPool || []);
    }
  }, [lotteryState.draftPool, isRolling]);

  const filteredPlayersToSelect = allPlayers.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(playerSearchQuery.toLowerCase());
    const matchesPosition = filterPosition === "ALL" || p.position === filterPosition;
    return matchesSearch && matchesPosition;
  });

  const handleTogglePlayer = (player) => {
    setSelectedPlayers((prev) =>
      prev.some((p) => p.index === player.index)
        ? prev.filter((p) => p.index !== player.index)
        : [...prev, player]
    );
  };

  const handleToggleTeam = (team) => {
    setSelectedTeams((prev) =>
      prev.some((t) => t.index === team.index)
        ? prev.filter((t) => t.index !== team.index)
        : [...prev, team]
    );
  };

  const handleSelectAll = () => {
    setSelectedPlayers((prev) => {
      const next = [...prev];
      filteredPlayersToSelect.forEach((p) => {
        if (!next.some((x) => x.index === p.index)) next.push(p);
      });
      return next;
    });
  };

  const handleDeselectAll = () => {
    setSelectedPlayers((prev) =>
      prev.filter((p) => !filteredPlayersToSelect.some((f) => f.index === p.index))
    );
  };

  const handleSetupDraft = async () => {
    if (selectedTeams.length < 2) {
      alert("Please select at least 2 teams to participate in the lottery.");
      return;
    }
    if (selectedPlayers.length > 0 && selectedPlayers.length < selectedTeams.length) {
      alert(
        `If assigning captains, please select at least ${selectedTeams.length} players (1 captain for each of the ${selectedTeams.length} selected teams). Or select 0 players to skip captains.`
      );
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/lottery/setup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedPlayers,
          selectedTeams,
          playersPerTeam: MAX_PLAYERS_PER_TEAM,
          season: selectedSeason,
        }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) setLotteryState(data.state);
      else alert(data.message || "Failed to set up draft");
    } catch (err) {
      console.error("Error setting up draft:", err);
      alert("An error occurred during draft setup.");
    }
  };

  const handleStartDraft = async () => {
    try {
      const res = await fetch(`${API_BASE}/lottery/start`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) setLotteryState(data.state);
      else alert(data.message || "Failed to start draft");
    } catch (err) {
      console.error("Error starting draft:", err);
    }
  };

  const handleLoadSlot = async () => {
    if (!selectedSlotToLoad) return;
    try {
      const res = await fetch(`${API_BASE}/lottery/load-slot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotIndex: Number(selectedSlotToLoad) }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setLotteryState(data.state);
        setSelectedSlotToLoad("");
        const slotsRes = await fetch(`${API_BASE}/slots`, { credentials: "include" });
        const slotsData = await slotsRes.json();
        if (slotsData.success) setSlots(slotsData.slots);
      } else {
        alert(data.message || "Failed to load slot");
      }
    } catch (err) {
      console.error("Error loading slot:", err);
    }
  };

  const handleDrawNext = async () => {
    if (isRolling) return;
    try {
      const res = await fetch(`${API_BASE}/lottery/draw`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        const pickedPlayer = data.state.currentPick?.player;
        if (!pickedPlayer) {
          setLotteryState(data.state);
          return;
        }
        const poolSnapshot =
          visiblePool.length > 0 ? [...visiblePool] : [...(lotteryState.draftPool || [])];
        setIsRolling(true);
        isRollingRef.current = true;

        runRollAnimation(poolSnapshot, pickedPlayer, setRollingName, setIsRolling, () => {
          isRollingRef.current = false;
          setFadingOutId(pickedPlayer.index);
          setTimeout(() => {
            setVisiblePool((prev) => prev.filter((p) => p.index !== pickedPlayer.index));
            setFadingOutId(null);
            setLotteryState(data.state);
          }, 500);
        });
      } else {
        alert(data.message || "Failed to draw player");
      }
    } catch (err) {
      console.error("Error drawing player:", err);
    }
  };

  const handleResetDraft = async () => {
    if (!window.confirm("Are you sure you want to reset the lottery? All current assignments will be lost.")) {
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/lottery/reset`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setLotteryState(data.state);
        setSelectedPlayers([]);
        setRollingName("");
        setIsRolling(false);
        isRollingRef.current = false;
        setFadingOutId(null);
        setVisiblePool([]);
        const slotsRes = await fetch(`${API_BASE}/slots`, { credentials: "include" });
        const slotsData = await slotsRes.json();
        if (slotsData.success) setSlots(slotsData.slots);
      } else {
        alert(data.message || "Failed to reset draft");
      }
    } catch (err) {
      console.error("Error resetting draft:", err);
    }
  };

  const handleCompleteDraft = async () => {
    try {
      const res = await fetch(`${API_BASE}/lottery/complete`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setLotteryState(data.state);
        alert("Lottery marked as completed successfully!");
      } else {
        alert(data.message || "Failed to complete draft");
      }
    } catch (err) {
      console.error("Error completing draft:", err);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center uppercase text-sm font-bold tracking-widest text-[var(--foreground-on-dark-muted)]">
        LOADING LOTTERY CONTROLS...
      </div>
    );
  }

  return (
    <div className="space-y-8 text-[var(--foreground-on-dark)]">
      {/* Header & Season Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-on-dark)]">
        <div>
          <span className="text-sm font-bold uppercase text-[var(--accent)] block">
            LOTTERY_CONTROL // {lotteryState.status.toUpperCase()}
          </span>
          <h2 className="font-display font-bold uppercase text-2xl mt-1">
            LIVE LOTTERY ADMIN
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedSeason("s1")}
            className={`px-3 py-1.5 text-sm font-bold uppercase border cursor-pointer ${
              selectedSeason === "s1"
                ? "rounded-md bg-[var(--accent)] text-[var(--surface-black)] border-[var(--accent)]"
                : "border-[var(--border-on-dark)] text-[var(--foreground-on-dark-muted)]"
            }`}
          >
            S1
          </button>
          <button
            type="button"
            onClick={() => setSelectedSeason("s2")}
            className={`px-3 py-1.5 text-sm font-bold uppercase border cursor-pointer ${
              selectedSeason === "s2"
                ? "rounded-md bg-[var(--accent)] text-[var(--surface-black)] border-[var(--accent)]"
                : "border-[var(--border-on-dark)] text-[var(--foreground-on-dark-muted)]"
            }`}
          >
            S2 (LIVE)
          </button>
          {lotteryState.status !== "idle" && (
            <button
              type="button"
              onClick={handleResetDraft}
              className="px-4 py-1.5 border border-[var(--raw-color-orange-500)] text-[var(--raw-color-orange-500)] text-sm font-bold uppercase hover:bg-[var(--raw-color-orange-500)] hover:text-black cursor-pointer"
            >
              RESET LOTTERY
            </button>
          )}
        </div>
      </div>

      {/* IDLE: Setup Phase */}
      {lotteryState.status === "idle" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Team Selection */}
          <div className="lg:col-span-4 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] p-5 space-y-4">
            <h3 className="font-display font-bold uppercase text-xl text-[var(--accent)]">
              1. SELECT TEAMS ({selectedTeams.length})
            </h3>
            <div className="space-y-2">
              {allTeams.map((t) => {
                const checked = selectedTeams.some((x) => x.index === t.index);
                return (
                  <button
                    key={t.index}
                    type="button"
                    onClick={() => handleToggleTeam(t)}
                    className={`w-full text-left px-3 py-2.5 border text-sm font-bold uppercase flex items-center justify-between cursor-pointer ${
                      checked
                        ? "bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--foreground-on-dark)]"
                        : "bg-[var(--surface-black)] border-[var(--border-on-dark)] text-[var(--foreground-on-dark-muted)]"
                    }`}
                  >
                    <span>{t["team-name"] || t.teamName}</span>
                    <span className="text-[var(--accent)]">{checked ? "SELECTED" : "+"}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleSetupDraft}
              className="w-full py-3 rounded-md bg-[var(--accent)] text-[var(--surface-black)] font-bold text-sm uppercase tracking-wider cursor-pointer"
            >
              INITIALIZE DRAFT ({selectedPlayers.length} CAPTAINS)
            </button>
          </div>

          {/* Captain Selection */}
          <div className="lg:col-span-8 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display font-bold uppercase text-xl text-[var(--accent)]">
                2. SELECT CAPTAINS (OPTIONAL: {selectedPlayers.length})
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-3 py-1 rounded-lg border border-[var(--border-on-dark)] text-sm font-bold uppercase hover:border-[var(--accent)] cursor-pointer"
                >
                  SELECT ALL
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  className="px-3 py-1 rounded-lg border border-[var(--border-on-dark)] text-sm font-bold uppercase hover:border-[var(--accent)] cursor-pointer"
                >
                  CLEAR
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={playerSearchQuery}
                onChange={(e) => setPlayerSearchQuery(e.target.value)}
                placeholder="SEARCH PLAYERS..."
                className="flex-1 min-w-[180px] px-3 py-2 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase text-[var(--foreground-on-dark)] focus:outline-none focus:border-[var(--accent)]"
              />
              {["ALL", "FW", "DF", "GK"].map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setFilterPosition(pos)}
                  className={`px-3 py-2 text-sm font-bold uppercase border cursor-pointer ${
                    filterPosition === pos
                      ? "rounded-md bg-[var(--accent)] text-[var(--surface-black)] border-[var(--accent)]"
                      : "bg-[var(--surface-black)] border-[var(--border-on-dark)] text-[var(--foreground-on-dark-muted)]"
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-[24rem] overflow-y-auto">
              {filteredPlayersToSelect.map((p) => {
                const checked = selectedPlayers.some((x) => x.index === p.index);
                return (
                  <button
                    key={p.index}
                    type="button"
                    onClick={() => handleTogglePlayer(p)}
                    className={`px-3 py-2 border text-left text-sm uppercase flex items-center justify-between cursor-pointer ${
                      checked
                        ? "bg-[var(--accent)]/15 border-[var(--accent)] text-[var(--foreground-on-dark)]"
                        : "bg-[var(--surface-black)] border-[var(--border-on-dark)] text-[var(--foreground-on-dark-muted)]"
                    }`}
                  >
                    <span className="truncate font-bold">{p.name}</span>
                    <span className="text-sm text-[var(--accent)] font-bold ml-2">
                      {p.position}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SETUP / RUNNING / COMPLETE */}
      {lotteryState.status !== "idle" && (
        <div className="space-y-6">
          {/* Control Bar */}
          <BracketPanel
            paddingClass="p-6"
            className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]"
            cornerClass="text-[var(--accent)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {lotteryState.status === "setup" && (
                  <button
                    type="button"
                    onClick={handleStartDraft}
                    className="px-6 py-3 rounded-md bg-[var(--accent)] text-[var(--surface-black)] font-bold text-sm uppercase tracking-wider cursor-pointer"
                  >
                    START LIVE LOTTERY
                  </button>
                )}

                {lotteryState.status === "running" && (
                  <>
                    <select
                      value={selectedSlotToLoad}
                      onChange={(e) => setSelectedSlotToLoad(e.target.value)}
                      className="px-3 py-2.5 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase text-[var(--foreground-on-dark)]"
                    >
                      <option value="">LOAD SLOT INTO POOL...</option>
                      {slots.map((s) => (
                        <option key={s.index} value={s.index}>
                          {s.name} ({s.players.length} PLAYERS)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleLoadSlot}
                      disabled={!selectedSlotToLoad}
                      className="px-4 py-2.5 rounded-lg border border-[var(--accent)] text-[var(--accent)] text-sm font-bold uppercase disabled:opacity-40 cursor-pointer"
                    >
                      LOAD SLOT
                    </button>
                    <button
                      type="button"
                      onClick={handleDrawNext}
                      disabled={isRolling || visiblePool.length === 0}
                      className="px-6 py-2.5 rounded-md bg-[var(--accent)] text-[var(--surface-black)] font-bold text-sm uppercase tracking-wider disabled:opacity-40 cursor-pointer"
                    >
                      {isRolling ? "DRAWING..." : "DRAW NEXT PLAYER"}
                    </button>
                    <button
                      type="button"
                      onClick={handleCompleteDraft}
                      className="px-4 py-2.5 rounded-lg border border-[var(--border-on-dark)] text-sm font-bold uppercase hover:border-[var(--accent)] cursor-pointer"
                    >
                      COMPLETE DRAFT
                    </button>
                  </>
                )}
              </div>

              <span className="text-sm font-bold uppercase text-[var(--accent)]">
                POOL: {visiblePool.length} REMAINING
              </span>
            </div>

            {(isRolling || lotteryState.currentPick) && (
              <div className="mt-6 pt-6 border-t border-[var(--border-on-dark)] text-center">
                <span className="text-sm font-bold uppercase text-[var(--accent)] block">
                  {isRolling ? "ROLLING..." : "LATEST PICK"}
                </span>
                <p className="font-display font-bold uppercase text-4xl mt-1">
                  {isRolling ? rollingName : lotteryState.currentPick?.player?.name}
                </p>
              </div>
            )}
          </BracketPanel>

          {/* Pool Preview */}
          {visiblePool.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {visiblePool.map((p) => (
                <div
                  key={p.index}
                  className={`p-3 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] transition-opacity duration-500 ${
                    fadingOutId === p.index ? "opacity-20" : "opacity-100"
                  }`}
                >
                  <span className="text-sm font-bold uppercase text-[var(--accent)] block">
                    #{String(p.index).padStart(2, "0")} // {p.position}
                  </span>
                  <span className="text-sm font-bold uppercase truncate block mt-0.5">
                    {p.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Team Results */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(lotteryState.selectedTeams || allTeams).map((t) => {
              const roster = lotteryState.draftResults?.[String(t.index)] || [];
              return (
                <div
                  key={t.index}
                  className="p-4 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]"
                >
                  <div className="flex justify-between items-baseline mb-3 pb-2 border-b border-[var(--border-on-dark)]">
                    <h4 className="font-display font-bold uppercase text-xl">
                      {t["team-name"] || t.teamName}
                    </h4>
                    <span className="text-sm font-bold text-[var(--accent)]">
                      {roster.length} / {lotteryState.playersPerTeam || MAX_PLAYERS_PER_TEAM}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {roster.map((pl, idx) => (
                      <div
                        key={pl.index}
                        className="flex justify-between px-2.5 py-1.5 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase"
                      >
                        <span className="font-bold">
                          {idx + 1}. {pl.name}
                        </span>
                        <span className="text-[var(--accent)] font-bold">{pl.position}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLottery;
