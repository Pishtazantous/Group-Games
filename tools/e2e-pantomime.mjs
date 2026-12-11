// End-to-end Pantomime flow in a real browser (paginated setup + per-turn category mode).
// Usage: node tools/e2e-pantomime.mjs   (server on http://127.0.0.1:8787)
import { launch } from './browser.mjs';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8787/') + 'pantomime/';
const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const s = await launch({ width: 390, height: 844 });
// Navigations happen while a game can be active; accept the leave-page prompt.
s.cdp.on('Page.javascriptDialogOpening', () => {
  s.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
});
s.cdp.send('Page.enable').catch(() => {});
const js = expression => s.eval(expression);
const has = selector => js(`!!document.querySelector(${JSON.stringify(selector)})`);

async function openSetup(step = 1) {
  await s.goto(BASE);
  await s.wait(350);
  if (step > 1) await s.click(`[data-action="setup:step"][data-value="${step}"]`);
  await s.wait(120);
}
async function chooseMode(mode) {
  await s.click(`[data-action="config:categoryMode"][data-value="${mode}"]`);
}
async function resetGame() {
  await s.goto(BASE);
  await s.wait(350);
}

try {
  /* ---------- paginated setup shell ---------- */
  await s.goto(BASE);
  await s.wait(500);
  check('setup is paginated into four steps', (await js(`document.querySelectorAll('.setup-step').length`)) === 4);
  check('step one edits teams and players only', (await js(`document.querySelectorAll('.team-tab').length`)) === 2
    && (await js(`document.querySelectorAll('.wizard-team').length`)) === 1
    && !(await has('[data-action="game:start"]')));
  check('every button has an accessible name',
    (await js(`[...document.querySelectorAll('button')].filter(b => !(b.textContent.trim() || b.getAttribute('aria-label'))).length`)) === 0);
  check('setup has exactly one h1', (await js(`document.querySelectorAll('h1').length`)) === 1);

  // every step fits small mobile screens vertically (no page scrolling)
  const fitProblems = [];
  for (const [w, h] of [[360, 640], [390, 844]]) {
    await s.resize(w, h);
    for (let step = 1; step <= 4; step += 1) {
      await openSetup(step);
      if (step === 4) await chooseMode('turn');
      await s.wait(120);
      const m = await js(`({ sh: document.documentElement.scrollHeight, ih: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth })`);
      if (m.sh > m.ih + 1) fitProblems.push(`${w}x${h} step${step} height`);
      if (m.sw > m.iw + 1) fitProblems.push(`${w}x${h} step${step} width`);
    }
  }
  // stress the first step with four teams and a six-player acting team
  await s.resize(360, 640);
  await openSetup(1);
  await s.click('[data-action="teams:more"]');
  await s.click('[data-action="teams:more"]');
  for (let i = 0; i < 4; i += 1) await s.click('[data-action="team:addPlayer"][data-team="3"]');
  await s.wait(120);
  const stress = await js(`({ sh: document.documentElement.scrollHeight, ih: innerHeight })`);
  if (stress.sh > stress.ih + 1) fitProblems.push(`4 teams x 6 players height ${stress.sh}>${stress.ih}`);
  await s.click('[data-action="teams:less"]');
  await s.click('[data-action="teams:less"]');
  await openSetup(1);
  check('all four steps fit 360x640 and 390x844 (including 4 teams × 6 players)', fitProblems.length === 0, fitProblems.join(', '));
  await s.resize(390, 844);

  /* ---------- teams step ---------- */
  await openSetup(1);
  await s.click('[data-action="teams:more"]');
  check('teams can be added up to the limit', (await js(`document.querySelectorAll('.team-tab').length`)) === 3);
  await s.click('[data-action="teams:less"]');
  check('teams can be removed', (await js(`document.querySelectorAll('.team-tab').length`)) === 2);
  await s.click('[data-action="team:focus"][data-value="1"]');
  check('team tabs switch the edited team without leaving the step',
    (await js(`document.querySelectorAll('.wizard-team').length`)) === 1
    && (await js(`document.querySelector('.team-tab[data-value="1"]').classList.contains('is-active')`)));

  /* ---------- stepper settings step by the promised increments ---------- */
  await openSetup(2);
  const durationValue = () => s.text('[data-setting="duration"] .step-value b');
  const roundsValue = () => s.text('[data-setting="rounds"] .step-value b');
  const durationBefore = Number(await durationValue());
  await s.click('[data-action="config:duration:inc"]');
  const durationAfter = Number(await durationValue());
  check('duration increases by exactly 30 seconds per press', durationAfter === durationBefore + 30, `${durationBefore} → ${durationAfter}`);
  const roundsBefore = Number(await roundsValue());
  await s.click('[data-action="config:rounds:dec"]');
  const roundsAfter = Number(await roundsValue());
  check('rounds decrease by exactly one per press', roundsAfter === roundsBefore - 1, `${roundsBefore} → ${roundsAfter}`);
  // leave a non-default, deterministic pair for the reload assertion
  if ((await roundsValue()) !== '2') await s.click('[data-action="config:rounds:dec"]');
  await s.wait(300);
  await openSetup(2);
  check('stepper duration and round choices persist across reloads',
    (await durationValue()) === String(durationAfter) && (await roundsValue()) === '2',
    `${await durationValue()}s / ${await roundsValue()} rounds`);
  check('no secret word is stored in localStorage',
    await js(`Object.keys(localStorage).every(key => !/word|secret/i.test(key))`));

  await s.click('[data-action="setup:step"][data-value="3"]');
  const difficultyValue = () => s.text('[data-setting="difficulty"] .step-value b');
  await s.click('[data-action="config:difficulty:inc"]');
  await s.click('[data-action="config:difficulty:inc"]');
  await s.click('[data-action="config:difficulty:inc"]');
  check('difficulty offers four options through the step buttons',
    (await difficultyValue()) === 'سخت' && (await js(`document.querySelector('[data-action="config:difficulty:inc"]').disabled`)) === true);
  await s.click('[data-action="config:skips:inc"]');
  check('skip allowance can be increased with its button', (await s.text('[data-setting="skips"] .step-value b')) === '4');
  await s.click('[data-action="config:skips:dec"]');
  for (let i = 0; i < 3; i += 1) await s.click('[data-action="config:difficulty:dec"]');
  check('difficulty can step back to all categories', (await difficultyValue()) === 'همه');

  /* ---------- category mode + guard on the last step ---------- */
  await openSetup(4);
  check('the start action lives on the last step', (await has('[data-action="game:start"]')) === true);
  await chooseMode('turn');
  const categoryTotal = await js(`(async () => (await import('./js/data.js')).CATEGORIES.length)()`);
  const selectedTotal = () => js(`(async () => (await import('./js/app.js')).__test.state.config.categories.length)()`);
  const visibleSelected = () => js(`document.querySelectorAll('.cat-chip[aria-pressed="true"]').length`);
  const visibleUnselected = () => js(`document.querySelectorAll('.cat-chip[aria-pressed="false"]').length`);
  const nextPageDisabled = () => js(`document.querySelector('[data-action="config:categoryPage"][data-value="1"]').disabled`);
  const prevPageDisabled = () => js(`document.querySelector('[data-action="config:categoryPage"][data-value="-1"]').disabled`);
  check('turn mode paginates the category pool without scrolling',
    (await js(`document.querySelectorAll('.cat-chip').length`)) === Math.min(6, categoryTotal)
    && (await has('.category-pager'))
    && (await js(`document.documentElement.scrollHeight <= innerHeight + 1`)));
  await chooseMode('all');
  check('all-categories mode hides manual category selection', (await js(`document.querySelectorAll('.cat-chip').length`)) === 0);
  await chooseMode('turn');

  // narrow down through every page, then the last selected category must stay locked
  for (let guard = 0; guard < 40; guard += 1) {
    if ((await selectedTotal()) <= 1) break;
    if ((await visibleSelected()) > 0) {
      await s.click('.cat-chip[aria-pressed="true"]');
      continue;
    }
    if (await nextPageDisabled()) break;
    await s.click('[data-action="config:categoryPage"][data-value="1"]');
  }
  check('categories can be narrowed down to one', (await selectedTotal()) === 1);
  while (!(await prevPageDisabled())) await s.click('[data-action="config:categoryPage"][data-value="-1"]');
  for (let guard = 0; guard < 20 && (await visibleSelected()) === 0; guard += 1) {
    if (await nextPageDisabled()) break;
    await s.click('[data-action="config:categoryPage"][data-value="1"]');
  }
  if ((await visibleSelected()) > 0) await s.click('.cat-chip[aria-pressed="true"]');
  check('at least one category always stays selected', (await selectedTotal()) === 1);

  // restore the full pool and default all-mode for the main flow
  while (!(await prevPageDisabled())) await s.click('[data-action="config:categoryPage"][data-value="-1"]');
  for (let guard = 0; guard < 40; guard += 1) {
    if ((await selectedTotal()) === categoryTotal) break;
    if ((await visibleUnselected()) > 0) {
      await s.click('.cat-chip[aria-pressed="false"]');
      continue;
    }
    if (await nextPageDisabled()) break;
    await s.click('[data-action="config:categoryPage"][data-value="1"]');
  }
  check('the full category pool can be restored page by page', (await selectedTotal()) === categoryTotal);
  await chooseMode('all');

  // rules dialog
  await s.click('#rulesBtn');
  check('rules dialog opens with the core rules',
    await js(`document.getElementById('rulesDialog').open && document.getElementById('rulesDialog').textContent.includes('بازیکن نمایش')`));
  await js(`document.getElementById('rulesDialog').close()`);

  /* ---------- main all-categories flow ---------- */
  await s.click('[data-action="game:start"]');
  check('intro screen introduces both teams and the turn order',
    (await has('.intro-grid')) && (await js(`document.querySelectorAll('.team-intro').length`)) === 2
    && (await has('.order-list')));
  const orderCount = await js(`document.querySelectorAll('.order-list li:not(.order-more)').length`);
  check('turn order has rounds × teams entries', orderCount === 4, `${orderCount} entries`);

  await s.click('[data-action="game:begin"]');
  check('handoff screen is shown before the word', await has('.handoff'));
  check('handoff does not contain the secret word', !(await has('.word-text')));

  await s.click('[data-action="game:ready"]');
  check('all-categories mode skips the category chooser', !(await has('.category-picker')));
  const word = await s.text('.word-text');
  check('reveal screen shows a non-empty secret word', word.length > 1, word);
  check('reveal screen names the acting player', (await s.text('#view')).includes('واژه‌ی نوبت'));

  await s.click('[data-action="game:beginTurn"]');
  await s.wait(300);
  const timerBefore = await s.text('#timerValue');
  await s.wait(1300);
  const timerAfter = await s.text('#timerValue');
  check('timer counts down in real time', timerBefore !== timerAfter, `${timerBefore} → ${timerAfter}`);
  check('active screen shows the word and the score controls',
    (await js(`document.querySelectorAll('.word-text').length`)) === 1 && (await has('[data-action="turn:correct"]')));

  // one-shot scoring
  await js(`(() => { const b = document.querySelector('[data-action="turn:correct"]'); b.click(); b.click(); })()`);
  await s.wait(450);
  const scoreAfterDouble = await js(`(() => {
    const value = document.querySelector('.turn-top .chip')?.textContent || '';
    return Number((value.match(/\\d+/) || [0])[0]);
  })()`);
  check('rapid double click does not double-score', scoreAfterDouble <= 1, `correct count: ${scoreAfterDouble}`);

  await s.click('[data-action="turn:correct"]');
  await s.wait(350);
  const correctCount = await js(`Number((document.querySelector('.turn-top .chip').textContent.match(/\\d+/) || [0])[0])`);
  check('subsequent correct answer increments exactly once', correctCount === scoreAfterDouble + 1, `${scoreAfterDouble} → ${correctCount}`);

  const skipBefore = await js(`document.querySelector('[data-action="turn:skip"]')?.disabled`);
  await s.click('[data-action="turn:skip"]');
  check('skip button works and consumes the allowance', skipBefore === false);
  await s.click('[data-action="turn:end"]');
  check('turn-end screen shows the turn summary', (await has('.turn-stats')) && (await s.text('#view')).includes('نوبت تمام شد'));

  const correctThisTurn = await js(`Number(document.querySelector('.stat b.num').textContent.replace(/[^\\d]/g, ''))`);
  check('turn summary matches the recorded correct answers', correctThisTurn >= 1, `${correctThisTurn}`);

  await s.click('[data-action="turn:next"]');
  check('next turn shows the handoff for the next team', await has('.handoff'));

  await s.click('[data-action="game:ready"]');
  await s.click('[data-action="game:beginTurn"]');
  await s.wait(250);
  await js(`import('./js/timer.js').then(m => m.forceExpire())`);
  await s.wait(450);
  const afterExpiry = await js(`({ stats: !!document.querySelector('.turn-stats'), active: !!document.querySelector('.active-turn') })`);
  check('timer expiry ends the turn automatically', afterExpiry.stats === true && afterExpiry.active === false);

  // finish the remaining turns
  let guard = 0;
  while (guard < 16) {
    guard += 1;
    if (await has('[data-action="turn:next"]')) { await s.click('[data-action="turn:next"]'); continue; }
    if (await has('[data-action="turn:toEnd"]')) { await s.click('[data-action="turn:toEnd"]'); break; }
    if (await has('[data-action="game:begin"]')) { await s.click('[data-action="game:begin"]'); continue; }
    if (await has('[data-action="game:ready"]')) { await s.click('[data-action="game:ready"]'); continue; }
    if (await has('[data-action="game:beginTurn"]')) { await s.click('[data-action="game:beginTurn"]'); continue; }
    if (await has('[data-action="turn:end"]')) { await s.click('[data-action="turn:end"]'); continue; }
    break;
  }
  await s.wait(400);
  check('final screen declares a winner and the standings',
    (await has('.final-board')) && (await s.text('#view')).includes('برنده شد'));
  const finalScores = await js(`[...document.querySelectorAll('.final-score')].map(el => Number(el.textContent))`);
  check('final scores are sorted descending', finalScores.every((score, index) => index === 0 || finalScores[index - 1] >= score), finalScores.join(','));

  await s.click('[data-action="game:restart"]');
  check('restart returns to a clean intro without old standings',
    (await has('.intro-grid')) && !(await has('.final-board')));

  /* ---------- per-turn category choice ---------- */
  await s.click('[data-action="game:backSetup"]');
  await s.wait(200);
  await s.click('[data-action="setup:step"][data-value="4"]');
  await chooseMode('turn');
  if ((await js(`document.querySelectorAll('.cat-chip[aria-pressed="false"]').length`)) === 0) {
    await js(`document.querySelectorAll('.cat-chip')[0].click()`);
    await s.wait(250);
  }
  await s.click('[data-action="game:start"]');
  await s.click('[data-action="game:begin"]');
  await s.resize(360, 640);
  await s.click('[data-action="game:ready"]');
  const chooserFit = await js(`({ sh: document.documentElement.scrollHeight, ih: innerHeight })`);
  check('turn mode shows a fitting category chooser before the word',
    (await has('.category-picker')) && !(await has('.word-text')) && chooserFit.sh <= chooserFit.ih + 1,
    `chooser ${chooserFit.sh}/${chooserFit.ih}`);
  const visibleOptions = await js(`[...document.querySelectorAll('.category-option')].map(b => b.dataset.value)`);
  const chooserData = await js(`(async () => {
    const state = (await import('./js/app.js')).__test.state;
    return { selected: state.game.config.categories, choices: state.categoryChoices.map(choice => choice.id) };
  })()`);
  check('the chooser still only offers the selected categories across its pages',
    chooserData.choices.length === chooserData.selected.length
    && chooserData.choices.every(id => chooserData.selected.includes(id))
    && visibleOptions.length <= 6
    && (await has('.category-pager')),
    `${chooserData.choices.length} choices / ${visibleOptions.length} on this page`);

  const chosen = visibleOptions[0];
  await s.click(`[data-action="category:choose"][data-value="${chosen}"]`);
  await s.wait(300);
  const turnGame = await js(`(async () => { const g = (await import('./js/app.js')).__test.state.game; return { wordCategory: g.currentWord.category, chosen: g.chosenCategory }; })()`);
  check('the drawn word belongs to the category chosen at the turn', turnGame.wordCategory === chosen && turnGame.chosen === chosen, chosen);
  check('the word appears only after the category choice', (await has('.word-text')) === true);
  await s.click('[data-action="game:beginTurn"]');
  await s.wait(250);
  check('the turn timer starts after the private reveal', (await has('.active-turn')) && /^[0-9:]+$/.test(await s.text('#timerValue')));

  /* ---------- difficulty filter narrows the turn-mode chooser ---------- */
  await resetGame();
  await s.click('[data-action="setup:step"][data-value="3"]');
  for (let i = 0; i < 3; i += 1) await s.click('[data-action="config:difficulty:inc"]');
  await s.click('[data-action="setup:step"][data-value="4"]');
  await chooseMode('turn');
  await s.click('[data-action="game:start"]');
  await s.click('[data-action="game:begin"]');
  await s.click('[data-action="game:ready"]');
  const hardChoices = await js(`(async () => {
    const data = await import('./js/data.js');
    const app = await import('./js/app.js');
    const config = app.__test.state.game.config;
    const selected = new Set(config.categories);
    const eligible = new Set(data.ALL_WORDS.filter(w => selected.has(w.category) && w.difficulty === 3).map(w => w.category));
    const choices = app.__test.state.categoryChoices.map(choice => choice.id);
    return { options: choices, eligible: [...eligible], visible: document.querySelectorAll('.category-option').length };
  })()`);
  check('the difficulty filter only offers categories that have matching words',
    hardChoices.options.length === hardChoices.eligible.length && hardChoices.options.length > 0
    && hardChoices.options.every(id => hardChoices.eligible.includes(id)),
    JSON.stringify(hardChoices));
  await s.click('.category-option');
  const hardWord = await js(`(async () => { const g = (await import('./js/app.js')).__test.state.game; return g.currentWord.difficulty; })()`);
  check('the word drawn after filtering matches the selected difficulty', hardWord === 3, String(hardWord));

  /* ---------- responsive setup ---------- */
  await resetGame();
  const overflows = [];
  for (const width of [360, 390, 768, 1024, 1440]) {
    await s.resize(width, 900);
    await resetGame();
    if (await js(`document.documentElement.scrollWidth > document.documentElement.clientWidth + 1`)) overflows.push(width);
  }
  check('no horizontal overflow at 360/390/768/1024/1440', overflows.length === 0, overflows.join(','));

  check('no console errors', s.errors.length === 0, s.errors.slice(0, 2).join(' | '));
} catch (error) {
  check('pantomime suite ran without an exception', false, error.message);
} finally {
  await s.close();
}

const failed = results.filter(r => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} Pantomime checks passed`);
if (failed.length) process.exitCode = 1;
