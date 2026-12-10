const mongoose = require('mongoose');

const { Schema } = mongoose;
const TEAM_LIMIT = 6;
const MOVE_LIMIT = 4;

const moveSchema = new Schema({
  name: { type: String, required: true },
});

const statsSchema = new Schema({
  health: { type: Number, required: true },
  attack: { type: Number, required: true },
  defense: { type: Number, required: true },
  specialAttack: Number,
  specialDefense: Number,
  speed: Number,
}, { _id: false });

const pokemonSchema = new Schema({
  name: { type: String, required: true },
  type: [String],
  stats: statsSchema,
  moves: [moveSchema],
  possibleMoves: [String],
  dreamWorldImageUrl: { type: String, default: null },
});

const userSchema = new Schema({
  loginName: { type: String, required: true, unique: true },
  password: { type: String, select: false }, // Removed when an existing user signs in.
  passwordHash: { type: String, select: false },
  passwordVersion: { type: Number, default: 0 },
  pokemonTeam: {
    type: [pokemonSchema],
    validate: [(team) => team.length <= TEAM_LIMIT, `A team can have up to ${TEAM_LIMIT} Pokémon`],
  },
}, { optimisticConcurrency: true });

module.exports = { User: mongoose.model('User', userSchema), TEAM_LIMIT, MOVE_LIMIT };
