// Genre-theme screenshot pass: fresh captures for all three identities.
// Usage: node tools/theme-shots.mjs  (server on http://127.0.0.1:8787)
import { launch } from './browser.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787/';
const s = await launch({ width: 390, height: 844 });
const has = selector => s.eval(`!!document.querySelector(${JSON.stringify(selector)})`);
// Dismiss any beforeunload prompt while the script moves between pages.
s.cdp.on('Page.javascriptDialogOpening', () => {
  s.cdp.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
});
s.cdp.send('Page.enable').catch(() => {});

async function fillMafiaNames() {
  const names = ['سارا', 'رضا', 'مینا', 'علی', 'نگار', 'بابک', 'شیما', 'امید'];
  await s.eval(`(() => {
    const names = ${JSON.stringify(names)};
    document.querySelectorAll('[data-name]').forEach((input, index) => {
      input.value = names[index] || 'بازیکن';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  })()`);
}

try {
  /* ---------------- hub ---------------- */
  await s.goto(BASE);
  await s.wait(650);
  await s.shot('shots/theme/hub-mobile.png', { fullPage: true });
  await s.resize(1280, 900);
  await s.goto(BASE);
  await s.wait(550);
  await s.shot('shots/theme/hub-desktop.png', { fullPage: true });

  /* ---------------- mafia ---------------- */
  await s.resize(390, 844);
  await s.goto(BASE + 'mafia/');
  await s.wait(550);
  await s.shot('shots/theme/mafia-home.png', { fullPage: true });
  await fillMafiaNames();
  await s.click('[data-act="start"]');
  await s.wait(450);
  await s.shot('shots/theme/mafia-reveal-closed.png');
  const seenRoles = new Set();
  for (let i = 0; i < 10; i += 1) {
    if (!(await has('.rolecard'))) break;
    await s.click('.rolecard');
    await s.wait(360);
    const roleClass = await s.eval(`(() => {
      const card = document.querySelector('.rolecard');
      return card ? [...card.classList].find(c => c.startsWith('role-')) : null;
    })()`);
    if (roleClass && !seenRoles.has(roleClass)) {
      seenRoles.add(roleClass);
      await s.shot(`shots/theme/mafia-${roleClass}.png`);
    }
    if (await has('[data-act="reveal-next"]')) {
      await s.click('[data-act="reveal-next"]');
      await s.wait(300);
    } else break;
  }
  await s.shot('shots/theme/mafia-night.png');

  /* ---------------- spy ---------------- */
  await s.goto(BASE + 'spyfall/');
  await s.wait(650);
  await s.shot('shots/theme/spy-home-mobile.png', { fullPage: true });
  await s.resize(1280, 900);
  await s.goto(BASE + 'spyfall/');
  await s.wait(550);
  await s.shot('shots/theme/spy-home-desktop.png', { fullPage: true });
  await s.resize(390, 844);
  await s.goto(BASE + 'spyfall/');
  await s.wait(450);
  await s.click('[data-action="nav:setup"]');
  await s.wait(350);
  await s.shot('shots/theme/spy-setup.png', { fullPage: true });
  await s.click('[data-action="game:start"]');
  await s.wait(450);
  await s.shot('shots/theme/spy-summary.png', { fullPage: true });
  await s.click('[data-action="distribution:begin"]');
  await s.wait(350);
  const seenKinds = new Set();
  for (let i = 0; i < 12; i += 1) {
    if (!(await has('[data-action="reveal:open"]'))) break;
    await s.click('[data-action="reveal:open"]');
    await s.wait(300);
    await s.click('[data-action="reveal:flip"]');
    await s.wait(400);
    const kind = await s.eval(`(() => {
      const spy = !!document.querySelector('.tag-spy');
      const agent = !!document.querySelector('.tag-agent');
      return spy ? 'spy' : agent ? 'agent' : null;
    })()`);
    if (kind && !seenKinds.has(kind)) {
      seenKinds.add(kind);
      await s.shot(`shots/theme/spy-reveal-${kind}.png`);
    }
    if (await has('[data-action="reveal:hide"]')) await s.click('[data-action="reveal:hide"]');
    await s.wait(300);
  }
  await s.wait(300);
  await s.shot('shots/theme/spy-play.png');

  /* ---------------- pantomime ---------------- */
  await s.goto(BASE + 'pantomime/');
  await s.wait(550);
  await s.shot('shots/theme/pantomime-setup-step1.png', { fullPage: true });
  await s.click('[data-action="setup:step"][data-value="4"]');
  await s.shot('shots/theme/pantomime-setup.png', { fullPage: true });
  await s.resize(1280, 900);
  await s.goto(BASE + 'pantomime/');
  await s.wait(550);
  await s.click('[data-action="setup:step"][data-value="4"]');
  await s.shot('shots/theme/pantomime-desktop.png', { fullPage: true });
  await s.resize(390, 844);
  await s.goto(BASE + 'pantomime/');
  await s.wait(400);
  await s.click('[data-action="setup:step"][data-value="4"]');
  await s.click('[data-action="game:start"]');
  await s.click('[data-action="game:begin"]');
  await s.click('[data-action="game:ready"]');
  await s.shot('shots/theme/pantomime-reveal.png');
  await s.click('[data-action="game:beginTurn"]');
  await s.wait(260);
  await s.shot('shots/theme/pantomime-active.png');
  await s.click('[data-action="turn:correct"]');
  await s.wait(120);
  await s.shot('shots/theme/pantomime-feedback.png');
  await s.wait(300);
  await s.click('[data-action="turn:end"]');
  await s.shot('shots/theme/pantomime-turn-end.png');

  console.log('theme screenshots written; errors:', JSON.stringify(s.errors));
} catch (error) {
  console.error('shot run failed:', error.message);
  console.log('errors:', JSON.stringify(s.errors));
  process.exitCode = 1;
} finally {
  await s.close();
}
