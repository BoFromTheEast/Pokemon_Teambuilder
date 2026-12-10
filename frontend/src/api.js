const apiOrigin = (process.env.REACT_APP_API_URL?.trim() || "http://localhost:8081").replace(/\/+$/, "");

export const SESSION_KEY = "pokemon-teambuilder.session";
export const SESSION_EXPIRED = "pokemon-teambuilder.session-expired";

export function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (
      typeof session?.token === "string" && session.token &&
      typeof session.loginName === "string" && session.loginName
    ) {
      return session;
    }
  } catch {
    return null;
  }
  return null;
}

export function writeSession(session) {
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export function userPath(loginName) {
  return `/user/${encodeURIComponent(loginName)}`;
}

export async function apiFetch(path, options = {}) {
  const token = path.startsWith("/user/") ? readSession()?.token : null;
  if (!token) {
    return fetch(`${apiOrigin}${path}`, options);
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${apiOrigin}${path}`, { ...options, headers });

  if (response.status === 401) {
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED, { detail: token }));
  }

  return response;
}
