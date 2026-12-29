import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PlayerCard from "../components/PlayerCard";
import PageHeader from "../components/PageHeader";
import BracketPanel from "../components/BracketPanel";
import ChamferButton from "../components/ChamferButton";
import API_BASE from "../api";

const Profile = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [lotteryState, setLotteryState] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showSeason1Roster, setShowSeason1Roster] = useState(false);
  const [showSeason2Roster, setShowSeason2Roster] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(() => currentUser?.name || "");
  const [editPlayerName, setEditPlayerName] = useState(() => currentUser?.playerName || "");
  const [editPhone, setEditPhone] = useState(() => currentUser?.phonenumber || "");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      navigate("/signin");
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        const [playersRes, teamsRes, lotteryRes] = await Promise.all([
          fetch(`${API_BASE}/players`),
          fetch(`${API_BASE}/teams`),
          fetch(`${API_BASE}/lottery/state`, { credentials: "include" }).catch(() => null),
        ]);

        const playersData = await playersRes.json();
        const teamsData = await teamsRes.json();
        if (playersData.success) setPlayers(playersData.players);
        if (teamsData.success) setTeams(teamsData.teams);
        if (lotteryRes) {
          const lotteryData = await lotteryRes.json();
          if (lotteryData.success && lotteryData.state) {
            setLotteryState(lotteryData.state);
          }
        }
      } catch (err) {
        console.error("Error fetching profile details:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentUser, navigate]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const res = await fetch(`${API_BASE}/auth/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          phonenumber: editPhone.trim(),
          playerName: editPlayerName.trim(),
        }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("user", JSON.stringify(data.user));
        setCurrentUser(data.user);
        setIsEditing(false);
        alert("Profile updated successfully!");
      } else {
        alert(data.message || "Failed to update profile");
      }
    } catch (err) {
      console.error("Error updating profile:", err);
      alert("Error updating profile details");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent text-[var(--foreground)] flex items-center justify-center">
        <span className="uppercase font-bold text-sm tracking-widest text-[var(--foreground-muted)]">
          LOADING PROFILE...
        </span>
      </div>
    );
  }

  const pName = currentUser?.playerName || "";
  const matchedPlayer = players.find(
    (p) => p.name.toLowerCase().trim() === pName.toLowerCase().trim()
  );

  // Season 1 Roster
  let season1Team = null;
  let season1RosterPlayers = [];
  let isSeason1Captain = false;

  if (matchedPlayer) {
    const sortedPlayers = [...players].sort((a, b) => a.index - b.index);
    const playerIdx = sortedPlayers.findIndex((p) => p.index === matchedPlayer.index);
    if (playerIdx !== -1 && teams.length > 0) {
      const teamIdx = Math.floor(playerIdx / 5);
      if (teamIdx >= 0 && teamIdx < teams.length) {
        season1Team = teams[teamIdx]["team-name"];
        const startChunk = teamIdx * 5;
        season1RosterPlayers = sortedPlayers.slice(startChunk, startChunk + 5);
      }
      isSeason1Captain = [1, 6, 11, 16, 21, 26].includes(matchedPlayer.index);
    }
  }

  // Season 2 Roster
  let season2Team = null;
  let season2RosterPlayers = [];
  let isSeason2Captain = false;

  if (matchedPlayer && teams.length > 0 && lotteryState?.draftResults) {
    const draftResults = lotteryState.draftResults;
    const teamIdxKey = Object.keys(draftResults).find((tIdx) => {
      const teamPlayers = draftResults[tIdx] || [];
      return teamPlayers.some((p) => p.index === matchedPlayer.index);
    });
    if (teamIdxKey) {
      const teamObj = teams.find((t) => String(t.index) === String(teamIdxKey));
      if (teamObj) {
        season2Team = teamObj.teamName || teamObj["team-name"];
        season2RosterPlayers = draftResults[teamIdxKey] || [];
        if (season2RosterPlayers.length > 0 && season2RosterPlayers[0].index === matchedPlayer.index) {
          isSeason2Captain = true;
        }
      }
    }
  }

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)] pb-20">
      <PageHeader
        eyebrow={`USER AREA // ${currentUser?.role?.toUpperCase() || "PLAYER"}`}
        title="MY PROFILE"
        subtitle="MANAGE YOUR ACCOUNT DETAILS, LINKED DRAFT CARD, AND SEASON ROSTER ASSIGNMENTS."
      />

      <div className="max-w-5xl mx-auto px-6 sm:px-8 pt-12 space-y-10">
        {/* Account Details */}
        <BracketPanel
          paddingClass="p-8"
          className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
          cornerClass="text-[var(--accent)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-[var(--border-on-dark)]">
            <div>
              <span className="text-sm font-bold uppercase text-[var(--accent)] block">
                ACCOUNT_RECORD
              </span>
              <h2 className="font-display font-bold uppercase text-3xl mt-1">
                {currentUser?.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className="px-4 py-2 rounded-lg border border-[var(--accent)] text-[var(--accent)] text-sm font-bold uppercase tracking-wider hover:bg-[var(--accent)] hover:text-[var(--surface-black)] transition-colors cursor-pointer"
            >
              {isEditing ? "CANCEL EDIT" : "EDIT PROFILE"}
            </button>
          </div>

          {isEditing ? (
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1">
                    USERNAME
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1">
                    PLAYER NAME (DRAFT LINK)
                  </label>
                  <input
                    type="text"
                    value={editPlayerName}
                    onChange={(e) => setEditPlayerName(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-1">
                    PHONE NUMBER
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>
              <div className="pt-2">
                <ChamferButton type="submit" disabled={updating}>
                  {updating ? "SAVING..." : "SAVE CHANGES"}
                </ChamferButton>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 uppercase text-sm">
              <div>
                <span className="text-sm text-[var(--foreground-on-dark-muted)] block mb-1">
                  EMAIL
                </span>
                <span className="font-medium break-all">{currentUser?.emailid}</span>
              </div>
              <div>
                <span className="text-sm text-[var(--foreground-on-dark-muted)] block mb-1">
                  PHONE
                </span>
                <span className="font-medium">{currentUser?.phonenumber || "NOT SET"}</span>
              </div>
              <div>
                <span className="text-sm text-[var(--foreground-on-dark-muted)] block mb-1">
                  LINKED PLAYER
                </span>
                <span className="font-bold text-[var(--accent)]">
                  {currentUser?.playerName || "UNLINKED"}
                </span>
              </div>
            </div>
          )}
        </BracketPanel>

        {/* Linked Player Card & Season Rosters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h3 className="font-display font-bold uppercase text-2xl mb-4">
              TOURNAMENT CARD
            </h3>
            {matchedPlayer ? (
              <PlayerCard player={matchedPlayer} />
            ) : (
              <div className="p-6 border border-dashed border-[var(--border-muted)] text-sm uppercase text-[var(--foreground-muted)]">
                NO MATCHING PLAYER FOUND IN THE DRAFT POOL FOR "{pName || "NONE"}". EDIT YOUR PROFILE TO LINK YOUR EXACT PLAYER NAME.
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-6">
            <h3 className="font-display font-bold uppercase text-2xl">
              TEAM ASSIGNMENTS
            </h3>

            {/* Season 2 Roster */}
            <div className="rounded-lg border border-[var(--border-muted)] bg-[var(--background)] p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-sm font-bold uppercase text-[var(--accent)] block">
                    SEASON 02 // CURRENT
                  </span>
                  <h4 className="font-display font-bold uppercase text-2xl mt-1">
                    {season2Team || "DRAFT PENDING"}
                    {isSeason2Captain && (
                      <span className="ml-2 text-sm px-2 py-0.5 rounded-md bg-[var(--accent)] text-[var(--surface-black)] font-sans">
                        CAPTAIN
                      </span>
                    )}
                  </h4>
                </div>
                {season2RosterPlayers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSeason2Roster(!showSeason2Roster)}
                    className="text-sm font-bold uppercase text-[var(--foreground)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    {showSeason2Roster ? "[ HIDE ROSTER ]" : "[ VIEW ROSTER ]"}
                  </button>
                )}
              </div>

              {showSeason2Roster && season2RosterPlayers.length > 0 && (
                <div className="mt-4 pt-4 border-t border-[var(--border-muted)] space-y-2">
                  {season2RosterPlayers.map((rp, i) => (
                    <div key={rp.index} className="flex justify-between text-sm uppercase py-1.5 px-3 bg-[var(--surface-muted)]">
                      <span className="font-bold">
                        {i + 1}. {rp.name}
                      </span>
                      <span className="text-[var(--accent)] font-bold">{rp.position}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Season 1 Roster */}
            <div className="rounded-lg border border-[var(--border-muted)] bg-[var(--background)] p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-sm font-bold uppercase text-[var(--foreground-muted)] block">
                    SEASON 01 // ARCHIVE
                  </span>
                  <h4 className="font-display font-bold uppercase text-2xl mt-1">
                    {season1Team || "NO SEASON 1 TEAM"}
                    {isSeason1Captain && (
                      <span className="ml-2 text-sm px-2 py-0.5 bg-[var(--foreground)] text-[var(--background)] font-sans">
                        CAPTAIN
                      </span>
                    )}
                  </h4>
                </div>
                {season1RosterPlayers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSeason1Roster(!showSeason1Roster)}
                    className="text-sm font-bold uppercase text-[var(--foreground)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    {showSeason1Roster ? "[ HIDE ROSTER ]" : "[ VIEW ROSTER ]"}
                  </button>
                )}
              </div>

              {showSeason1Roster && season1RosterPlayers.length > 0 && (
                <div className="mt-4 pt-4 border-t border-[var(--border-muted)] space-y-2">
                  {season1RosterPlayers.map((rp, i) => (
                    <div key={rp.index} className="flex justify-between text-sm uppercase py-1.5 px-3 bg-[var(--surface-muted)]">
                      <span className="font-bold">
                        {i + 1}. {rp.name}
                      </span>
                      <span className="font-bold">{rp.position}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
