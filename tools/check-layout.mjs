import { launch } from './browser.mjs';
const s = await launch({ width: 390, height: 844 });
const pages = ['/', '/mafia/', '/spyfall/'];
let bad = 0;
for (const p of pages) {
  for (const [w, h] of [[390, 844], [1280, 900], [768, 900]]) {
    await s.resize(w, h);
    await s.goto('http://127.0.0.1:8787' + p);
    const m = await s.eval(`({
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
      title: document.title,
      h1: (document.querySelector('h1')||{}).textContent || ''
    })`);
    const ok = m.scrollW <= m.innerW + 1;
    if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${p} @${w} scrollW=${m.scrollW} title="${m.title}"`);
  }
}
console.log('console errors:', JSON.stringify(s.errors));
await s.close();
process.exitCode = bad ? 1 : 0;
