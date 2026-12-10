import { launch } from './browser.mjs';
import { mkdirSync } from 'node:fs';

const BASE = 'http://127.0.0.1:8787';
mkdirSync('shots', { recursive: true });
const session = await launch({ width: 390, height: 844 });
const has = sel => session.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
const wait = ms => session.wait(ms);

async function revealAll() {
  for (let i = 0; i < 40; i++) {
    if (await has('[data-act="reveal-next"]')) { await session.click('[data-act="reveal-next"]'); continue; }
    if (await has('.rolecard')) { await session.click('.rolecard'); continue; }
    if (await has('[data-act="night-ready"]')) return;
    await wait(120);
  }
  throw new Error('reveal stalled');
}

async function playNight() {
  for (let i = 0; i < 40; i++) {
    if (await has('[data-act="night-ready"]')) { await session.click('[data-act="night-ready"]'); continue; }
    if (await has('[data-act="night-end"]')) { await session.click('[data-act="night-end"]'); continue; }
    if (await has('.target')) {
      await session.click('.target');
      await session.click('[data-act="night-confirm"]');
      continue;
    }
    if (await has('[data-act="dawn-end"]')) { await session.click('[data-act="dawn-end"]'); return 'ended'; }
    if (await has('[data-act="to-day"]')) return 'day';
    if (await has('[data-act="again"]')) return 'ended';
    await wait(120);
  }
  throw new Error('night stalled');
}

async function playVotes() {
  for (let i = 0; i < 40; i++) {
    if (await has('[data-act="vote-ready"]')) { await session.click('[data-act="vote-ready"]'); continue; }
    if (await has('.target')) {
      await session.click('.target');
      await session.click('[data-act="vote-confirm"]');
      continue;
    }
    if (await has('[data-act="after-vote"]')) return;
    await wait(120);
  }
  throw new Error('voting stalled');
}

try {
  await session.goto(`${BASE}/mafia/`);
  await session.eval('localStorage.clear()');
  await session.goto(`${BASE}/mafia/`);
  await wait(300);

  const names = ['سارا', 'رضا', 'مینا', 'علی', 'نگار', 'بابک', 'شیما', 'امید'];
  await session.eval(`(() => {
    const names = ${JSON.stringify(names)};
    [...document.querySelectorAll('[data-name]')].forEach((el, i) => {
      el.value = names[i]; el.dispatchEvent(new Event('input', { bubbles: true }));
    });
  })()`);
  await session.click('[data-act="start"]');
  await revealAll();
  await wait(200);

  for (let round = 1; round <= 8; round++) {
    const phase = await playNight();
    if (phase === 'ended') {
      console.log('game ended at dawn on round', round);
      await session.shot('shots/mafia-12-end.png');
      console.log('end screen:', (await session.text('#screen')).replace(/\s+/g, ' ').slice(0, 130));
      break;
    }
    await session.click('[data-act="to-day"]');
    await wait(200);

    if (round === 1) {
      const before = await session.text('#screen');
      await session.eval('location.reload()');
      await wait(900);
      const after = await session.text('#screen');
      if (!after.includes('گفت‌وگوی روز')) throw new Error('reload lost the day screen');
      console.log('persistence after reload: ok, same screen text:', before.slice(0, 24) === after.slice(0, 24));
    }

    await session.click('[data-act="to-vote"]');
    await playVotes();
    const tallyText = await session.text('#screen');
    console.log(`round ${round}:`, tallyText.replace(/\s+/g, ' ').slice(0, 90));
    await session.click('[data-act="after-vote"]');
    await wait(200);

    if (await has('[data-act="again"]')) {
      console.log('game ended on round', round);
      await session.shot('shots/mafia-12-end.png');
      const endText = await session.text('#screen');
      console.log('end screen:', endText.replace(/\s+/g, ' ').slice(0, 130));
      break;
    }
  }

  if (!(await has('[data-act="again"]'))) throw new Error('game never ended');
  console.log('ERRORS', JSON.stringify(session.errors));
} catch (err) {
  console.error('FAILED', err.message);
  console.log('ERRORS', JSON.stringify(session.errors));
  await session.shot('shots/e2e-mafia-failure.png');
  process.exitCode = 1;
} finally {
  await session.close();
}
