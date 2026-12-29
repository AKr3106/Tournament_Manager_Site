import { useState, useEffect, useRef } from "react";
import PageHeader from "../components/PageHeader";
import BracketPanel from "../components/BracketPanel";
import ChamferButton from "../components/ChamferButton";
import API_BASE from "../api";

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

const Lottery = () => {
  const [teams, setTeams] = useState([]);
  const [lotteryState, setLotteryState] = useState({
    status: "idle",
    selectedPlayers: [],
    playersPerTeam: 0,
    draftResults: {},
    draftLog: [],
    currentPick: null,
    draftPool: [],
  });
  const [loading, setLoading] = useState(true);

  const [isRolling, setIsRolling] = useState(false);
  const [rollingName, setRollingName] = useState("");
  const [fadingOutId, setFadingOutId] = useState(null);
  const [visiblePool, setVisiblePool] = useState([]);

  const prevPickKeyRef = useRef(null);
  const isRollingRef = useRef(false);
  const visiblePoolRef = useRef([]);

  useEffect(() => {
    isRollingRef.current = isRolling;
  }, [isRolling]);
  useEffect(() => {
    visiblePoolRef.current = visiblePool;
  }, [visiblePool]);

  useEffect(() => {
    if (!isRollingRef.current) {
      setVisiblePool(lotteryState.draftPool || []);
    }
  }, [lotteryState.draftPool]);

  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const res = await fetch(`${API_BASE}/teams`, { credentials: "include" });
        const data = await res.json();
        if (data.success) setTeams(data.teams);
      } catch (err) {
        console.error("Error fetching teams:", err);
      }
    };
    fetchTeams();
  }, []);

  useEffect(() => {
    const fetchState = async () => {
      try {
        const res = await fetch(`${API_BASE}/lottery/state`, { credentials: "include" });
        const data = await res.json();
        if (data.success && data.state) {
          const newState = data.state;
          const pickKey = newState.currentPick
            ? `${newState.currentPick.player?.index}-${newState.draftLog?.length}`
            : null;

          const isNewPick =
            pickKey &&
            pickKey !== prevPickKeyRef.current &&
            newState.status === "running";

          if (isNewPick && !isRollingRef.current) {
            const pickedPlayer = newState.currentPick.player;
            prevPickKeyRef.current = pickKey;
            const poolSnapshot = [...visiblePoolRef.current];

            setIsRolling(true);
            isRollingRef.current = true;

            runRollAnimation(poolSnapshot, pickedPlayer, setRollingName, setIsRolling, () => {
              isRollingRef.current = false;
              setFadingOutId(pickedPlayer.index);
              setTimeout(() => {
                setVisiblePool((prev) => prev.filter((p) => p.index !== pickedPlayer.index));
                setFadingOutId(null);
                setLotteryState(newState);
              }, 500);
            });
          } else if (!isRollingRef.current) {
            if (pickKey) prevPickKeyRef.current = pickKey;
            setLotteryState(newState);
          }
        }
      } catch (err) {
        console.error("Error fetching lottery state:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchState();
    const intervalId = setInterval(fetchState, 2000);
    return () => clearInterval(intervalId);
  }, []);

  const getDraftResults = (teamIndex) => {
    if (!lotteryState.draftResults) return [];
    return lotteryState.draftResults[String(teamIndex)] || [];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent text-[var(--foreground)] flex items-center justify-center">
        <span className="uppercase font-bold text-sm tracking-widest text-[var(--foreground-muted)]">
          CONNECTING TO LIVE LOTTERY...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)] pb-24">
      <PageHeader
        eyebrow={`DRAFT CENTER // STATUS: ${lotteryState.status.toUpperCase()}`}
        title="LIVE LOTTERY"
        subtitle="WATCH PLAYERS GET RANDOMLY DRAFTED INTO BALANCED 5-PLAYER CLUBS IN REAL TIME."
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-8 pt-10 space-y-12">
        {lotteryState.status === "idle" && (
          <BracketPanel
            paddingClass="p-12"
            className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)] text-center"
            cornerClass="text-[var(--accent)]"
          >
            <span className="text-sm font-bold uppercase text-[var(--accent)] block mb-3">
              STANDBY
            </span>
            <h2 className="font-display font-bold uppercase text-3xl sm:text-4xl mb-3">
              AWAITING ADMIN SETUP
            </h2>
            <p className="text-sm uppercase text-[var(--foreground-on-dark-muted)] max-w-md mx-auto leading-[1.5]">
              THE TOURNAMENT ORGANIZER IS PREPARING THE LOTTERY POOL. ONCE STARTED, TEAMS WILL BEGIN DRAFTING LIVE ON THIS SCREEN.
            </p>
          </BracketPanel>
        )}

        {(lotteryState.status === "setup" || lotteryState.status === "running" || lotteryState.status === "complete") && (
          <>
            {/* Live Roll Banner */}
            {(isRolling || lotteryState.currentPick) && (
              <BracketPanel
                paddingClass="p-8"
                className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--accent)] text-center"
                cornerClass="text-[var(--accent)]"
              >
                <span className="text-sm font-bold uppercase text-[var(--accent)] tracking-widest block mb-2">
                  {isRolling ? "DRAWING PLAYER..." : "LATEST PICK"}
                </span>
                <div className="font-display font-bold uppercase text-4xl sm:text-6xl text-[var(--foreground-on-dark)]">
                  {isRolling ? rollingName : lotteryState.currentPick?.player?.name}
                </div>
                {!isRolling && lotteryState.currentPick?.team && (
                  <p className="mt-3 text-sm uppercase font-bold text-[var(--accent)]">
                    ASSIGNED TO {lotteryState.currentPick.team["team-name"] || lotteryState.currentPick.team.teamName}
                  </p>
                )}
              </BracketPanel>
            )}

            {/* Remaining Pool */}
            {visiblePool.length > 0 && (
              <section>
                <p className="text-sm font-bold uppercase text-[var(--accent)] mb-2">
                  REMAINING POOL // {visiblePool.length} PLAYERS
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {visiblePool.map((p) => (
                    <div
                      key={p.index}
                      className={`p-3 rounded-lg border border-[var(--border-muted)] bg-[var(--background)] transition-opacity duration-500 ${
                        fadingOutId === p.index ? "opacity-20" : "opacity-100"
                      }`}
                    >
                      <span className="text-sm font-bold uppercase text-[var(--accent)] block">
                        #{String(p.index).padStart(2, "0")} // {p.position}
                      </span>
                      <span className="font-bold uppercase text-sm block truncate mt-1">
                        {p.name}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Drafted Team Boards */}
            <section>
              <p className="text-sm font-bold uppercase text-[var(--accent)] mb-2">
                LIVE ROSTERS
              </p>
              <h2 className="font-display font-bold uppercase text-3xl mb-6">
                TEAM BOARDS
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {(lotteryState.selectedTeams && lotteryState.selectedTeams.length > 0
                  ? lotteryState.selectedTeams
                  : teams
                ).map((team) => {
                  const drafted = getDraftResults(team.index);
                  return (
                    <BracketPanel
                      key={team.index}
                      paddingClass="p-6"
                      className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
                      cornerClass="text-[var(--accent)]"
                    >
                      <div className="flex justify-between items-baseline mb-4 pb-3 border-b border-[var(--border-on-dark)]">
                        <h3 className="font-display font-bold uppercase text-2xl">
                          {team["team-name"] || team.teamName}
                        </h3>
                        <span className="text-sm font-bold text-[var(--accent)]">
                          {drafted.length} / {lotteryState.playersPerTeam || 5}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {drafted.map((pl, idx) => (
                          <div
                            key={pl.index}
                            className="flex items-center justify-between px-3 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-sm uppercase"
                          >
                            <span className="font-bold">
                              {idx + 1}. {pl.name}
                              {idx === 0 && (
                                <span className="ml-2 px-1.5 py-0.5 rounded-md bg-[var(--accent)] text-[var(--surface-black)] text-[9px]">
                                  CPT
                                </span>
                              )}
                            </span>
                            <span className="text-[var(--accent)] font-bold">{pl.position}</span>
                          </div>
                        ))}
                      </div>
                    </BracketPanel>
                  );
                })}
              </div>
            </section>

            {lotteryState.status === "complete" && (
              <div className="flex justify-center pt-4">
                <ChamferButton to="/tournament">GO TO TOURNAMENT</ChamferButton>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Lottery;
