import { createId, fontFormatFromFilename, isFontFile, stripExtension } from '@ink/shared';
import { deleteFont, listFonts, putFont } from './storage.js';

const loadedFontFaces = new Map();

export async function loadStoredFonts() {
  const records = await listFonts();
  const loaded = [];
  for (const record of records) {
    try {
      await registerFontRecord(record);
      loaded.push({
        id: record.id,
        family: record.family,
        filename: record.filename,
        format: record.format,
      });
    } catch {
      // Keep record visible or skip corrupted entry without crashing startup.
    }
  }
  return loaded;
}

export async function importFontFile(file) {
  if (!file || !isFontFile(file.name)) {
    throw new Error('Please choose a .ttf, .otf, .woff, or .woff2 font file.');
  }
  const maxBytes = 15 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Font file must be smaller than 15 MB.');
  }
  const format = fontFormatFromFilename(file.name);
  const rawName = stripExtension(file.name).replace(/[-_]+/g, ' ').trim() || 'Custom Font';
  const family = rawName.replace(/["'\\;{}<>/\r\n]/g, '').trim() || 'Custom Font';
  const id = createId('font');
  const data = await file.arrayBuffer();

  // Validate and load the font BEFORE persisting to IndexedDB so invalid files are never saved.
  const record = { id, family, filename: file.name, format, data };
  await registerFontRecord(record);
  await putFont(record);
  return { id, family, filename: file.name, format };
}

export async function removeImportedFont(id) {
  const face = loadedFontFaces.get(id);
  if (face && typeof document !== 'undefined' && document.fonts) {
    document.fonts.delete(face);
    loadedFontFaces.delete(id);
  }
  await deleteFont(id);
}

async function registerFontRecord(record) {
  if (typeof FontFace === 'undefined' || !record.data) return;
  const source = record.data instanceof ArrayBuffer ? record.data.slice(0) : record.data;
  const face = new FontFace(record.family, source);
  await face.load();
  document.fonts.add(face);
  loadedFontFaces.set(record.id, face);
}

export function supportsLocalFontQuery() {
  return typeof window !== 'undefined' && typeof window.queryLocalFonts === 'function';
}

export async function queryInstalledSystemFonts() {
  if (!supportsLocalFontQuery()) return [];
  const fonts = await window.queryLocalFonts();
  const families = new Set();
  for (const font of fonts) {
    if (font.family) families.add(font.family);
  }
  return Array.from(families).sort((a, b) => a.localeCompare(b));
}
