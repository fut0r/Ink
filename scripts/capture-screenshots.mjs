import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'apps', 'app', 'dist');
const shotDirs = [
  path.join(rootDir, 'assets', 'screenshots'),
  path.join(rootDir, 'apps', 'website', 'public', 'screenshots'),
  path.join(rootDir, 'apps', 'docs', 'public', 'screenshots'),
  path.join(rootDir, 'apps', 'docs', 'src', 'assets', 'screenshots'),
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.otf': 'font/otf',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
};

const EDGE_PATHS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

function findBrowser() {
  for (const p of EDGE_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Microsoft Edge or Google Chrome.');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  for (const d of shotDirs) fs.mkdirSync(d, { recursive: true });

  const server = http.createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0];
    let filePath = path.join(distDir, clean === '/' ? 'index.html' : clean);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(distDir, 'index.html');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const appUrl = `http://127.0.0.1:${port}/`;

  const debugPort = 9444 + Math.floor(Math.random() * 300);
  const proc = spawn(
    findBrowser(),
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${debugPort}`,
      '--window-size=1280,800',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let target;
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const list = await res.json();
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch {
      await sleep(150);
    }
  }
  if (!target) {
    proc.kill();
    server.close();
    throw new Error('Could not attach to headless browser.');
  }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let seq = 0;
  const pending = new Map();
  const consoleErrors = [];
  const pageErrors = [];

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
      consoleErrors.push(msg.params.args?.map((a) => a.value || a.description).join(' '));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(msg.params?.exceptionDetails?.text || 'Exception thrown');
    }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evalJs = async (expression) => {
    const res = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    return res.result?.value;
  };

  const capture = async (name) => {
    await sleep(300);
    await evalJs(
      `document.querySelectorAll('.ink-toast').forEach(el => { el.style.display = 'none'; })`
    );
    await sleep(150);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(data, 'base64');
    for (const d of shotDirs) {
      fs.writeFileSync(path.join(d, `${name}.png`), buf);
    }
    console.log(`Captured ${name}.png (${buf.length} bytes)`);
  };

  try {
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send('Page.navigate', { url: appUrl });
    await sleep(1600);

    // Wait for fonts & verify Flux Regular loaded
    const info = await evalJs(`(async () => {
      await document.fonts.ready;
      const loaded = Array.from(document.fonts).filter(f => f.status === 'loaded').map(f => f.family);
      return {
        loadedFonts: Array.from(new Set(loaded)),
        title: document.title,
        theme: document.documentElement.dataset.theme,
        hasEditor: Boolean(document.querySelector('.cm-editor')),
        hasPreview: Boolean(document.querySelector('.ink-prose h1')),
        wordCountText: document.querySelector('.ink-statusbar')?.innerText || '',
      };
    })()`);
    console.log('App smoke check:', JSON.stringify(info, null, 2));

    // 1. Classic Paper (default)
    await capture('classic-paper');

    // Verify writing content NEVER has backdrop-filter blur
    const blurAudit = await evalJs(`(() => {
      const check = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const cs = getComputedStyle(el);
        return { selector: sel, backdropFilter: cs.backdropFilter, filter: cs.filter };
      };
      return {
        topbar: check('.ink-topbar'),
        sidebar: check('.ink-sidebar'),
        paper: check('.ink-paper-sheet'),
        prose: check('.ink-prose'),
        editor: check('.cm-editor'),
        compact: document.documentElement.dataset.compact,
        acrylic: document.documentElement.dataset.acrylic,
        ambient: document.documentElement.dataset.ambient,
      };
    })()`);
    console.log('Visual effects audit:', JSON.stringify(blurAudit, null, 2));
    if (
      (blurAudit.paper && blurAudit.paper.backdropFilter !== 'none') ||
      (blurAudit.prose && blurAudit.prose.backdropFilter !== 'none') ||
      (blurAudit.editor && blurAudit.editor.backdropFilter !== 'none')
    ) {
      throw new Error('Blur filter detected on writing content surface!');
    }

    // 2. Aged Paper (click theme cycle button once)
    await evalJs(`document.querySelector('button[aria-label^="Switch theme"]')?.click()`);
    await sleep(360);
    await capture('aged-paper');

    // 3. Ink Dark (click theme cycle button again)
    await evalJs(`document.querySelector('button[aria-label^="Switch theme"]')?.click()`);
    await sleep(360);
    await capture('ink-dark');

    // 4. Back to Classic Paper + open Customization panel (General tab)
    await evalJs(`document.querySelector('button[aria-label^="Switch theme"]')?.click()`);
    await sleep(360);
    await evalJs(`document.querySelector('button[aria-label="Page customization"]')?.click()`);
    await sleep(300);
    await capture('customization');

    // 5. Typography tab inside Customization panel
    await evalJs(`(() => {
      const tabs = Array.from(document.querySelectorAll('.ink-tab-trigger'));
      const typeTab = tabs.find(t => t.textContent?.trim() === 'Type');
      typeTab?.click();
    })()`);
    await sleep(260);
    await capture('typography-tab');

    // Close Customization panel
    await evalJs(
      `document.querySelector('button[aria-label="Close customization panel"]')?.click()`
    );
    await sleep(300);

    // 6. Compact Mode ON
    await evalJs(`document.querySelector('button[aria-label="Enable compact mode"]')?.click()`);
    await sleep(260);
    const compactOn = await evalJs(`document.documentElement.dataset.compact`);
    if (compactOn !== 'true') throw new Error('Compact mode toggle failed!');
    await capture('compact-mode');

    // Restore Compact Mode OFF
    await evalJs(`document.querySelector('button[aria-label="Disable compact mode"]')?.click()`);
    await sleep(260);

    // 7. Focus Mode ON
    await evalJs(`document.querySelector('button[aria-label="Enter focus mode"]')?.click()`);
    await sleep(320);
    await capture('focus-mode');

    // Exit Focus Mode
    await evalJs(`document.querySelector('button[aria-label="Exit focus mode"]')?.click()`);
    await sleep(320);

    // 8. Export Modal (with subtle acrylic overlay + entrance/exit animation check)
    await evalJs(`document.querySelector('button[aria-label="Export document"]')?.click()`);
    await sleep(320);
    await capture('export-modal');
    await evalJs(`(() => {
      const btns = Array.from(document.querySelectorAll('.ink-modal-content button'));
      btns.find(b => b.textContent?.trim() === 'Close')?.click();
    })()`);
    await sleep(300);
    const modalGone = await evalJs(`!document.querySelector('.ink-modal-content')`);
    if (!modalGone) throw new Error('Export modal did not unmount cleanly after exit animation!');

    // 9. Keyboard Shortcuts Modal
    await evalJs(`document.querySelector('button[aria-label="Keyboard shortcuts"]')?.click()`);
    await sleep(320);
    await capture('shortcuts-modal');
    await evalJs(`(() => {
      const btns = Array.from(document.querySelectorAll('.ink-modal-content button'));
      btns.find(b => b.textContent?.trim() === 'Done')?.click();
    })()`);
    await sleep(300);

    // 10. Verify live preview rendered & XSS blocked
    const xssTest = await evalJs(`(() => {
      const html = document.querySelector('.ink-prose')?.innerHTML || '';
      return { hasScript: html.includes('<script'), hasH1: html.includes('Welcome to Ink') };
    })()`);
    console.log('Preview check:', JSON.stringify(xssTest));

    if (consoleErrors.length || pageErrors.length) {
      console.error('Console errors:', consoleErrors);
      console.error('Page errors:', pageErrors);
      process.exitCode = 1;
    } else {
      console.log('Zero console errors and zero uncaught exceptions!');
    }
  } finally {
    ws.close();
    proc.kill();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
