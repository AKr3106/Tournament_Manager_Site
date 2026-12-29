import { useState, useEffect } from "react";
import PlayerCard from "../components/PlayerCard";
import PageHeader from "../components/PageHeader";
import API_BASE from "../api";

const Players = () => {
  const [players, setPlayers] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        const response = await fetch(`${API_BASE}/players`);
        const data = await response.json();
        if (data.success) {
          setPlayers(data.players);
        }
      } catch (err) {
        console.error("Error fetching players:", err);
      }
    };
    fetchPlayers();
  }, []);

  const filteredPlayers = players.filter((player) => {
    const matchesFilter = filter === "ALL" || player.position.toUpperCase() === filter;
    const matchesSearch = player.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-transparent text-[var(--foreground)] pb-20">
      <PageHeader
        eyebrow="DRAFT POOL // SEASON 02"
        title="REGISTERED PLAYERS"
        subtitle={`MEET THE ${players.length} PLAYERS IN THE LIVE LOTTERY DRAFT POOL. FILTER BY POSITION OR SEARCH BY NAME.`}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-5 sm:pt-10">
        {/* Filter and Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-10 p-3 sm:p-4 rounded-lg border border-[var(--border-muted)] bg-[var(--background)]">
          <div className="flex flex-wrap gap-1">
            {["ALL", "FW", "DF", "GK"].map((pos) => {
              const labelMap = {
                ALL: "ALL",
                FW: "FORWARDS",
                DF: "DEFENDERS",
                GK: "GOALKEEPERS",
              };
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setFilter(pos)}
                  className={`px-2.5 py-1.5 sm:px-4 sm:py-2 text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    filter === pos
                      ? "rounded-md bg-[var(--surface-black)] text-[var(--accent)]"
                      : "text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {labelMap[pos]}
                </button>
              );
            })}
          </div>

          <div className="relative max-w-xs w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 sm:px-4 sm:py-2.5 bg-[var(--background)] rounded-lg border border-[var(--border-muted)] focus:border-[var(--accent)] text-xs sm:text-sm uppercase text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:outline-none"
              placeholder="SEARCH PLAYERS..."
            />
          </div>
        </div>

        {/* Grid */}
        {filteredPlayers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6">
            {filteredPlayers.map((player) => (
              <PlayerCard key={player.index} player={player} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 border border-dashed border-[var(--border-muted)]">
            <p className="uppercase font-bold text-sm text-[var(--foreground-muted)]">
              NO PLAYERS MATCH YOUR FILTER CRITERIA.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Players;
