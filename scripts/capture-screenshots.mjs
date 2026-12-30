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

const SAMPLE_DOCS = [
  {
    id: 'shot-essay',
    title: 'On Quiet Writing.md',
    content: `# On Quiet Writing

*Notes on clarity, rhythm, and keeping the desk clear.*

Most writing tools ask you to configure a workspace before you write a single sentence. Ink starts with the opposite bet: a sheet of warm paper, comfortable serif type, and nothing competing for your attention.

## Why paper still matters

When the margin feels generous and the text rests softly against an off-white page, revision stops feeling like debugging.

> "Your Words. Your Paper. Your Ink."

## A simple evening ritual

- Close unrelated tabs and enter Focus Mode
- Draft freely in plain Markdown without worrying about layout
- Read the finished sheet once before exporting to PDF
`,
    filePath: null,
    modifiedMs: 0,
    overrides: null,
    source: 'local',
  },
  {
    id: 'shot-journal',
    title: 'Autumn Field Notes.md',
    content: `# Autumn Field Notes

*Kyoto & Kanazawa — October 2026*

The rain cleared just before five, leaving cedar steps along the temple path darkened to the color of espresso.

## Reading on the train

Finished two chapters of *In Praise of Shadows* between Nagoya and Kanazawa. The afternoon light turned the paper cover almost amber.

## Weekend checklist

- [x] Pick up a new notebook near Sanjo Street
- [x] Press ginkgo leaves inside the back pocket
- [ ] Transcribe morning café sketches into Markdown
- [ ] Export travel log as a standalone HTML booklet

| Stop | Weather | Highlight |
| :--- | :--- | :--- |
| Arashiyama | Light mist | Bamboo grove at 6:30 AM |
| Kanazawa | Clear, 16°C | Kenroku-en tea house |
| Takayama | Crisp wind | Morning market persimmons |
`,
    filePath: null,
    modifiedMs: 0,
    overrides: null,
    source: 'local',
  },
  {
    id: 'shot-notes',
    title: 'API & Release Notes.md',
    content: `# API & Release Notes

*Ink 1.0.0 — Local storage & Markdown pipeline*

Documents stay plain \`.md\` files. In the browser build, Ink persists notes, images, and imported fonts inside IndexedDB with zero network calls.

## Sanitized rendering pipeline

\`\`\`js
export function renderMarkdown(source) {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSanitize, inkSchema)
    .use(rehypeHighlight)
    .use(rehypeStringify)
    .processSync(source);
}
\`\`\`

## Export targets

| Format | Notes |
| :--- | :--- |
| \`.md\` | Preserves exact Markdown source and relative image paths |
| \`.html\` | Standalone styled sheet with embedded local assets |
| \`PDF\` | Uses Ink's print stylesheet via the system dialog |
`,
    filePath: null,
    modifiedMs: 0,
    overrides: null,
    source: 'local',
  },
  {
    id: 'shot-morning',
    title: 'Morning Pages.md',
    content: `# Morning Pages

*Sunday, 7:15 AM — quiet kitchen, strong coffee.*

Before the day asks for decisions, twenty minutes of unedited sentences settles the noise.

## Lines worth keeping

- Slow starts rarely waste the morning.
- Short paragraphs breathe better on screen and in print.
- Keep notes ordinary and portable; future-you will thank you.

> "Simplicity is not the absence of thought — it is the result of it."
`,
    filePath: null,
    modifiedMs: 0,
    overrides: null,
    source: 'local',
  },
];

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

  const selectDoc = async (title) => {
    await evalJs(`(() => {
      const items = Array.from(document.querySelectorAll('.ink-doc-item button'));
      const btn = items.find(b => b.textContent?.includes(${JSON.stringify(title)}));
      btn?.click();
    })()`);
    await sleep(320);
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

    // Boot once so IndexedDB schema is initialized, then seed distinct sample documents
    await send('Page.navigate', { url: appUrl });
    await sleep(1000);
    await evalJs(`(async () => {
      const docs = ${JSON.stringify(SAMPLE_DOCS)};
      const now = Date.now();
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('ink-local-db', 1);
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(['documents', 'kv'], 'readwrite');
          const store = tx.objectStore('documents');
          store.clear();
          docs.forEach((doc, idx) => {
            store.put({ ...doc, createdAt: now - idx * 60000, updatedAt: now - idx * 60000 });
          });
          tx.objectStore('kv').put({ key: 'activeDocId', value: docs[0].id });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      });
    })()`);

    await send('Page.reload', { ignoreCache: true });
    await sleep(1500);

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

    // 1. Classic Paper (Hero): "On Quiet Writing.md"
    await selectDoc('On Quiet Writing.md');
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

    // 2. Aged Paper: "Autumn Field Notes.md"
    await evalJs(`document.querySelector('button[aria-label^="Switch theme"]')?.click()`);
    await sleep(360);
    await selectDoc('Autumn Field Notes.md');
    await capture('aged-paper');

    // 3. Ink Dark: "API & Release Notes.md"
    await evalJs(`document.querySelector('button[aria-label^="Switch theme"]')?.click()`);
    await sleep(360);
    await selectDoc('API & Release Notes.md');
    await capture('ink-dark');

    // 4. Customization (Paper tab): Classic Paper + "On Quiet Writing.md"
    await evalJs(`document.querySelector('button[aria-label^="Switch theme"]')?.click()`);
    await sleep(360);
    await selectDoc('On Quiet Writing.md');
    await evalJs(`document.querySelector('button[aria-label="Page customization"]')?.click()`);
    await sleep(300);
    await evalJs(`(() => {
      const tabs = Array.from(document.querySelectorAll('.ink-tab-trigger'));
      tabs.find(t => t.textContent?.trim() === 'Paper')?.click();
    })()`);
    await sleep(260);
    await capture('customization');

    // 5. Typography tab: "Morning Pages.md"
    await selectDoc('Morning Pages.md');
    await evalJs(`(() => {
      const tabs = Array.from(document.querySelectorAll('.ink-tab-trigger'));
      tabs.find(t => t.textContent?.trim() === 'Type')?.click();
    })()`);
    await sleep(260);
    await capture('typography-tab');

    // Close Customization panel
    await evalJs(
      `document.querySelector('button[aria-label="Close customization panel"]')?.click()`
    );
    await sleep(300);

    // 6. Compact Mode ON: "Autumn Field Notes.md"
    await selectDoc('Autumn Field Notes.md');
    await evalJs(`document.querySelector('button[aria-label="Enable compact mode"]')?.click()`);
    await sleep(260);
    const compactOn = await evalJs(`document.documentElement.dataset.compact`);
    if (compactOn !== 'true') throw new Error('Compact mode toggle failed!');
    await capture('compact-mode');

    // Restore Compact Mode OFF
    await evalJs(`document.querySelector('button[aria-label="Disable compact mode"]')?.click()`);
    await sleep(260);

    // 7. Focus Mode ON: "On Quiet Writing.md"
    await selectDoc('On Quiet Writing.md');
    await evalJs(`document.querySelector('button[aria-label="Enter focus mode"]')?.click()`);
    await sleep(320);
    await capture('focus-mode');

    // Exit Focus Mode
    await evalJs(`document.querySelector('button[aria-label="Exit focus mode"]')?.click()`);
    await sleep(320);

    // 8. Export Modal over acrylic blur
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

    const xssTest = await evalJs(`(() => {
      const html = document.querySelector('.ink-prose')?.innerHTML || '';
      return { hasScript: html.includes('<script'), hasH1: html.includes('On Quiet Writing') };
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
