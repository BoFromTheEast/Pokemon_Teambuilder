import { useEffect, useState } from "react";
import { apiFetch, userPath } from "./api";

export const TEAM_LIMIT = 6;
export const MOVE_LIMIT = 4;

export function teamPath(loginName) {
  return `${userPath(loginName)}/pokemon`;
}

export async function teamRequest(path, fallback, options) {
  try {
    const response = await apiFetch(path, options);
    if (response.ok) return response;

    const contentType = response.headers?.get("content-type") || "";
    const body = contentType.includes("application/json")
      ? (await response.json()).message
      : await response.text();
    throw new Error(response.status < 500 && body ? body : fallback);
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error(fallback);
    }
    throw error;
  }
}

export function itemId(item) {
  return item.id ?? item._id;
}

export function resourceName(value) {
  return value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/\s+/g, "-");
}

export function displayName(name) {
  return name.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export function usePokemonTeam(loginName) {
  const [team, setTeam] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTeam() {
      setLoading(true);
      setError("");
      try {
        const response = await teamRequest(teamPath(loginName), "Could not load your team.", {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!Array.isArray(data.pokemonTeam)) throw new Error("Invalid team response");
        if (!controller.signal.aborted) setTeam(data.pokemonTeam);
      } catch {
        if (!controller.signal.aborted) setError("Could not load your team. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadTeam();
    return () => controller.abort();
  }, [attempt, loginName]);

  return { team, setTeam, error, loading, retry: () => setAttempt((previous) => previous + 1) };
}
