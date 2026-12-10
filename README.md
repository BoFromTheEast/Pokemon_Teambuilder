# Pokémon Teambuilder

Build a team of up to six Pokémon, view their base stats, and choose moves from each Pokémon’s learnset. The React frontend uses an Express API, MongoDB stores accounts and teams, and PokéAPI supplies Pokémon data.

## Run locally

Install Node.js and npm, and start MongoDB. The API uses the `FinalProject` database on `127.0.0.1:27017` by default. Set `MONGODB_URI` if your database is elsewhere.

From the project root, run both commands in the same terminal.

```sh
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and create an account. Press Ctrl+C to stop both servers. Pokémon search and additions require access to PokéAPI.

To run the servers separately after installing, use `npm --prefix backend run dev` for the API with automatic restarts and `npm --prefix frontend start` for the frontend.

## Configuration

| Variable | Purpose | Default |
| --- | --- | --- |
| `MONGODB_URI` | Backend MongoDB connection string, including the database name | `mongodb://127.0.0.1:27017/FinalProject` |
| `HOST` | Backend listen address | `localhost` |
| `PORT` | Backend port | `8081` |
| `AUTH_SECRET` | Backend session signing secret. Set a stable random value to keep sessions valid across API restarts. | Random value per API process |
| `REACT_APP_API_URL` | API origin used by the frontend | `http://localhost:8081` |

Set backend variables in the environment where you launch the app. When using the root launcher, set the frontend dev server’s `HOST` or `PORT` in `frontend/.env.local`. Set `REACT_APP_API_URL` in the frontend environment before starting or building it. If you deploy the frontend, configure the host to serve `index.html` for client routes such as `/team`.

Existing accounts can sign in with their current passwords. The API converts a legacy plaintext password to a hash on successful sign-in.

## Verify changes

Run `npm test` in `backend`. In `frontend`, run `npm test -- --watchAll=false` and `npm run build`.
