/**
 * SPYFALL — application controller.
 *
 * Owns the in-memory state, wires user actions to the game engine, and renders
 * the template for the current screen. Nothing secret is written to storage,
 * the URL or the console.
 */
import {
  DEFAULT_CONFIG,
  DURATION_OPTIONS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  allowedSpyCounts,
  clampSpyCount,
  validateConfig
} from './game-config.js';
import { CATEGORIES, TOTAL_WORDS } from '../data/word-bank.js';
import {
  createSession,
  drawSecret,
  isSessionExhausted,
  remainingWordCount,
  resetSession
} from './word-history.js';
import { randomInt, sample } from './random-engine.js';
import * as engine from './game-engine.js';
import * as timer from './timer.js';
import { views, privacyOverlay, esc } from './ui.js';

const appEl = document.getElementById('app');
const overlayEl = document.getElementById('overlay');
const toastEl = document.getElementById('toast');
const announceEl = document.getElementById('announce');

/* ------------------------------------------------------------------ */
/* state                                                               */
/* ------------------------------------------------------------------ */
const state = {
  screen: 'home',
  config: { ...DEFAULT_CONFIG },
  session: createSession(),
  game: null,
  remainingWords: TOTAL_WORDS,
  timerRemainingMs: DEFAULT_CONFIG.duration * 60000,
  elapsedMs: 0,
  installAvailable: false,
  privacy: false,
  privacyFrom: null,
  ui: {
    accusePick: null,
    votePhase: 'handoff',
    voteResult: null,
    voteTargetName: '',
    remindPhase: 'handoff',
    remindPlayerId: null,
    remindError: ''
  }
};

const ui = state.ui;
let lastScreen = null;
let focusAfter = null;
let toastTimer = null;
let dialogOpen = false;
let deferredInstallPrompt = null;

const resetUi = () => {
  ui.accusePick = null;
  ui.votePhase = 'handoff';
  ui.voteResult = null;
  ui.remindPhase = 'handoff';
  ui.remindPlayerId = null;
  ui.remindError = '';
};

/* ------------------------------------------------------------------ */
/* render                                                              */
/* ------------------------------------------------------------------ */
function render({ focusScreen = false } = {}) {
  const active = document.activeElement;
  const restore = active && active.dataset && active.dataset.action
    ? { action: active.dataset.action, value: active.dataset.value ?? '' }
    : null;

  const view = views[state.screen] || views.home;
  appEl.innerHTML = `<main id="screen" class="screen" tabindex="-1">${view(state)}</main>`;

  overlayEl.innerHTML = state.privacy ? privacyOverlay() : '';
  overlayEl.hidden = !state.privacy;

  const screenEl = document.getElementById('screen');

  if (state.privacy) {
    const button = overlayEl.querySelector('[data-action="privacy:continue"]');
    if (button) button.focus({ preventScroll: true });
    return;
  }

  if (focusScreen || state.screen !== lastScreen) {
    lastScreen = state.screen;
    window.scrollTo(0, 0);
    if (screenEl) setTimeout(() => screenEl.focus({ preventScroll: true }), 0);
  } else if (focusAfter) {
    const el = document.querySelector(focusAfter);
    if (el) el.focus({ preventScroll: true });
  } else if (restore) {
    const selector = restore.value !== ''
      ? `[data-action="${restore.action}"][data-value="${CSS.escape(restore.value)}"]`
      : `[data-action="${restore.action}"]`;
    const el = document.querySelector(selector);
    if (el) el.focus({ preventScroll: true });
  }
  focusAfter = null;

  if (state.screen === 'play') paintTimer();
}

/* ------------------------------------------------------------------ */
/* timer UI                                                            */
/* ------------------------------------------------------------------ */
const announced = { minute: false, critical: false };

function timerStateFor(remaining) {
  if (remaining <= 15000) return 'critical';
  if (remaining <= 60000) return 'warning';
  return 'normal';
}

function paintTimer() {
  const valueEl = document.getElementById('timerValue');
  if (!valueEl || !state.game) return;
  const total = state.game.config.duration * 60000;
  const remaining = Math.max(0, state.timerRemainingMs);
  const stateName = timerStateFor(remaining);
  valueEl.textContent = `${String(Math.floor(Math.ceil(remaining / 1000) / 60)).padStart(2, '0')}:${String(Math.ceil(remaining / 1000) % 60).padStart(2, '0')}`;
  const block = document.getElementById('timerBlock');
  if (block) block.dataset.state = stateName;
  const bar = document.getElementById('timerBar');
  if (bar) bar.style.width = `${Math.max(0, Math.min(100, (remaining / total) * 100))}%`;
}

function onTick(remaining) {
  state.timerRemainingMs = remaining;
  paintTimer();
  if (!announced.minute && remaining <= 60000 && remaining > 0) {
    announced.minute = true;
    announce('یک دقیقه باقی مانده است.');
  }
  if (!announced.critical && remaining <= 15000 && remaining > 0) {
    announced.critical = true;
    announce('۱۵ ثانیه باقی مانده است.');
  }
}

function beginTimer() {
  announced.minute = false;
  announced.critical = false;
  state.timerRemainingMs = state.game.config.duration * 60000;
  timer.start(state.game.config.duration * 60, {
    onTick,
    onExpire: () => {
      if (state.game && state.game.phase !== 'end') endGame('spies', 'timeout');
    }
  });
}

function pauseGameTimer() {
  timer.pause();
}
function resumeGameTimer() {
  if (state.game && state.game.phase === 'play') timer.resume();
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
function toast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
}

function announce(message) {
  if (announceEl) announceEl.textContent = message;
}

function dialog({ title, body, confirmLabel = 'تأیید', cancelLabel = 'انصراف', danger = false }) {
  if (dialogOpen) return Promise.resolve(false);
  dialogOpen = true;
  return new Promise(resolve => {
    const el = document.createElement('dialog');
    el.className = 'sheet';
    el.setAttribute('aria-labelledby', 'dialogTitle');
    el.innerHTML = `
      <div class="sheet-body">
        <h2 id="dialogTitle">${esc(title)}</h2>
        <p>${esc(body)}</p>
        <div class="sheet-actions">
          <button type="button" class="btn btn-secondary" data-dialog="cancel">${esc(cancelLabel)}</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-dialog="ok">${esc(confirmLabel)}</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    el.showModal();

    const finish = value => {
      if (!dialogOpen) return;
      dialogOpen = false;
      if (el.open) el.close();
      el.remove();
      resolve(value);
    };

    el.addEventListener('click', event => {
      const button = event.target.closest('[data-dialog]');
      if (button) finish(button.dataset.dialog === 'ok');
      else if (event.target === el) finish(false);
    });
    el.addEventListener('cancel', event => {
      event.preventDefault();
      finish(false);
    }, { once: true });
  });
}

function refreshSessionCounters() {
  state.remainingWords = remainingWordCount(state.session);
}

function go(screen, options = {}) {
  state.screen = screen;
  resetUi();
  render({ focusScreen: true, ...options });
}

function ensureTurnAlive() {
  const game = state.game;
  if (!game) return;
  if (game.players[game.turnIndex] && !game.players[game.turnIndex].eliminated) return;
  const next = engine.alivePlayers(game)[0];
  if (next) game.turnIndex = game.players.findIndex(player => player.id === next.id);
}

/* ------------------------------------------------------------------ */
/* game flow                                                           */
/* ------------------------------------------------------------------ */
function startGame() {
  const validation = validateConfig(state.config);
  if (!validation.ok) {
    toast(validation.message);
    return;
  }
  if (isSessionExhausted(state.session)) {
    toast('همه‌ی واژه‌های این نشست استفاده شده‌اند. نشست جدید بساز.');
    return;
  }

  const secret = drawSecret(state.session);
  if (!secret) {
    toast('واژه‌ی آزادی باقی نمانده است.');
    return;
  }
  refreshSessionCounters();

  const allIds = Array.from({ length: state.config.playerCount }, (_, i) => i + 1);
  const spyIds = sample(allIds, state.config.spyCount);
  // Four-digit, crypto-random retrieval code shared only with agents on their reveal card.
  const reminderCode = String(1000 + randomInt(9000));

  state.game = engine.createGame({
    config: state.config,
    category: secret.category,
    word: secret.word,
    spyIds,
    reminderCode
  });
  resetUi();
  state.timerRemainingMs = state.config.duration * 60000;
  announced.minute = false;
  announced.critical = false;
  go('summary');
}

function beginDistribution() {
  if (!state.game) return;
  state.game.phase = 'handoff';
  state.game.handoffIndex = 0;
  state.game.revealed = false;
  go('handoff');
}

function startGameplay() {
  state.game.phase = 'play';
  state.game.startedAt = Date.now();
  state.elapsedMs = 0;
  go('play');
  beginTimer();
}

function endGame(winner, reason) {
  if (!state.game || state.game.result) return;
  state.elapsedMs = state.game.startedAt ? Date.now() - state.game.startedAt : timer.elapsedMs();
  engine.finishGame(state.game, winner, reason);
  timer.stop();
  state.privacy = false;
  state.ui.votePhase = 'handoff';
  state.screen = 'end';
  render({ focusScreen: true });
  announce(winner === 'agents' ? 'مأموران پیروز شدند.' : 'جاسوس‌ها موفق شدند.');
}

/* ------------------------------------------------------------------ */
/* actions                                                             */
/* ------------------------------------------------------------------ */
function stepPlayerCount(delta) {
  const next = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, state.config.playerCount + delta));
  if (next === state.config.playerCount) return;
  state.config.playerCount = next;
  state.config.spyCount = clampSpyCount(next, state.config.spyCount);
  render();
}

function stepDuration(delta) {
  const index = DURATION_OPTIONS.indexOf(state.config.duration);
  const next = DURATION_OPTIONS[Math.min(DURATION_OPTIONS.length - 1, Math.max(0, index + delta))];
  if (!next || next === state.config.duration) return;
  state.config.duration = next;
  render();
}

function stepSpyCount(delta) {
  const allowed = allowedSpyCounts(state.config.playerCount);
  const index = allowed.indexOf(state.config.spyCount);
  const next = allowed[Math.min(allowed.length - 1, Math.max(0, index + delta))];
  if (!next || next === state.config.spyCount) return;
  state.config.spyCount = next;
  render();
}

const normalizeReminderCode = value => String(value)
  .replace(/[\u06F0-\u06F9]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
  .replace(/[\u0660-\u0669]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
  .replace(/[^0-9]/g, '');

const actions = {
  'nav:home': () => {
    timer.stop();
    state.game = null;
    resetUi();
    go('home');
  },
  'nav:setup': () => {
    refreshSessionCounters();
    go('setup');
  },
  'nav:rules': () => {
    state.rulesBack = state.screen;
    state.screen = 'rules';
    render({ focusScreen: true });
  },
  'nav:back': () => {
    if (state.screen === 'rules') {
      state.screen = state.rulesBack || 'home';
      render({ focusScreen: true });
      return;
    }
    if (state.screen === 'setup') {
      go('home');
      return;
    }
    if (state.screen === 'accuse') {
      actions['nav:play']();
      return;
    }
    go('home');
  },
  'nav:play': () => {
    if (!state.game || state.game.phase === 'end') {
      go('home');
      return;
    }
    state.screen = 'play';
    resetUi();
    ensureTurnAlive();
    render({ focusScreen: true });
    if (state.game.phase === 'play') resumeGameTimer();
  },

  'config:players:dec': () => stepPlayerCount(-1),
  'config:players:inc': () => stepPlayerCount(1),
  'config:duration:dec': () => stepDuration(-1),
  'config:duration:inc': () => stepDuration(1),
  'config:spies:dec': () => stepSpyCount(-1),
  'config:spies:inc': () => stepSpyCount(1),

  'game:start': startGame,
  'distribution:begin': beginDistribution,

  'reveal:open': () => {
    state.game.revealed = false;
    state.screen = 'reveal';
    render({ focusScreen: true });
  },
  'reveal:flip': () => {
    if (!state.game || state.game.revealed) return;
    state.game.revealed = true;
    focusAfter = '[data-action="reveal:hide"]';
    render();
    announce('نقش نمایش داده شد. بعد از دیدن، آن را پنهان کن.');
  },
  'reveal:hide': () => {
    const game = state.game;
    game.revealed = false;
    if (game.handoffIndex + 1 < game.players.length) {
      game.handoffIndex += 1;
      go('handoff');
    } else {
      startGameplay();
    }
  },

  'play:nextTurn': () => {
    if (!state.game) return;
    engine.advanceTurn(state.game);
    render({ focusScreen: false });
    announce(`نوبت بازیکن ${engine.currentPlayer(state.game).id}`);
  },
  'play:endSession': async () => {
    const okay = await dialog({
      title: 'پایان بازی',
      body: 'بازی فعلی بدون نتیجه رها شود و به خانه برگردیم؟',
      confirmLabel: 'پایان بازی',
      cancelLabel: 'ادامه بازی',
      danger: true
    });
    if (!okay) return;
    timer.stop();
    state.game = null;
    resetUi();
    go('home');
  },

  'accuse:open': () => {
    pauseGameTimer();
    ui.accusePick = null;
    state.screen = 'accuse';
    render({ focusScreen: true });
  },
  'accuse:pick': value => {
    ui.accusePick = Number(value);
    render();
  },
  'accuse:confirm': async () => {
    if (!ui.accusePick) return;
    const targetId = ui.accusePick;
    const okay = await dialog({
      title: 'ثبت اتهام',
      body: `آیا به جاسوسی بازیکن ${targetId} مشکوکی؟`,
      confirmLabel: 'ثبت اتهام',
      cancelLabel: 'انصراف',
      danger: true
    });
    if (!okay) return;
    const game = state.game;
    game.accusationTarget = targetId;
    game.votes = [];
    game.voteIndex = 0;
    ui.votePhase = 'handoff';
    state.screen = 'vote';
    render({ focusScreen: true });
    announce(`رأی‌گیری درباره بازیکن ${targetId} آغاز شد.`);
  },

  'vote:ballot': () => {
    ui.votePhase = 'ballot';
    render({ focusScreen: true });
  },
  'vote:cast': value => {
    const game = state.game;
    const voters = engine.alivePlayers(game);
    const voter = voters[game.voteIndex];
    if (!voter) return;
    engine.recordVote(game, voter.id, value === 'yes');
    game.voteIndex += 1;

    if (game.voteIndex < voters.length) {
      ui.votePhase = 'handoff';
      render({ focusScreen: true });
      return;
    }

    const tally = engine.tallyVotes(game);
    game.votingRounds += 1;
    const targetId = game.accusationTarget;
    let result = { ...tally, targetId, passed: tally.passed, role: null, gameOver: false };

    if (tally.passed) {
      const target = engine.eliminatePlayer(game, targetId);
      result.role = target ? target.role : null;
      if (engine.allSpiesCaught(game)) {
        endGame('agents', 'caught');
        return;
      }
      ensureTurnAlive();
    }

    ui.voteResult = result;
    ui.votePhase = 'result';
    render({ focusScreen: true });
  },
  'vote:done': () => {
    if (!state.game) return;
    if (state.game.phase === 'end') {
      render({ focusScreen: true });
      return;
    }
    state.screen = 'play';
    resetUi();
    ensureTurnAlive();
    render({ focusScreen: true });
    resumeGameTimer();
  },

  'remind:open': () => {
    pauseGameTimer();
    ui.remindPhase = 'handoff';
    ui.remindError = '';
    state.screen = 'remind';
    render({ focusScreen: true });
  },
  'remind:ready': () => {
    ui.remindPhase = 'code';
    ui.remindError = '';
    focusAfter = '[data-remind-code]';
    render({ focusScreen: true });
  },
  'remind:verify': () => {
    if (!state.game) return;
    const input = document.querySelector('[data-remind-code]');
    const entered = normalizeReminderCode(input ? input.value : '');
    if (entered.length === 4 && entered === state.game.reminderCode) {
      ui.remindPhase = 'show';
      ui.remindError = '';
      render({ focusScreen: true });
      return;
    }
    ui.remindPhase = 'code';
    ui.remindError = entered.length === 0
      ? 'کد یادآوری را وارد کن.'
      : 'کد درست نیست. کارت مأمور را دوباره برای کد بررسی کن.';
    focusAfter = '[data-remind-code]';
    render();
    toast(ui.remindError);
  },
  'remind:hide': () => {
    actions['nav:play']();
  },

  'spywin:declare': async () => {
    if (!state.game || state.game.phase === 'end') return;
    const okay = await dialog({
      title: 'ثبت برد جاسوس',
      body: 'آیا جاسوس واژه‌ی مخفی را شفاهی و درست اعلام کرده است؟ با تأیید، بازی با برد جاسوس‌ها تمام می‌شود.',
      confirmLabel: 'بله، ثبت برد',
      cancelLabel: 'انصراف'
    });
    if (!okay) return;
    endGame('spies', 'guess');
  },

  'session:end': async () => {
    const okay = await dialog({
      title: 'پایان نشست',
      body: 'تاریخچه‌ی واژه‌های این نشست پاک می‌شود و همه‌ی ۵۰۰ واژه دوباره در دسترس قرار می‌گیرند.',
      confirmLabel: 'پایان نشست',
      cancelLabel: 'انصراف',
      danger: true
    });
    if (!okay) return;
    resetSession(state.session);
    refreshSessionCounters();
    render();
  },
  'session:new': () => {
    resetSession(state.session);
    refreshSessionCounters();
    toast('نشست جدید ساخته شد. همه‌ی واژه‌ها آزادند.');
    render();
  },
  'end:playAgain': () => {
    timer.stop();
    state.game = null;
    resetUi();
    refreshSessionCounters();
    go('setup');
  },
  'end:newSession': () => {
    timer.stop();
    state.game = null;
    resetUi();
    resetSession(state.session);
    refreshSessionCounters();
    go('home');
  },

  'app:install': async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch (_) {
        /* ignore */
      }
      deferredInstallPrompt = null;
      state.installAvailable = false;
      render();
      return;
    }
    toast('از منوی مرورگر «افزودن به صفحه‌ی اصلی» را بزن.');
  },

  'privacy:continue': () => {
    state.privacy = false;
    overlayEl.hidden = true;
    const from = state.privacyFrom;
    state.privacyFrom = null;
    if (from === 'reveal') {
      state.game.revealed = false;
      state.screen = 'handoff';
      render({ focusScreen: true });
      return;
    }
    if (from) state.screen = from;
    render({ focusScreen: true });
    if (state.screen === 'play') resumeGameTimer();
  },

  noop: () => {}
};

async function handleAction(action, value, trigger) {
  const handler = actions[action];
  if (!handler) return;
  if (trigger && trigger.disabled) return;
  await handler(value, trigger);
}

/* ------------------------------------------------------------------ */
/* events                                                              */
/* ------------------------------------------------------------------ */
document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  handleAction(trigger.dataset.action, trigger.dataset.value ?? '', trigger);
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  if (!event.target.matches || !event.target.matches('[data-remind-code]')) return;
  event.preventDefault();
  handleAction('remind:verify');
});

/* ------------------------------------------------------------------ */
/* privacy                                                             */
/* ------------------------------------------------------------------ */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state.game && state.game.phase !== 'end' && state.screen !== 'end') {
      state.privacy = true;
      state.privacyFrom = state.screen;
      if (state.game.revealed) state.game.revealed = false;
      timer.pause();
      const screenEl = document.getElementById('screen');
      if (screenEl) screenEl.innerHTML = '';
    }
  } else if (state.privacy) {
    render();
  }
});

/* ------------------------------------------------------------------ */
/* PWA                                                                 */
/* ------------------------------------------------------------------ */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  state.installAvailable = true;
  if (state.screen === 'home') render();
});

/* ------------------------------------------------------------------ */
/* boot                                                               */
/* ------------------------------------------------------------------ */
refreshSessionCounters();
render({ focusScreen: true });

/**
 * QA-only handle. Importable from the page in automated tests; it is not
 * attached to window and never logs secrets.
 */
/* Leaving mid-session loses the in-memory round: warn the players. */
const ACTIVE_SCREENS = new Set(['summary', 'handoff', 'reveal', 'play', 'accuse', 'vote', 'remind']);
window.addEventListener('beforeunload', event => {
  if (state.game && ACTIVE_SCREENS.has(state.screen)) {
    event.preventDefault();
    event.returnValue = '';
  }
});

export const __test = {
  state,
  forceTimerExpire: () => timer.forceExpire(),
  go
};
