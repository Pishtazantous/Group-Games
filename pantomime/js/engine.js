/**
 * Pantomime engine.
 * Pure state transitions: setup validation, team rotation, word draw,
 * correct/skip scoring with a one-shot guard, rounds and final standings.
 */
import { CATEGORIES, ALL_WORDS, DIFFICULTY_LABELS } from './data.js';
import { pick, shuffle } from './random.js';

export const LIMITS = {
  minTeams: 2,
  maxTeams: 4,
  minPlayersPerTeam: 1,
  maxPlayersPerTeam: 6,
  durations: [30, 60, 90, 120, 150, 180],
  durationStep: 30,
  rounds: [1, 2, 3, 4, 5],
  roundStep: 1,
  difficultyOptions: ['all', 1, 2, 3],
  maxSkips: 5
};

const TEAM_COLORS = ['#8c69e8', '#ffb84d', '#39c9b4', '#ff8d98'];
const TEAM_NAMES = ['تیم بنفش', 'تیم طلایی', 'تیم فیروزه‌ای', 'تیم مرجانی'];
const PLAYER_NAMES = ['بازیکن ۱', 'بازیکن ۲', 'بازیکن ۳', 'بازیکن ۴', 'بازیکن ۵', 'بازیکن ۶'];

export const defaultConfig = () => ({
  teamCount: 2,
  teams: [0, 1].map(index => ({
    name: TEAM_NAMES[index],
    players: [PLAYER_NAMES[0], PLAYER_NAMES[1]]
  })),
  duration: 60,
  rounds: 3,
  difficulty: 'all',
  categories: CATEGORIES.map(category => category.id),
  categoryMode: 'all',
  skips: 3,
  penalty: false
});

const cleanName = (value, fallback) => {
  const trimmed = String(value ?? '').trim();
  return trimmed || fallback;
};

export function normalizeConfig(raw) {
  const config = defaultConfig();
  if (!raw || typeof raw !== 'object') return config;

  const teamCount = Number(raw.teamCount);
  config.teamCount = Number.isInteger(teamCount)
    ? Math.min(LIMITS.maxTeams, Math.max(LIMITS.minTeams, teamCount))
    : config.teamCount;

  const sourceTeams = Array.isArray(raw.teams) ? raw.teams : [];
  config.teams = Array.from({ length: config.teamCount }, (_, index) => {
    const source = sourceTeams[index] || {};
    const players = Array.isArray(source.players) ? source.players : [];
    return {
      name: cleanName(source.name, TEAM_NAMES[index]),
      players: Array.from({ length: Math.max(LIMITS.minPlayersPerTeam, Math.min(LIMITS.maxPlayersPerTeam, players.length || 2)) },
        (_, playerIndex) => cleanName(players[playerIndex], PLAYER_NAMES[playerIndex]))
    };
  });

  if (LIMITS.durations.includes(Number(raw.duration))) config.duration = Number(raw.duration);
  if (LIMITS.rounds.includes(Number(raw.rounds))) config.rounds = Number(raw.rounds);
  if (['all', 1, 2, 3, '1', '2', '3'].includes(raw.difficulty)) {
    config.difficulty = raw.difficulty === 'all' ? 'all' : Number(raw.difficulty);
  }
  if (Array.isArray(raw.categories)) {
    const ids = raw.categories.filter(id => CATEGORIES.some(category => category.id === id));
    if (ids.length) config.categories = [...new Set(ids)];
  }
  if (raw.categoryMode === 'turn') config.categoryMode = 'turn';
  else if (raw.categoryMode === 'all') config.categoryMode = 'all';
  else if (Array.isArray(raw.categories) && raw.categories.length > 0 && raw.categories.length < CATEGORIES.length) {
    // Legacy configs with a narrowed pool: keep their pool meaningful via per-turn choice.
    config.categoryMode = 'turn';
  }
  if (Number.isInteger(Number(raw.skips))) {
    config.skips = Math.min(LIMITS.maxSkips, Math.max(0, Number(raw.skips)));
  }
  config.penalty = Boolean(raw.penalty);
  return config;
}

export function validateConfig(config) {
  const problems = [];
  if (config.teamCount < LIMITS.minTeams || config.teamCount > LIMITS.maxTeams) {
    problems.push('تعداد تیم‌ها باید بین ۲ تا ۴ باشد.');
  }
  if (!config.categories.length) problems.push('دست‌کم یک دسته‌ی واژه انتخاب کن.');
  if (!LIMITS.durations.includes(config.duration)) problems.push('زمان نوبت معتبر نیست.');
  if (!LIMITS.rounds.includes(config.rounds)) problems.push('تعداد دورها معتبر نیست.');
  config.teams.forEach((team, index) => {
    if (!team.players.length) problems.push(`تیم ${index + 1} دست‌کم یک بازیکن لازم دارد.`);
  });
  return { ok: problems.length === 0, problems };
}

function buildOrder(config) {
  const order = [];
  for (let round = 1; round <= config.rounds; round += 1) {
    for (let teamIndex = 0; teamIndex < config.teams.length; teamIndex += 1) {
      const players = config.teams[teamIndex].players;
      order.push({
        round,
        teamIndex,
        playerIndex: (round - 1) % players.length,
        playerName: players[(round - 1) % players.length],
        totalTurns: config.rounds * config.teams.length
      });
    }
  }
  return order;
}

export function createGame(rawConfig) {
  const config = normalizeConfig(rawConfig);
  const order = buildOrder(config);
  return {
    config,
    order,
    orderIndex: 0,
    phase: 'ready', // ready | playing | turnEnd | end
    scores: config.teams.map(() => 0),
    usedWordIds: new Set(),
    currentWord: null,
    chosenCategory: null,
    turn: { correct: 0, skipped: 0, points: 0, finished: false },
    result: null
  };
}

export const teamColors = index => TEAM_COLORS[index % TEAM_COLORS.length];

export function currentTurn(state) {
  return state.order[state.orderIndex] || null;
}

export function totalTurns(state) {
  return state.order.length;
}

export function turnsPlayed(state) {
  return state.orderIndex;
}

function makePool(state, categoryId = null) {
  const { config } = state;
  return ALL_WORDS.filter(word => {
    if (categoryId) {
      if (word.category !== categoryId) return false;
    } else if (config.categoryMode === 'turn') {
      if (!config.categories.includes(word.category)) return false;
    }
    if (config.difficulty !== 'all' && word.difficulty !== config.difficulty) return false;
    return true;
  });
}

export function drawWord(state, categoryId = null) {
  let pool = makePool(state, categoryId).filter(word => !state.usedWordIds.has(word.id));
  if (!pool.length) {
    // The configured pool is exhausted (many rounds with a small filter):
    // recycle words but remember what the current turn already showed.
    state.usedWordIds.clear();
    pool = makePool(state, categoryId).filter(word => !state.turn.shownIds.includes(word.id));
  }
  if (!pool.length) return null;
  const word = pick(pool);
  state.usedWordIds.add(word.id);
  state.totalWordsSeen = (state.totalWordsSeen || 0) + 1;
  return word;
}

function resetTurn(state) {
  state.turn = { correct: 0, skipped: 0, points: 0, finished: false, shownIds: [], startedAt: Date.now() };
  state.currentWord = null;
  state.chosenCategory = null;
}

export function startTurn(state) {
  if (state.phase !== 'ready') return false;
  const turn = currentTurn(state);
  if (!turn) return false;
  resetTurn(state);
  state.phase = 'playing';
  const word = drawWord(state);
  if (!word) { state.phase = 'turnEnd'; state.turn.finished = true; return false; }
  state.currentWord = word;
  state.turn.shownIds.push(word.id);
  return true;
}

/**
 * Turn mode: the acting player first picks one of the allowed categories.
 * No word is drawn until chooseCategory() is called.
 */
export function beginChoice(state) {
  if (state.phase !== 'ready') return false;
  if (!currentTurn(state)) return false;
  resetTurn(state);
  state.phase = 'choosing';
  return true;
}

/** @returns {boolean} true when a word was drawn from the chosen category. */
export function availableCategories(state) {
  const { config } = state;
  const counts = new Map();
  for (const word of ALL_WORDS) {
    if (!config.categories.includes(word.category)) continue;
    if (config.difficulty !== 'all' && word.difficulty !== config.difficulty) continue;
    if (state.usedWordIds.has(word.id)) continue;
    counts.set(word.category, (counts.get(word.category) || 0) + 1);
  }
  return CATEGORIES
    .filter(category => counts.has(category.id))
    .map(category => ({ id: category.id, name: category.name, count: counts.get(category.id) }));
}

export function chooseCategory(state, categoryId) {
  if (state.phase !== 'choosing') return false;
  if (!state.config.categories.includes(categoryId)) return false;
  const word = drawWord(state, categoryId);
  if (!word) return false;
  state.chosenCategory = categoryId;
  state.phase = 'playing';
  state.currentWord = word;
  state.turn.shownIds.push(word.id);
  return true;
}

/** @returns {{ ok: boolean, word?: object }} */
export function recordCorrect(state) {
  if (state.phase !== 'playing' || state.turn.finished) return { ok: false };
  const turn = currentTurn(state);
  state.turn.correct += 1;
  state.turn.points += 1;
  state.scores[turn.teamIndex] += 1;
  state.turn.finished = false;
  const word = drawWord(state, state.config.categoryMode === 'turn' ? state.chosenCategory : null);
  if (word) {
    state.turn.shownIds.push(word.id);
    state.currentWord = word;
  }
  return { ok: true, word };
}

/** @returns {{ ok: boolean, reason?: string, word?: object }} */
export function recordSkip(state) {
  if (state.phase !== 'playing' || state.turn.finished) return { ok: false, reason: 'phase' };
  const { config } = state;
  if (state.turn.skipped >= config.skips) return { ok: false, reason: 'limit' };
  state.turn.skipped += 1;
  if (config.penalty) {
    const turn = currentTurn(state);
    state.turn.points -= 1;
    state.scores[turn.teamIndex] = Math.max(0, state.scores[turn.teamIndex] - 1);
  }
  const word = drawWord(state, state.config.categoryMode === 'turn' ? state.chosenCategory : null);
  if (word) {
    state.turn.shownIds.push(word.id);
    state.currentWord = word;
  }
  return { ok: true, word };
}

export function finishTurn(state, reason = 'manual') {
  if (!['playing', 'choosing'].includes(state.phase)) return state.turn;
  state.phase = 'turnEnd';
  state.turn.finished = true;
  state.turn.endedAt = Date.now();
  state.turn.endReason = reason;
  state.currentWord = null;
  return state.turn;
}

export function nextTurn(state) {
  if (state.phase !== 'turnEnd') return 'turnEnd';
  state.orderIndex += 1;
  state.currentWord = null;
  state.chosenCategory = null;
  if (state.orderIndex >= state.order.length) {
    state.phase = 'end';
    state.result = computeResult(state);
    return 'end';
  }
  state.phase = 'ready';
  return 'ready';
}

export function computeResult(state) {
  const max = Math.max(...state.scores);
  const winners = state.scores
    .map((score, index) => ({ score, index }))
    .filter(entry => entry.score === max && max > 0)
    .map(entry => entry.index);
  return { winners, max, tie: winners.length > 1, teams: state.scores.slice() };
}

export function restart(state) {
  const fresh = createGame(state.config);
  return fresh;
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m ? `${m} دقیقه` : `${s} ثانیه`;
}

export { DIFFICULTY_LABELS };
