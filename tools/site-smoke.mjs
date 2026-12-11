import { launch } from './browser.mjs';
const s = await launch({ width: 1280, height: 900 });
try {
  await s.goto('http://127.0.0.1:8787/');
  await s.wait(900);
  console.log('hub title:', await s.eval('document.title'));
  console.log('hub h1:', (await s.text('h1')).replace(/\s+/g, ' '));
  console.log('hub link:', await s.eval(`document.querySelector('a[href="spyfall/"]')?.getAttribute('href')`));
  await s.goto('http://127.0.0.1:8787/mafia/');
  await s.wait(500);
  console.log('mafia title:', await s.eval('document.title'));
  console.log('mafia screen:', !!(await s.eval(`!!document.querySelector('#screen')`)));
  await s.goto('http://127.0.0.1:8787/');
  await s.wait(600);
  const caches = await s.eval(`caches.keys()`);
  console.log('caches:', JSON.stringify(caches));
  console.log('errors:', JSON.stringify(s.errors));
} finally { await s.close(); }
