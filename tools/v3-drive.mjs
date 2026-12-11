import { launch } from './browser.mjs';
import { mkdirSync } from 'node:fs';

const BASE = 'http://127.0.0.1:8787/spyfall/';
mkdirSync('shots/v3', { recursive: true });
const s = await launch({ width: 390, height: 844 });
const shot = async name => console.log('shot', await s.shot(`shots/v3/${name}.png`, { fullPage: true }));
const has = sel => s.eval(`!!document.querySelector(${JSON.stringify(sel)})`);
const state = async () => s.eval(`(async () => {
  const app = await import('./js/app.js');
  const g = app.__test.state.game;
  return g ? { screen: app.__test.state.screen, spies: g.spyIds, word: g.word.value, category: g.category.name, players: g.players.length, votes: g.votes.length } : { screen: app.__test.state.screen };
})()`);

try {
  await s.goto(BASE);
  await s.wait(600);

  await s.click('[data-action="nav:setup"]');
  await s.click('[data-action="config:players"][data-value="3"]');
  await s.click('[data-action="config:duration"][data-value="7"]');
  const spy2Disabled = await s.eval(`document.querySelector('[data-action="config:spies"][data-value="2"]').disabled`);
  console.log('3 players → 2 spies disabled:', spy2Disabled);
  await shot('01-setup-3p');

  await s.click('[data-action="game:start"]');
  await shot('02-summary');
  console.log('after start:', await state());

  await s.click('[data-action="distribution:begin"]');
  await shot('03-handoff');

  await s.click('[data-action="reveal:open"]');
  await shot('04-reveal-closed');
  await s.click('[data-action="reveal:flip"]');
  await shot('05-reveal-open');
  console.log('role for P1:', await s.eval(`(async () => { const app = await import('./js/app.js'); return app.__test.state.game.players[0].role; })()`));

  // Second player's reveal (handoff + flip) to see the other role type.
  await s.click('[data-action="reveal:hide"]');
  await s.click('[data-action="reveal:open"]');
  await s.click('[data-action="reveal:flip"]');
  await shot('06-reveal-second');
  await s.click('[data-action="reveal:hide"]');
  await s.click('[data-action="reveal:open"]');
  await s.click('[data-action="reveal:flip"]');
  await s.click('[data-action="reveal:hide"]');

  await s.wait(300);
  await shot('07-play');

  await s.click('[data-action="play:nextTurn"]');
  const turn = await s.eval(`(async () => { const app = await import('./js/app.js'); return app.__test.state.game.turnIndex; })()`);
  console.log('turn after next:', turn);

  await s.click('[data-action="accuse:open"]');
  await s.click('[data-action="accuse:pick"][data-value="2"]');
  await shot('08-accuse');
  await s.click('[data-action="accuse:confirm"]');
  await s.wait(200);
  await s.click('[data-dialog="ok"]');
  await shot('09-vote-handoff');
  await s.click('[data-action="vote:ballot"]');
  await shot('10-vote-ballot');

  for (let i = 0; i < 3; i++) {
    if (i > 0) await s.click('[data-action="vote:ballot"]');
    await s.click('[data-action="vote:cast"][data-value="no"]');
  }
  await shot('11-vote-result');
  await s.click('[data-action="vote:done"]');
  await s.wait(200);

  // Private reminder
  await s.click('[data-action="remind:open"]');
  await s.click('[data-action="remind:ready"]');
  const agentId = await s.eval(`(async () => { const app = await import('./js/app.js'); return app.__test.state.game.players.find(p => p.role === 'agent').id; })()`);
  await s.click(`[data-action="remind:pick"][data-value="${agentId}"]`);
  await shot('12-reminder-word');
  await s.click('[data-action="remind:hide"]');

  // Spy guess flow
  const spyId = (await state()).spies[0];
  await s.click('[data-action="guess:open"]');
  await shot('13-guess-handoff');
  await s.click('[data-action="guess:ready"]');
  await s.click(`[data-action="guess:pickPlayer"][data-value="${spyId}"]`);
  await shot('14-guess-words');
  await s.eval(`(() => { const i = document.getElementById('wordSearch'); i.value = 'ب'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await shot('15-guess-search');
  const wrongId = await s.eval(`(async () => {
    const app = await import('./js/app.js');
    const g = app.__test.state.game;
    const cats = (await import('./data/word-bank.js')).CATEGORIES;
    const cat = cats.find(c => c.id === g.category.id);
    return cat.words.find(w => w.id !== g.word.id).id;
  })()`);
  await s.eval(`document.querySelector('[data-action="guess:select"][data-value="${wrongId}"]').hidden = false`);
  await s.click(`[data-action="guess:select"][data-value="${wrongId}"]`);
  await s.click('[data-action="guess:confirm"]');
  await s.wait(150);
  await s.click('[data-dialog="ok"]');
  await shot('16-guess-wrong');
  await s.click('[data-action="guess:done"]');

  // Force the timer to expire → spies win by timeout
  await s.eval(`(async () => { const app = await import('./js/app.js'); app.__test.forceTimerExpire(); })()`);
  await s.wait(300);
  await shot('17-end');

  await s.click('[data-action="nav:home"]');
  await s.click('[data-action="nav:rules"]');
  await shot('18-rules');

  console.log('errors:', JSON.stringify(s.errors));
} catch (err) {
  console.error('FAILED', err.message);
  console.log('errors:', JSON.stringify(s.errors));
  await shot('failure');
  process.exitCode = 1;
} finally {
  await s.close();
}
