import { launch } from './browser.mjs';
const s = await launch({ width: 390, height: 844 });
try {
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.eval('localStorage.clear()');
  await s.goto('http://127.0.0.1:8787/spyfall/');
  await s.click('[data-act="pack"][data-id="all"]');
  await s.click('#hintToggle');
  await s.shot('shots/spyfall-01-setup-phone.png', { fullPage: true });
  console.log('errors', JSON.stringify(s.errors));
} finally { await s.close(); }
