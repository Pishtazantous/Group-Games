/**
 * Tiny Chrome DevTools Protocol driver — no dependencies, Node 22+.
 * Used only for local verification (screenshots + flow tests).
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

const CHROME = process.env.CHROME
  || 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  return res.json();
}

export async function launch({ width = 390, height = 844, port = 9333 } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'gg-cdp-'));
  const proc = spawn(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio',
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, 'about:blank'
  ], { stdio: 'ignore' });

  let version = null;
  for (let i = 0; i < 80; i++) {
    try {
      version = await fetchJson(`http://127.0.0.1:${port}/json/version`);
      if (version && version.webSocketDebuggerUrl) break;
    } catch (_) {}
    await sleep(150);
  }
  if (!version) throw new Error('Chrome did not expose a debugging port');

  const tab = await fetchJson(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  const cdp = new CDP(ws);
  const errors = [];
  const warnings = [];

  cdp.on('Runtime.exceptionThrown', p => {
    errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
  });
  cdp.on('Runtime.consoleAPICalled', p => {
    if (p.type === 'error' || p.type === 'warning') {
      const text = p.args.map(a => a.value ?? a.description ?? a.type).join(' ');
      (p.type === 'error' ? errors : warnings).push(text);
    }
  });
  cdp.on('Log.entryAdded', p => {
    if (p.entry.level === 'error') errors.push(p.entry.text);
  });

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: width < 600
  });

  const session = {
    cdp,
    errors,
    warnings,
    async goto(url) {
      const loaded = cdp.once('Page.loadEventFired');
      await cdp.send('Page.navigate', { url });
      await Promise.race([loaded, sleep(8000)]);
      await sleep(350);
    },
    async resize(w, h) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: w, height: h, deviceScaleFactor: 1, mobile: w < 600
      });
      await sleep(200);
    },
    async eval(expression) {
      const r = await cdp.send('Runtime.evaluate', {
        expression, awaitPromise: true, returnByValue: true, userGesture: true
      });
      if (r.exceptionDetails) {
        throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      }
      return r.result.value;
    },
    async click(selector) {
      const ok = await session.eval(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return false;
        el.click();
        return true;
      })()`);
      if (!ok) throw new Error('click target missing: ' + selector);
      await sleep(280);
    },
    async shot(path, { fullPage = false } = {}) {
      const params = { format: 'png' };
      if (fullPage) {
        const m = await cdp.send('Page.getLayoutMetrics');
        params.captureBeyondViewport = true;
        params.clip = {
          x: 0, y: 0,
          width: m.cssContentSize.width,
          height: Math.min(m.cssContentSize.height, 4000),
          scale: 1
        };
      }
      const { data } = await cdp.send('Page.captureScreenshot', params);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, Buffer.from(data, 'base64'));
      return path;
    },
    wait: sleep,
    async text(selector) {
      return session.eval(`document.querySelector(${JSON.stringify(selector)})?.textContent?.trim() || ''`);
    },
    async close() {
      try { ws.close(); } catch (_) {}
      try { proc.kill(); } catch (_) {}
    }
  };
  return session;
}

class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.handlers = new Map();
    ws.addEventListener('message', ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message));
        else p.resolve(msg.result);
        return;
      }
      const list = this.handlers.get(msg.method) || [];
      for (const fn of list) fn(msg.params);
      const onceList = this.handlers.get(msg.method + '#once') || [];
      this.handlers.delete(msg.method + '#once');
      for (const fn of onceList) fn(msg.params);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(event, fn) {
    const list = this.handlers.get(event) || [];
    list.push(fn);
    this.handlers.set(event, list);
  }
  once(event) {
    return new Promise(resolve => {
      const list = this.handlers.get(event + '#once') || [];
      list.push(resolve);
      this.handlers.set(event + '#once', list);
    });
  }
}
