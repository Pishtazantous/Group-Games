/**
 * User-selected configuration. Only player count, duration and spy count are
 * chosen here; category, word and spies are randomised later.
 */

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 20;
export const DURATION_OPTIONS = [5, 6, 7, 8, 9, 10];
export const DEFAULT_CONFIG = Object.freeze({ playerCount: 6, duration: 8, spyCount: 1 });

/**
 * Spy counts allowed for a player count, keeping at least two agents.
 * 3–6 → 1 · 7–9 → 1–2 · 10–14 → 1–3 · 15–20 → 1–4
 * @param {number} playerCount
 * @returns {number[]}
 */
export function allowedSpyCounts(playerCount) {
  if (playerCount <= 6) return [1];
  if (playerCount <= 9) return [1, 2];
  if (playerCount <= 14) return [1, 2, 3];
  return [1, 2, 3, 4];
}

/**
 * Clamp an invalid spy count to the highest allowed value.
 * @param {number} playerCount
 * @param {number} spyCount
 */
export function clampSpyCount(playerCount, spyCount) {
  const allowed = allowedSpyCounts(playerCount);
  return allowed.includes(spyCount) ? spyCount : allowed[allowed.length - 1];
}

/**
 * @param {{ playerCount: number, duration: number, spyCount: number }} config
 * @returns {{ ok: true } | { ok: false, field: string, message: string }}
 */
export function validateConfig(config) {
  if (!Number.isInteger(config.playerCount) || config.playerCount < MIN_PLAYERS || config.playerCount > MAX_PLAYERS) {
    return { ok: false, field: 'playerCount', message: 'تعداد بازیکنان باید بین ۳ تا ۲۰ نفر باشد.' };
  }
  if (!DURATION_OPTIONS.includes(config.duration)) {
    return { ok: false, field: 'duration', message: 'زمان بازی را از گزینه‌های موجود انتخاب کن.' };
  }
  if (!allowedSpyCounts(config.playerCount).includes(config.spyCount)) {
    return { ok: false, field: 'spyCount', message: 'تعداد جاسوس‌ها برای این تعداد بازیکن مجاز نیست.' };
  }
  if (config.playerCount - config.spyCount < 2) {
    return { ok: false, field: 'spyCount', message: 'باید دست‌کم دو مأمور در بازی بمانند.' };
  }
  return { ok: true };
}
