/** Crypto-backed unbiased randomness for Pantomime. */
export function randomInt(max) {
  if (!Number.isInteger(max) || max <= 0) throw new RangeError('randomInt needs a positive integer');
  if (globalThis.crypto?.getRandomValues) {
    const limit = Math.floor(0x100000000 / max) * max;
    const buffer = new Uint32Array(1);
    let value;
    do {
      globalThis.crypto.getRandomValues(buffer);
      value = buffer[0];
    } while (value >= limit);
    return value % max;
  }
  return Math.floor(Math.random() * max);
}

export function pick(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[randomInt(list.length)];
}

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
