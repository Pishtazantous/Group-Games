import { launch } from './browser.mjs';
const s = await launch({ width: 390, height: 844 });
const has = sel => s.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
try {
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.eval('localStorage.clear()');
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.click('#hintToggle');
  await s.click('[data-act="start"]');
  let hint = null;
  for (let i = 0; i < 6; i++) {
    if (await has('.dossier')) await s.click('.dossier');
    const place = await s.text('.dplace');
    if (place === 'جاسوس') {
      hint = await s.eval(`(document.querySelector('.dhint')||{}).textContent||''`);
      await s.shot('shots/spyfall-03b-reveal-spy.png');
    }
    if (await has('[data-act="reveal-next"]')) await s.click('[data-act="reveal-next"]');
  }
  console.log('spy hint:', hint);
  await s.wait(400);
  await s.shot('shots/spyfall-04-play.png');
  await s.click('[data-act="to-guess"]');
  await s.click('[data-act="guess-ready"]');
  await s.shot('shots/spyfall-10-guess-grid.png');
  console.log('words visible:', await s.eval(`[...document.querySelectorAll('.word')].filter(b=>!b.hidden).length`));
  console.log('overflow 390:', await s.eval(`document.documentElement.scrollWidth - innerWidth`));
  await s.resize(1280, 900);
  await s.goto('http://127.0.0.1:8787/spyfall/');
  console.log('overflow 1280:', await s.eval(`document.documentElement.scrollWidth - innerWidth`));
  console.log('errors:', JSON.stringify(s.errors));
} finally { await s.close(); }
