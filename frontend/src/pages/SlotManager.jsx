import React, { useState, useEffect } from "react";
import API_BASE from "../api";
import BracketPanel from "../components/BracketPanel";

const SlotManager = () => {
  const [slots, setSlots] = useState([]);
  const [players, setPlayers] = useState([]);
  const [newSlotName, setNewSlotName] = useState("");
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(null);

  const fetchData = async () => {
    try {
      const slotsRes = await fetch(`${API_BASE}/slots`, { credentials: "include" });
      const slotsData = await slotsRes.json();
      if (slotsData.success) setSlots(slotsData.slots);

      const playersRes = await fetch(`${API_BASE}/players`, { credentials: "include" });
      const playersData = await playersRes.json();
      if (playersData.success) setPlayers(playersData.players);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateSlot = async () => {
    if (!newSlotName.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/slots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newSlotName }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setSlots([...slots, data.slot]);
        setNewSlotName("");
      } else {
        alert(data.message || "Failed to create slot");
      }
    } catch (error) {
      console.error("Error creating slot:", error);
    }
  };

  const handleDeleteSlot = async (index) => {
    if (!window.confirm("Are you sure you want to delete this slot?")) return;
    try {
      const res = await fetch(`${API_BASE}/slots/${index}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setSlots(slots.filter((s) => s.index !== index));
        if (selectedSlotIndex === index) setSelectedSlotIndex(null);
      } else {
        alert(data.message || "Failed to delete slot");
      }
    } catch (error) {
      console.error("Error deleting slot:", error);
    }
  };

  const handleAssignPlayer = async (player) => {
    if (selectedSlotIndex === null) {
      alert("Please select a slot first");
      return;
    }
    const slot = slots.find((s) => s.index === selectedSlotIndex);
    if (!slot) return;

    const updatedPlayers = [...slot.players, player];
    try {
      const res = await fetch(`${API_BASE}/slots/${selectedSlotIndex}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: updatedPlayers }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setSlots(slots.map((s) => (s.index === selectedSlotIndex ? data.slot : s)));
      } else {
        alert(data.message || "Failed to update slot");
      }
    } catch (error) {
      console.error("Error assigning player:", error);
    }
  };

  const handleRemovePlayer = async (playerIndex) => {
    if (selectedSlotIndex === null) return;
    const slot = slots.find((s) => s.index === selectedSlotIndex);
    if (!slot) return;

    const updatedPlayers = slot.players.filter((p) => p.index !== playerIndex);
    try {
      const res = await fetch(`${API_BASE}/slots/${selectedSlotIndex}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: updatedPlayers }),
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setSlots(slots.map((s) => (s.index === selectedSlotIndex ? data.slot : s)));
      } else {
        alert(data.message || "Failed to update slot");
      }
    } catch (error) {
      console.error("Error removing player:", error);
    }
  };

  const assignedPlayerIds = slots.flatMap((s) => s.players.map((p) => p.index));
  const unassignedPlayers = players.filter((p) => !assignedPlayerIds.includes(p.index));
  const selectedSlot = slots.find((s) => s.index === selectedSlotIndex);

  return (
    <div className="space-y-6 text-[var(--foreground-on-dark)]">
      <div>
        <span className="text-sm font-bold uppercase text-[var(--accent)] block">
          DRAFT_GROUPING
        </span>
        <h2 className="font-display font-bold uppercase text-2xl mt-1">
          SLOT MANAGER
        </h2>
        <p className="text-sm uppercase text-[var(--foreground-on-dark-muted)] mt-1">
          GROUP PLAYERS INTO SLOTS FOR THE DRAFT LOTTERY
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Create & List Slots */}
        <div className="space-y-4">
          <BracketPanel
            paddingClass="p-4"
            className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)]"
            cornerClass="text-[var(--accent)]"
          >
            <h3 className="text-sm font-bold uppercase text-[var(--accent)] mb-3">
              CREATE SLOT
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSlotName}
                onChange={(e) => setNewSlotName(e.target.value)}
                placeholder="E.G. MARQUEE PLAYERS"
                className="flex-1 bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] px-3 py-2 text-sm uppercase text-[var(--foreground-on-dark)] focus:outline-none focus:border-[var(--accent)]"
                onKeyDown={(e) => e.key === "Enter" && handleCreateSlot()}
              />
              <button
                type="button"
                onClick={handleCreateSlot}
                disabled={!newSlotName.trim()}
                className="rounded-md bg-[var(--accent)] text-[var(--surface-black)] px-4 py-2 text-sm font-bold uppercase disabled:opacity-40 cursor-pointer"
              >
                ADD
              </button>
            </div>
          </BracketPanel>

          <div className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] p-4 max-h-[30rem] overflow-y-auto">
            <h3 className="text-sm font-bold uppercase text-[var(--foreground-on-dark-muted)] mb-3">
              AVAILABLE SLOTS ({slots.length})
            </h3>
            {slots.length === 0 ? (
              <p className="text-sm uppercase text-[var(--foreground-on-dark-faint)] py-4 text-center">
                NO SLOTS CREATED YET
              </p>
            ) : (
              <div className="space-y-2">
                {slots.map((slot) => (
                  <div
                    key={slot.index}
                    onClick={() => setSelectedSlotIndex(slot.index)}
                    className={`p-3 border cursor-pointer transition-colors flex justify-between items-center ${
                      selectedSlotIndex === slot.index
                        ? "bg-[var(--accent)]/15 border-[var(--accent)]"
                        : "bg-[var(--surface-black)] border-[var(--border-on-dark)] hover:border-[var(--accent)]/50"
                    }`}
                  >
                    <div>
                      <div className="font-bold uppercase text-sm">{slot.name}</div>
                      <div className="text-sm uppercase text-[var(--foreground-on-dark-muted)] mt-1">
                        {slot.players.length} PLAYERS • {slot.status}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSlot(slot.index);
                      }}
                      className="text-sm uppercase text-[var(--raw-color-orange-500)] hover:underline px-2 py-1 cursor-pointer"
                    >
                      DEL
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Middle: Selected Slot Players */}
        <div className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] p-4 flex flex-col max-h-[38rem]">
          <div className="mb-4 pb-3 border-b border-[var(--border-on-dark)]">
            <h3 className="font-display font-bold uppercase text-xl text-[var(--accent)]">
              {selectedSlot
                ? `${selectedSlot.name} (${selectedSlot.players.length})`
                : "SELECT A SLOT"}
            </h3>
            {selectedSlot && (
              <p className="text-sm uppercase text-[var(--foreground-on-dark-muted)] mt-1">
                CLICK A PLAYER TO REMOVE FROM SLOT
              </p>
            )}
          </div>

          {!selectedSlot ? (
            <div className="flex-1 flex items-center justify-center text-sm uppercase text-[var(--foreground-on-dark-faint)] py-12">
              SELECT A SLOT FROM THE LEFT
            </div>
          ) : selectedSlot.players.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm uppercase text-[var(--foreground-on-dark-faint)] border border-dashed border-[var(--border-on-dark)] py-12">
              NO PLAYERS ASSIGNED
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {selectedSlot.players.map((player) => (
                <div
                  key={player.index}
                  onClick={() => handleRemovePlayer(player.index)}
                  className="bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] px-3 py-2 flex items-center justify-between cursor-pointer hover:border-[var(--raw-color-orange-500)] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[var(--accent)] font-bold text-sm">
                      #{String(player.index).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-bold uppercase">{player.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-sm font-bold uppercase bg-[var(--accent)]/15 text-[var(--accent)]">
                      {player.position}
                    </span>
                    <span className="text-sm text-[var(--raw-color-orange-500)]">×</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Unassigned Players */}
        <div className="bg-[var(--surface-dark)] rounded-lg border border-[var(--border-on-dark)] p-4 flex flex-col max-h-[38rem]">
          <div className="mb-4 pb-3 border-b border-[var(--border-on-dark)]">
            <h3 className="font-display font-bold uppercase text-xl">
              UNASSIGNED ({unassignedPlayers.length})
            </h3>
            <p className="text-sm uppercase text-[var(--foreground-on-dark-muted)] mt-1">
              CLICK A PLAYER TO ADD TO SELECTED SLOT
            </p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {unassignedPlayers.map((player) => (
              <div
                key={player.index}
                onClick={() => handleAssignPlayer(player)}
                className={`bg-[var(--surface-black)] rounded-lg border border-[var(--border-on-dark)] px-3 py-2 flex items-center justify-between transition-colors ${
                  selectedSlot
                    ? "cursor-pointer hover:border-[var(--accent)]"
                    : "opacity-40 cursor-not-allowed"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-[var(--foreground-on-dark-muted)] font-bold text-sm">
                    #{String(player.index).padStart(2, "0")}
                  </span>
                  <span className="text-sm font-bold uppercase">{player.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-sm font-bold uppercase bg-[var(--accent)]/15 text-[var(--accent)]">
                    {player.position}
                  </span>
                  {selectedSlot && <span className="text-sm text-[var(--accent)]">+</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SlotManager;
