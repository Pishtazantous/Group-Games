// PWA checks — registration, precache contents, offline startup for all pages,
// relative-path deployment assumptions and manifest metadata.
// Usage: node tools/pwa-tests.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787/';
const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

/* ---------------------------------------------------------------- static scan */
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (['node_modules', '.git', 'shots'].includes(name)) continue;
      walk(full, out);
    } else if (/\.(html|css|js|webmanifest)$/.test(name)) out.push(full);
  }
  return out;
}
const files = walk('.');
const absoluteRefs = [];
for (const file of files) {
  if (file.startsWith('tools')) continue;
  const text = readFileSync(file, 'utf8');
  const matches = text.match(/(?:href|src|import|url)\s*[=(]\s*['"`]\/(?!\/)/g);
  if (matches) absoluteRefs.push(`${file}: ${matches[0]}`);
}
check('shipped HTML/CSS/JS use relative asset paths only', absoluteRefs.length === 0, absoluteRefs.slice(0, 3).join(' | '));

const manifest = JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
check('root manifest is relative and installable',
  manifest.start_url === './' && manifest.scope === './' && manifest.display === 'standalone'
  && manifest.lang === 'fa' && manifest.dir === 'rtl' && manifest.icons.length === 3);

/* ---------------------------------------------------------------- browser */
const { launch } = await import('./browser.mjs');
const s = await launch({ width: 390, height: 844 });
const js = expression => s.eval(expression);

try {
  await s.goto(BASE);
  await s.wait(800);
  await js(`navigator.serviceWorker.ready.then(r => r.active && r.active.state)`);
  // make sure the controller is attached (first load can be uncontrolled)
  await s.goto(BASE);
  await s.wait(1000);
  const registration = await js(`(async () => {
    const reg = await navigator.serviceWorker.ready;
    return { scope: reg.scope, active: !!reg.active, controller: !!navigator.serviceWorker.controller };
  })()`);
  check('service worker is active and controls the hub', registration.active === true && registration.controller === true, JSON.stringify(registration));
  check('service-worker scope covers the whole application', registration.scope === new URL(BASE).href, registration.scope);

  const cachesInfo = await js(`(async () => {
    const names = await caches.keys();
    const cache = await caches.open(${JSON.stringify(`group-games-v17`)});
    const keys = (await cache.keys()).map(r => new URL(r.url).pathname);
    return { names, keys };
  })()`);
  check('versioned application cache exists', cachesInfo.names.includes('group-games-v17'), cachesInfo.names.join(','));
  const required = [
    '/index.html', '/css/platform.css', '/css/themes.css', '/js/hub.js',
    '/pantomime/index.html', '/pantomime/js/engine.js', '/pantomime/js/data.js', '/pantomime/css/pantomime.css',
    '/mafia/index.html', '/mafia/theme-v2.css',
    '/spyfall/index.html', '/spyfall/css/platform-theme-v2.css', '/spyfall/data/word-bank.js',
    '/manifest.webmanifest', '/icons/icon-192.png'
  ];
  const missing = required.filter(path => !cachesInfo.keys.includes(path));
  check('application shell of all three games is precached', missing.length === 0, missing.join(','));

  const manifestIconsCached = await js(`(async () => {
    const cache = await caches.open('group-games-v17');
    const manifest = await (await fetch('manifest.webmanifest')).json();
    const paths = manifest.icons.map(icon => new URL(icon.src, location.href).pathname);
    const keys = (await cache.keys()).map(r => new URL(r.url).pathname);
    return paths.every(path => keys.includes(path));
  })()`);
  check('manifest icons are cached for offline install', manifestIconsCached === true);

  const store = await js(`(async () => {
    const cache = await caches.open('group-games-v17');
    const keys = await cache.keys();
    return keys.filter(r => new URL(r.url).origin !== location.origin).length;
  })()`);
  check('precache contains no cross-origin requests', store === 0);

  // warm every game page online so its shell is stored by the static cache
  await s.goto(BASE + 'spyfall/'); await s.wait(700);
  await s.goto(BASE + 'mafia/'); await s.wait(700);
  await s.goto(BASE + 'pantomime/'); await s.wait(700);
  await s.goto(BASE); await s.wait(700);

  await s.cdp.send('Network.enable');
  await s.cdp.send('Network.emulateNetworkConditions', {
    offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0
  });

  await s.goto(BASE);
  await s.wait(700);
  check('hub opens offline', (await js(`document.querySelectorAll('.game-card').length`)) === 3);

  await js(`location.hash = '#/help'`);
  await s.wait(500);
  check('help route works offline', (await s.text('#view')).includes('افزودن به صفحه خانه'));

  await s.goto(BASE + 'pantomime/');
  await s.wait(700);
  check('Pantomime setup opens offline', (await js(`document.querySelectorAll('.team-tab').length`)) === 2 && (await js(`document.querySelectorAll('.setup-step').length`)) === 4);

  await s.goto(BASE + 'spyfall/');
  await s.wait(700);
  check('Spy opens offline', (await js(`document.body.innerText.includes('جاسوس')`)) === true);

  await s.goto(BASE + 'mafia/');
  await s.wait(700);
  check('Mafia opens offline', (await js(`document.body.innerText.includes('مافیا')`)) === true);

  check('no console errors during offline checks', s.errors.length === 0, s.errors.slice(0, 2).join(' | '));
} catch (error) {
  check('PWA suite ran without an exception', false, error.message);
} finally {
  try {
    await s.cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1
    });
  } catch (_) {}
  await s.close();
}

const failed = results.filter(r => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} PWA checks passed`);
if (failed.length) process.exitCode = 1;
