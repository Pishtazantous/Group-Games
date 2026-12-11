/**
 * Session word history.
 *
 * A session lives in JavaScript memory only. Nothing here is persisted to
 * localStorage, IndexedDB, the URL or the service worker cache, because the
 * used set reveals how many games have been played — and the selected word is
 * a secret.
 */
import { CATEGORIES, TOTAL_WORDS } from '../data/word-bank.js';
import { pick } from './random-engine.js';

/** @typedef {{ usedWordIds: Set<string>, gamesPlayed: number }} Session */

/** @returns {Session} */
export function createSession() {
  return { usedWordIds: new Set(), gamesPlayed: 0 };
}

/** @param {Session} session */
export function remainingWordCount(session) {
  return TOTAL_WORDS - session.usedWordIds.size;
}

/** @param {Session} session */
export function isSessionExhausted(session) {
  return remainingWordCount(session) <= 0;
}

/**
 * Pick a random category that still has unused words, then a random unused
 * word from it. Category repetition is allowed, word repetition is not.
 * @param {Session} session
 * @returns {{ category: import('../data/word-bank.js').Category, word: import('../data/word-bank.js').Word } | null}
 */
export function drawSecret(session) {
  const available = CATEGORIES
    .map(category => ({
      category,
      words: category.words.filter(word => !session.usedWordIds.has(word.id))
    }))
    .filter(entry => entry.words.length > 0);

  if (available.length === 0) return null;

  const entry = pick(available);
  const word = pick(entry.words);
  session.usedWordIds.add(word.id);
  session.gamesPlayed += 1;
  return { category: entry.category, word };
}

/** @param {Session} session */
export function resetSession(session) {
  session.usedWordIds.clear();
  session.gamesPlayed = 0;
}
