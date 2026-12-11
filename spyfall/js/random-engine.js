/**
 * Unbiased randomness helpers.
 * Uses crypto.getRandomValues when available and falls back to Math.random
 * only on very old browsers. Selection never uses Array.sort(() => ...).
 */

const cryptoObj = globalThis.crypto;

/**
 * Uniform integer in [0, max).
 * @param {number} max
 * @returns {number}
 */
export function randomInt(max) {
  if (!Number.isInteger(max) || max <= 0) throw new RangeError('randomInt needs a positive integer');
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const limit = Math.floor(0x100000000 / max) * max;
    const buffer = new Uint32Array(1);
    let value;
    do {
      cryptoObj.getRandomValues(buffer);
      value = buffer[0];
    } while (value >= limit);
    return value % max;
  }
  return Math.floor(Math.random() * max);
}

/**
 * Uniform choice from a non-empty array.
 * @template T
 * @param {T[]} list
 * @returns {T}
 */
export function pick(list) {
  if (!Array.isArray(list) || list.length === 0) throw new RangeError('pick needs a non-empty array');
  return list[randomInt(list.length)];
}

/**
 * Fisher–Yates shuffle, returns a copy.
 * @template T
 * @param {T[]} list
 * @returns {T[]}
 */
export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Unbiased sample of `count` distinct items.
 * @template T
 * @param {T[]} list
 * @param {number} count
 * @returns {T[]}
 */
export function sample(list, count) {
  if (count > list.length) throw new RangeError('sample count exceeds list');
  return shuffle(list).slice(0, count);
}
