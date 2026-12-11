/**
 * Pure-ish game rules. The UI never mutates roles, votes or eliminations
 * directly; it calls these transitions so the state stays predictable.
 */

/**
 * @typedef {Object} Player
 * @property {number} id
 * @property {'agent'|'spy'} role
 * @property {boolean} eliminated
 * @property {boolean} guessed
 */

/**
 * @typedef {Object} Game
 * @property {{ playerCount: number, duration: number, spyCount: number }} config
 * @property {{ id: string, name: string }} category
 * @property {{ id: string, value: string }} word
 * @property {Player[]} players
 * @property {number[]} spyIds
 * @property {string} phase
 * @property {number} handoffIndex
 * @property {boolean} revealed
 * @property {number} turnIndex
 * @property {number} round
 * @property {number|null} accusationTarget
 * @property {{ voterId: number, approve: boolean }[]} votes
 * @property {number} voteIndex
 * @property {number} votingRounds
 * @property {number[]} eliminated
 * @property {{ winner: 'agents'|'spies', reason: string } | null} result
 * @property {number|null} startedAt
 * @property {number} elapsedMs
 */

/**
 * @param {Object} input
 * @param {{ playerCount: number, duration: number, spyCount: number }} input.config
 * @param {{ id: string, name: string }} input.category
 * @param {{ id: string, value: string }} input.word
 * @param {number[]} input.spyIds
 * @returns {Game}
 */
export function createGame({ config, category, word, spyIds }) {
  const spySet = new Set(spyIds);
  const players = Array.from({ length: config.playerCount }, (_, index) => {
    const id = index + 1;
    return {
      id,
      role: spySet.has(id) ? 'spy' : 'agent',
      eliminated: false,
      guessed: false
    };
  });

  return {
    config: { ...config },
    category: { id: category.id, name: category.name },
    word: { id: word.id, value: word.value },
    players,
    spyIds: [...spyIds],
    phase: 'handoff',
    handoffIndex: 0,
    revealed: false,
    turnIndex: 0,
    round: 1,
    accusationTarget: null,
    votes: [],
    voteIndex: 0,
    votingRounds: 0,
    eliminated: [],
    result: null,
    startedAt: null,
    elapsedMs: 0
  };
}

/** @param {Game} game */
export const alivePlayers = game => game.players.filter(player => !player.eliminated);

/** @param {Game} game */
export const spiesInGame = game => game.players.filter(player => player.role === 'spy');

/** @param {Game} game */
export const aliveSpies = game => game.players.filter(player => player.role === 'spy' && !player.eliminated);

/** @param {Game} game @param {number} id */
export const getPlayer = (game, id) => game.players.find(player => player.id === id) || null;

/** @param {Game} game @param {number} id */
export const isAlive = (game, id) => {
  const player = getPlayer(game, id);
  return Boolean(player && !player.eliminated);
};

/** @param {Game} game */
export const currentPlayer = game => game.players[game.turnIndex] || null;

/**
 * Advance to the next living player, skipping eliminated players.
 * A new round starts when the turn returns to the first living player.
 * @param {Game} game
 */
export function advanceTurn(game) {
  const players = game.players;
  if (players.length === 0) return null;
  let index = game.turnIndex;
  for (let step = 0; step < players.length; step += 1) {
    index = (index + 1) % players.length;
    if (!players[index].eliminated) {
      if (index <= game.turnIndex) game.round += 1;
      game.turnIndex = index;
      return players[index];
    }
  }
  return null;
}

/** Strict majority of all living players. @param {Game} game */
export const majorityNeeded = game => Math.floor(alivePlayers(game).length / 2) + 1;

/** @param {Game} game @param {number} voterId @param {boolean} approve */
export function recordVote(game, voterId, approve) {
  game.votes.push({ voterId, approve });
}

/**
 * @param {Game} game
 * @returns {{ yes: number, no: number, total: number, needed: number, passed: boolean }}
 */
export function tallyVotes(game) {
  const yes = game.votes.filter(vote => vote.approve).length;
  const total = game.votes.length;
  const needed = majorityNeeded(game);
  return { yes, no: total - yes, total, needed, passed: yes >= needed };
}

/** @param {Game} game @param {number} playerId */
export function eliminatePlayer(game, playerId) {
  const player = getPlayer(game, playerId);
  if (!player || player.eliminated) return null;
  player.eliminated = true;
  game.eliminated.push(playerId);
  return player;
}

/** @param {Game} game */
export const allSpiesCaught = game => aliveSpies(game).length === 0;

/** @param {Game} game @param {number} playerId */
export const canSpyGuess = (game, playerId) => {
  const player = getPlayer(game, playerId);
  return Boolean(player && player.role === 'spy' && !player.eliminated && !player.guessed);
};

/** @param {Game} game @param {number} playerId */
export function markGuessUsed(game, playerId) {
  const player = getPlayer(game, playerId);
  if (player) player.guessed = true;
}

/** @param {Game} game @param {string} wordId */
export const isCorrectGuess = (game, wordId) => game.word.id === wordId;

/**
 * @param {Game} game
 * @param {'agents'|'spies'} winner
 * @param {string} reason
 */
export function finishGame(game, winner, reason) {
  game.result = { winner, reason };
  game.phase = 'end';
  return game.result;
}
