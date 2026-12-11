/**
 * Countdown timer.
 *
 * Keeps the authoritative end timestamp so pausing/resuming never drifts.
 * The app owns the UI; this module only calls the callbacks it is given.
 */

const TICK_MS = 250;

/** @type {{
 *   totalMs: number,
 *   endsAt: number,
 *   remainingMs: number,
 *   running: boolean,
 *   intervalId: number|null,
 *   onTick: ((remainingMs: number, totalMs: number) => void)|null,
 *   onExpire: (() => void)|null
 * }} */
const state = {
  totalMs: 0,
  endsAt: 0,
  remainingMs: 0,
  running: false,
  intervalId: null,
  onTick: null,
  onExpire: null
};

function clearIntervalSafe() {
  if (state.intervalId !== null) {
    window.clearInterval(state.intervalId);
    state.intervalId = null;
  }
}

function tick() {
  if (!state.running) return;
  const remaining = Math.max(0, state.endsAt - Date.now());
  state.remainingMs = remaining;
  if (state.onTick) state.onTick(remaining, state.totalMs);
  if (remaining <= 0) {
    stop({ keepRemaining: true });
    if (state.onExpire) state.onExpire();
  }
}

/**
 * Start a fresh countdown.
 * @param {number} durationSeconds
 * @param {{ onTick?: (remainingMs: number, totalMs: number) => void, onExpire?: () => void }} [callbacks]
 */
export function start(durationSeconds, { onTick, onExpire } = {}) {
  clearIntervalSafe();
  state.totalMs = Math.round(durationSeconds * 1000);
  state.remainingMs = state.totalMs;
  state.endsAt = Date.now() + state.totalMs;
  state.running = true;
  state.onTick = onTick || null;
  state.onExpire = onExpire || null;
  state.intervalId = window.setInterval(tick, TICK_MS);
  if (state.onTick) state.onTick(state.totalMs, state.totalMs);
}

export function pause() {
  if (!state.running) return;
  state.remainingMs = Math.max(0, state.endsAt - Date.now());
  state.running = false;
  clearIntervalSafe();
}

export function resume() {
  if (state.running || state.remainingMs <= 0) return;
  state.endsAt = Date.now() + state.remainingMs;
  state.running = true;
  state.intervalId = window.setInterval(tick, TICK_MS);
}

export function stop({ keepRemaining = true } = {}) {
  clearIntervalSafe();
  if (!keepRemaining) state.remainingMs = 0;
  state.running = false;
}

export function reset() {
  clearIntervalSafe();
  state.totalMs = 0;
  state.remainingMs = 0;
  state.endsAt = 0;
  state.running = false;
  state.onTick = null;
  state.onExpire = null;
}

export const isRunning = () => state.running;
export const remainingMs = () => (state.running ? Math.max(0, state.endsAt - Date.now()) : state.remainingMs);
export const totalMs = () => state.totalMs;

/** Elapsed seconds of the countdown (used for the end screen). */
export const elapsedMs = () => Math.max(0, state.totalMs - remainingMs());

/** QA helper: expire immediately without waiting for a real countdown. */
export function forceExpire() {
  state.remainingMs = 0;
  state.running = false;
  clearIntervalSafe();
  if (state.onTick) state.onTick(0, state.totalMs);
  if (state.onExpire) state.onExpire();
}
