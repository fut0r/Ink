import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const brandingDir = path.join(rootDir, 'assets', 'branding');
const tauriIconsDir = path.join(rootDir, 'apps', 'desktop', 'src-tauri', 'icons');
const appPublicDir = path.join(rootDir, 'apps', 'app', 'public');
const websitePublicDir = path.join(rootDir, 'apps', 'website', 'public');
const fluxPath = path.join(rootDir, 'assets', 'fonts', 'Flux Regular', 'Flux Regular.otf');

const EDGE_PATHS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

function findBrowser() {
  for (const p of EDGE_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Microsoft Edge or Google Chrome to rasterize SVGs.');
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function cdpSession(browserPath, width, height) {
  const port = 9333 + Math.floor(Math.random() * 400);
  const proc = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${port}`,
      `--window-size=${width},${height}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let target;
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await res.json();
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch {
      await sleep(150);
    }
  }
  if (!target) {
    proc.kill();
    throw new Error('Timed out connecting to headless browser.');
  }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  let seq = 0;
  const pending = new Map();
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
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

  return {
    send,
    close: () => {
      try {
        ws.close();
      } catch {}
      proc.kill();
    },
  };
}

function buildIco(pngEntries) {
  // Multi-resolution Windows ICO wrapping PNG payloads (supported on Vista+).
  const count = pngEntries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const dir = Buffer.alloc(16 * count);
  let offset = 6 + 16 * count;
  pngEntries.forEach(({ size, buffer }, i) => {
    const base = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, base);
    dir.writeUInt8(size >= 256 ? 0 : size, base + 1);
    dir.writeUInt8(0, base + 2);
    dir.writeUInt8(0, base + 3);
    dir.writeUInt16LE(1, base + 4);
    dir.writeUInt16LE(32, base + 6);
    dir.writeUInt32LE(buffer.length, base + 8);
    dir.writeUInt32LE(offset, base + 12);
    offset += buffer.length;
  });

  return Buffer.concat([header, dir, ...pngEntries.map((e) => e.buffer)]);
}

function buildIcns(pngEntries) {
  // Modern macOS ICNS container using PNG-encoded icon types.
  const typeMap = {
    16: 'icp4',
    32: 'icp5',
    128: 'ic07',
    256: 'ic08',
    512: 'ic09',
  };
  const chunks = [];
  let total = 8;
  for (const { size, buffer } of pngEntries) {
    const type = typeMap[size];
    if (!type) continue;
    const chunkHeader = Buffer.alloc(8);
    chunkHeader.write(type, 0, 4, 'ascii');
    chunkHeader.writeUInt32BE(8 + buffer.length, 4);
    chunks.push(chunkHeader, buffer);
    total += 8 + buffer.length;
  }
  const fileHeader = Buffer.alloc(8);
  fileHeader.write('icns', 0, 4, 'ascii');
  fileHeader.writeUInt32BE(total, 4);
  return Buffer.concat([fileHeader, ...chunks]);
}

async function renderHtmlToPng(session, url, width, height, transparent = true) {
  await session.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await session.send('Emulation.setDefaultBackgroundColorOverride', {
    color: transparent ? { r: 0, g: 0, b: 0, a: 0 } : { r: 245, g: 240, b: 230, a: 1 },
  });
  await session.send('Page.navigate', { url });
  await sleep(450);
  const { data } = await session.send('Page.captureScreenshot', { format: 'png' });
  return Buffer.from(data, 'base64');
}

async function main() {
  fs.mkdirSync(tauriIconsDir, { recursive: true });
  fs.mkdirSync(appPublicDir, { recursive: true });
  fs.mkdirSync(websitePublicDir, { recursive: true });

  const iconSvg = fs.readFileSync(path.join(brandingDir, 'favicon.svg'), 'utf8');
  const markSvg = fs.readFileSync(path.join(brandingDir, 'ink-icon.svg'), 'utf8');
  const fluxBase64 = fs.readFileSync(fluxPath).toString('base64');

  const server = http.createServer((req, res) => {
    const u = req.url || '/';
    if (u.startsWith('/icon')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><body style="margin:0;background:transparent;display:flex;align-items:center;justify-content:center;width:100vw;height:100vh;">
        <div style="width:100%;height:100%;display:flex;">${iconSvg.replace('<svg ', '<svg style="width:100%;height:100%;" ')}</div>
      </body></html>`);
      return;
    }
    if (u.startsWith('/og')) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><style>
        @font-face { font-family: 'Flux'; src: url('data:font/otf;base64,${fluxBase64}') format('opentype'); font-weight: 400; }
        body { margin:0; width:1200px; height:630px; background:#F5F0E6; display:flex; align-items:center; justify-content:center; font-family: Georgia, serif; }
        .card { width:1080px; height:510px; background:#FAF7EF; border:1px solid #DED5C5; border-radius:6px; box-shadow:0 8px 32px rgba(41,37,31,0.08); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:18px; }
        .mark { width:112px; height:112px; }
        h1 { font-family:'Flux', Georgia, serif; font-weight:400; font-size:88px; margin:0; color:#1F1B16; line-height:1; }
        h1 span { color:#A76B4E; }
        p { font-family:Georgia, serif; font-style:italic; font-size:32px; color:#71695E; margin:0; }
        .sub { font-family:'Segoe UI', sans-serif; font-style:normal; font-size:18px; color:#71695E; letter-spacing:0.04em; text-transform:uppercase; margin-top:8px; }
      </style></head><body>
        <div class="card">
          <div class="mark">${markSvg.replace('<svg ', '<svg style="width:100%;height:100%;" ')}</div>
          <h1>Ink<span>.</span></h1>
          <p>A quiet place for your thoughts.</p>
          <div class="sub">Local-first Markdown Editor · Open Source</div>
        </div>
      </body></html>`);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const session = await cdpSession(findBrowser(), 1200, 630);

  try {
    const sizes = [16, 32, 128, 192, 256, 512];
    const buffers = {};
    for (const size of sizes) {
      const buf = await renderHtmlToPng(session, `http://127.0.0.1:${port}/icon`, size, size, true);
      buffers[size] = buf;
      fs.writeFileSync(path.join(brandingDir, `ink-icon-${size}.png`), buf);
      console.log(`Generated ink-icon-${size}.png (${buf.length} bytes)`);
    }

    // Copy PWA icons
    fs.copyFileSync(
      path.join(brandingDir, 'ink-icon-192.png'),
      path.join(appPublicDir, 'ink-icon-192.png')
    );
    fs.copyFileSync(
      path.join(brandingDir, 'ink-icon-512.png'),
      path.join(appPublicDir, 'ink-icon-512.png')
    );

    // Copy Tauri desktop icons
    fs.writeFileSync(path.join(tauriIconsDir, '32x32.png'), buffers[32]);
    fs.writeFileSync(path.join(tauriIconsDir, '128x128.png'), buffers[128]);
    fs.writeFileSync(path.join(tauriIconsDir, '128x128@2x.png'), buffers[256]);
    fs.writeFileSync(path.join(tauriIconsDir, 'icon.png'), buffers[512]);

    // Windows ICO
    const ico = buildIco([
      { size: 16, buffer: buffers[16] },
      { size: 32, buffer: buffers[32] },
      { size: 128, buffer: buffers[128] },
      { size: 256, buffer: buffers[256] },
    ]);
    fs.writeFileSync(path.join(brandingDir, 'icon.ico'), ico);
    fs.writeFileSync(path.join(tauriIconsDir, 'icon.ico'), ico);
    console.log(`Generated icon.ico (${ico.length} bytes)`);

    // macOS ICNS
    const icns = buildIcns([
      { size: 16, buffer: buffers[16] },
      { size: 32, buffer: buffers[32] },
      { size: 128, buffer: buffers[128] },
      { size: 256, buffer: buffers[256] },
      { size: 512, buffer: buffers[512] },
    ]);
    fs.writeFileSync(path.join(brandingDir, 'icon.icns'), icns);
    fs.writeFileSync(path.join(tauriIconsDir, 'icon.icns'), icns);
    console.log(`Generated icon.icns (${icns.length} bytes)`);

    // Open Graph card (1200x630)
    const og = await renderHtmlToPng(session, `http://127.0.0.1:${port}/og`, 1200, 630, false);
    fs.writeFileSync(path.join(brandingDir, 'og-image.png'), og);
    fs.writeFileSync(path.join(websitePublicDir, 'og-image.png'), og);
    console.log(`Generated og-image.png (${og.length} bytes)`);
  } finally {
    session.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
