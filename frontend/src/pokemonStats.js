import { useState } from "react";
import { PokemonArtwork, PokemonBaseStats, PokemonTypes, TeamLoadState } from "./teamComponents";
import { displayName, itemId, TEAM_LIMIT, usePokemonTeam } from "./teamData";

function PokemonStats({ loginName, onAddPokemon, onPokemonInfo }) {
  const { team, error, loading, retry } = usePokemonTeam(loginName);
  const [selectedId, setSelectedId] = useState(null);
  const pokemon = team.find((member) => itemId(member) === selectedId) ?? team[0];

  return (
    <div className="team-page">
      <header className="team-heading">
        <div>
          <h1>My team</h1>
          {!loading && !error && <p>{team.length} of {TEAM_LIMIT} Pokémon</p>}
        </div>
        {team.length > 0 && (
          <button type="button" className="team-button team-button-primary" onClick={onAddPokemon}>
            Manage Pokémon
          </button>
        )}
      </header>
      {loading || error ? (
        <TeamLoadState error={error} retry={retry} />
      ) : !pokemon ? (
        <section className="team-panel team-empty">
          <h2>Ready to build your team?</h2>
          <p>Start by choosing a Pokémon. Your team can hold up to {TEAM_LIMIT}.</p>
          <button type="button" className="team-button team-button-primary" onClick={onAddPokemon}>
            Add Pokémon
          </button>
        </section>
      ) : (
        <div className="team-layout">
          <section className="team-panel">
            <h2>Roster</h2>
            <ul className="team-roster">
              {team.map((member) => (
                <li key={itemId(member)}>
                  <button
                    type="button"
                    className="team-roster-option"
                    aria-pressed={itemId(member) === itemId(pokemon)}
                    onClick={() => setSelectedId(itemId(member))}
                  >
                    <PokemonArtwork pokemon={member} />
                    <span>{displayName(member.name)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="team-panel team-profile" aria-label="Selected Pokémon">
            <div className="team-profile-heading">
              <div>
                <h2>{displayName(pokemon.name)}</h2>
                <PokemonTypes types={pokemon.type} />
              </div>
              <button type="button" className="team-button" onClick={() => onPokemonInfo(itemId(pokemon))}>
                Edit moves
              </button>
            </div>
            <PokemonArtwork pokemon={pokemon} />
            <h3>Base stats</h3>
            <PokemonBaseStats stats={pokemon.stats} />
          </section>
        </div>
      )}
    </div>
  );
}

export default PokemonStats;
