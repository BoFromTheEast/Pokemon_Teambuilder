const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const axios = require('axios');
const { User, TEAM_LIMIT, MOVE_LIMIT } = require('./User');
const { hashPassword, verifyPassword, createSession, readSession } = require('./auth');

const app = express();
const userRoutes = express.Router({ mergeParams: true });
const port = Number(process.env.PORT ?? 8081);
const host = process.env.HOST || 'localhost';
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/FinalProject';

const statFields = {
  hp: 'health',
  attack: 'attack',
  defense: 'defense',
  'special-attack': 'specialAttack',
  'special-defense': 'specialDefense',
  speed: 'speed',
};

app.use(cors());
app.use(express.json());

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.length > 0;
}

function isNewPasswordValid(password) {
  return isNonEmptyString(password) && Buffer.byteLength(password) <= 1024;
}

function sessionResponse(user, message) {
  return { message, loginName: user.loginName, token: createSession(user) };
}

function serializeMove(move) {
  return { _id: move.id, name: move.name };
}

function serializePokemon(pokemon) {
  return {
    id: pokemon.id,
    name: pokemon.name,
    type: pokemon.type,
    stats: Object.fromEntries(Object.values(statFields).map((field) => [field, pokemon.stats?.[field]])),
    moves: pokemon.moves.map(serializeMove),
    possibleMoves: pokemon.possibleMoves,
    dreamWorldImageUrl: pokemon.dreamWorldImageUrl,
  };
}

app.post('/signup', asyncRoute(async (req, res) => {
  const { loginName, password } = req.body;
  if (!isNonEmptyString(loginName) || !loginName.trim()) {
    return res.status(400).send('Login name is required');
  }
  if (!isNewPasswordValid(password)) {
    return res.status(400).send('Password is required and must be at most 1,024 bytes');
  }

  try {
    const passwordHash = await hashPassword(password);
    await User.create({ loginName, passwordHash });
    return res.status(201).send('User created successfully');
  } catch (error) {
    if (error.code === 11000) return res.status(409).send('An account with this login name already exists');
    throw error;
  }
}));

app.post('/login', asyncRoute(async (req, res) => {
  const { loginName, password } = req.body;
  if (!isNonEmptyString(loginName) || !isNonEmptyString(password)) {
    return res.status(400).send('Login name and password are required');
  }

  let user = await User.findOne({ loginName }).select('+password +passwordHash');
  if (!user || !(await verifyPassword(user, password))) {
    return res.status(401).send('Invalid credentials');
  }

  if (!user.passwordHash) {
    const passwordHash = await hashPassword(password);
    const migrated = await User.updateOne(
      { _id: user.id, passwordHash: { $exists: false } },
      { $set: { passwordHash }, $unset: { password: 1 } }
    );
    if (migrated.matchedCount === 0) {
      user = await User.findById(user.id).select('+passwordHash');
      if (!user || !(await verifyPassword(user, password))) {
        return res.status(401).send('Invalid credentials');
      }
    }
  }

  return res.json(sessionResponse(user, 'Login successful'));
}));

const requireSession = asyncRoute(async (req, res, next) => {
  const session = readSession(req.get('Authorization'));
  if (!session) return res.status(401).send('Please sign in to continue');

  const user = await User.findById(session.userId);
  if (!user || user.passwordVersion !== session.passwordVersion) {
    return res.status(401).send('Your session has expired. Please sign in again');
  }
  if (user.loginName !== req.params.loginName) {
    return res.status(403).send('You can only access your own account');
  }

  req.user = user;
  return next();
});

app.use('/user/:loginName', requireSession, userRoutes);

userRoutes.put('/password', asyncRoute(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!isNonEmptyString(currentPassword) || !isNewPasswordValid(newPassword)) {
    return res.status(400).send('Enter your current password and a new password of at most 1,024 bytes');
  }

  const user = await User.findById(req.user.id).select('+password +passwordHash');
  if (!user || user.passwordVersion !== req.user.passwordVersion) {
    return res.status(401).send('Your session has expired. Please sign in again');
  }
  if (!(await verifyPassword(user, currentPassword))) {
    return res.status(400).send('Current password is incorrect');
  }

  user.passwordHash = await hashPassword(newPassword);
  user.password = undefined;
  user.passwordVersion += 1;
  await user.save();
  return res.json(sessionResponse(user, 'Password updated successfully'));
}));

userRoutes.get('/pokemon', (req, res) => {
  res.json({ loginName: req.user.loginName, pokemonTeam: req.user.pokemonTeam.map(serializePokemon) });
});

userRoutes.get('/pokemon/names', (req, res) => {
  res.json(req.user.pokemonTeam.map(({ id, name }) => ({ id, name })));
});

userRoutes.post('/pokemon', asyncRoute(async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim().toLowerCase() : '';
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    return res.status(400).send('A valid Pokémon name or ID is required');
  }
  const { pokemonTeam } = req.user;
  if (pokemonTeam.length >= TEAM_LIMIT) {
    return res.status(409).send(`A team can have up to ${TEAM_LIMIT} Pokémon`);
  }

  let species;
  try {
    const { data } = await axios.get(`https://pokeapi.co/api/v2/pokemon/${name}`, { timeout: 5000 });
    species = data;
  } catch (error) {
    if (error.response?.status === 404) return res.status(404).send('Pokémon not found');
    return res.status(502).send('Could not load Pokémon details from PokéAPI. Try again later');
  }

  pokemonTeam.push({
    name: species.name,
    type: species.types.map(({ type }) => type.name),
    stats: Object.fromEntries(Object.entries(statFields).map(([statName, field]) => [
      field, species.stats.find(({ stat }) => stat.name === statName)?.base_stat,
    ])),
    possibleMoves: species.moves.map(({ move }) => move.name),
    dreamWorldImageUrl: species.sprites?.other?.dream_world?.front_default
      || species.sprites?.other?.['official-artwork']?.front_default
      || species.sprites?.front_default
      || null,
  });
  await req.user.save();
  return res.json(serializePokemon(pokemonTeam[pokemonTeam.length - 1]));
}));

userRoutes.param('pokemonId', (req, res, next, pokemonId) => {
  const pokemon = req.user.pokemonTeam.id(pokemonId);
  if (!pokemon) return res.status(404).send('Pokémon not found on your team');
  req.pokemon = pokemon;
  return next();
});

userRoutes.delete('/pokemon/:pokemonId', asyncRoute(async (req, res) => {
  req.pokemon.deleteOne();
  await req.user.save();
  return res.send('Pokémon removed successfully');
}));

userRoutes.get('/pokemon/:pokemonId/moves', (req, res) => {
  res.json(req.pokemon.possibleMoves);
});

userRoutes.get('/pokemon/:pokemonId/movess', (req, res) => {
  res.json(req.pokemon.moves.map(serializeMove));
});

userRoutes.post('/pokemon/:pokemonId/move', asyncRoute(async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim().toLowerCase() : '';
  const { moves, possibleMoves } = req.pokemon;
  if (!name || !possibleMoves.includes(name)) {
    return res.status(400).send('Choose a move that this Pokémon can learn');
  }
  if (moves.some((move) => move.name === name)) {
    return res.status(409).send('This Pokémon already knows that move');
  }
  if (moves.length >= MOVE_LIMIT) {
    return res.status(409).send(`A Pokémon can know up to ${MOVE_LIMIT} moves`);
  }

  moves.push({ name });
  await req.user.save();
  return res.json(serializeMove(moves[moves.length - 1]));
}));

userRoutes.delete('/pokemon/:pokemonId/move/:moveId', asyncRoute(async (req, res) => {
  const move = req.pokemon.moves.id(req.params.moveId);
  if (!move) return res.status(404).send('Move not found');
  move.deleteOne();
  await req.user.save();
  return res.send('Move removed successfully');
}));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof mongoose.Error.VersionError) {
    return res.status(409).send('This account changed while saving. Refresh and try again');
  }
  if (error.type === 'entity.parse.failed') return res.status(400).send('Invalid JSON request');
  if (error.type === 'entity.too.large') return res.status(413).send('Request body is too large');
  console.error('Request failed:', error);
  return res.status(500).send('Something went wrong. Try again later');
});

async function start() {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  await User.init();
  app.listen(port, host, () => {
    console.log(`Pokémon Teambuilder API listening on ${host}:${port}`);
  });
}

if (require.main === module) {
  start().catch(async (error) => {
    console.error('Failed to start the API:', error.message);
    process.exitCode = 1;
    await mongoose.disconnect();
  });
}

module.exports = app;
