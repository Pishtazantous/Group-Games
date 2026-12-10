import { launch } from './browser.mjs';
const s = await launch({ width: 390, height: 844 });
const has = sel => s.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
try {
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.eval('localStorage.clear()');
  await s.goto('http://127.0.0.1:8787/spyfall/');
  console.log('h1:', await s.text('h1'));
  console.log('categories:', await s.eval(`document.querySelectorAll('.cat').length`));
  await s.click('[data-act="cat"][data-id="food"]');
  await s.click('[data-act="cat"][data-id="animals"]');
  console.log('selected:', await s.eval(`[...document.querySelectorAll('.cat[aria-pressed="true"]')].map(b=>b.dataset.id)`));
  await s.shot('shots/spyfall-02-setup-cats.png', { fullPage: true });
  await s.click('[data-act="start"]');
  await s.shot('shots/spyfall-03-reveal-closed.png');
  let word = null, spyWord = null;
  for (let i = 0; i < 6; i++) {
    await s.click('.dossier');
    const shown = await s.text('.dplace');
    if (shown === 'جاسوس') spyWord = shown; else if (!word) { word = shown; await s.shot('shots/spyfall-03-reveal-agent.png'); }
    await s.click('[data-act="reveal-next"]');
  }
  console.log('agent word:', word);
  await s.wait(300);
  console.log('play has log:', await has('.log'), '| has places:', await has('.places'), '| has clock:', await has('#clock'));
  await s.shot('shots/spyfall-04-play.png');
  await s.click('[data-act="to-guess"]');
  await s.click('[data-act="guess-ready"]');
  console.log('word buttons:', await s.eval(`document.querySelectorAll('.word').length`));
  console.log('guess category text:', (await s.text('#screen')).replace(/\s+/g,' ').slice(0, 60));
  await s.eval(`(() => { const i = document.querySelector('#guessSearch'); i.value = 'پ'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  console.log('visible after search:', await s.eval(`[...document.querySelectorAll('.word')].filter(b=>!b.hidden).length`));
  await s.shot('shots/spyfall-10-guess-grid.png');
  await s.click('.word:not([hidden])');
  await s.click('[data-act="guess-confirm"]');
  await s.wait(200);
  await s.click('#confirmDialog [data-confirm="yes"]');
  await s.wait(300);
  await s.shot('shots/spyfall-11-end.png');
  console.log('end:', (await s.text('#screen')).replace(/\s+/g,' ').slice(0, 90));
  console.log('errors:', JSON.stringify(s.errors));
} catch (e) {
  console.error('FAILED', e.message);
  console.log('errors:', JSON.stringify(s.errors));
  await s.shot('shots/spyfall-failure.png');
  process.exitCode = 1;
} finally { await s.close(); }
