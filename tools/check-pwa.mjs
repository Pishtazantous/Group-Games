import { launch } from './browser.mjs';

const BASE = 'http://127.0.0.1:8787';
const session = await launch({ width: 390, height: 844 });

const check = (label, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? ' — ' + extra : ''}`);
  if (!ok) process.exitCode = 1;
};

try {
  await session.goto(`${BASE}/`);
  await session.eval(`navigator.serviceWorker && navigator.serviceWorker.ready.then(() => true)`);
  await session.wait(1500);
  await session.goto(`${BASE}/`);
  await session.wait(600);

  const sw = await session.eval(`(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return { scope: reg && reg.scope, active: !!(reg && reg.active), controlled: !!navigator.serviceWorker.controller };
  })()`);
  check('service worker registered', !!sw.scope, JSON.stringify(sw));

  const keys = await session.eval(`caches.keys()`);
  check('cache created', keys.length > 0, JSON.stringify(keys));

  const cached = await session.eval(`(async () => {
    const cache = await caches.open((await caches.keys())[0]);
    const reqs = await cache.keys();
    return reqs.map(r => new URL(r.url).pathname);
  })()`);
  check('hub cached', cached.includes('/'), cached.length + ' entries');
  check('mafia cached', cached.some(p => p.includes('/mafia/index.html')));
  check('spyfall cached', cached.some(p => p.includes('/spyfall/index.html')));

  await session.cdp.send('Network.enable');
  await session.cdp.send('Network.emulateNetworkConditions', {
    offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1
  });

  await session.cdp.send('Page.navigate', { url: `${BASE}/mafia/` });
  await session.wait(1400);
  const offline = await session.eval(`({
    title: document.title,
    heading: document.querySelector('h1') && document.querySelector('h1').textContent,
    cards: document.querySelectorAll('[data-name]').length
  })`);
  check('offline mafia page loads', offline.cards > 0, JSON.stringify(offline));

  await session.cdp.send('Page.navigate', { url: `${BASE}/spyfall/` });
  await session.wait(1200);
  const offline2 = await session.eval(`({ heading: document.querySelector('h1') && document.querySelector('h1').textContent })`);
  check('offline spyfall page loads', !!offline2.heading, JSON.stringify(offline2));

  await session.cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1
  });
  console.log('ERRORS', JSON.stringify(session.errors.filter(e => !/ERR_INTERNET_DISCONNECTED/.test(e))));
} catch (err) {
  console.error('FAILED', err.message);
  process.exitCode = 1;
} finally {
  await session.close();
}
