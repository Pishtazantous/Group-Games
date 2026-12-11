// Final platform screenshots: dashboard, help and settings at mobile + desktop.
// Usage: node tools/platform-shots.mjs   (server on http://127.0.0.1:8787)
import { launch } from './browser.mjs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8787/';
const s = await launch({ width: 390, height: 844 });
const shot = (name, opts) => s.shot(`shots/${name}.png`, opts);

try {
  await s.goto(BASE);
  await s.wait(650);
  await shot('platform-home-mobile', { fullPage: true });

  await s.eval(`location.hash = '#/help'`);
  await s.wait(500);
  await shot('platform-help-mobile', { fullPage: true });
  await s.eval(`document.querySelectorAll('.help-card').length`);

  await s.eval(`location.hash = '#/settings'`);
  await s.wait(450);
  await shot('platform-settings-mobile', { fullPage: true });

  await s.resize(1280, 900);
  await s.goto(BASE);
  await s.wait(500);
  await shot('platform-home-desktop', { fullPage: true });
  await s.eval(`location.hash = '#/help'`);
  await s.wait(450);
  await shot('platform-help-desktop', { fullPage: true });
  await s.eval(`location.hash = '#/settings'`);
  await s.wait(450);
  await shot('platform-settings-desktop', { fullPage: true });

  console.log('screenshots written; errors:', JSON.stringify(s.errors));
} finally {
  await s.close();
}
