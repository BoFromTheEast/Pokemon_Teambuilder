import { useEffect, useState } from "react";
import { PokemonArtwork, PokemonTypes, TeamLoadState, TeamSearch } from "./teamComponents";
import { displayName, itemId, resourceName, TEAM_LIMIT, teamPath, teamRequest, usePokemonTeam } from "./teamData";

const catalogUrl = "https://pokeapi.co/api/v2/pokemon";

function usePokemonCatalog() {
  const [names, setNames] = useState([]);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCatalog() {
      try {
        const catalog = [];
        let next = `${catalogUrl}?limit=2000`;
        while (next) {
          const response = await fetch(next, { signal: controller.signal });
          if (!response.ok) throw new Error("Could not load Pokémon suggestions.");
          const page = await response.json();
          catalog.push(...page.results.map(({ name }) => name));
          next = page.next;
        }
        if (!controller.signal.aborted) setNames(catalog);
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      }
    }

    loadCatalog();
    return () => controller.abort();
  }, []);

  return { names, unavailable };
}

function TeamList({ loginName, onBack, onPokemonInfo }) {
  const { team, setTeam, error, loading, retry } = usePokemonTeam(loginName);
  const { names, unavailable } = usePokemonCatalog();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const path = teamPath(loginName);
  const full = team.length >= TEAM_LIMIT;
  const searchName = resourceName(query);
  const suggestions = searchName ? names.filter((name) => name.startsWith(searchName)).slice(0, 8) : [];

  async function addPokemon(event) {
    event.preventDefault();
    if (!searchName || full || busy) return;

    setBusy({ action: "add" });
    setNotice("");
    setActionError("");
    try {
      const response = await teamRequest(path, "Could not add Pokémon. Please try again.", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: searchName }),
      });
      const added = await response.json();
      setTeam((previous) => [...previous, added]);
      setQuery("");
      setNotice(`${displayName(added.name)} joined your team.`);
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(null);
    }
  }

  async function removePokemon(pokemon) {
    if (busy) return;

    const id = itemId(pokemon);
    setBusy({ action: "remove", id });
    setNotice("");
    setActionError("");
    try {
      await teamRequest(`${path}/${encodeURIComponent(id)}`, "Could not remove Pokémon. Please try again.", {
        method: "DELETE",
      });
      setTeam((previous) => previous.filter((member) => itemId(member) !== id));
      setNotice(`${displayName(pokemon.name)} was removed.`);
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="team-page">
      <div className="team-back">
        <button type="button" onClick={onBack}>← My team</button>
      </div>
      <header className="team-heading">
        <div>
          <h1>Manage Pokémon</h1>
          {!loading && !error && <p>{team.length} of {TEAM_LIMIT} Pokémon</p>}
        </div>
      </header>
      {loading || error ? (
        <TeamLoadState error={error} retry={retry} />
      ) : (
        <>
          {actionError && <p className="team-error" role="alert">{actionError}</p>}
          {notice && <p className="team-notice" role="status">{notice}</p>}
          <div className="team-layout">
            <section className="team-panel">
              <h2>Add a Pokémon</h2>
              {full ? (
                <p className="team-copy">Your team is full. Remove a Pokémon to open a slot.</p>
              ) : (
                <TeamSearch
                  id="pokemon-search"
                  label="Pokémon name"
                  placeholder="e.g. Bulbasaur"
                  query={query}
                  setQuery={setQuery}
                  candidates={suggestions}
                  submitLabel="Add Pokémon"
                  busy={busy?.action === "add"}
                  disabled={busy?.action === "remove"}
                  onSubmit={addPokemon}
                />
              )}
              {unavailable && !full && (
                <p className="team-copy">Suggestions are unavailable. You can still enter a Pokémon name.</p>
              )}
            </section>
            <section className="team-panel">
              <h2>Roster</h2>
              {team.length === 0 ? (
                <p className="team-copy">Add a Pokémon to start your roster.</p>
              ) : (
                <ul className="team-members">
                  {team.map((pokemon) => {
                    const id = itemId(pokemon);
                    const name = displayName(pokemon.name);

                    return (
                      <li key={id} className="team-member">
                        <PokemonArtwork pokemon={pokemon} />
                        <div className="team-member-name">
                          <strong>{name}</strong>
                          <PokemonTypes types={pokemon.type} />
                        </div>
                        <div className="team-member-actions">
                          <button
                            type="button"
                            className="team-button"
                            aria-label={`Edit moves for ${name}`}
                            onClick={() => onPokemonInfo(id)}
                          >
                            Moves
                          </button>
                          <button
                            type="button"
                            className="team-button team-button-remove"
                            aria-label={`Remove ${name}`}
                            disabled={Boolean(busy)}
                            onClick={() => removePokemon(pokemon)}
                          >
                            {busy?.id === id ? "Removing…" : "Remove"}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default TeamList;
