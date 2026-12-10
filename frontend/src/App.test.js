import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { readSession, writeSession } from "./api";

const loginName = "trainer@example.com";
const session = { loginName, token: "test-session" };
const pokemonId = "507f1f77bcf86cd799439011";
const movesRoute = `/team/${pokemonId}/moves`;
const rosterEndpoint = `/user/${encodeURIComponent(loginName)}/pokemon`;
const roster = {
  pokemonTeam: [{
    id: pokemonId,
    name: "pikachu",
    type: ["electric"],
    stats: { health: 35, attack: 55 },
    moves: [],
    possibleMoves: ["thunder-shock"],
  }],
};
const originalFetch = global.fetch;

function renderApp(path) {
  return render(
    <MemoryRouter
      initialEntries={[path]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <App />
    </MemoryRouter>
  );
}

function respondWith(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ "Content-Type": "application/json" }),
    json: async () => body,
  });
}

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn();
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

test("restores the requested Pokémon move editor after sign-in and reload", async () => {
  global.fetch.mockImplementation((url, options) => {
    if (url.endsWith("/login")) {
      expect(JSON.parse(options.body)).toEqual({ loginName, password: "password-for-test" });
      return respondWith(session);
    }
    if (url.endsWith(rosterEndpoint)) {
      expect(options.headers.get("Authorization")).toBe("Bearer test-session");
      return respondWith(roster);
    }
    throw new Error(`Unexpected request to ${url}`);
  });
  const page = renderApp(movesRoute);

  fireEvent.change(await screen.findByLabelText(/^email$/i), { target: { value: loginName } });
  fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: "password-for-test" } });
  fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

  expect(await screen.findByRole("heading", { name: /^pikachu$/i })).toBeInTheDocument();
  expect(readSession()).toEqual(session);

  page.unmount();
  renderApp(movesRoute);
  expect(await screen.findByRole("heading", { name: /^pikachu$/i })).toBeInTheDocument();
  expect(global.fetch.mock.calls.filter(([url]) => url.endsWith("/login"))).toHaveLength(1);
});

test("clears an expired session and prompts the user to sign in again", async () => {
  writeSession(session);
  global.fetch.mockImplementation(() => respondWith({ message: "Invalid session" }, 401));
  renderApp(movesRoute);

  expect(await screen.findByText("Your session expired. Sign in to continue.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^sign in$/i })).toBeInTheDocument();
  expect(readSession()).toBeNull();
});
