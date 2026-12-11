/**
 * Pantomime turn timer — timestamp based, so throttled tabs and sleeping
 * devices still resolve to the correct remaining time.
 */
let tickId = null;

const t = {
  totalMs: 0,
  endAt: 0,
  remainingMs: 0,
  running: false,
  onTick: null,
  onExpire: null
};

function clear() {
  if (tickId !== null) {
    window.clearInterval(tickId);
    tickId = null;
  }
}

function tick() {
  if (!t.running) return;
  t.remainingMs = Math.max(0, t.endAt - Date.now());
  if (t.onTick) t.onTick(t.remainingMs, t.totalMs);
  if (t.remainingMs <= 0) {
    clear();
    t.running = false;
    if (t.onExpire) t.onExpire();
  }
}

export function start(totalMs, { onTick, onExpire } = {}) {
  clear();
  t.totalMs = totalMs;
  t.remainingMs = totalMs;
  t.endAt = Date.now() + totalMs;
  t.running = true;
  t.onTick = onTick || null;
  t.onExpire = onExpire || null;
  tickId = window.setInterval(tick, 200);
  if (t.onTick) t.onTick(totalMs, totalMs);
}

export function pause() {
  if (!t.running) return;
  t.remainingMs = Math.max(0, t.endAt - Date.now());
  t.running = false;
  clear();
}

export function resume() {
  if (t.running || t.remainingMs <= 0) return;
  t.endAt = Date.now() + t.remainingMs;
  t.running = true;
  tickId = window.setInterval(tick, 200);
}

export function stop(keepRemaining = true) {
  clear();
  if (!keepRemaining) t.remainingMs = 0;
  t.running = false;
}

/** Recompute immediately (used when the tab becomes visible again). */
export function sync() {
  tick();
}

export const currentRemaining = () => (t.running ? Math.max(0, t.endAt - Date.now()) : t.remainingMs);
export const currentTotal = () => t.totalMs;
export const isRunning = () => t.running;

export function forceExpire() {
  t.remainingMs = 0;
  t.running = false;
  clear();
  if (t.onTick) t.onTick(0, t.totalMs);
  if (t.onExpire) t.onExpire();
}
