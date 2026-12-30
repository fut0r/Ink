const DB_NAME = 'ink-local-db';
const DB_VERSION = 1;

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('documents')) {
        db.createObjectStore('documents', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('assets')) {
        db.createObjectStore('assets', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('fonts')) {
        db.createObjectStore('fonts', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv', { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open local database.'));
    };
  });
  return dbPromise;
}

function txRequest(storeName, mode, operation) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result;
        try {
          result = operation(store);
        } catch (err) {
          reject(err);
          return;
        }
        if (result && typeof result.onsuccess === 'object') {
          result.onsuccess = () => resolve(result.result);
          result.onerror = () => reject(result.error);
        } else {
          tx.oncomplete = () => resolve(result);
          tx.onerror = () => reject(tx.error);
        }
      })
  );
}

// Key-value preferences (global settings, custom themes, recent desktop files, active doc id)
export async function getKv(key, fallback = null) {
  const row = await txRequest('kv', 'readonly', (store) => store.get(key));
  return row ? row.value : fallback;
}

export async function setKv(key, value) {
  await txRequest('kv', 'readwrite', (store) => store.put({ key, value }));
}

// Local documents
export async function listDocuments() {
  const docs = await txRequest('documents', 'readonly', (store) => store.getAll());
  return (docs || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function getDocument(id) {
  return txRequest('documents', 'readonly', (store) => store.get(id));
}

export async function putDocument(doc) {
  // Store plain JSON-cloneable fields only (never Svelte proxies).
  const record = {
    id: doc.id,
    title: doc.title,
    content: doc.content,
    filePath: doc.filePath || null,
    modifiedMs: doc.modifiedMs || 0,
    overrides: doc.overrides ? JSON.parse(JSON.stringify(doc.overrides)) : null,
    createdAt: doc.createdAt || Date.now(),
    updatedAt: doc.updatedAt || Date.now(),
    source: doc.source || 'local',
  };
  await txRequest('documents', 'readwrite', (store) => store.put(record));
  return record;
}

export async function deleteDocument(id) {
  await txRequest('documents', 'readwrite', (store) => store.delete(id));
}

// Image assets stored locally for browser documents
export async function putAsset({ id, name, mimeType, data }) {
  const record = { id, name, mimeType, data, createdAt: Date.now() };
  await txRequest('assets', 'readwrite', (store) => store.put(record));
  return record;
}

export async function getAsset(id) {
  return txRequest('assets', 'readonly', (store) => store.get(id));
}

export async function listAssets() {
  return (await txRequest('assets', 'readonly', (store) => store.getAll())) || [];
}

export async function deleteAsset(id) {
  await txRequest('assets', 'readwrite', (store) => store.delete(id));
}

// Imported local fonts stored offline in IndexedDB
export async function putFont({ id, family, filename, format, data }) {
  const record = { id, family, filename, format, data, createdAt: Date.now() };
  await txRequest('fonts', 'readwrite', (store) => store.put(record));
  return record;
}

export async function listFonts() {
  return (await txRequest('fonts', 'readonly', (store) => store.getAll())) || [];
}

export async function deleteFont(id) {
  await txRequest('fonts', 'readwrite', (store) => store.delete(id));
}
