import { launch } from './browser.mjs';
import { mkdirSync } from 'node:fs';

const BASE = 'http://127.0.0.1:8787';
const OUT = 'shots';
mkdirSync(OUT, { recursive: true });

const names = ['سارا', 'رضا', 'مینا', 'علی', 'نگار', 'بابک', 'شیما', 'امید'];
const session = await launch({ width: 390, height: 844 });

const shot = async (name, opts) => console.log('shot', await session.shot(`${OUT}/${name}.png`, opts));
const has = sel => session.eval(`!!document.querySelector(${JSON.stringify(sel)})`);

async function advanceReveal() {
  for (let i = 0; i < 40; i++) {
    if (await has('[data-act="reveal-next"]')) { await session.click('[data-act="reveal-next"]'); continue; }
    if (await has('.rolecard')) { await session.click('.rolecard'); continue; }
    if (await has('[data-act="night-ready"]')) return;
    await session.wait(200);
  }
  throw new Error('reveal did not finish');
}

try {
  await session.goto(`${BASE}/mafia/`);
  await session.eval('localStorage.clear()');
  await session.goto(`${BASE}/mafia/`);
  await session.wait(400);

  console.log('panel-head', JSON.stringify(await session.eval(`(() => {
    const head = document.querySelector('.panel-head');
    const h = head.querySelector('h2,h3'), hint = head.querySelector('.hint');
    return { head: head.getBoundingClientRect().toJSON(), h: h.getBoundingClientRect().toJSON(), hint: hint.getBoundingClientRect().toJSON(), display: getComputedStyle(head).justifyContent };
  })()`)));

  await shot('mafia-01-setup-phone', { fullPage: true });
  await session.resize(1280, 900);
  await shot('mafia-01-setup-desktop', { fullPage: true });
  await session.resize(390, 844);

  await session.eval(`(() => {
    const names = ${JSON.stringify(names)};
    [...document.querySelectorAll('[data-name]')].forEach((el, i) => {
      el.value = names[i] || '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  })()`);

  await session.click('[data-act="start"]');
  await shot('mafia-02-reveal-handoff');
  await session.click('.rolecard');
  await shot('mafia-03-reveal-open');
  await session.click('[data-act="reveal-next"]');
  await advanceReveal();
  await session.wait(300);
  await shot('mafia-04-night-handoff');

  await session.click('[data-act="night-ready"]');
  await shot('mafia-05-night-mafia');
  await session.click('.target');
  await session.click('[data-act="night-confirm"]');
  await session.click('[data-act="night-ready"]');
  await session.click('.target');
  await session.click('[data-act="night-confirm"]');
  await session.click('[data-act="night-ready"]');
  await session.click('.target');
  await session.click('[data-act="night-confirm"]');
  await shot('mafia-06-detective-result');
  await session.click('[data-act="night-end"]');
  await shot('mafia-07-dawn');

  await session.click('[data-act="to-day"]');
  await shot('mafia-08-day');
  await session.click('[data-act="to-vote"]');
  await shot('mafia-09-vote-handoff');

  for (let i = 0; i < 24; i++) {
    const has = sel => session.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
    if (await has('[data-act="vote-ready"]')) { await session.click('[data-act="vote-ready"]'); continue; }
    if (await has('.target')) {
      await session.click('.target');
      await session.click('[data-act="vote-confirm"]');
      continue;
    }
    if (await has('[data-act="after-vote"]')) break;
    await session.wait(120);
  }
  await shot('mafia-10-tally');
  await session.click('[data-act="after-vote"]');
  await shot('mafia-11-next');

  console.log('ERRORS', JSON.stringify(session.errors));
  console.log('WARNINGS', JSON.stringify(session.warnings.slice(0, 8)));
} catch (err) {
  console.error('FAILED', err.message);
  console.log('ERRORS', JSON.stringify(session.errors));
  await shot('mafia-failure');
  process.exitCode = 1;
} finally {
  await session.close();
}
