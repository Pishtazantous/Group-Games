// Pantomime engine unit checks (pure logic, runs in Node 22).
// Usage: node tools/pantomime-engine-test.mjs
import assert from 'node:assert/strict';
import { CATEGORIES, ALL_WORDS, TOTAL_WORDS } from '../pantomime/js/data.js';
import {
  createGame, validateConfig, normalizeConfig, startTurn, recordCorrect, recordSkip,
  finishTurn, nextTurn, currentTurn, beginChoice, chooseCategory, availableCategories, LIMITS, defaultConfig
} from '../pantomime/js/engine.js';

const results = [];
const check = (name, fn) => {
  try { fn(); results.push({ ok: true, name }); }
  catch (err) { results.push({ ok: false, name, detail: err.message }); }
};

check('word bank: every category has 40 unique prompts', () => {
  assert.ok(CATEGORIES.length >= 10, 'at least the original ten categories remain');
  for (const category of CATEGORIES) assert.equal(category.words.length, 40, category.name);
  assert.equal(TOTAL_WORDS, CATEGORIES.length * 40);
  assert.equal(new Set(ALL_WORDS.map(w => w.id)).size, TOTAL_WORDS);
  assert.equal(new Set(ALL_WORDS.map(w => w.text)).size, TOTAL_WORDS, 'duplicate word text');
  for (const word of ALL_WORDS) {
    assert.ok([1, 2, 3].includes(word.difficulty), word.id);
    assert.ok(word.text.trim().length > 0, word.id);
  }
});

check('default config is valid and defaults to all categories', () => {
  const cfg = defaultConfig();
  assert.equal(validateConfig(cfg).ok, true);
  assert.equal(cfg.categoryMode, 'all');
});

check('settings expose 30-second duration steps and four difficulty options', () => {
  assert.equal(LIMITS.durationStep, 30);
  assert.deepEqual(LIMITS.durations, [30, 60, 90, 120, 150, 180]);
  assert.deepEqual(LIMITS.difficultyOptions, ['all', 1, 2, 3]);
  assert.equal(LIMITS.roundStep, 1);
  assert.equal(LIMITS.durations[0], 30);
  assert.equal(normalizeConfig({ duration: 45 }).duration, defaultConfig().duration);
});

check('category mode is validated and normalized', () => {
  assert.equal(normalizeConfig({ categoryMode: 'bogus' }).categoryMode, 'all');
  assert.equal(normalizeConfig({ categoryMode: 'turn' }).categoryMode, 'turn');
  assert.equal(normalizeConfig({ categories: ['food'] }).categoryMode, 'turn', 'legacy narrowed pool migrates to turn mode');
  assert.equal(normalizeConfig({ categories: CATEGORIES.map(category => category.id) }).categoryMode, 'all');
});

check('validation rejects zero categories and bad team count', () => {
  const cfg = defaultConfig();
  cfg.categories = [];
  assert.equal(validateConfig(cfg).ok, false);
  const cfg2 = defaultConfig();
  cfg2.teamCount = 1;
  assert.equal(validateConfig(cfg2).ok, false);
});

check('normalizeConfig clamps garbage input safely', () => {
  const cfg = normalizeConfig({ teamCount: 99, duration: 7, rounds: 'x', skips: 50, difficulty: 'bogus', categories: ['nope'] });
  assert.equal(cfg.teamCount, LIMITS.maxTeams);
  assert.ok(LIMITS.durations.includes(cfg.duration));
  assert.ok(LIMITS.rounds.includes(cfg.rounds));
  assert.ok(cfg.skips <= LIMITS.maxSkips);
  assert.equal(cfg.difficulty, 'all');
  assert.ok(cfg.categories.length >= 1);
});

check('turn order alternates teams and rotates players each round', () => {
  const game = createGame({
    teamCount: 2,
    teams: [{ name: 'A', players: ['a1', 'a2'] }, { name: 'B', players: ['b1', 'b2'] }],
    rounds: 2, duration: 30
  });
  assert.deepEqual(game.order.map(t => t.teamIndex), [0, 1, 0, 1]);
  assert.deepEqual(game.order.map(t => t.playerName), ['a1', 'b1', 'a2', 'b2']);
});

check('secret word is drawn at turn start and never repeats within a game', () => {
  const game = createGame({ teamCount: 2, rounds: 5, duration: 30 });
  const seen = new Set();
  for (let i = 0; i < game.order.length; i += 1) {
    assert.equal(startTurn(game), true);
    assert.ok(game.currentWord, 'word missing');
    const first = game.currentWord.id;
    assert.ok(!seen.has(first), 'word repeated');
    seen.add(first);
    recordCorrect(game);
    const second = game.currentWord.id;
    assert.notEqual(first, second);
    seen.add(second);
    finishTurn(game, 'manual');
    nextTurn(game);
  }
  assert.equal(game.phase, 'end');
});

check('correct answers score exactly once each and go to the acting team', () => {
  const game = createGame({ teamCount: 2, rounds: 1, duration: 30 });
  startTurn(game);
  const team = currentTurn(game).teamIndex;
  recordCorrect(game);
  recordCorrect(game);
  assert.equal(game.scores[team], 2);
  assert.equal(game.scores[1 - team], 0);
});

check('a finished turn cannot award points again (double-click guard)', () => {
  const game = createGame({ teamCount: 2, rounds: 1, duration: 30 });
  startTurn(game);
  finishTurn(game, 'manual');
  const before = game.scores.slice();
  assert.equal(recordCorrect(game).ok, false);
  assert.deepEqual(game.scores, before);
});

check('skips are limited by configuration', () => {
  const game = createGame({ teamCount: 2, rounds: 1, duration: 30, skips: 2 });
  startTurn(game);
  assert.equal(recordSkip(game).ok, true);
  assert.equal(recordSkip(game).ok, true);
  assert.equal(recordSkip(game).ok, false);
  assert.equal(recordSkip(game).reason, 'limit');
});

check('skip penalty reduces the team score but never below zero', () => {
  const game = createGame({ teamCount: 2, rounds: 1, duration: 30, skips: 3, penalty: true });
  startTurn(game);
  recordSkip(game);
  assert.equal(game.scores[currentTurn(game).teamIndex], 0);
  recordCorrect(game);
  recordSkip(game);
  assert.equal(game.scores[currentTurn(game).teamIndex], 0);
});

check('final result identifies the winner, tie and zero-point games', () => {
  const game = createGame({ teamCount: 3, rounds: 1, duration: 30 });
  game.scores = [3, 5, 1];
  game.phase = 'turnEnd';
  game.orderIndex = game.order.length - 1;
  nextTurn(game);
  assert.equal(game.phase, 'end');
  assert.deepEqual(game.result.winners, [1]);
  assert.equal(game.result.tie, false);

  const tie = createGame({ teamCount: 2, rounds: 1, duration: 30 });
  tie.scores = [4, 4];
  tie.phase = 'turnEnd';
  tie.orderIndex = tie.order.length - 1;
  nextTurn(tie);
  assert.equal(tie.result.tie, true);
  assert.deepEqual(tie.result.winners, [0, 1]);

  const zero = createGame({ teamCount: 2, rounds: 1, duration: 30 });
  zero.phase = 'turnEnd';
  zero.orderIndex = zero.order.length - 1;
  nextTurn(zero);
  assert.deepEqual(zero.result.winners, []);
});

check('turn mode defers the word until the actor chooses a category', () => {
  const game = createGame({
    teamCount: 2, rounds: 1, duration: 30, categoryMode: 'turn',
    categories: ['food', 'sports']
  });
  assert.equal(beginChoice(game), true);
  assert.equal(game.phase, 'choosing');
  assert.equal(game.currentWord, null);
  assert.equal(chooseCategory(game, 'movies'), false);
  assert.equal(chooseCategory(game, 'food'), true);
  assert.equal(game.phase, 'playing');
  assert.equal(game.currentWord.category, 'food');
});

check('turn mode draws every word from the chosen category', () => {
  const game = createGame({
    teamCount: 2, rounds: 2, duration: 30, categoryMode: 'turn',
    categories: ['animals', 'sports']
  });
  for (let turn = 0; turn < game.order.length; turn += 1) {
    assert.equal(beginChoice(game), true);
    const wanted = turn % 2 === 0 ? 'animals' : 'sports';
    assert.equal(chooseCategory(game, wanted), true);
    recordCorrect(game);
    assert.equal(game.currentWord.category, wanted);
    finishTurn(game, 'manual');
    if (turn < game.order.length - 1) nextTurn(game);
  }
});

check('all mode draws from all categories even if a subset was saved', () => {
  const game = createGame({
    teamCount: 2, rounds: 3, duration: 30, categoryMode: 'all',
    categories: ['food']
  });
  // A difficulty filter can empty some categories; the chooser must only offer useful ones.
  const hardCategories = ['movies', 'animals'];
  const expectedHard = hardCategories.filter(id => {
    const category = CATEGORIES.find(entry => entry.id === id);
    return category.words.some(word => word.difficulty === 3);
  });
  const emptyCategory = hardCategories.find(id => !expectedHard.includes(id));
  const hard = createGame({
    teamCount: 2, rounds: 1, duration: 30, categoryMode: 'turn',
    difficulty: 3, categories: hardCategories
  });
  assert.deepEqual(availableCategories(hard).map(category => category.id), expectedHard);
  if (emptyCategory) {
    assert.equal(beginChoice(hard), true);
    assert.equal(chooseCategory(hard, emptyCategory), false);
    assert.equal(hard.phase, 'choosing', 'a failed choice must not strand the turn');
    finishTurn(hard, 'no-words');
    assert.equal(hard.phase, 'turnEnd', 'an empty turn can be finished safely');
  }

  const seen = new Set();
  for (let i = 0; i < 24; i += 1) {
    if (game.phase === 'ready') startTurn(game);
    seen.add(game.currentWord.category);
    recordCorrect(game);
  }
  assert.ok(seen.size > 1, 'all mode must not be limited to the saved category subset');
});

check('difficulty filter restricts the draw pool', () => {
  const game = createGame({ teamCount: 2, rounds: 1, duration: 30, difficulty: 3 });
  startTurn(game);
  assert.equal(game.currentWord.difficulty, 3);
});

check('restart creates a clean game with the same config and no carried score', () => {
  const game = createGame({ teamCount: 2, rounds: 2, duration: 45 });
  startTurn(game);
  recordCorrect(game);
  const fresh = createGame(game.config);
  assert.deepEqual(fresh.scores, [0, 0]);
  assert.equal(fresh.orderIndex, 0);
  assert.equal(fresh.usedWordIds.size, 0);
});

const failed = results.filter(r => !r.ok);
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : ` — ${r.detail}`}`);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) process.exitCode = 1;
