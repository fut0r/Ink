import {
  createId,
  ensureMarkdownExtension,
  getBaseName,
  getDirName,
  isExternalHttpUrl,
  isMarkdownFile,
  sanitizeFilename,
} from '@ink/shared';
import { putAsset, getAsset } from './storage.js';

export function isTauri() {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__);
}

export function supportsFileSystemAccess() {
  return (
    !isTauri() &&
    typeof window !== 'undefined' &&
    typeof window.showOpenFilePicker === 'function' &&
    typeof window.showSaveFilePicker === 'function'
  );
}

// Cache blob URLs for web IndexedDB image assets to avoid churn on every keystroke.
const assetObjectUrlCache = new Map();

export function revokeCachedAssetUrls() {
  for (const url of assetObjectUrlCache.values()) {
    URL.revokeObjectURL(url);
  }
  assetObjectUrlCache.clear();
}

export function parseInkAssetUrl(src = '') {
  if (!/^ink-asset:\/\//i.test(src)) return null;
  const rest = src.slice('ink-asset://'.length);
  const slashIdx = rest.indexOf('/');
  return slashIdx === -1 ? rest : rest.slice(0, slashIdx);
}

export function getCachedAssetUrl(src = '') {
  const id = parseInkAssetUrl(src);
  if (!id) return null;
  return assetObjectUrlCache.get(id) || null;
}

export async function ensureAssetUrl(src = '') {
  const id = parseInkAssetUrl(src);
  if (!id) return null;
  if (assetObjectUrlCache.has(id)) return assetObjectUrlCache.get(id);
  const record = await getAsset(id);
  if (!record || !record.data) return null;
  const blob =
    record.data instanceof Blob
      ? record.data
      : new Blob([record.data], { type: record.mimeType || 'image/png' });
  const url = URL.createObjectURL(blob);
  assetObjectUrlCache.set(id, url);
  return url;
}

export async function getAssetDataUrl(src = '') {
  const id = parseInkAssetUrl(src);
  if (!id) return null;
  const record = await getAsset(id);
  if (!record || !record.data) return null;
  const blob =
    record.data instanceof Blob
      ? record.data
      : new Blob([record.data], { type: record.mimeType || 'image/png' });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function resolvePreviewImageUrl(rawSrc, activeDocument = null, convertFileSrcFn = null) {
  if (!rawSrc) return rawSrc;
  const cached = getCachedAssetUrl(rawSrc);
  if (cached) return cached;

  if (isTauri() && convertFileSrcFn && activeDocument?.filePath && !isExternalHttpUrl(rawSrc)) {
    let decodedSrc = rawSrc;
    try {
      decodedSrc = decodeURIComponent(rawSrc);
    } catch {
      decodedSrc = rawSrc;
    }
    const isAbs = /^[a-zA-Z]:[\\/]|^\//.test(decodedSrc);
    const dir = getDirName(activeDocument.filePath);
    const full = isAbs ? decodedSrc : `${dir}/${decodedSrc}`.replace(/\\/g, '/');
    return convertFileSrcFn(full);
  }
  return rawSrc;
}

// ---------- Desktop (Tauri) helpers ----------

async function tauriInvoke(command, args) {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke(command, args);
}

export async function getTauriConvertFileSrc() {
  if (!isTauri()) return null;
  const { convertFileSrc } = await import('@tauri-apps/api/core');
  return convertFileSrc;
}

export async function openExternalUrl(url) {
  if (!isExternalHttpUrl(url) && !String(url).startsWith('mailto:')) return;
  if (isTauri()) {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function setNativeWindowTitle(title) {
  if (!isTauri()) {
    document.title = title;
    return;
  }
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().setTitle(title);
  } catch {
    document.title = title;
  }
}

export async function openMarkdownDialog() {
  if (isTauri()) {
    const { open } = await import('@tauri-apps/plugin-dialog');
    const selected = await open({
      multiple: false,
      title: 'Open Markdown document',
      filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }],
    });
    if (!selected || typeof selected !== 'string') return null;
    if (!isMarkdownFile(selected)) {
      throw new Error('Only .md and .markdown files are supported.');
    }
    const file = await tauriInvoke('read_markdown_file', { path: selected });
    return {
      title: file.name,
      content: file.content,
      filePath: file.path,
      modifiedMs: file.modifiedMs,
      fileHandle: null,
      source: 'disk',
    };
  }

  if (supportsFileSystemAccess()) {
    try {
      const [handle] = await window.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: 'Markdown files',
            accept: { 'text/markdown': ['.md', '.markdown'], 'text/plain': ['.md', '.markdown'] },
          },
        ],
      });
      if (!handle) return null;
      const file = await handle.getFile();
      if (!isMarkdownFile(file.name)) {
        throw new Error('Only .md and .markdown files are supported.');
      }
      const content = await file.text();
      return {
        title: file.name,
        content,
        filePath: null,
        modifiedMs: file.lastModified || 0,
        fileHandle: handle,
        source: 'fsa',
      };
    } catch (err) {
      if (err && err.name === 'AbortError') return null;
      throw err;
    }
  }

  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md,.markdown,text/markdown,text/plain';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      if (!isMarkdownFile(file.name)) {
        reject(new Error('Only .md and .markdown files are supported.'));
        return;
      }
      try {
        const content = await file.text();
        resolve({
          title: file.name,
          content,
          filePath: null,
          modifiedMs: file.lastModified || 0,
          fileHandle: null,
          source: 'local',
        });
      } catch (err) {
        reject(err);
      }
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function readDesktopFile(filePath) {
  if (!isTauri()) return null;
  return tauriInvoke('read_markdown_file', { path: filePath });
}

export async function checkDesktopFileModifiedMs(filePath) {
  if (!isTauri() || !filePath) return null;
  return tauriInvoke('get_file_modified_ms', { path: filePath });
}

export async function saveDocumentToTarget(
  doc,
  { forceSaveAs = false, ignoreExternal = false } = {}
) {
  const filename = ensureMarkdownExtension(doc.title || 'Untitled.md');

  if (isTauri()) {
    let targetPath = forceSaveAs ? null : doc.filePath;
    if (!targetPath) {
      const { save } = await import('@tauri-apps/plugin-dialog');
      const selected = await save({
        title: 'Save Markdown document',
        defaultPath: filename,
        filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }],
      });
      if (!selected) return null;
      targetPath = ensureMarkdownExtension(selected);
    }
    const result = await tauriInvoke('write_markdown_file', {
      path: targetPath,
      content: doc.content,
      expectedModifiedMs:
        ignoreExternal || forceSaveAs || !doc.filePath ? null : doc.modifiedMs || null,
    });
    return {
      filePath: result.path,
      title: result.name,
      modifiedMs: result.modifiedMs,
      source: 'disk',
    };
  }

  if (doc.fileHandle && !forceSaveAs) {
    const writable = await doc.fileHandle.createWritable();
    await writable.write(doc.content);
    await writable.close();
    const updatedFile = await doc.fileHandle.getFile();
    return {
      title: updatedFile.name,
      modifiedMs: updatedFile.lastModified || Date.now(),
      fileHandle: doc.fileHandle,
      source: 'fsa',
    };
  }

  if (forceSaveAs && supportsFileSystemAccess()) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [
          {
            description: 'Markdown file',
            accept: { 'text/markdown': ['.md', '.markdown'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(doc.content);
      await writable.close();
      const savedFile = await handle.getFile();
      return {
        title: savedFile.name,
        modifiedMs: savedFile.lastModified || Date.now(),
        fileHandle: handle,
        source: 'fsa',
      };
    } catch (err) {
      if (err && err.name === 'AbortError') return null;
      throw err;
    }
  }

  if (forceSaveAs) {
    triggerBrowserDownload(filename, doc.content, 'text/markdown;charset=utf-8');
    return {
      title: filename,
      modifiedMs: Date.now(),
      source: doc.source || 'local',
    };
  }

  return {
    title: filename,
    modifiedMs: Date.now(),
    source: doc.source || 'local',
  };
}

export async function renameDesktopDocument(oldPath, newTitle) {
  if (!isTauri() || !oldPath) return null;
  const dir = getDirName(oldPath);
  const safeName = ensureMarkdownExtension(sanitizeFilename(newTitle, 'Untitled'));
  const newPath = dir ? `${dir}/${safeName}` : safeName;
  if (getBaseName(oldPath) === safeName) {
    return { path: oldPath, name: safeName, modifiedMs: null };
  }
  return tauriInvoke('rename_markdown_file', { oldPath, newPath });
}

export async function storeImageForDocument(file, doc) {
  const filename = sanitizeFilename(file.name || 'image.png', 'image.png');

  if (isTauri() && doc?.filePath) {
    const buffer = new Uint8Array(await file.arrayBuffer());
    const result = await tauriInvoke('save_document_asset', {
      documentPath: doc.filePath,
      desiredFilename: filename,
      bytes: Array.from(buffer),
    });
    return {
      markdownSrc: result.relativePath,
      absolutePath: result.absolutePath,
      filename: result.filename,
      storage: 'disk',
    };
  }

  // Browser storage (and unsaved desktop documents until saved to disk)
  const id = createId('asset');
  const buffer = await file.arrayBuffer();
  const mimeType = file.type || 'image/png';
  await putAsset({ id, name: filename, mimeType, data: buffer });
  const blob = new Blob([buffer], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  assetObjectUrlCache.set(id, objectUrl);

  return {
    markdownSrc: `ink-asset://${id}/${encodeURIComponent(filename)}`,
    previewUrl: objectUrl,
    filename,
    storage: 'indexeddb',
  };
}

export async function writeExportArtifact(filename, content, mimeType, extensions = ['md']) {
  if (isTauri()) {
    const { save } = await import('@tauri-apps/plugin-dialog');
    const selected = await save({
      title: `Export ${filename}`,
      defaultPath: filename,
      filters: [{ name: filename.split('.').pop()?.toUpperCase() || 'File', extensions }],
    });
    if (!selected) return false;
    await tauriInvoke('write_export_file', { path: selected, content });
    return true;
  }

  triggerBrowserDownload(filename, content, mimeType);
  return true;
}

export function triggerBrowserDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
