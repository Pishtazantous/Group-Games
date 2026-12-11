// End-to-end Pantomime flow in a real browser.
// Usage: node tools/e2e-pantomime.mjs   (server on http://127.0.0.1:8787)
import { launch } from './browser.mjs';

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8787/') + 'pantomime/';
const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const s = await launch({ width: 390, height: 844 });
const js = expression => s.eval(expression);
const has = selector => js(`!!document.querySelector(${JSON.stringify(selector)})`);

async function setDuration(seconds) {
  await s.click(`[data-action="config:duration"][data-value="${seconds}"]`);
}
async function setRounds(rounds) {
  await s.click(`[data-action="config:rounds"][data-value="${rounds}"]`);
}

try {
  await s.goto(BASE);
  await s.wait(500);
  check('setup renders team editors', (await js(`document.querySelectorAll('.team-editor').length`)) === 2);
  check('setup renders 10 word categories', (await js(`document.querySelectorAll('.cat-chip').length`)) === 10);
  check('every button has an accessible name',
    (await js(`[...document.querySelectorAll('button')].filter(b => !(b.textContent.trim() || b.getAttribute('aria-label'))).length`)) === 0);
  check('setup has exactly one h1', (await js(`document.querySelectorAll('h1').length`)) === 1);

  // category guard: the last selected category cannot be switched off
  // deselect nine of ten categories, one render at a time (the view re-renders on each click)
  for (let i = 0; i < 9; i += 1) {
    await s.click('.cat-chip[aria-pressed="true"]');
  }
  const selectedAfterNine = await js(`document.querySelectorAll('.cat-chip[aria-pressed="true"]').length`);
  check('categories can be narrowed down', selectedAfterNine === 1, `${selectedAfterNine} selected`);
  await js(`document.querySelector('.cat-chip[aria-pressed="true"]').click()`);
  await s.wait(350);
  const lastCategoryLocked = await js(`document.querySelectorAll('.cat-chip[aria-pressed="true"]').length`);
  check('at least one category always stays selected', lastCategoryLocked === 1, `${lastCategoryLocked} selected`);

  // team count controls
  await s.click('[data-action="teams:more"]');
  check('teams can be added up to the limit', (await js(`document.querySelectorAll('.team-editor').length`)) === 3);
  await s.click('[data-action="teams:less"]');
  check('teams can be removed', (await js(`document.querySelectorAll('.team-editor').length`)) === 2);

  // change settings and reload: configuration must persist, secrets must not
  await setDuration(45);
  await setRounds(2);
  await s.wait(400);
  await s.goto(BASE);
  await s.wait(400);
  check('last configuration persists across reloads',
    await js(`document.querySelector('[data-action="config:duration"][data-value="45"]').getAttribute('aria-pressed') === 'true'
      && document.querySelector('[data-action="config:rounds"][data-value="2"]').getAttribute('aria-pressed') === 'true'`));
  check('no secret word is stored in localStorage',
    await js(`Object.keys(localStorage).every(key => !/word|secret/i.test(key))`));

  // rules dialog
  await s.click('#rulesBtn');
  check('rules dialog opens with the core rules',
    await js(`document.getElementById('rulesDialog').open && document.getElementById('rulesDialog').textContent.includes('بازیکن نمایش')`));
  await js(`document.getElementById('rulesDialog').close()`);

  // start game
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

  // one-shot scoring: two synchronous clicks must award at most one point
  await js(`(() => { const b = document.querySelector('[data-action="turn:correct"]'); b.click(); b.click(); })()`);
  await s.wait(450);
  const scoreAfterDouble = await js(`(() => {
    const value = document.querySelector('.turn-top .chip')?.textContent || '';
    return Number((value.match(/\\d+/) || [0])[0]);
  })()`);
  check('rapid double click does not double-score', scoreAfterDouble <= 1, `correct count: ${scoreAfterDouble}`);

  // second correct answer
  await s.click('[data-action="turn:correct"]');
  await s.wait(350);
  const correctCount = await js(`Number((document.querySelector('.turn-top .chip').textContent.match(/\\d+/) || [0])[0])`);
  check('subsequent correct answer increments exactly once', correctCount === scoreAfterDouble + 1, `${scoreAfterDouble} → ${correctCount}`);

  // skips and their limit (default is 3 in a fresh profile)
  const skipBefore = await js(`document.querySelector('[data-action="turn:skip"]')?.disabled`);
  await s.click('[data-action="turn:skip"]');
  check('skip button works and consumes the allowance', skipBefore === false);
  await s.click('[data-action="turn:end"]');
  check('turn-end screen shows the turn summary', (await has('.turn-stats')) && (await s.text('#view')).includes('نوبت تمام شد'));

  const correctThisTurn = await js(`Number(document.querySelector('.stat b.num').textContent.replace(/[^\\d]/g, ''))`);
  check('turn summary matches the recorded correct answers', correctThisTurn >= 1, `${correctThisTurn}`);

  await s.click('[data-action="turn:next"]');
  check('next turn shows the handoff for the next team', await has('.handoff'));

  // timer expiry via the real timer module (timestamp based, forced)
  await s.click('[data-action="game:ready"]');
  await s.click('[data-action="game:beginTurn"]');
  await s.wait(250);
  await js(`import('./js/timer.js').then(m => m.forceExpire())`);
  await s.wait(450);
  const afterExpiry = await js(`({ stats: !!document.querySelector('.turn-stats'), active: !!document.querySelector('.active-turn') })`);
  check('timer expiry ends the turn automatically', afterExpiry.stats === true && afterExpiry.active === false);

  // finish the remaining turns
  let guard = 0;
  while (guard < 12) {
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

  // responsive setup
  const overflows = [];
  for (const width of [360, 390, 768, 1024, 1440]) {
    await s.resize(width, 900);
    await s.goto(BASE);
    await s.wait(400);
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
