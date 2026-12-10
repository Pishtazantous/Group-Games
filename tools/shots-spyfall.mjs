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
  await session.wait(400);
  await shot('spyfall-01-setup-phone', { fullPage: true });
  await session.resize(1280, 900);
  await shot('spyfall-01-setup-desktop', { fullPage: true });
  await session.resize(390, 844);

  await session.eval(`(() => {
    const names = ${JSON.stringify(names)};
    [...document.querySelectorAll('[data-name]')].forEach((el, i) => {
      el.value = names[i] || '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  })()`);

  await session.click('[data-act="start"]');
  await shot('spyfall-02-reveal-closed');

  let location = null;
  let spyShot = false;
  for (let i = 0; i < 6; i++) {
    await session.click('.dossier');
    const place = await session.text('.dplace');
    if (place && place !== 'جاسوس' && !location) {
      location = place;
      await shot('spyfall-03-reveal-agent');
    } else if (place === 'جاسوس' && !spyShot) {
      spyShot = true;
      await shot('spyfall-03b-reveal-spy');
    }
    await session.click('[data-act="reveal-next"]');
  }
  console.log('location =', location);
  await session.wait(300);
  await shot('spyfall-04-play');

  await session.eval(`(() => {
    const i = document.querySelector('#qInput');
    i.value = 'آخرین باری که اینجا بودی چه چیزی دیدی؟';
    document.querySelector('form[data-act="log-form"]').requestSubmit();
  })()`);
  await session.wait(300);
  await session.click('.place');
  await shot('spyfall-05-play-log');

  await session.click('[data-act="to-accuse"]');
  await shot('spyfall-06-accuse-pick');
  await session.click('.target');
  await session.click('[data-act="accuse-begin"]');
  await shot('spyfall-07-accuse-handoff');

  for (let i = 0; i < 6; i++) {
    await session.click('[data-act="accuse-vote-ready"]');
    if (i === 0) await shot('spyfall-08-accuse-ballot');
    await session.click('[data-act="accuse-vote"][data-id="yes"]');
  }
  await shot('spyfall-09-accuse-result');

  if (await has('[data-act="accuse-done"]')) {
    await session.click('[data-act="accuse-done"]');
    await session.wait(300);
  }

  if (await has('[data-act="to-guess"]')) {
    await session.click('[data-act="to-guess"]');
    await session.click('[data-act="guess-ready"]');
    await shot('spyfall-10-guess-grid');
    await session.eval(`(() => {
      const target = ${JSON.stringify(location)};
      const btn = [...document.querySelectorAll('[data-act="guess-pick"]')].find(b => b.textContent.includes(target));
      if (!btn) throw new Error('guess target missing ' + target);
      btn.click();
    })()`);
    await session.wait(250);
    await session.click('[data-act="guess-confirm"]');
    await session.wait(250);
    await session.click('#confirmDialog [data-confirm="yes"]');
    await session.wait(400);
    await shot('spyfall-11-end');
  }

  console.log('ERRORS', JSON.stringify(session.errors));
  console.log('WARNINGS', JSON.stringify(session.warnings.slice(0, 6)));
} catch (err) {
  console.error('FAILED', err.message);
  console.log('ERRORS', JSON.stringify(session.errors));
  await shot('spyfall-failure');
  process.exitCode = 1;
} finally {
  await session.close();
}
