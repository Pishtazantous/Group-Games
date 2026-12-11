import { launch } from './browser.mjs';
const s = await launch({ width: 390, height: 844 });
const has = sel => s.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
try {
  await s.goto('http://127.0.0.1:8787/pantomime/');
  await s.wait(600);
  console.log('h1:', await s.text('h1'));
  console.log('teams:', await s.eval(`document.querySelectorAll('.team-editor').length`));
  await s.shot('shots/panto-setup.png', { fullPage: true });
  await s.click('[data-action="game:start"]');
  await s.shot('shots/panto-intro.png', { fullPage: true });
  await s.click('[data-action="game:begin"]');
  await s.shot('shots/panto-handoff.png');
  await s.click('[data-action="game:ready"]');
  await s.shot('shots/panto-reveal.png');
  await s.click('[data-action="game:beginTurn"]');
  await s.wait(250);
  await s.shot('shots/panto-active.png');
  console.log('word visible:', await has('.word-text'), '| timer:', await s.text('#timerValue'));
  await s.click('[data-action="turn:correct"]');
  await s.wait(250);
  console.log('score after correct:', await s.eval(`(async () => (await import('./js/engine.js')) && true)()`).catch(() => 'n/a'));
  await s.click('[data-action="turn:skip"]');
  await s.wait(220);
  await s.click('[data-action="turn:end"]');
  await s.shot('shots/panto-turnend.png');
  await s.click('[data-action="turn:next"]');
  await s.wait(300);
  console.log('next screen has handoff:', await has('.handoff'));
  // finish remaining turns quickly
  for (let i = 0; i < 6; i += 1) {
    if (await has('[data-action="game:begin"]')) await s.click('[data-action="game:begin"]');
    if (await has('[data-action="game:ready"]')) await s.click('[data-action="game:ready"]');
    if (await has('[data-action="game:beginTurn"]')) await s.click('[data-action="game:beginTurn"]');
    if (await has('[data-action="turn:end"]')) await s.click('[data-action="turn:end"]');
    if (await has('[data-action="turn:next"]')) { await s.click('[data-action="turn:next"]'); await s.wait(150); continue; }
    if (await has('[data-action="turn:toEnd"]')) { await s.click('[data-action="turn:toEnd"]'); break; }
  }
  await s.wait(300);
  await s.shot('shots/panto-end.png', { fullPage: true });
  console.log('end screen:', (await s.text('#view')).replace(/\s+/g, ' ').slice(0, 80));
  console.log('errors:', JSON.stringify(s.errors));
} catch (err) {
  console.error('FAILED', err.message);
  console.log('errors:', JSON.stringify(s.errors));
  await s.shot('shots/panto-failure.png', { fullPage: true });
  process.exitCode = 1;
} finally { await s.close(); }
