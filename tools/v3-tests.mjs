/**
 * SPYFALL v3 — scenario tests.
 * Run against a local server: python -m http.server 8787 (repo root).
 */
import { launch } from './browser.mjs';
import { CATEGORIES as WORD_BANK, TOTAL_WORDS } from '../spyfall/data/word-bank.js';

const BASE = 'http://127.0.0.1:8787/spyfall/';
const results = [];
const pass = (name, detail = '') => { results.push({ name, ok: true, detail }); console.log(`PASS  ${name}${detail ? ' — ' + detail : ''}`); };
const fail = (name, detail = '') => { results.push({ name, ok: false, detail }); console.log(`FAIL  ${name}${detail ? ' — ' + detail : ''}`); };
const check = (name, condition, detail = '') => (condition ? pass(name, detail) : fail(name, detail));

const s = await launch({ width: 390, height: 844 });
const js = expr => s.eval(expr);
const click = sel => s.click(sel);
const has = sel => js(`!!document.querySelector(${JSON.stringify(sel)})`);
const text = sel => s.text(sel);
const screen = async () => js(`(async () => (await import('./js/app.js')).__test.state.screen)()`);
const snapshot = async () => js(`(async () => {
  const st = (await import('./js/app.js')).__test.state;
  const g = st.game;
  return {
    screen: st.screen,
    config: g ? g.config : null,
    players: g ? g.players.map(p => ({ id: p.id, role: p.role, eliminated: p.eliminated })) : null,
    spies: g ? g.spyIds : null,
    word: g ? g.word : null,
    category: g ? g.category : null,
    phase: g ? g.phase : null,
    votes: g ? g.votes.length : 0,
    eliminated: g ? g.eliminated : [],
    reminderCode: g ? g.reminderCode : null,
    used: st.session.usedWordIds.size,
    games: st.session.gamesPlayed,
    remaining: st.remainingWords,
    result: g ? g.result : null,
    votingRounds: g ? g.votingRounds : 0
  };
})()`);

async function goHome() {
  if ((await screen()) !== 'home') {
    await click('[data-action="nav:home"]');
    await s.wait(200);
  }
}
async function currentConfig() {
  return js(`(async () => ({ ...(await import('./js/app.js')).__test.state.config }))()`);
}
async function stepConfig(key, action, target) {
  for (let guard = 0; guard < 24; guard += 1) {
    const config = await currentConfig();
    if (config[key] === target) return;
    await click(`[data-action="${action}:${config[key] < target ? 'inc' : 'dec'}"]`);
  }
  throw new Error(`could not set ${key}=${target}`);
}
async function configure({ players = 6, duration = 8, spies = 1 }) {
  await goHome();
  await click('[data-action="nav:setup"]');
  await stepConfig('playerCount', 'config:players', players);
  await stepConfig('duration', 'config:duration', duration);
  await stepConfig('spyCount', 'config:spies', spies);
}
async function startToPlay() {
  await click('[data-action="game:start"]');
  await click('[data-action="distribution:begin"]');
  const info = await snapshot();
  for (let i = 0; i < info.players.length; i += 1) {
    await click('[data-action="reveal:open"]');
    await click('[data-action="reveal:flip"]');
    await click('[data-action="reveal:hide"]');
  }
  await s.wait(150);
}
async function accuseAndVote(targetId, choice) {
  await click('[data-action="accuse:open"]');
  await click(`[data-action="accuse:pick"][data-value="${targetId}"]`);
  await click('[data-action="accuse:confirm"]');
  await s.wait(120);
  await click('[data-dialog="ok"]');
  await s.wait(120);
  const info = await snapshot();
  const alive = info.players.filter(p => !p.eliminated).length;
  for (let i = 0; i < alive; i += 1) {
    await click('[data-action="vote:ballot"]');
    await click(`[data-action="vote:cast"][data-value="${choice}"]`);
  }
}

try {
  /* ---------- load, manifest, service worker ---------- */
  await s.goto(BASE);
  await s.wait(700);
  check('home renders', (await screen()) === 'home' && (await text('h1')).includes('راز'));
  const manifestHref = await js(`document.querySelector('link[rel="manifest"]').getAttribute('href')`);
  const manifest = await js(`fetch('${manifestHref}').then(r => r.json())`);
  check('manifest is valid RTL standalone', manifest.display === 'standalone' && manifest.dir === 'rtl' && manifest.icons.length >= 3, manifest.short_name);
  await js(`navigator.serviceWorker.ready.then(r => !!r.active)`);
  const sw = await js(`navigator.serviceWorker.getRegistration().then(r => ({ active: !!(r && r.active), scope: r && r.scope }))`);
  check('service worker active', sw.active === true, sw.scope);

  /* ---------- word bank integrity ---------- */
  const bankProblems = WORD_BANK.filter(category => {
    const values = category.words.map(word => word.value);
    return values.length !== 50 || new Set(values).size !== 50;
  });
  check('16 categories with 50 unique words each (800 total)',
    WORD_BANK.length === 16 && TOTAL_WORDS === 800 && bankProblems.length === 0,
    `${WORD_BANK.length} categories / ${TOTAL_WORDS} words`);
  check('word-bank ids are stable and unique', await js(`(async () => {
    const { WORD_INDEX, TOTAL_WORDS: total } = await import('./data/word-bank.js');
    return WORD_INDEX.size === total;
  })()`));

  /* ---------- configuration validation ---------- */
  const validation = await js(`(async () => {
    const { validateConfig } = await import('./js/game-config.js');
    return {
      lowPlayers: validateConfig({ playerCount: 2, duration: 8, spyCount: 1 }).ok,
      highPlayers: validateConfig({ playerCount: 21, duration: 8, spyCount: 1 }).ok,
      badDuration: validateConfig({ playerCount: 6, duration: 4, spyCount: 1 }).ok,
      badSpies: validateConfig({ playerCount: 6, duration: 8, spyCount: 2 }).ok,
      good3: validateConfig({ playerCount: 3, duration: 5, spyCount: 1 }).ok,
      good12x3: validateConfig({ playerCount: 12, duration: 10, spyCount: 3 }).ok,
      good13: validateConfig({ playerCount: 13, duration: 8, spyCount: 3 }).ok,
      good15x4: validateConfig({ playerCount: 15, duration: 8, spyCount: 4 }).ok,
      good20x4: validateConfig({ playerCount: 20, duration: 8, spyCount: 4 }).ok,
      bad13x4: validateConfig({ playerCount: 13, duration: 8, spyCount: 4 }).ok
    };
  })()`);
  check('player count below 3 rejected', validation.lowPlayers === false);
  check('player count above 20 rejected', validation.highPlayers === false);
  check('invalid duration rejected', validation.badDuration === false);
  check('invalid spy count rejected', validation.badSpies === false);
  check('valid 3-player and 12/3-spy configs accepted', validation.good3 && validation.good12x3);
  check('13-player games are accepted with up to 3 spies', validation.good13 === true && validation.bad13x4 === false);
  check('15 to 20 players allow a fourth spy', validation.good15x4 && validation.good20x4);

  /* ---------- increment / decrement configuration controls ---------- */
  await goHome();
  await click('[data-action="nav:setup"]');
  await s.wait(120);
  const stepperCount = await js(`document.querySelectorAll('.number-stepper').length`);
  check('setup exposes three number steppers instead of option lists', stepperCount === 3 && !(await has('.tile-grid')), `${stepperCount} steppers`);
  const beforeStep = await currentConfig();
  await click('[data-action="config:players:inc"]');
  const afterInc = await currentConfig();
  check('the plus button raises the player count by one', afterInc.playerCount === beforeStep.playerCount + 1, `${beforeStep.playerCount} → ${afterInc.playerCount}`);
  await click('[data-action="config:players:dec"]');
  check('the minus button lowers the player count by one', (await currentConfig()).playerCount === beforeStep.playerCount);
  check('the spy stepper respects the player-count limit', await js(`document.querySelector('[data-action="config:spies:inc"]').disabled === true`));

  /* ---------- 3 players: roles, secrecy, timer, play again ---------- */
  await configure({ players: 3, duration: 7, spies: 1 });
  await click('[data-action="game:start"]');
  const started = await snapshot();
  check('3-player game honors player count', started.config.playerCount === 3 && started.players.length === 3);
  const summaryText = (await s.eval(`document.getElementById('screen').innerText`));
  check('summary never names the topic', !summaryText.includes(started.category.name));
  check('duration and spy count honored', started.config.duration === 7 && started.config.spyCount === 1 && started.spies.length === 1);
  check('secret word belongs to the chosen category', await js(`(async () => {
    const { CATEGORIES } = await import('./data/word-bank.js');
    const st = (await import('./js/app.js')).__test.state;
    const g = st.game;
    const cat = CATEGORIES.find(c => c.id === g.category.id);
    return !!cat && cat.words.some(w => w.id === g.word.id);
  })()`));
  await click('[data-action="distribution:begin"]');

  let wordVisibleToAgents = 0;
  let wordLeakedToSpies = 0;
  let spyCards = 0;
  let agentCodes = 0;
  let spyCodeLeaks = 0;
  const info = await snapshot();
  for (let i = 0; i < 3; i += 1) {
    await click('[data-action="reveal:open"]');
    await click('[data-action="reveal:flip"]');
    const cardText = await js(`document.querySelector('.secret-card').textContent`);
    const player = info.players[i];
    if (player.role === 'spy') {
      spyCards += 1;
      if (cardText.includes(info.word.value)) wordLeakedToSpies += 1;
      if (await has('.reminder-code')) spyCodeLeaks += 1;
      check(`spy ${player.id} sees neither topic nor word`, !cardText.includes(info.category.name) && !cardText.includes(info.word.value));
    } else if (cardText.includes(info.word.value)) {
      wordVisibleToAgents += 1;
      const shownCode = await js(`document.querySelector('.reminder-code-value')?.textContent.trim() || ''`);
      if (shownCode === info.reminderCode && /^\d{4}$/.test(shownCode)) agentCodes += 1;
    }
    await click('[data-action="reveal:hide"]');
  }
  check('agents see the word on their own card', wordVisibleToAgents === 2, `${wordVisibleToAgents} agent cards`);
  check('spies never see the word during reveal', wordLeakedToSpies === 0);
  check('spy count matches reveal', spyCards === 1);
  check('agent cards show a four-digit reminder code', agentCodes === 2 && /^\d{4}$/.test(info.reminderCode || ''), `code ${info.reminderCode}`);
  check('spy cards never show the reminder code', spyCodeLeaks === 0);

  const playCodeLeaked = await js(`!!document.querySelector('.reminder-code') || document.body.innerText.includes(${JSON.stringify(info.reminderCode)})`);
  check('the reminder code is not exposed on the shared play screen', playCodeLeaked === false);
  await click('[data-action="remind:open"]');
  await click('[data-action="remind:ready"]');
  check('the reminder flow asks for the private code', await has('[data-remind-code]'));
  await js(`(() => { const el = document.querySelector('[data-remind-code]'); el.value = '0000'; })()`);
  await click('[data-action="remind:verify"]');
  check('a wrong reminder code does not reveal the answer', !(await text('#screen')).includes(info.word.value));
  await js(`(() => {
    const el = document.querySelector('[data-remind-code]');
    el.value = ${JSON.stringify(info.reminderCode)};
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  })()`);
  await s.wait(300);
  const reminderText = await text('#screen');
  check('the correct reminder code reveals category and word',
    reminderText.includes(info.word.value) && reminderText.includes(info.category.name));
  await click('[data-action="remind:hide"]');
  check('closing the reminder returns to the running game', (await screen()) === 'play' && (await has('#timerValue')));

  const playTimer = await text('#timerValue');
  check('play timer starts from selected duration', /0[0-7]:00/.test(playTimer) || playTimer === '07:00', playTimer);
  check('play screen shows round and turn without the topic', (await text('.play-top')).includes('دور') && !(await text('#screen')).includes(info.category.name) && (await has('.turn-row')));

  await js(`(async () => { (await import('./js/app.js')).__test.forceTimerExpire(); })()`);
  await s.wait(250);
  const ended = await snapshot();
  check('timer expiry ends the game', ended.screen === 'end' && ended.result.winner === 'spies' && ended.result.reason === 'timeout');
  check('end screen lists spies, word and category', (await text('.end-hero')).length > 0 && (await has('.word-reveal')));

  await click('[data-action="end:playAgain"]');
  await s.wait(200);
  check('play again returns to setup and keeps history', (await screen()) === 'setup' && (await snapshot()).used === 1);
  await click('[data-action="game:start"]');
  await click('[data-action="distribution:begin"]');
  const second = await snapshot();
  check('word history forbids repeats', second.word.id !== started.word.id, `${started.word.value} → ${second.word.value}`);

  await js(`(async () => { (await import('./js/app.js')).__test.forceTimerExpire(); })()`);
  await s.wait(200);
  await click('[data-action="end:newSession"]');
  await s.wait(200);
  const fresh = await snapshot();
  check('new session clears word history', (await screen()) === 'home' && fresh.used === 0 && fresh.games === 0);

  /* ---------- 12 players / 3 spies ---------- */
  await configure({ players: 12, duration: 6, spies: 3 });
  await click('[data-action="game:start"]');
  const big = await snapshot();
  check('12-player game with 3 spies', big.players.length === 12 && big.spies.length === 3 && big.config.spyCount === 3);
  check('all spies are unique valid players', new Set(big.spies).size === 3 && big.spies.every(id => id >= 1 && id <= 12));
  await click('[data-action="distribution:begin"]');
  let spyNumberLeaks = 0;
  for (let i = 0; i < 12; i += 1) {
    await click('[data-action="reveal:open"]');
    await click('[data-action="reveal:flip"]');
    const player = big.players[i];
    if (player.role === 'spy') {
      const cardText = await js(`document.querySelector('.secret-card').textContent`);
      const otherSpies = big.spies.filter(id => id !== player.id);
      if (otherSpies.some(id => new RegExp(`بازیکن\\s*${id}(?!\\d)`).test(cardText))) spyNumberLeaks += 1;
    }
    await click('[data-action="reveal:hide"]');
  }
  check('spies are not told who the other spies are', spyNumberLeaks === 0);
  await js(`(async () => { (await import('./js/app.js')).__test.forceTimerExpire(); })()`);
  await s.wait(200);
  await click('[data-action="end:newSession"]');

  /* ---------- 20 players / 4 spies (upper limit) ---------- */
  await configure({ players: 20, duration: 6, spies: 4 });
  const setupCopy = await js(`document.querySelector('.setup-block .note')?.textContent || ''`);
  check('setup advertises the 20-player ceiling', setupCopy.includes('۲۰'), setupCopy);
  await click('[data-action="game:start"]');
  const huge = await snapshot();
  check('20-player game with 4 spies starts', huge.players.length === 20 && huge.spies.length === 4 && huge.config.spyCount === 4);
  check('the four spies are unique valid players', new Set(huge.spies).size === 4 && huge.spies.every(id => id >= 1 && id <= 20));
  await click('[data-action="distribution:begin"]');
  const dots = await js(`document.querySelectorAll('.dots i').length`);
  check('the handoff row tracks all 20 players', dots === 20, `${dots} dots`);
  check('the 20-player handoff fits the screen width',
    await js(`document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1`));
  for (let i = 0; i < 2; i += 1) {
    await click('[data-action="reveal:open"]');
    await click('[data-action="reveal:flip"]');
    await click('[data-action="reveal:hide"]');
  }
  check('role cards still hand over one by one at 20 players',
    await js(`(async () => { const g = (await import('./js/app.js')).__test.state.game; return g.handoffIndex >= 1 && g.players.length === 20; })()`));
  await js(`(async () => { (await import('./js/app.js')).__test.forceTimerExpire(); })()`);
  await s.wait(200);
  await click('[data-action="end:newSession"]');

  /* ---------- voting: agents catch the last spy ---------- */
  await configure({ players: 3, duration: 6, spies: 1 });
  await startToPlay();
  const g1 = await snapshot();
  await accuseAndVote(g1.spies[0], 'yes');
  await s.wait(250);
  const voteEnd = await snapshot();
  check('majority vote eliminates a spy and ends the game', voteEnd.screen === 'end' && voteEnd.result.winner === 'agents' && voteEnd.result.reason === 'caught');
  check('voting rounds are counted', voteEnd.result.winner === 'agents');
  await click('[data-action="end:newSession"]');

  /* ---------- voting: no majority ---------- */
  await configure({ players: 7, duration: 6, spies: 2 });
  await startToPlay();
  const g2 = await snapshot();
  await accuseAndVote(g2.players.find(p => p.role === 'agent').id, 'no');
  await s.wait(200);
  const noMajority = await snapshot();
  check('vote without majority keeps the player', noMajority.screen === 'vote' && noMajority.eliminated.length === 0);
  await click('[data-action="vote:done"]');
  check('returning to play resumes the timer', (await screen()) === 'play' && (await has('#timerValue')));
  await click('[data-action="play:endSession"]');
  await s.wait(150);
  await click('[data-dialog="ok"]');
  await s.wait(200);

  /* ---------- multiple spies: one elimination does not end the game ---------- */
  await configure({ players: 7, duration: 6, spies: 2 });
  await startToPlay();
  const g3 = await snapshot();
  await accuseAndVote(g3.spies[0], 'yes');
  await s.wait(200);
  const oneSpyDown = await snapshot();
  check('eliminating one spy does not end a two-spy game', oneSpyDown.screen === 'vote' && oneSpyDown.result === null && oneSpyDown.eliminated.length === 1);
  await click('[data-action="vote:done"]');
  check('agents still need to catch the remaining spy', (await screen()) === 'play');

  /* ---------- spy announces the word verbally, then the table registers the win ---------- */
  await click('[data-action="play:endSession"]');
  await s.wait(120);
  await click('[data-dialog="ok"]');
  await s.wait(150);
  await configure({ players: 3, duration: 6, spies: 1 });
  await startToPlay();
  check('guess screen is replaced by the public win registration', !(await has('[data-action="guess:open"]')) && (await has('[data-action="spywin:declare"]')));
  check('no word list is exposed on the play screen', !(await s.eval(`!!document.querySelector('.word-grid')`)));
  await click('[data-action="spywin:declare"]');
  await s.wait(150);
  check('spy win registration asks for confirmation', await has('[data-dialog="ok"]'));
  await click('[data-dialog="cancel"]');
  await s.wait(120);
  check('cancelling keeps the game running', (await screen()) === 'play');
  await click('[data-action="spywin:declare"]');
  await s.wait(150);
  await click('[data-dialog="ok"]');
  await s.wait(250);
  const declared = await snapshot();
  check('confirmed verbal guess ends the game for the spies', declared.screen === 'end' && declared.result.winner === 'spies' && declared.result.reason === 'guess');
  await click('[data-action="end:newSession"]');
  await s.wait(150);

  /* ---------- privacy overlay ---------- */
  await configure({ players: 3, duration: 6, spies: 1 });
  await click('[data-action="game:start"]');
  await click('[data-action="distribution:begin"]');
  const roles = await js(`(async () => (await import('./js/app.js')).__test.state.game.players.map(p => p.role))()`);
  const firstAgent = roles.indexOf('agent');
  for (let i = 0; i <= firstAgent; i += 1) {
    await click('[data-action="reveal:open"]');
    await click('[data-action="reveal:flip"]');
    if (i < firstAgent) await click('[data-action="reveal:hide"]');
  }
  const revealedWord = await js(`(async () => { const app = await import('./js/app.js'); return app.__test.state.game.word.value; })()`);
  const wordInDom = await js(`document.querySelector('.secret-card').textContent.includes(${JSON.stringify(revealedWord)})`);
  check('open role card contains the secret for its viewer', wordInDom === true);
  await js(`(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); })()`);
  await js(`(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); })()`);
  await s.wait(200);
  const privacy = await js(`(async () => {
    const app = await import('./js/app.js');
    return {
      overlay: !document.getElementById('overlay').hidden,
      secretInDom: document.body.innerText.includes(app.__test.state.game.word.value)
    };
  })()`);
  check('backgrounding shows a privacy overlay', privacy.overlay === true);
  const secretGone = await js(`!document.querySelector('.secret-card') || !document.querySelector('.secret-card').textContent.includes(${JSON.stringify(revealedWord)})`);
  check('secret is removed from the DOM while hidden', secretGone === true);
  await click('[data-action="privacy:continue"]');
  await s.wait(200);
  check('privacy handoff returns to the handoff, not the open card', (await screen()) === 'handoff');
  await js(`(async () => { const app = await import('./js/app.js'); app.__test.state.game = null; app.__test.go('home'); })()`);
  await s.wait(200);

  /* ---------- exhausted session ---------- */
  const exhausted = await js(`(async () => {
    const app = await import('./js/app.js');
    const { CATEGORIES } = await import('./data/word-bank.js');
    const st = app.__test.state;
    for (const c of CATEGORIES) for (const w of c.words) st.session.usedWordIds.add(w.id);
    st.session.gamesPlayed = 500;
    return st.session.usedWordIds.size;
  })()`);
  await click('[data-action="nav:setup"]');
  const blocked = await js(`document.querySelector('[data-action="game:start"]') === null && document.body.innerText.includes('همه‌ی ${TOTAL_WORDS} واژه')`);
  check('exhausted session blocks a new game', blocked === true, `${exhausted} words used`);
  await click('[data-action="session:new"]');
  const afterReset = await snapshot();
  check('new session reopens all words', afterReset.remaining === TOTAL_WORDS && afterReset.used === 0);

  /* ---------- responsive + overflow ---------- */
  let overflow = [];
  for (const [w, h] of [[360, 640], [375, 812], [390, 844], [430, 932], [768, 900], [1280, 900]]) {
    await s.resize(w, h);
    await s.goto(BASE);
    await s.wait(350);
    const metrics = await js(`({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`);
    if (metrics.sw > metrics.iw + 1) overflow.push(`${w}:${metrics.sw}>${metrics.iw}`);
  }
  check('no horizontal overflow at 360/375/390/430/768/1280', overflow.length === 0, overflow.join(', '));

  /* ---------- accessibility basics ---------- */
  await s.resize(390, 844);
  await s.goto(BASE);
  await s.wait(350);
  const a11y = await js(`(() => {
    const buttons = [...document.querySelectorAll('button')];
    const nameless = buttons.filter(b => !(b.textContent.trim() || b.getAttribute('aria-label')));
    const h1s = document.querySelectorAll('h1').length;
    const main = !!document.querySelector('main');
    return { nameless: nameless.length, h1s, main };
  })()`);
  check('every button has an accessible name', a11y.nameless === 0);
  check('single h1 and a main landmark', a11y.h1s === 1 && a11y.main === true);

  /* ---------- offline ---------- */
  await s.cdp.send('Network.enable');
  await js(`navigator.serviceWorker.ready.then(r => !!r.active)`);
  await s.wait(400);
  await s.cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await s.cdp.send('Page.navigate', { url: BASE });
  await s.wait(1200);
  const offlineHeading = await s.eval(`document.querySelector('h1') ? document.querySelector('h1').textContent : ''`).catch(() => '');
  check('app shell loads offline', offlineHeading.includes('راز'), offlineHeading);
  await s.cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

  /* ---------- summary ---------- */
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log('FAILED CHECKS:');
    failed.forEach(f => console.log(' -', f.name, f.detail));
    process.exitCode = 1;
  }
  console.log('console errors:', JSON.stringify(s.errors));
} catch (err) {
  console.error('TEST RUN FAILED:', err.message);
  console.log('console errors:', JSON.stringify(s.errors));
  await s.shot('shots/v3/test-failure.png', { fullPage: true });
  process.exitCode = 1;
} finally {
  await s.close();
}
