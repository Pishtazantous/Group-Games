// Unified hub checks — routes, settings, install guidance, responsive shell.
// Usage: node tools/hub-tests.mjs   (server on http://127.0.0.1:8787)
import { launch } from './browser.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787/';
const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const s = await launch({ width: 390, height: 844 });
const js = expression => s.eval(expression);

try {
  await s.goto(BASE);
  await s.wait(500);

  const cards = await js(`[...document.querySelectorAll('.game-card')].map(a => a.getAttribute('href'))`);
  check('home shows three game cards', cards.length === 3, JSON.stringify(cards));
  check('cards link to the three game documents',
    ['mafia/', 'spyfall/', 'pantomime/'].every(href => cards.includes(href)), JSON.stringify(cards));

  /* ---------- horizontal game selector (next / previous) ---------- */
  const layout = await js(`(() => {
    const slides = [...document.querySelectorAll('.game-slide')];
    const rect = slides.map(el => el.getBoundingClientRect());
    return {
      slides: slides.length,
      track: !!document.querySelector('.games-track'),
      horizontal: rect.length === 3 && rect[0].left > rect[1].left && rect[1].left > rect[2].left,
      active: document.querySelectorAll('.game-slide.is-active').length,
      index: document.getElementById('games')?.dataset.index,
      status: document.getElementById('gamesStatus')?.textContent || ''
    };
  })()`);
  check('games are laid out horizontally in one sliding row',
    layout.slides === 3 && layout.track && layout.horizontal, JSON.stringify(layout));
  check('exactly one game is shown at a time and it is the first',
    layout.active === 1 && layout.index === '0' && layout.status.includes('مافیا'), JSON.stringify(layout));
  check('previous is disabled on the first game',
    await js(`document.querySelector('[data-action="games:prev"]').disabled === true`));

  await s.click('[data-action="games:next"]');
  await s.wait(500);
  check('next shows the second game',
    (await js(`document.getElementById('games').dataset.index`)) === '1'
    && (await js(`document.getElementById('gamesStatus').textContent`)).includes('جاسوس'),
    await js(`document.getElementById('gamesStatus').textContent`));

  await s.click('[data-action="games:next"]');
  await s.wait(500);
  check('next reaches the last game and stops there',
    (await js(`document.getElementById('games').dataset.index`)) === '2'
    && (await js(`document.getElementById('gamesStatus').textContent`)).includes('پانتومیم')
    && (await js(`document.querySelector('[data-action="games:next"]').disabled === true`)));

  await s.click('[data-action="games:prev"]');
  await s.wait(500);
  check('previous shows the game before it',
    (await js(`document.getElementById('games').dataset.index`)) === '1'
    && (await js(`document.querySelector('[data-action="games:prev"]').disabled === false`)));

  await s.click('[data-action="games:goto"][data-value="0"]');
  await s.wait(500);
  check('dot buttons jump straight to a game',
    (await js(`document.getElementById('games').dataset.index`)) === '0'
    && (await js(`document.querySelector('[data-action="games:goto"][data-value="0"]').getAttribute('aria-current')`)) === 'true');

  await js(`document.querySelector('[data-action="games:next"]').focus()`);
  await s.eval(`document.querySelector('.games-carousel').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))`);
  await s.wait(400);
  check('arrow key moves to the next game', (await js(`document.getElementById('games').dataset.index`)) === '1');
  await s.eval(`document.querySelector('.games-carousel').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`);
  await s.wait(400);
  check('the opposite arrow moves back', (await js(`document.getElementById('games').dataset.index`)) === '0');

  const tabbable = await js(`[...document.querySelectorAll('.game-slide a.game-card')].filter(a => a.getAttribute('tabindex') !== '-1').length`);
  check('only the visible game card is in the tab order', tabbable === 1, `${tabbable} tabbable`);
  await js(`document.querySelectorAll('.game-slide')[1].querySelector('a').click()`);
  await s.wait(450);
  check('clicking a peeking card shows that game instead of opening it',
    (await js(`document.getElementById('games').dataset.index`)) === '1'
    && (await js(`location.pathname`)) === '/', await js(`document.getElementById('games').dataset.index`));

  const cardThemes = await js(`[...document.querySelectorAll('.game-card')].map(card => ({
    theme: card.dataset.theme,
    primary: getComputedStyle(card).getPropertyValue('--theme-primary').trim()
  }))`);
  check('game cards carry three distinct genre themes',
    cardThemes.length === 3
    && cardThemes.map(card => card.theme).sort().join(',') === 'mafia,pantomime,spy'
    && new Set(cardThemes.map(card => card.primary)).size === 3,
    JSON.stringify(cardThemes));

  const documentThemes = [];
  for (const page of ['mafia/', 'spyfall/', 'pantomime/']) {
    await s.goto(BASE + page);
    await s.wait(300);
    documentThemes.push(await js(`document.documentElement.dataset.theme || ''`));
  }
  check('every game document declares its own genre theme',
    documentThemes.join(',') === 'mafia,spy,pantomime', documentThemes.join(','));
  await s.goto(BASE);
  await s.wait(350);

  const homeH1 = await js(`document.querySelectorAll('h1').length`);
  check('home has exactly one h1', homeH1 === 1);

  // Help route
  await js(`location.hash = '#/help'`);
  await s.wait(450);
  const helpText = await s.text('#view');
  check('#/help route renders the install guide', helpText.includes('افزودن به صفحه خانه'));
  check('help covers all three games',
    helpText.includes('مافیا') && helpText.includes('جاسوس') && helpText.includes('پانتومیم'));
  check('help route marks its nav item current',
    await js(`document.querySelector('[data-nav="help"]').getAttribute('aria-current') === 'page'`));

  // Browser back returns to home
  await js(`history.back()`);
  await s.wait(500);
  check('browser back returns to the dashboard', (await s.text('h1')).includes('یک شب'));

  // Settings route + sound preference
  await js(`location.hash = '#/settings'`);
  await s.wait(450);
  check('#/settings route renders', (await s.text('#view')).includes('تنظیمات'));
  await js(`document.getElementById('soundSwitch').click()`);
  await s.wait(350);
  const stored = await js(`JSON.stringify({ hub: localStorage.getItem('dourhami.settings.v1'), mafia: localStorage.getItem('mafia.sound'), spy: localStorage.getItem('spyfall.sound') })`);
  const parsed = JSON.parse(stored);
  check('sound preference is stored for the whole platform',
    parsed.hub?.includes('"sound":false') && parsed.mafia === '0' && parsed.spy === '0', stored);
  await s.goto(BASE + '#/settings');
  await s.wait(500);
  check('sound preference survives a reload',
    await js(`document.getElementById('soundSwitch').checked === false`));

  // Clear local data with confirmation
  await js(`localStorage.setItem('mafia.state.v1', '{"test":1}'); localStorage.setItem('pantomime.config.v1', '{"test":1}')`);
  await s.click('#clearData');
  check('clear-data confirmation dialog opens', await js(`document.getElementById('confirmDialog').open`));
  await s.click('[data-confirm="yes"]');
  const cleared = await js(`JSON.stringify({ mafia: localStorage.getItem('mafia.state.v1'), panto: localStorage.getItem('pantomime.config.v1'), hub: localStorage.getItem('dourhami.settings.v1') })`);
  check('confirmed clear removes local data', JSON.parse(cleared).mafia === null && JSON.parse(cleared).panto === null, cleared);

  // Install fallback (headless Chrome has no beforeinstallprompt)
  await s.goto(BASE);
  await s.wait(400);
  await s.click('#installBtn');
  const installOpen = await js(`document.getElementById('installDialog').open`);
  const installText = installTextSafe(await s.text('#installDialog'));
  check('install button falls back to platform instructions', installOpen && installText.includes('Safari') && installText.includes('اندروید'));

  // Accessibility basics
  const unnamed = await js(`[...document.querySelectorAll('button')].filter(b => !(b.textContent.trim() || b.getAttribute('aria-label'))).length`);
  check('every button has an accessible name', unnamed === 0, `${unnamed} unnamed`);
  check('single main landmark', await js(`document.querySelectorAll('main').length === 1`));

  // Manifest metadata and icon availability
  const manifest = await js(`fetch('manifest.webmanifest').then(r => r.json())`);
  const iconStatuses = await js(`Promise.all(${JSON.stringify(manifest.icons.map(i => i.src))}.map(src => fetch(src).then(r => r.status)))`);
  check('manifest is Persian, RTL, standalone and relative',
    manifest.lang === 'fa' && manifest.dir === 'rtl' && manifest.display === 'standalone'
    && manifest.start_url === './' && manifest.scope === './', JSON.stringify({ lang: manifest.lang, dir: manifest.dir, start: manifest.start_url }));
  check('manifest declares 192/512/maskable icons and all load',
    manifest.icons.length === 3 && iconStatuses.every(status => status === 200), iconStatuses.join(','));

  const absolute = await js(`[...document.querySelectorAll('[src],[href]')].map(el => el.getAttribute('src') || el.getAttribute('href')).filter(v => v && v.startsWith('/') && !v.startsWith('//'))`);
  check('hub uses relative asset paths only', absolute.length === 0, JSON.stringify(absolute));

  // Responsive: no horizontal overflow on the dashboard
  const overflows = [];
  for (const width of [360, 390, 768, 1024, 1440]) {
    await s.resize(width, 900);
    await s.goto(BASE);
    await s.wait(350);
    const overflow = await js(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`);
    if (overflow) overflows.push(width);
  }
  check('no horizontal overflow at 360/390/768/1024/1440', overflows.length === 0, overflows.join(','));

  check('no console errors across routes', s.errors.length === 0, s.errors.slice(0, 2).join(' | '));
} catch (error) {
  check('hub suite ran without an exception', false, error.message);
} finally {
  await s.close();
}

function installTextSafe(text) { return text || ''; }

const failed = results.filter(r => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} hub checks passed`);
if (failed.length) process.exitCode = 1;
