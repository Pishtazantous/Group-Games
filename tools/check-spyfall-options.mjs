import { launch } from './browser.mjs';
const s = await launch({ width: 390, height: 844 });
try {
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.eval('localStorage.clear()');
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.click('[data-act="pack"][data-id="all"]');
  const meta = await s.eval(`({ count: document.querySelector('.panel-head .hint').textContent.trim(), pressed: document.querySelector('[data-act="pack"][data-id="all"]').getAttribute('aria-pressed'), minutes: [...document.querySelectorAll('[data-min]')].find(r=>r.checked).dataset.min })`);
  console.log('pack meta', JSON.stringify(meta));
  await s.click('#hintToggle');
  const hintState = await s.eval(`document.querySelector('#hintToggle').checked`);
  console.log('hint toggle', hintState);
  await s.click('[data-act="start"]');
  let spyHint = null, spyRole = null, location = null;
  for (let i = 0; i < 6; i++) {
    await s.click('.dossier');
    const place = await s.text('.dplace');
    const hint = await s.eval(`(document.querySelector('.dhint')||{}).textContent || ''`);
    if (place === 'جاسوس') { spyHint = hint; spyRole = place; } else if (!location) location = place;
    await s.click('[data-act="reveal-next"]');
  }
  console.log(JSON.stringify({ location, spyRole, spyHint }));
  console.log('play screen:', !!(await s.eval(`!!document.querySelector('.gamebar')`)));
  console.log('errors', JSON.stringify(s.errors));
} finally { await s.close(); }
