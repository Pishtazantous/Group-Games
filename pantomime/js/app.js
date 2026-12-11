/**
 * Pantomime controller — configuration, team setup, turn flow, scoring,
 * timestamp-based timer and results. All rules live in engine.js.
 */
import { CATEGORIES } from './data.js';
import { LIMITS, defaultConfig, normalizeConfig, validateConfig, createGame, startTurn, beginChoice, chooseCategory, availableCategories, recordCorrect, recordSkip, finishTurn, nextTurn, currentTurn, totalTurns } from './engine.js';
import { views, CATEGORY_PAGE_SIZE } from './ui.js';
import * as timer from './timer.js';

const VIEW = document.getElementById('view');
const TOAST = document.getElementById('toast');
const RULES_DIALOG = document.getElementById('rulesDialog');
const CONFIG_KEY = 'pantomime.config.v1';

const state = {
  screen: 'setup',
  setupStep: 1,
  activeTeam: 0,
  categoryChoices: [],
  categoryPage: 0,
  choicePage: 0,
  config: loadConfig(),
  game: null,
  errors: [],
  timerRemainingMs: 0,
  timerTotalMs: 0,
  busy: false,
  feedback: null
};

let lastScreen = null;
let focusSelector = null;

function loadConfig() {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return defaultConfig();
    return normalizeConfig(JSON.parse(raw));
  } catch {
    return defaultConfig();
  }
}

let saveTimeout = null;
function saveConfig() {
  window.clearTimeout(saveTimeout);
  saveTimeout = window.setTimeout(() => {
    try { localStorage.setItem(CONFIG_KEY, JSON.stringify(state.config)); } catch { /* ignore */ }
  }, 220);
}

function toast(message) {
  if (!TOAST) return;
  TOAST.textContent = message;
  TOAST.classList.add('is-visible');
  window.clearTimeout(toast._t);
  toast._t = window.setTimeout(() => TOAST.classList.remove('is-visible'), 2200);
}

function render({ focusScreen = false, focus = null } = {}) {
  const active = document.activeElement;
  const restore = active && active.dataset && active.dataset.action && active.tagName === 'INPUT'
    ? { action: active.dataset.action, team: active.dataset.team, player: active.dataset.player }
    : null;

  const view = views[state.screen] || views.setup;
  VIEW.innerHTML = view(state);
  document.body.dataset.screen = state.screen;

  if (state.screen !== 'active') timer.stop();

  if (focusScreen || state.screen !== lastScreen) {
    lastScreen = state.screen;
    window.scrollTo(0, 0);
    VIEW.focus({ preventScroll: true });
  } else if (focus) {
    document.querySelector(focus)?.focus({ preventScroll: true });
  } else if (restore) {
    const selector = `[data-action="${restore.action}"][data-team="${restore.team}"][data-player="${restore.player}"]`;
    document.querySelector(selector)?.focus({ preventScroll: true });
  } else if (focusSelector) {
    document.querySelector(focusSelector)?.focus({ preventScroll: true });
  }
  focusSelector = null;

  if (state.screen === 'active') paintTimer();
}

/* ------------------------------------------------------------------ timer */
function paintTimer() {
  const value = document.getElementById('timerValue');
  if (!value) return;
  const remaining = Math.max(0, state.timerRemainingMs);
  const totalSeconds = Math.ceil(remaining / 1000);
  value.textContent = `${String(Math.floor(totalSeconds / 60)).padStart(2, '0')}:${String(totalSeconds % 60).padStart(2, '0')}`;
  const bar = document.getElementById('timerBar');
  if (bar) bar.style.width = `${Math.max(0, Math.min(100, (remaining / Math.max(1, state.timerTotalMs)) * 100))}%`;
  const block = document.getElementById('timerBlock');
  if (block) {
    block.dataset.state = remaining <= 5000 ? 'critical' : remaining <= 10000 ? 'warning' : 'normal';
  }
}

function beginTimer() {
  state.timerTotalMs = state.config.duration * 1000;
  state.timerRemainingMs = state.timerTotalMs;
  timer.start(state.timerTotalMs, {
    onTick(remaining, total) {
      state.timerRemainingMs = remaining;
      state.timerTotalMs = total;
      paintTimer();
    },
    onExpire() {
      if (!state.game || state.screen !== 'active') return;
      endTurn('زمان تمام شد');
    }
  });
}

function endTurn(message) {
  if (!state.game || state.screen !== 'active') return;
  timer.stop(false);
  finishTurn(state.game, 'timer');
  state.screen = 'turnEnd';
  render({ focusScreen: true });
  if (message) toast(message);
  const turn = currentTurn(state.game);
  announce(`نوبت ${state.game.config.teams[turn.teamIndex].name} با ${state.game.turn.correct} پاسخ درست تمام شد.`);
}

function announce(message) {
  const el = document.getElementById('announce');
  if (el) el.textContent = message;
}

/* ------------------------------------------------------------------ flow */
function prepareTurn() {
  const turn = currentTurn(state.game);
  if (!turn) { state.screen = 'end'; return; }
  const ok = state.game.config.categoryMode === 'turn'
    ? beginChoice(state.game)
    : startTurn(state.game);
  if (!ok) {
    state.screen = 'end';
    state.game.phase = 'end';
    state.game.result = { winners: [], max: 0, tie: true, teams: state.game.scores.slice() };
    return;
  }
  state.screen = 'handoff';
}

function startGame() {
  const validation = validateConfig(state.config);
  if (!validation.ok) {
    state.errors = validation.problems;
    render({ focusScreen: true });
    announce(validation.problems[0]);
    return;
  }
  state.errors = [];
  state.game = createGame(state.config);
  try { localStorage.setItem(CONFIG_KEY, JSON.stringify(state.config)); } catch { /* ignore */ }
  state.screen = 'intro';
  render({ focusScreen: true });
}

function syncTeamCount() {
  const count = state.config.teams.length;
  state.config.teamCount = count;
}

/* ------------------------------------------------------------------ actions */
function stepConfig(key, options, direction) {
  const currentIndex = options.findIndex(option => option === state.config[key]);
  const nextIndex = Math.min(options.length - 1, Math.max(0, currentIndex + direction));
  if (currentIndex < 0 || nextIndex === currentIndex) return;
  state.config[key] = options[nextIndex];
  saveConfig();
  render();
}

const actions = {
  'teams:more': () => {
    if (state.config.teams.length >= 4) return;
    const index = state.config.teams.length;
    const palettes = ['تیم آبی', 'تیم طلایی', 'تیم سبز', 'تیم بنفش'];
    state.config.teams.push({ name: palettes[index], players: ['بازیکن ۱', 'بازیکن ۲'] });
    state.activeTeam = index;
    syncTeamCount();
    saveConfig();
    render();
  },
  'teams:less': () => {
    if (state.config.teams.length <= 2) return;
    state.config.teams.pop();
    state.activeTeam = Math.min(state.activeTeam, state.config.teams.length - 1);
    syncTeamCount();
    saveConfig();
    render();
  },
  'team:focus': value => {
    const index = Number(value);
    if (!state.config.teams[index]) return;
    state.activeTeam = index;
    render();
  },
  'setup:step': value => {
    const step = Number(value);
    if (![1, 2, 3, 4].includes(step)) return;
    state.setupStep = step;
    if (step === 4) state.categoryPage = 0;
    state.errors = [];
    render({ focusScreen: true });
  },
  'team:addPlayer': (value, el) => {
    const team = Number(el.dataset.team);
    const players = state.config.teams[team].players;
    if (players.length >= 6) return;
    players.push(`بازیکن ${players.length + 1}`);
    saveConfig();
    focusSelector = `[data-action="team:player"][data-team="${team}"][data-player="${players.length - 1}"]`;
    render();
  },
  'team:removePlayer': (value, el) => {
    const team = Number(el.dataset.team);
    const player = Number(el.dataset.player);
    const players = state.config.teams[team].players;
    if (players.length <= 1) { toast('هر تیم دست‌کم یک بازیکن لازم دارد'); return; }
    players.splice(player, 1);
    saveConfig();
    render();
  },
  'config:duration:dec': () => stepConfig('duration', LIMITS.durations, -1),
  'config:duration:inc': () => stepConfig('duration', LIMITS.durations, 1),
  'config:rounds:dec': () => stepConfig('rounds', LIMITS.rounds, -1),
  'config:rounds:inc': () => stepConfig('rounds', LIMITS.rounds, 1),
  'config:difficulty:dec': () => stepConfig('difficulty', LIMITS.difficultyOptions, -1),
  'config:difficulty:inc': () => stepConfig('difficulty', LIMITS.difficultyOptions, 1),
  'config:skips:dec': () => stepConfig('skips', Array.from({ length: LIMITS.maxSkips + 1 }, (_, index) => index), -1),
  'config:skips:inc': () => stepConfig('skips', Array.from({ length: LIMITS.maxSkips + 1 }, (_, index) => index), 1),
  'config:categoryMode': value => {
    if (!['all', 'turn'].includes(value)) return;
    state.config.categoryMode = value;
    state.categoryPage = 0;
    saveConfig();
    render();
  },
  'config:categoryPage': value => {
    const pages = Math.max(1, Math.ceil(CATEGORIES.length / CATEGORY_PAGE_SIZE));
    const next = Math.min(pages - 1, Math.max(0, state.categoryPage + Number(value)));
    if (next === state.categoryPage) return;
    state.categoryPage = next;
    render();
  },
  'category:page': value => {
    const pages = Math.max(1, Math.ceil(state.categoryChoices.length / CATEGORY_PAGE_SIZE));
    const next = Math.min(pages - 1, Math.max(0, state.choicePage + Number(value)));
    if (next === state.choicePage) return;
    state.choicePage = next;
    render();
  },
  'config:category': (value, el) => {
    const id = value;
    const selected = state.config.categories.includes(id);
    if (selected && state.config.categories.length === 1) {
      toast('دست‌کم یک دسته باید انتخاب بماند');
      return;
    }
    state.config.categories = selected
      ? state.config.categories.filter(category => category !== id)
      : [...state.config.categories, id];
    saveConfig();
    render();
  },

  'game:start': startGame,
  'game:begin': () => {
    prepareTurn();
    if (state.screen === 'handoff') render({ focusScreen: true });
  },
  'game:ready': () => {
    if (state.game && state.game.phase === 'choosing') {
      state.categoryChoices = availableCategories(state.game);
      state.choicePage = 0;
      if (!state.categoryChoices.length) {
        finishTurn(state.game, 'no-words');
        state.screen = 'turnEnd';
        render({ focusScreen: true });
        toast('برای دسته‌های انتخابی واژه‌ای باقی نمانده است.');
        return;
      }
      state.screen = 'category';
      render({ focusScreen: true });
      return;
    }
    state.screen = 'reveal';
    render({ focusScreen: true });
  },
  'category:choose': value => {
    if (!state.game) return;
    const ok = chooseCategory(state.game, value);
    if (!ok) { toast('این دسته در دسترس نیست'); return; }
    state.screen = 'reveal';
    render({ focusScreen: true });
  },
  'game:beginTurn': () => {
    state.screen = 'active';
    render({ focusScreen: true });
    beginTimer();
  },
  'game:backSetup': () => {
    timer.stop();
    state.game = null;
    state.screen = 'setup';
    state.setupStep = 1;
    state.activeTeam = 0;
    state.categoryPage = 0;
    state.choicePage = 0;
    state.errors = [];
    render({ focusScreen: true });
  },
  'game:restart': () => {
    if (!state.game) return;
    state.game = createGame(state.game.config);
    state.screen = 'intro';
    render({ focusScreen: true });
  },

  'turn:correct': () => {
    if (!state.game || state.screen !== 'active' || state.busy) return;
    state.busy = true;
    const result = recordCorrect(state.game);
    if (!result.ok) { state.busy = false; return; }
    announce(`یک امتیاز برای ${state.game.config.teams[currentTurn(state.game).teamIndex].name}`);
    state.feedback = 'correct';
    render();
    window.setTimeout(() => {
      state.busy = false;
      state.feedback = null;
      if (state.screen === 'active') render();
    }, 240);
  },
  'turn:skip': () => {
    if (!state.game || state.screen !== 'active' || state.busy) return;
    state.busy = true;
    const result = recordSkip(state.game);
    if (!result.ok) {
      state.busy = false;
      if (result.reason === 'limit') toast('سهمیه‌ی رد کردن این نوبت تمام شد');
      render();
      return;
    }
    state.feedback = 'skip';
    render();
    window.setTimeout(() => {
      state.busy = false;
      state.feedback = null;
      if (state.screen === 'active') render();
    }, 200);
  },
  'turn:end': () => endTurn(),
  'turn:next': () => {
    if (!state.game) return;
    const next = nextTurn(state.game);
    if (next === 'end') { state.screen = 'end'; render({ focusScreen: true }); return; }
    prepareTurn();
    render({ focusScreen: true });
  },
  'turn:toEnd': () => {
    if (!state.game) return;
    nextTurn(state.game);
    state.screen = state.game.phase === 'end' ? 'end' : 'turnEnd';
    render({ focusScreen: true });
  }
};

VIEW.addEventListener('click', event => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger || trigger.tagName === 'INPUT') return;
  const handler = actions[trigger.dataset.action];
  if (handler) handler(trigger.dataset.value ?? '', trigger);
});

VIEW.addEventListener('input', event => {
  const target = event.target;
  if (!target.dataset || !target.dataset.action) return;
  if (target.dataset.action === 'team:name') {
    state.config.teams[Number(target.dataset.team)].name = target.value;
    saveConfig();
  } else if (target.dataset.action === 'team:player') {
    state.config.teams[Number(target.dataset.team)].players[Number(target.dataset.player)] = target.value;
    saveConfig();
  }
});

VIEW.addEventListener('change', event => {
  const target = event.target;
  if (target.dataset && target.dataset.action === 'config:penalty') {
    state.config.penalty = target.checked;
    saveConfig();
    render();
  }
});

RULES_DIALOG?.addEventListener('click', event => {
  if (event.target === RULES_DIALOG) RULES_DIALOG.close();
});

window.addEventListener('beforeunload', event => {
  if (state.game && !['setup', 'intro', 'end'].includes(state.screen)) {
    event.preventDefault();
    event.returnValue = '';
  }
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.screen === 'active') {
    timer.sync();
    paintTimer();
  }
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});
  });
}

render({ focusScreen: true });

/* Test-only handle used by the CDP scenario suite; no secrets are serialized. */
export const __test = { state };
