import { fireEvent, render, screen } from "@testing-library/react";
import PokemonInfoPage from "./pokemonInfoPage";
import TeamList from "./teamList";

const loginName = "trainer@example.com";
const path = `/user/${encodeURIComponent(loginName)}/pokemon`;
const originalFetch = global.fetch;
const pikachu = {
  id: "507f1f77bcf86cd799439011",
  name: "pikachu",
  type: ["electric"],
  moves: [],
  possibleMoves: ["thunder-shock", "quick-attack"],
};

function respond(body) {
  return Promise.resolve({ ok: true, status: 200, json: async () => body });
}

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  global.fetch = originalFetch;
});

test("finds a Pokémon beyond the original search catalog and updates the roster", async () => {
  const sprigatito = { id: "sprigatito-id", name: "sprigatito", type: ["grass"] };
  global.fetch.mockImplementation((url, options) => {
    if (url.startsWith("https://pokeapi.co/")) {
      return respond({ results: [{ name: "sprigatito" }], next: null });
    }
    if (url.endsWith(path) && options?.method === "POST") {
      return respond(sprigatito);
    }
    if (url.endsWith(`${path}/${sprigatito.id}`) && options?.method === "DELETE") {
      return respond(null);
    }
    return respond({ pokemonTeam: [] });
  });

  render(<TeamList loginName={loginName} onBack={jest.fn()} onPokemonInfo={jest.fn()} />);

  const input = await screen.findByRole("searchbox", { name: "Pokémon name" });
  fireEvent.change(input, { target: { value: "sprig" } });
  fireEvent.click(await screen.findByRole("button", { name: "Sprigatito" }));
  expect(input).toHaveValue("sprigatito");
  fireEvent.click(screen.getByRole("button", { name: "Add Pokémon" }));

  expect(await screen.findByText("Sprigatito joined your team.")).toBeInTheDocument();
  const [, addRequest] = global.fetch.mock.calls.find(([, options]) => options?.method === "POST");
  expect(JSON.parse(addRequest.body)).toEqual({ name: "sprigatito" });
  expect(screen.getByText("1 of 6 Pokémon")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Remove Sprigatito" }));
  expect(await screen.findByText("0 of 6 Pokémon")).toBeInTheDocument();
});

test("validates and saves a learnable move without duplicating it", async () => {
  const movePath = `${path}/${pikachu.id}/move`;
  const addedMove = { _id: "new-move-id", name: "thunder-shock" };
  global.fetch.mockImplementation((url, options) => {
    if (url.endsWith(movePath) && options?.method === "POST") {
      return respond(addedMove);
    }
    if (url.endsWith(`${movePath}/${addedMove._id}`) && options?.method === "DELETE") {
      return respond(null);
    }
    return respond({ pokemonTeam: [pikachu] });
  });

  render(<PokemonInfoPage loginName={loginName} id={pikachu.id} onBack={jest.fn()} />);

  const input = await screen.findByRole("searchbox", { name: "Find a move" });
  const add = screen.getByRole("button", { name: "Add move" });
  fireEvent.change(input, { target: { value: "Flamethrower" } });
  fireEvent.click(add);
  expect(screen.getByRole("alert")).toHaveTextContent("Choose a move this Pokémon can learn");
  expect(global.fetch).toHaveBeenCalledTimes(1);

  fireEvent.change(input, { target: { value: "Thunder Shock" } });
  fireEvent.click(add);
  expect(await screen.findByText("1 of 4 moves")).toBeInTheDocument();
  const [, addRequest] = global.fetch.mock.calls.find(([, options]) => options?.method === "POST");
  expect(JSON.parse(addRequest.body)).toEqual({ name: "thunder-shock" });

  fireEvent.change(input, { target: { value: "Thunder Shock" } });
  fireEvent.click(add);
  expect(screen.getByRole("alert")).toHaveTextContent("hasn’t already learned");
  expect(global.fetch.mock.calls.filter(([, options]) => options?.method === "POST")).toHaveLength(1);

  fireEvent.click(screen.getByRole("button", { name: "Remove Thunder Shock" }));
  expect(await screen.findByText("0 of 4 moves")).toBeInTheDocument();
});
