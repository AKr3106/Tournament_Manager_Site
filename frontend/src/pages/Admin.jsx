import { useState, useEffect } from "react";
import AdminLottery from "./AdminLottery";
import SlotManager from "./SlotManager";
import MatchManager from "../components/MatchManager";
import PageHeader from "../components/PageHeader";
import BracketPanel from "../components/BracketPanel";
import API_BASE from "../api";

const Admin = () => {
  const [activeTab, setActiveTab] = useState("players");

  const [players, setPlayers] = useState([]);
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newPlayerPosition, setNewPlayerPosition] = useState("FW");
  const [editingPlayerIndex, setEditingPlayerIndex] = useState(null);
  const [editingPlayerName, setEditingPlayerName] = useState("");
  const [editingPlayerPosition, setEditingPlayerPosition] = useState("FW");

  const [teams, setTeams] = useState([]);
  const [newTeamName, setNewTeamName] = useState("");
  const [editingTeamIndex, setEditingTeamIndex] = useState(null);
  const [editingTeamName, setEditingTeamName] = useState("");

  const [draftResults, setDraftResults] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [playersRes, teamsRes, lotteryRes] = await Promise.all([
          fetch(`${API_BASE}/players`),
          fetch(`${API_BASE}/teams`),
          fetch(`${API_BASE}/lottery/state`, { credentials: "include" }).catch(() => null),
        ]);

        const playersData = await playersRes.json();
        if (playersData.success) setPlayers(playersData.players);

        const teamsData = await teamsRes.json();
        if (teamsData.success) setTeams(teamsData.teams);

        if (lotteryRes) {
          const lotteryData = await lotteryRes.json();
          if (lotteryData.success && lotteryData.state) {
            setDraftResults(lotteryData.state.draftResults || {});
          }
        }
      } catch (err) {
        console.error("Error fetching data from database:", err);
      }
    };
    fetchData();
  }, []);

  const handleAddPlayer = async () => {
    if (!newPlayerName.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/players`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPlayerName.trim(), position: newPlayerPosition }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setPlayers((prev) => [...prev, data.player]);
        setNewPlayerName("");
      } else {
        alert(data.message || "Failed to add player");
      }
    } catch (err) {
      console.error("Error adding player:", err);
    }
  };

  const handleRemovePlayer = async (index, playerName) => {
    if (!window.confirm(`Are you sure you want to delete player "${playerName}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/players/${index}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setPlayers((prev) => prev.filter((p) => p.index !== index));
      } else {
        alert(data.message || "Failed to remove player");
      }
    } catch (err) {
      console.error("Error deleting player:", err);
    }
  };

  const handleSavePlayer = async (index) => {
    if (!editingPlayerName.trim()) return;
    const originalPlayer = players.find((p) => p.index === index);
    if (
      originalPlayer &&
      originalPlayer.name === editingPlayerName.trim() &&
      originalPlayer.position === editingPlayerPosition
    ) {
      setEditingPlayerIndex(null);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/players/${index}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editingPlayerName.trim(),
          position: editingPlayerPosition,
        }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setPlayers((prev) => prev.map((p) => (p.index === index ? data.player : p)));
        setEditingPlayerIndex(null);
      }
    } catch (err) {
      console.error("Error updating player name:", err);
    }
  };

  const handleAddTeam = async () => {
    if (!newTeamName.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/teams`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "team-name": newTeamName.trim() }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setTeams((prev) => [...prev, data.team]);
        setNewTeamName("");
      }
    } catch (err) {
      console.error("Error adding team:", err);
    }
  };

  const handleRemoveTeam = async (index, teamName) => {
    if (!window.confirm(`Are you sure you want to delete team "${teamName}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/teams/${index}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setTeams((prev) => prev.filter((t) => t.index !== index));
      }
    } catch (err) {
      console.error("Error deleting team:", err);
    }
  };

  const handleSaveTeamName = async (index) => {
    if (!editingTeamName.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/teams/${index}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "team-name": editingTeamName.trim() }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setTeams((prev) => prev.map((t) => (t.index === index ? data.team : t)));
        setEditingTeamIndex(null);
      }
    } catch (err) {
      console.error("Error updating team name:", err);
    }
  };

  const btnPrimary =
    "px-6 py-2.5 rounded-md bg-[var(--accent)] text-[var(--surface-black)] font-bold text-sm uppercase tracking-wider cursor-pointer";
  const btnOutline =
    "px-4 py-2 rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm font-bold uppercase hover:border-[var(--accent)] transition-colors cursor-pointer";

  const tabs = [
    { id: "players", label: "PLAYERS" },
    { id: "teams", label: "TEAMS" },
    { id: "lottery", label: "LIVE LOTTERY" },
    { id: "slots", label: "SLOT MANAGER" },
    { id: "matches", label: "MATCH MANAGER" },
  ];

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)] pb-24">
      <PageHeader
        eyebrow="COMMAND CENTER // ADMIN ACCESS"
        title="ADMIN CONSOLE"
        subtitle="MANAGE DRAFT POOL PLAYERS, CLUBS, LIVE LOTTERY CONTROLS, SLOTS, AND MATCH RESULTS."
      />

      <div className="max-w-7xl mx-auto px-6 sm:px-8 pt-10 space-y-10">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[var(--border-muted)] pb-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "rounded-md bg-[var(--surface-black)] text-[var(--accent)]"
                  : "rounded-lg border border-[var(--border-muted)] text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Players Tab */}
        {activeTab === "players" && (
          <BracketPanel
            paddingClass="p-6 sm:p-8"
            className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
            cornerClass="text-[var(--accent)]"
          >
            <h2 className="font-display font-bold uppercase text-2xl text-[var(--accent)] mb-6">
              PLAYER POOL ({players.length})
            </h2>

            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <input
                type="text"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                placeholder="NEW PLAYER NAME..."
                className="flex-1 px-4 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm uppercase focus:outline-none focus:border-[var(--accent)]"
              />
              <select
                value={newPlayerPosition}
                onChange={(e) => setNewPlayerPosition(e.target.value)}
                className="px-4 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm uppercase focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="FW">FW</option>
                <option value="DF">DF</option>
                <option value="GK">GK</option>
              </select>
              <button
                type="button"
                onClick={handleAddPlayer}
                className={btnPrimary}
              >
                + ADD PLAYER
              </button>
            </div>

            <div className="space-y-2">
              {players.map((p) => (
                <div
                  key={p.index}
                  className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]"
                >
                  {editingPlayerIndex === p.index ? (
                    <div className="flex flex-1 gap-2 items-center">
                      <input
                        type="text"
                        value={editingPlayerName}
                        onChange={(e) => setEditingPlayerName(e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-[var(--surface-black)] rounded-lg border border-[var(--accent)] text-sm uppercase text-[var(--foreground-on-dark)]"
                      />
                      <select
                        value={editingPlayerPosition}
                        onChange={(e) => setEditingPlayerPosition(e.target.value)}
                        className="px-3 py-1.5 bg-[var(--surface-black)] rounded-lg border border-[var(--accent)] text-sm uppercase text-[var(--foreground-on-dark)]"
                      >
                        <option value="FW">FW</option>
                        <option value="DF">DF</option>
                        <option value="GK">GK</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSavePlayer(p.index)}
                        className="px-3 py-1.5 rounded-md bg-[var(--accent)] text-[var(--surface-black)] text-sm font-bold uppercase cursor-pointer"
                      >
                        SAVE
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPlayerIndex(null)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border-on-dark)] text-sm uppercase cursor-pointer"
                      >
                        CANCEL
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-[var(--accent)]">
                          #{String(p.index).padStart(2, "0")}
                        </span>
                        <span className="font-bold uppercase text-sm">{p.name}</span>
                        <span className="px-2 py-0.5 text-sm font-bold uppercase bg-[var(--accent)]/15 text-[var(--accent)]">
                          {p.position}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPlayerIndex(p.index);
                            setEditingPlayerName(p.name);
                            setEditingPlayerPosition(p.position || "FW");
                          }}
                          className={btnOutline}
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePlayer(p.index, p.name)}
                          className={`${btnOutline} hover:border-[var(--raw-color-orange-500)] hover:text-[var(--raw-color-orange-500)]`}
                        >
                          DELETE
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </BracketPanel>
        )}

        {/* Teams Tab */}
        {activeTab === "teams" && (
          <BracketPanel
            paddingClass="p-6 sm:p-8"
            className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] rounded-lg border border-[var(--border-on-dark)]"
            cornerClass="text-[var(--accent)]"
          >
            <h2 className="font-display font-bold uppercase text-2xl text-[var(--accent)] mb-6">
              REGISTERED CLUBS ({teams.length})
            </h2>

            <div className="flex flex-col sm:flex-row gap-3 mb-8">
              <input
                type="text"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="NEW TEAM NAME..."
                className="flex-1 px-4 py-2.5 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] text-[var(--foreground-on-dark)] text-sm uppercase focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleAddTeam}
                className={btnPrimary}
              >
                + ADD TEAM
              </button>
            </div>

            <div className="space-y-2">
              {teams.map((t) => (
                <div
                  key={t.index}
                  className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]"
                >
                  {editingTeamIndex === t.index ? (
                    <div className="flex flex-1 gap-2 items-center">
                      <input
                        type="text"
                        value={editingTeamName}
                        onChange={(e) => setEditingTeamName(e.target.value)}
                        className="flex-1 px-3 py-1.5 bg-[var(--surface-black)] rounded-lg border border-[var(--accent)] text-sm uppercase text-[var(--foreground-on-dark)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveTeamName(t.index)}
                        className="px-3 py-1.5 rounded-md bg-[var(--accent)] text-[var(--surface-black)] text-sm font-bold uppercase cursor-pointer"
                      >
                        SAVE
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTeamIndex(null)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border-on-dark)] text-sm uppercase cursor-pointer"
                      >
                        CANCEL
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-[var(--accent)]">
                          T0{t.index}
                        </span>
                        <span className="font-bold uppercase text-sm">
                          {t["team-name"] || t.teamName}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTeamIndex(t.index);
                            setEditingTeamName(t["team-name"] || t.teamName);
                          }}
                          className={btnOutline}
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveTeam(t.index, t["team-name"] || t.teamName)}
                          className={`${btnOutline} hover:border-[var(--raw-color-orange-500)] hover:text-[var(--raw-color-orange-500)]`}
                        >
                          DELETE
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </BracketPanel>
        )}

        {activeTab === "lottery" && (
          <div className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] p-6 rounded-lg border border-[var(--border-on-dark)]">
            <AdminLottery
              players={players}
              teams={teams}
              onLotteryUpdate={(state) => setDraftResults(state?.draftResults || {})}
            />
          </div>
        )}

        {activeTab === "slots" && (
          <div className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] p-6 rounded-lg border border-[var(--border-on-dark)]">
            <SlotManager teams={teams} players={players} draftResults={draftResults} />
          </div>
        )}

        {activeTab === "matches" && (
          <div className="bg-[var(--surface-black)] text-[var(--foreground-on-dark)] p-6 rounded-lg border border-[var(--border-on-dark)]">
            <MatchManager teams={teams} players={players} draftResults={draftResults} />
          </div>
        )}
      </div>
    </div>
  );
};

export default Admin;
