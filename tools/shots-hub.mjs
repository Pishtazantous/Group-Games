import { launch } from './browser.mjs';

const BASE = 'http://127.0.0.1:8787';
const session = await launch({ width: 390, height: 844 });
try {
  await session.goto(`${BASE}/`);
  await session.wait(500);
  await session.shot('shots/hub-phone.png', { fullPage: true });
  await session.resize(1280, 900);
  await session.shot('shots/hub-desktop.png', { fullPage: true });
  console.log('ERRORS', JSON.stringify(session.errors));
} finally {
  await session.close();
}
