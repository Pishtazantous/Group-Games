import { launch } from './browser.mjs';
import { mkdirSync } from 'node:fs';

const BASE = 'http://127.0.0.1:8787/spyfall/';
mkdirSync('shots/v3', { recursive: true });
const s = await launch({ width: 1280, height: 900 });
const shot = async name => console.log('shot', await s.shot(`shots/v3/${name}.png`, { fullPage: true }));
const has = sel => s.eval(`!!document.querySelector(${JSON.stringify(sel)})`);

try {
  await s.goto(BASE);
  await s.wait(500);
  await shot('desktop-01-home');

  await s.click('[data-action="nav:setup"]');
  const setConfig = async (key, action, target) => {
    for (let guard = 0; guard < 20; guard += 1) {
      const current = await s.eval(`(async () => (await import('./js/app.js')).__test.state.config.${key})()`);
      if (current === target) return;
      await s.click(`[data-action="${action}:${current < target ? 'inc' : 'dec'}"]`);
    }
    throw new Error(`could not set ${key}`);
  };
  await setConfig('playerCount', 'config:players', 9);
  await setConfig('spyCount', 'config:spies', 2);
  await shot('desktop-02-setup');

  await s.click('[data-action="game:start"]');
  await shot('desktop-03-summary');

  await s.click('[data-action="distribution:begin"]');
  for (let i = 0; i < 9; i += 1) {
    await s.click('[data-action="reveal:open"]');
    await s.click('[data-action="reveal:flip"]');
    await s.click('[data-action="reveal:hide"]');
  }
  await s.wait(300);
  await shot('desktop-04-play');

  await s.click('[data-action="accuse:open"]');
  await shot('desktop-05-accuse');

  await s.click('[data-action="nav:play"]');
  await s.click('[data-action="nav:rules"]');
  await shot('desktop-06-rules');

  // Narrow reference width
  await s.resize(360, 640);
  await s.goto(BASE);
  await shot('narrow-01-home');
  await s.click('[data-action="nav:setup"]');
  await shot('narrow-02-setup');
  await s.click('[data-action="game:start"]');
  await s.click('[data-action="distribution:begin"]');
  for (let i = 0; i < 6; i += 1) {
    await s.click('[data-action="reveal:open"]');
    await s.click('[data-action="reveal:flip"]');
    await s.click('[data-action="reveal:hide"]');
  }
  await s.wait(250);
  await shot('narrow-03-play');
  const overflow = await s.eval(`document.documentElement.scrollWidth - window.innerWidth`);
  console.log('narrow overflow:', overflow);
  console.log('errors:', JSON.stringify(s.errors));
} catch (err) {
  console.error('FAILED', err.message);
  await shot('desktop-failure');
  process.exitCode = 1;
} finally {
  await s.close();
}
