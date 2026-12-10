import { useState } from "react";
import { PokemonArtwork, PokemonTypes, TeamLoadState, TeamSearch } from "./teamComponents";
import { displayName, itemId, MOVE_LIMIT, resourceName, teamPath, teamRequest, usePokemonTeam } from "./teamData";

function PokemonInfoPage({ loginName, id, onBack }) {
  const { team, setTeam, error, loading, retry } = usePokemonTeam(loginName);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const path = `${teamPath(loginName)}/${encodeURIComponent(id)}/move`;
  const pokemon = team.find((member) => itemId(member) === id);
  const moves = pokemon?.moves ?? [];
  const searchName = resourceName(query);
  const availableMoves = (pokemon?.possibleMoves ?? []).filter(
    (name) => !moves.some((move) => resourceName(move.name) === name)
  );
  const suggestions = searchName
    ? availableMoves.filter((name) => name.startsWith(searchName)).slice(0, 8)
    : [];
  const full = moves.length >= MOVE_LIMIT;

  function updateMoves(update) {
    setTeam((previous) => previous.map((member) =>
      itemId(member) === id ? { ...member, moves: update(member.moves ?? []) } : member
    ));
  }

  async function addMove(event) {
    event.preventDefault();
    if (busy || full || !searchName) return;

    setNotice("");
    if (!availableMoves.includes(searchName)) {
      setActionError("Choose a move this Pokémon can learn and hasn’t already learned.");
      return;
    }

    setBusy({ action: "add" });
    setActionError("");
    try {
      const response = await teamRequest(path, "Could not add the move. Please try again.", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: searchName }),
      });
      const added = await response.json();
      updateMoves((previous) => [...previous, added]);
      setQuery("");
      setNotice(`${displayName(added.name)} was added.`);
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(null);
    }
  }

  async function removeMove(move) {
    if (busy) return;

    const moveId = itemId(move);
    setBusy({ action: "remove", id: moveId });
    setNotice("");
    setActionError("");
    try {
      await teamRequest(`${path}/${encodeURIComponent(moveId)}`, "Could not remove the move. Please try again.", {
        method: "DELETE",
      });
      updateMoves((previous) => previous.filter((entry) => itemId(entry) !== moveId));
      setNotice(`${displayName(move.name)} was removed.`);
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="team-page">
      <div className="team-back">
        <button type="button" onClick={onBack}>← Back to team</button>
      </div>
      <header className="team-heading">
        <div>
          <h1>{pokemon ? displayName(pokemon.name) : "Pokémon moves"}</h1>
          {pokemon && <PokemonTypes types={pokemon.type} />}
        </div>
      </header>
      {loading || error ? (
        <TeamLoadState error={error} retry={retry} />
      ) : !pokemon ? (
        <div className="team-panel team-empty">
          <p>This Pokémon could not be found in your roster.</p>
        </div>
      ) : (
        <>
          {actionError && <p className="team-error" role="alert">{actionError}</p>}
          {notice && <p className="team-notice" role="status">{notice}</p>}
          <div className="team-layout">
            <div className="team-panel team-portrait">
              <PokemonArtwork pokemon={pokemon} />
            </div>
            <section className="team-panel">
              <div className="team-section-heading">
                <h2>Moves</h2>
                <p>{moves.length} of {MOVE_LIMIT} moves</p>
              </div>
              {moves.length === 0 ? (
                <p className="team-copy">No moves assigned yet.</p>
              ) : (
                <ul className="team-members">
                  {moves.map((move) => {
                    const moveId = itemId(move);
                    const name = displayName(move.name);

                    return (
                      <li key={moveId} className="team-move">
                        <strong>{name}</strong>
                        <button
                          type="button"
                          className="team-button team-button-remove"
                          aria-label={`Remove ${name}`}
                          disabled={Boolean(busy)}
                          onClick={() => removeMove(move)}
                        >
                          {busy?.id === moveId ? "Removing…" : "Remove"}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="team-move-search">
                {full ? (
                  <p className="team-copy">Remove a move to make room for another.</p>
                ) : availableMoves.length > 0 ? (
                  <TeamSearch
                    id="move-search"
                    label="Find a move"
                    placeholder="Search learnable moves"
                    query={query}
                    setQuery={setQuery}
                    candidates={suggestions}
                    submitLabel="Add move"
                    busy={busy?.action === "add"}
                    disabled={busy?.action === "remove"}
                    emptyMessage="No available moves match your search."
                    onSubmit={addMove}
                  />
                ) : (
                  <p className="team-copy">No more moves are available for this Pokémon.</p>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default PokemonInfoPage;
