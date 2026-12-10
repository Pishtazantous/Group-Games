import { launch } from './browser.mjs';
const s = await launch({ width: 390, height: 844 });
const has = sel => s.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
try {
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.eval('localStorage.clear()');
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.click('[data-act="start"]');
  for (let i = 0; i < 6; i++) {
    if (await has('.dossier')) await s.click('.dossier');
    if (await has('[data-act="reveal-next"]')) { await s.click('[data-act="reveal-next"]'); continue; }
  }
  await s.wait(400);
  await s.shot('shots/spyfall-04-play.png');
  console.log('play text:', (await s.text('#screen')).replace(/\s+/g, ' ').slice(0, 120));
  console.log('log?', await has('.log'), 'places?', await has('.places'), 'turn?', await has('.turnline'));
  await s.click('[data-act="to-accuse"]');
  await s.click('.target');
  await s.click('[data-act="accuse-begin"]');
  const n = await s.eval(`document.querySelectorAll('[data-act="accuse-vote-ready"]').length`);
  console.log('vote handoff present:', n);
  for (let i = 0; i < 6; i++) {
    await s.click('[data-act="accuse-vote-ready"]');
    await s.click('[data-act="accuse-vote"][data-id="yes"]');
  }
  console.log('result screen:', (await s.text('#screen')).replace(/\s+/g, ' ').slice(0, 90));
  await s.shot('shots/spyfall-09-accuse-result.png');
  if (await has('[data-act="accuse-done"]')) await s.click('[data-act="accuse-done"]');
  await s.wait(300);
  console.log('back to play:', await has('#clock'));
  await s.click('[data-act="to-guess"]');
  await s.click('[data-act="guess-ready"]');
  await s.click('.word');
  await s.click('[data-act="guess-confirm"]');
  await s.wait(200);
  await s.click('#confirmDialog [data-confirm="yes"]');
  await s.wait(300);
  console.log('end keybox:', (await s.text('.keybox')).replace(/\s+/g, ' '));
  await s.shot('shots/spyfall-11-end.png');
  console.log('errors:', JSON.stringify(s.errors));
} catch (e) {
  console.error('FAILED', e.message, JSON.stringify(s.errors));
  await s.shot('shots/spyfall-failure.png');
  process.exitCode = 1;
} finally { await s.close(); }
