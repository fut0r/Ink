import {
  SUPPORTED_FONT_EXTENSIONS,
  SUPPORTED_IMAGE_EXTENSIONS,
  SUPPORTED_MARKDOWN_EXTENSIONS,
} from './brand.js';

export function getExtension(filename = '') {
  const clean = String(filename).split('?')[0].split('#')[0];
  const idx = clean.lastIndexOf('.');
  if (idx === -1) return '';
  return clean.slice(idx).toLowerCase();
}

export function isMarkdownFile(filename = '') {
  return SUPPORTED_MARKDOWN_EXTENSIONS.includes(getExtension(filename));
}

export function isImageFile(filename = '') {
  return SUPPORTED_IMAGE_EXTENSIONS.includes(getExtension(filename));
}

export function isFontFile(filename = '') {
  return SUPPORTED_FONT_EXTENSIONS.includes(getExtension(filename));
}

export function ensureMarkdownExtension(filename = '') {
  const trimmed = String(filename).trim();
  if (!trimmed) return 'Untitled.md';
  if (isMarkdownFile(trimmed)) return trimmed;
  return `${trimmed}.md`;
}

export function stripExtension(filename = '') {
  const base = getBaseName(filename);
  const idx = base.lastIndexOf('.');
  if (idx <= 0) return base;
  return base.slice(0, idx);
}

export function getBaseName(filePath = '') {
  const normalized = String(filePath).replace(/\\/g, '/');
  const idx = normalized.lastIndexOf('/');
  return idx === -1 ? normalized : normalized.slice(idx + 1);
}

export function getDirName(filePath = '') {
  const normalized = String(filePath).replace(/\\/g, '/');
  const idx = normalized.lastIndexOf('/');
  return idx === -1 ? '' : normalized.slice(0, idx);
}

const WINDOWS_RESERVED_NAME_RE = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i;

export function sanitizeFilename(name = '', fallback = 'untitled') {
  const cleaned = String(name)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+|\.+$/g, '');
  if (!cleaned) return fallback;
  if (WINDOWS_RESERVED_NAME_RE.test(cleaned)) {
    return `${cleaned}-file`;
  }
  return cleaned;
}

export function buildAssetFolderName(documentPathOrName = 'Untitled.md') {
  const stem = sanitizeFilename(stripExtension(documentPathOrName), 'Document');
  return `${stem}.assets`;
}

export function pickUniqueFilename(desiredName, existingNames = []) {
  const existing = new Set(existingNames.map((n) => n.toLowerCase()));
  const ext = getExtension(desiredName);
  const stem = ext ? desiredName.slice(0, -ext.length) : desiredName;
  const safeStem = sanitizeFilename(stem, 'image');
  let candidate = `${safeStem}${ext}`;
  let counter = 1;
  while (existing.has(candidate.toLowerCase())) {
    const suffix = String(counter).padStart(3, '0');
    candidate = `${safeStem}-${suffix}${ext}`;
    counter += 1;
  }
  return candidate;
}

export function mimeTypeToImageExt(mimeType = '') {
  const map = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'image/svg+xml': '.svg',
    'image/avif': '.avif',
  };
  return map[mimeType.toLowerCase()] || '.png';
}

export function isSafeUrl(url = '') {
  const trimmed = String(url).trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('#') || trimmed.startsWith('./') || trimmed.startsWith('../')) {
    return true;
  }
  if (/^ink-asset:\/\//i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol);
  } catch {
    // Relative path without leading ./ or protocol colon
    return !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  }
}

export function isExternalHttpUrl(url = '') {
  try {
    const parsed = new URL(String(url).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function fontFormatFromFilename(filename = '') {
  const ext = getExtension(filename);
  const map = {
    '.woff2': 'woff2',
    '.woff': 'woff',
    '.ttf': 'truetype',
    '.otf': 'opentype',
  };
  return map[ext] || null;
}
