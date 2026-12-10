import { useRef, useState } from "react";
import { displayName } from "./teamData";
import "./team.css";

const statLabels = [
  ["health", "HP"],
  ["attack", "Attack"],
  ["defense", "Defense"],
  ["specialAttack", "Sp. Attack"],
  ["specialDefense", "Sp. Defense"],
  ["speed", "Speed"],
];

export function PokemonArtwork({ pokemon }) {
  const source = pokemon.dreamWorldImageUrl;
  const [failedSource, setFailedSource] = useState(null);

  return (
    <div className="pokemon-artwork" aria-hidden="true">
      {source && source !== "default_image_url_here" && failedSource !== source ? (
        <img src={source} alt="" onError={() => setFailedSource(source)} />
      ) : (
        <span>{pokemon.name.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}

export function PokemonTypes({ types = [] }) {
  if (!types.length) return null;

  return (
    <ul className="pokemon-types" aria-label="Pokémon types">
      {types.map((type) => (
        <li key={type} data-type={type}>{displayName(type)}</li>
      ))}
    </ul>
  );
}

export function PokemonBaseStats({ stats }) {
  if (!stats) return <p className="team-copy">Base stats are unavailable.</p>;

  return (
    <dl className="pokemon-stats">
      {statLabels.map(([key, label]) => (
        <div className="pokemon-stat" key={key}>
          <dt>{label}</dt>
          <dd>
            {Number.isFinite(stats[key]) && (
              <span className="pokemon-stat-track" aria-hidden="true">
                <span style={{ width: `${Math.min(stats[key] / 255, 1) * 100}%` }} />
              </span>
            )}
            <span>{stats[key] ?? "—"}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function TeamLoadState({ error, retry }) {
  return (
    <div className="team-panel team-empty">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button type="button" className="team-button" onClick={retry}>Try again</button>
        </>
      ) : (
        <p role="status">Loading your team…</p>
      )}
    </div>
  );
}

export function TeamSearch({
  id, label, query, setQuery, candidates, placeholder, submitLabel, busy, disabled,
  emptyMessage, onSubmit,
}) {
  const [showSuggestions, setShowSuggestions] = useState(true);
  const searchInput = useRef(null);

  function selectCandidate(name) {
    setQuery(name);
    setShowSuggestions(false);
    searchInput.current?.focus();
  }

  return (
    <form className="team-search" onSubmit={onSubmit}>
      <label htmlFor={id}>{label}</label>
      <div className="team-search-fields">
        <input
          ref={searchInput}
          id={id}
          type="search"
          autoComplete="off"
          placeholder={placeholder}
          value={query}
          disabled={disabled || busy}
          onChange={(event) => {
            setQuery(event.target.value);
            setShowSuggestions(true);
          }}
        />
        <button
          className="team-button team-button-primary"
          type="submit"
          disabled={disabled || busy || !query.trim()}
        >
          {busy ? "Adding…" : submitLabel}
        </button>
      </div>
      {query.trim() && showSuggestions && !disabled && (
        candidates.length ? (
          <ul className="team-suggestions" aria-label={`${label} suggestions`}>
            {candidates.map((name) => (
              <li key={name}>
                <button type="button" disabled={busy} onClick={() => selectCandidate(name)}>
                  {displayName(name)}
                </button>
              </li>
            ))}
          </ul>
        ) : emptyMessage && <p className="team-copy">{emptyMessage}</p>
      )}
    </form>
  );
}
