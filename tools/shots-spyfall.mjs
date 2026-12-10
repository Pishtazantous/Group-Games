/** Walk a full Spyfall round and capture each screen. */
import { launch } from './browser.mjs';
import { mkdirSync } from 'node:fs';

const BASE = 'http://127.0.0.1:8787';
const OUT = 'shots';
mkdirSync(OUT, { recursive: true });

const names = ['سارا', 'رضا', 'مینا', 'علی', 'نگار', 'بابک'];
const session = await launch({ width: 390, height: 844 });
const shot = async (n, o) => console.log('shot', await session.shot(`${OUT}/${n}.png`, o));
const has = sel => session.eval(`!!document.querySelector(${JSON.stringify(sel)})`);

try {
  await session.goto(`${BASE}/spyfall/`);
  await session.eval('localStorage.clear()');
  await session.goto(`${BASE}/spyfall/`);

  await session.click('[data-act="cat"][data-id="food"]');
  await session.click('[data-act="cat"][data-id="animals"]');
  await session.click('#hintToggle');
  await shot('spyfall-01-setup', { fullPage: true });

  await session.eval(`(() => {
    const names = ${JSON.stringify(names)};
    [...document.querySelectorAll('[data-name]')].forEach((el, i) => {
      el.value = names[i]; el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  })()`);

  await session.click('[data-act="start"]');
  await shot('spyfall-02-reveal-closed');

  let word = null, spySeen = false;
  for (let i = 0; i < 6; i++) {
    await session.click('.dossier');
    const shown = await session.text('.dplace');
    if (shown === 'جاسوس' && !spySeen) { spySeen = true; await shot('spyfall-03-reveal-spy'); }
    else if (shown !== 'جاسوس' && !word) { word = shown; await shot('spyfall-03-reveal-agent'); }
    await session.click('[data-act="reveal-next"]');
  }
  console.log('agent word:', word, '| spy card captured:', spySeen);

  await session.wait(350);
  await shot('spyfall-04-play');
  const playText = (await session.text('#screen')).replace(/\s+/g, ' ');
  if (playText.includes('گفت‌وگو') || await has('.places')) throw new Error('play screen still shows chat or place list');

  await session.click('[data-act="to-accuse"]');
  await shot('spyfall-05-accuse-pick');
  await session.click('.target');
  await session.click('[data-act="accuse-begin"]');
  await session.click('[data-act="accuse-vote-ready"]');
  await shot('spyfall-06-accuse-ballot');
  for (let i = 0; i < 6; i++) {
    if (i > 0) await session.click('[data-act="accuse-vote-ready"]');
    await session.click('[data-act="accuse-vote"][data-id="no"]');
  }
  await shot('spyfall-07-accuse-result');
  if (await has('[data-act="accuse-done"]')) await session.click('[data-act="accuse-done"]');

  if (await has('[data-act="to-guess"]')) {
    await session.click('[data-act="to-guess"]');
    await session.click('[data-act="guess-ready"]');
    await shot('spyfall-08-guess-list');
    await session.eval(`(() => {
      const i = document.querySelector('#guessSearch');
      i.value = 'پ'; i.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await shot('spyfall-09-guess-search');
    await session.eval(`(() => {
      const w = ${JSON.stringify(word)};
      const btn = [...document.querySelectorAll('.word')].find(b => b.dataset.word === w);
      if (!btn) throw new Error('guess word not found: ' + w);
      btn.click();
    })()`);
    await session.click('[data-act="guess-confirm"]');
    await session.wait(200);
    await session.click('#confirmDialog [data-confirm="yes"]');
    await session.wait(300);
    await shot('spyfall-10-end');
  }

  console.log('ERRORS', JSON.stringify(session.errors));
} catch (err) {
  console.error('FAILED', err.message);
  console.log('ERRORS', JSON.stringify(session.errors));
  await shot('spyfall-failure');
  process.exitCode = 1;
} finally {
  await session.close();
}
