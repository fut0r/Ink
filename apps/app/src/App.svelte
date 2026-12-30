<script>
  import { onMount } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import {
    BRAND,
    WELCOME_DOCUMENT_TITLE,
    WELCOME_DOCUMENT_CONTENT,
    countWords,
    countCharacters,
    estimateReadingMinutes,
    createId,
    debounce,
    ensureMarkdownExtension,
    getBaseName,
  } from '@ink/shared';
  import { BUILTIN_THEMES, isValidHexColor } from '@ink/themes';
  import {
    DEFAULT_GLOBAL_SETTINGS,
    createEmptyDocumentOverrides,
    mergeGlobalSettings,
    resolveEffectiveSettings,
    applySettingsToDocument,
    exportSettingsJson,
    parseSettingsJson,
  } from '@ink/customization';
  import { renderMarkdownSync, formatMarkdownImage, extractAssetRefs } from '@ink/markdown';
  import { getKv, setKv, listDocuments, putDocument, deleteDocument } from './lib/storage.js';
  import {
    isTauri,
    ensureAssetUrl,
    getCachedAssetUrl,
    resolvePreviewImageUrl,
    getTauriConvertFileSrc,
    openMarkdownDialog,
    readDesktopFile,
    checkDesktopFileModifiedMs,
    saveDocumentToTarget,
    renameDesktopDocument,
    storeImageForDocument,
    setNativeWindowTitle,
    revokeCachedAssetUrls,
  } from './lib/platform.js';
  import { loadStoredFonts, importFontFile, removeImportedFont } from './lib/fonts.js';
  import { exportMarkdownDocument, exportHtmlDocument, triggerPdfPrint } from './lib/export.js';

  import TopBar from './components/TopBar.svelte';
  import Sidebar from './components/Sidebar.svelte';
  import EditorPane from './components/EditorPane.svelte';
  import PreviewPane from './components/PreviewPane.svelte';
  import StatusBar from './components/StatusBar.svelte';
  import CustomizePanel from './components/CustomizePanel.svelte';
  import ImageModal from './components/ImageModal.svelte';
  import ExportModal from './components/ExportModal.svelte';
  import ConfirmModal from './components/ConfirmModal.svelte';
  import RenameModal from './components/RenameModal.svelte';
  import LinkModal from './components/LinkModal.svelte';
  import ShortcutsModal from './components/ShortcutsModal.svelte';
  import BrandMark from './components/BrandMark.svelte';

  const onDesktop = isTauri();
  let convertFileSrcFn = null;

  let initialized = $state(false);
  let documents = $state([]);
  let activeId = $state(null);
  let recentFiles = $state([]);
  let globalSettings = $state(mergeGlobalSettings(DEFAULT_GLOBAL_SETTINGS));
  let customThemes = $state([]);
  let importedFonts = $state([]);
  let dirtyIds = new SvelteSet();

  let customizeOpen = $state(false);
  let focusMode = $state(false);
  let saveStatus = $state('saved'); // 'saved' | 'saving' | 'dirty' | 'error'
  let saveMessage = $state('Saved locally');
  let toast = $state(null);
  let assetRevision = $state(0);
  let narrowScreen = $state(false);

  // Modals
  let imageModalOpen = $state(false);
  let exportModalOpen = $state(false);
  let linkModalOpen = $state(false);
  let shortcutsModalOpen = $state(false);
  let renameModalOpen = $state(false);
  let renameTargetId = $state(null);
  let confirmState = $state({
    open: false,
    title: '',
    description: '',
    confirmLabel: 'Confirm',
    danger: false,
    onConfirm: null,
  });

  // Editor & preview handles for scroll sync & insertions
  let editorHandle = null;
  let previewHandle = null;
  let scrollLock = false;
  let toastTimer = null;

  let activeDoc = $derived(documents.find((d) => d.id === activeId) || null);
  let activeDirty = $derived(activeId ? dirtyIds.has(activeId) : false);
  let effective = $derived(
    resolveEffectiveSettings(globalSettings, activeDoc?.overrides || null, customThemes)
  );
  let wordCount = $derived(activeDoc ? countWords(activeDoc.content) : 0);
  let charCount = $derived(activeDoc ? countCharacters(activeDoc.content) : 0);
  let readingMinutes = $derived(estimateReadingMinutes(wordCount));

  let previewHtml = $state('');

  const updatePreviewDebounced = debounce((content, doc, rev) => {
    void rev;
    if (!doc) {
      previewHtml = '';
      return;
    }
    try {
      previewHtml = renderMarkdownSync(content || '', {
        resolveImageUrl: (rawSrc) => resolvePreviewImageUrl(rawSrc, doc, convertFileSrcFn),
      });
    } catch {
      previewHtml = '<p>Unable to render Markdown preview.</p>';
    }
  }, 60);

  $effect(() => {
    if (!initialized) return;
    const content = activeDoc?.content ?? '';
    const doc = activeDoc;
    const rev = assetRevision;
    updatePreviewDebounced(content, doc, rev);
  });

  // Preload any IndexedDB assets referenced in the active document so previews render after reload.
  $effect(() => {
    if (!activeDoc) return;
    const refs = extractAssetRefs(activeDoc.content || '');
    const uncachedInkRefs = refs.filter((r) => /^ink-asset:\/\//i.test(r) && !getCachedAssetUrl(r));
    if (uncachedInkRefs.length === 0) return;
    let cancelled = false;
    Promise.all(uncachedInkRefs.map((ref) => ensureAssetUrl(ref))).then((urls) => {
      if (!cancelled && urls.some(Boolean)) {
        assetRevision += 1;
      }
    });
    return () => {
      cancelled = true;
    };
  });

  // Apply computed CSS variables and theme immediately whenever settings change.
  let lastAppliedThemeId = null;
  let themeSwitchTimer = null;

  $effect(() => {
    const prevTheme = lastAppliedThemeId;
    const nextTheme = effective.themeId;
    if (
      prevTheme &&
      prevTheme !== nextTheme &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      document.documentElement.classList.add('is-theme-switching');
      if (themeSwitchTimer) clearTimeout(themeSwitchTimer);
      themeSwitchTimer = setTimeout(() => {
        document.documentElement.classList.remove('is-theme-switching');
      }, 300);
    }
    lastAppliedThemeId = nextTheme;
    applySettingsToDocument(document.documentElement, effective);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', effective.colors.background);
  });

  // Update native / tab title with current document and dirty marker.
  $effect(() => {
    const label = activeDoc
      ? `${activeDirty ? '• ' : ''}${activeDoc.title} — ${BRAND.name}`
      : `${BRAND.name} — ${BRAND.tagline}`;
    setNativeWindowTitle(label);
  });

  function showToast(message, isError = false) {
    toast = { message, isError };
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast = null;
    }, 3200);
  }

  function setDirty(id, isDirty) {
    if (isDirty) dirtyIds.add(id);
    else dirtyIds.delete(id);
  }

  const persistPreferencesDebounced = debounce(async (settings, themes) => {
    try {
      await setKv('settings', JSON.parse(JSON.stringify(settings)));
      await setKv('customThemes', JSON.parse(JSON.stringify(themes)));
    } catch {
      showToast('Could not persist preferences locally.', true);
    }
  }, 200);

  async function recordRecentFile(filePath, name) {
    if (!filePath) return;
    const filtered = recentFiles.filter((r) => r.path !== filePath);
    recentFiles = [{ path: filePath, name: name || getBaseName(filePath) }, ...filtered].slice(
      0,
      8
    );
    await setKv('recentFiles', JSON.parse(JSON.stringify(recentFiles)));
  }

  // Per-document debounced auto-save timers so switching documents never drops pending edits.
  const autoSaveTimers = Object.create(null);
  function clearAutoSaveTimer(docId) {
    const existing = autoSaveTimers[docId];
    if (existing) {
      clearTimeout(existing);
      delete autoSaveTimers[docId];
    }
  }

  function scheduleAutoSave(docId) {
    clearAutoSaveTimer(docId);
    const delay = Math.max(400, Number(globalSettings.editor.autoSaveMs) || 900);
    autoSaveTimers[docId] = setTimeout(async () => {
      delete autoSaveTimers[docId];
      const doc = documents.find((d) => d.id === docId);
      if (!doc) return;
      await saveDocInternal(doc, { silent: true });
    }, delay);
  }

  function setStatusIfActive(docId, status, message) {
    if (docId === activeId) {
      saveStatus = status;
      saveMessage = message;
    }
  }

  async function saveDocInternal(
    doc,
    { forceSaveAs = false, silent = false, ignoreExternal = false } = {}
  ) {
    if (!doc) return false;
    clearAutoSaveTimer(doc.id);
    setStatusIfActive(doc.id, 'saving', 'Saving…');

    try {
      if (forceSaveAs || doc.source === 'disk' || doc.source === 'fsa') {
        const result = await saveDocumentToTarget(doc, { forceSaveAs, ignoreExternal });
        if (!result) {
          const isDirty = dirtyIds.has(doc.id);
          setStatusIfActive(
            doc.id,
            isDirty ? 'dirty' : 'saved',
            isDirty ? 'Unsaved changes' : 'Saved locally'
          );
          return false;
        }
        doc.title = result.title || doc.title;
        if (result.filePath) doc.filePath = result.filePath;
        if (result.fileHandle) doc.fileHandle = result.fileHandle;
        doc.modifiedMs = result.modifiedMs || Date.now();
        doc.source = result.source || doc.source;
        doc.updatedAt = Date.now();
        await putDocument(doc);
        if (doc.filePath) await recordRecentFile(doc.filePath, doc.title);
      } else {
        doc.updatedAt = Date.now();
        await putDocument(doc);
      }

      setDirty(doc.id, false);
      setStatusIfActive(doc.id, 'saved', doc.source === 'disk' ? 'Saved to disk' : 'Saved locally');
      if (!silent) showToast(`Saved ${doc.title}`);
      return true;
    } catch (err) {
      const msg = String(err?.message || err);
      if (msg.includes('EXTERNAL_MODIFICATION')) {
        setStatusIfActive(doc.id, 'error', 'Modified externally');
        confirmState = {
          open: true,
          title: 'File changed on disk',
          description: `"${doc.title}" was modified outside Ink. Overwrite with your changes?`,
          confirmLabel: 'Overwrite file',
          danger: true,
          onConfirm: () => saveDocInternal(doc, { ignoreExternal: true }),
        };
        return false;
      }
      setStatusIfActive(doc.id, 'error', 'Save error');
      showToast(msg || 'Failed to save document.', true);
      return false;
    }
  }

  function handleEditorChange(newContent) {
    if (!activeDoc) return;
    if (activeDoc.content === newContent) return;
    activeDoc.content = newContent;
    activeDoc.updatedAt = Date.now();
    setDirty(activeDoc.id, true);
    saveStatus = 'dirty';
    saveMessage = 'Unsaved changes';
    scheduleAutoSave(activeDoc.id);
  }

  async function handleNewDocument() {
    const id = createId('doc');
    const now = Date.now();
    const doc = {
      id,
      title: 'Untitled.md',
      content: '',
      filePath: null,
      fileHandle: null,
      modifiedMs: 0,
      overrides: null,
      createdAt: now,
      updatedAt: now,
      source: 'local',
    };
    await putDocument(doc);
    documents = [doc, ...documents];
    activeId = id;
    await setKv('activeDocId', id);
    saveStatus = 'saved';
    saveMessage = 'Saved locally';
    if (globalSettings.editor.mode === 'preview') {
      updateGlobal('editor', 'mode', 'split');
    }
    setTimeout(() => editorHandle?.focus(), 40);
  }

  async function handleOpenDocument() {
    try {
      const opened = await openMarkdownDialog();
      if (!opened) return;

      // Reuse existing tab if the same disk path is already open.
      if (opened.filePath) {
        const existing = documents.find((d) => d.filePath === opened.filePath);
        if (existing) {
          existing.content = opened.content;
          existing.modifiedMs = opened.modifiedMs;
          existing.title = opened.title;
          activeId = existing.id;
          setDirty(existing.id, false);
          await setKv('activeDocId', existing.id);
          await recordRecentFile(existing.filePath, existing.title);
          showToast(`Reopened ${existing.title}`);
          return;
        }
      }

      const id = createId('doc');
      const now = Date.now();
      const doc = {
        id,
        title: opened.title,
        content: opened.content,
        filePath: opened.filePath,
        fileHandle: opened.fileHandle || null,
        modifiedMs: opened.modifiedMs || 0,
        overrides: null,
        createdAt: now,
        updatedAt: now,
        source: opened.source || 'local',
      };
      await putDocument(doc);
      documents = [doc, ...documents];
      activeId = id;
      await setKv('activeDocId', id);
      if (doc.filePath) await recordRecentFile(doc.filePath, doc.title);
      saveStatus = 'saved';
      saveMessage = doc.source === 'disk' ? 'Loaded from disk' : 'Loaded locally';
      showToast(`Opened ${doc.title}`);
    } catch (err) {
      showToast(err?.message || 'Could not open file.', true);
    }
  }

  async function handleOpenRecent(recent) {
    if (!onDesktop) return;
    try {
      const file = await readDesktopFile(recent.path);
      if (!file) return;
      const existing = documents.find((d) => d.filePath === file.path);
      if (existing) {
        existing.content = file.content;
        existing.modifiedMs = file.modifiedMs;
        activeId = existing.id;
        await setKv('activeDocId', existing.id);
        return;
      }
      const id = createId('doc');
      const now = Date.now();
      const doc = {
        id,
        title: file.name,
        content: file.content,
        filePath: file.path,
        modifiedMs: file.modifiedMs,
        overrides: null,
        createdAt: now,
        updatedAt: now,
        source: 'disk',
      };
      await putDocument(doc);
      documents = [doc, ...documents];
      activeId = id;
      await setKv('activeDocId', id);
    } catch (err) {
      showToast(err?.message || 'File could not be found on disk.', true);
      recentFiles = recentFiles.filter((r) => r.path !== recent.path);
      await setKv('recentFiles', JSON.parse(JSON.stringify(recentFiles)));
    }
  }

  async function handleSelectDoc(id) {
    activeId = id;
    await setKv('activeDocId', id);
    if (narrowScreen) {
      updateGlobal('editor', 'sidebarOpen', false);
    }
    const isDirty = dirtyIds.has(id);
    saveStatus = isDirty ? 'dirty' : 'saved';
    saveMessage = isDirty ? 'Unsaved changes' : 'Saved locally';
  }

  function openRenameModal(doc = activeDoc) {
    if (!doc) return;
    renameTargetId = doc.id;
    renameModalOpen = true;
  }

  async function handleRenameSubmit(newName) {
    const doc = documents.find((d) => d.id === renameTargetId);
    if (!doc) return;
    const finalName = ensureMarkdownExtension(newName);

    try {
      if (doc.source === 'disk' && doc.filePath && onDesktop) {
        const res = await renameDesktopDocument(doc.filePath, finalName);
        if (res) {
          doc.filePath = res.path;
          doc.title = res.name;
          doc.modifiedMs = res.modifiedMs || doc.modifiedMs;
          await recordRecentFile(res.path, res.name);
        }
      } else {
        doc.title = finalName;
      }
      doc.updatedAt = Date.now();
      await putDocument(doc);
      showToast(`Renamed to ${doc.title}`);
    } catch (err) {
      showToast(err?.message || 'Could not rename document.', true);
    }
  }

  function requestCloseDoc(doc) {
    const performClose = async () => {
      clearAutoSaveTimer(doc.id);
      documents = documents.filter((d) => d.id !== doc.id);
      await deleteDocument(doc.id);
      setDirty(doc.id, false);
      if (activeId === doc.id) {
        activeId = documents[0]?.id || null;
        await setKv('activeDocId', activeId);
      }
    };

    if (dirtyIds.has(doc.id)) {
      confirmState = {
        open: true,
        title: 'Unsaved changes',
        description: `"${doc.title}" has unsaved changes. Close without saving?`,
        confirmLabel: 'Close without saving',
        danger: true,
        onConfirm: performClose,
      };
    } else {
      performClose();
    }
  }

  function requestDeleteDoc(doc) {
    confirmState = {
      open: true,
      title: 'Delete document',
      description: `Permanently delete "${doc.title}" from local storage?`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        clearAutoSaveTimer(doc.id);
        documents = documents.filter((d) => d.id !== doc.id);
        await deleteDocument(doc.id);
        setDirty(doc.id, false);
        if (activeId === doc.id) {
          activeId = documents[0]?.id || null;
          await setKv('activeDocId', activeId);
        }
        showToast(`Deleted ${doc.title}`);
      },
    };
  }

  // Customization handlers
  function updateGlobal(group, key, value) {
    if (group === 'themeId') {
      globalSettings = {
        ...globalSettings,
        themeId: value,
        colors: { ...DEFAULT_GLOBAL_SETTINGS.colors },
        paper: { ...DEFAULT_GLOBAL_SETTINGS.paper },
      };
    } else {
      if (group === 'colors' && value && !isValidHexColor(value)) {
        return;
      }
      globalSettings = {
        ...globalSettings,
        [group]: {
          ...globalSettings[group],
          [key]: value,
        },
      };
    }
    persistPreferencesDebounced(globalSettings, customThemes);
  }

  async function updateDocOverride(group, key, value) {
    if (!activeDoc) return;
    const current = activeDoc.overrides
      ? JSON.parse(JSON.stringify(activeDoc.overrides))
      : createEmptyDocumentOverrides();

    if (group === 'themeId') {
      current.themeId = value;
      current.colors = {};
      current.paper = {};
    } else {
      if (group === 'colors' && value && !isValidHexColor(value)) {
        return;
      }
      current[group] = { ...(current[group] || {}), [key]: value };
    }
    activeDoc.overrides = current;
    await putDocument(activeDoc);
  }

  async function resetDocOverrides() {
    if (!activeDoc) return;
    activeDoc.overrides = null;
    await putDocument(activeDoc);
    showToast('Document now inherits global settings.');
  }

  function resetGlobalSettings() {
    confirmState = {
      open: true,
      title: 'Reset global defaults',
      description:
        'Reset theme, paper appearance, typography, and layout settings to Ink defaults?',
      confirmLabel: 'Reset defaults',
      danger: false,
      onConfirm: () => {
        globalSettings = mergeGlobalSettings(DEFAULT_GLOBAL_SETTINGS);
        persistPreferencesDebounced(globalSettings, customThemes);
        showToast('Settings reset to defaults.');
      },
    };
  }

  function cycleTheme() {
    const all = [...BUILTIN_THEMES, ...customThemes];
    const idx = all.findIndex((t) => t.id === effective.themeId);
    const next = all[(idx + 1) % all.length];
    updateGlobal('themeId', null, next.id);
    showToast(`Theme: ${next.name}`);
  }

  function saveCustomTheme(theme) {
    const existingIdx = customThemes.findIndex((t) => t.id === theme.id);
    if (existingIdx >= 0) {
      customThemes = customThemes.map((t, i) => (i === existingIdx ? theme : t));
    } else {
      customThemes = [...customThemes, theme];
    }
    persistPreferencesDebounced(globalSettings, customThemes);
  }

  function renameCustomTheme(id, name) {
    customThemes = customThemes.map((t) => (t.id === id ? { ...t, name } : t));
    persistPreferencesDebounced(globalSettings, customThemes);
  }

  function deleteCustomTheme(id) {
    customThemes = customThemes.filter((t) => t.id !== id);
    if (globalSettings.themeId === id) {
      globalSettings = { ...globalSettings, themeId: BUILTIN_THEMES[0].id };
    }
    persistPreferencesDebounced(globalSettings, customThemes);
    showToast('Custom theme deleted.');
  }

  async function handleImportFont(file) {
    try {
      const font = await importFontFile(file);
      importedFonts = [...importedFonts, font];
      showToast(`Imported font "${font.family}".`);
    } catch (err) {
      showToast(err?.message || 'Could not import font.', true);
    }
  }

  async function handleDeleteFont(id) {
    await removeImportedFont(id);
    importedFonts = importedFonts.filter((f) => f.id !== id);
    showToast('Removed imported font.');
  }

  function handleExportAllSettings() {
    const json = exportSettingsJson(globalSettings, customThemes);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ink-settings.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported settings JSON.');
  }

  async function handleImportAllSettings(file) {
    try {
      const text = await file.text();
      const parsed = parseSettingsJson(text);
      globalSettings = parsed.settings;
      if (parsed.customThemes.length > 0) {
        customThemes = parsed.customThemes;
      }
      persistPreferencesDebounced(globalSettings, customThemes);
      showToast('Imported settings successfully.');
    } catch (err) {
      showToast(err?.message || 'Invalid settings file.', true);
    }
  }

  // Image handling (picker, drag-drop, clipboard paste, URL)
  async function handleInsertLocalImage(file, meta = {}) {
    if (!activeDoc) return;
    try {
      const saved = await storeImageForDocument(file, activeDoc);
      const snippet = formatMarkdownImage({
        src: saved.markdownSrc,
        alt: meta.alt || saved.filename.replace(/\.[^.]+$/, ''),
        width: meta.width || null,
        align: meta.align || null,
        caption: meta.caption || '',
      });
      editorHandle?.insertText(`\n${snippet}\n`);
      assetRevision += 1;
      showToast(
        saved.storage === 'disk'
          ? `Saved image to ${saved.markdownSrc}`
          : 'Image stored locally in browser.'
      );
    } catch (err) {
      showToast(err?.message || 'Could not insert image.', true);
    }
  }

  function handleInsertExternalImage(meta) {
    const snippet = formatMarkdownImage(meta);
    editorHandle?.insertText(`\n${snippet}\n`);
  }

  // Exports
  async function handleExportMarkdown() {
    if (!activeDoc) return;
    try {
      const res = await exportMarkdownDocument(activeDoc);
      if (res.exported) {
        showToast(
          res.hasBrowserOnlyImages
            ? `Exported ${res.filename}. Note: ${res.browserOnlyImageCount} browser-stored image(s) use local references; use HTML export to embed them.`
            : `Exported ${res.filename}.`
        );
      }
    } catch (err) {
      showToast(err?.message || 'Markdown export failed.', true);
    }
  }

  async function handleExportHtml() {
    if (!activeDoc) return;
    try {
      const res = await exportHtmlDocument(activeDoc, effective);
      if (res.exported) showToast(`Exported ${res.filename}.`);
    } catch (err) {
      showToast(err?.message || 'HTML export failed.', true);
    }
  }

  function handleExportPdf() {
    if (!activeDoc) return;
    if (globalSettings.editor.mode === 'editor') {
      updateGlobal('editor', 'mode', 'split');
    }
    setTimeout(() => triggerPdfPrint(), 150);
  }

  // Scroll synchronization
  function handleEditorScroll(ratio) {
    if (!globalSettings.editor.syncScroll || globalSettings.editor.mode !== 'split' || scrollLock)
      return;
    scrollLock = true;
    previewHandle?.setScrollRatio(ratio);
    requestAnimationFrame(() => {
      scrollLock = false;
    });
  }

  function handlePreviewScroll(ratio) {
    if (!globalSettings.editor.syncScroll || globalSettings.editor.mode !== 'split' || scrollLock)
      return;
    scrollLock = true;
    editorHandle?.setScrollRatio(ratio);
    requestAnimationFrame(() => {
      scrollLock = false;
    });
  }

  // Global keyboard shortcuts
  function handleGlobalKeydown(event) {
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();

    if (event.key === 'Escape') {
      if (
        event.defaultPrevented ||
        imageModalOpen ||
        exportModalOpen ||
        linkModalOpen ||
        shortcutsModalOpen ||
        renameModalOpen ||
        confirmState.open ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }
      if (focusMode) {
        focusMode = false;
      } else if (customizeVisible) {
        customizeOpen = false;
      } else if (sidebarVisible && window.matchMedia('(max-width: 960px)').matches) {
        updateGlobal('editor', 'sidebarOpen', false);
      }
      return;
    }

    if (!mod) return;

    if (key === 'n') {
      event.preventDefault();
      handleNewDocument();
    } else if (key === 'o') {
      event.preventDefault();
      handleOpenDocument();
    } else if (key === 's') {
      event.preventDefault();
      if (activeDoc) {
        saveDocInternal(activeDoc, { forceSaveAs: event.shiftKey });
      }
    } else if (key === 'p') {
      event.preventDefault();
      if (activeDoc) handleExportPdf();
    } else if (key === 'k' && !event.shiftKey) {
      event.preventDefault();
      if (activeDoc) linkModalOpen = true;
    }
  }

  async function checkExternalModificationOnFocus() {
    if (!onDesktop || !activeDoc?.filePath || activeDoc.source !== 'disk') return;
    try {
      const mtime = await checkDesktopFileModifiedMs(activeDoc.filePath);
      if (mtime && activeDoc.modifiedMs && mtime !== activeDoc.modifiedMs) {
        showToast(`"${activeDoc.title}" was modified outside Ink.`, true);
      }
    } catch (err) {
      if (String(err?.message || err).includes('FILE_MISSING')) {
        saveStatus = 'error';
        saveMessage = 'File missing on disk';
      }
    }
  }

  onMount(() => {
    const media = window.matchMedia('(max-width: 720px)');
    const updateNarrow = () => {
      narrowScreen = media.matches;
    };
    updateNarrow();
    media.addEventListener('change', updateNarrow);

    const handleBeforeUnload = (event) => {
      if (dirtyIds.size > 0) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('focus', checkExternalModificationOnFocus);

    (async () => {
      try {
        if (onDesktop) {
          convertFileSrcFn = await getTauriConvertFileSrc();
        }
        const [savedSettings, savedThemes, savedDocs, savedActiveId, savedRecent, fonts] =
          await Promise.all([
            getKv('settings', null),
            getKv('customThemes', []),
            listDocuments(),
            getKv('activeDocId', null),
            getKv('recentFiles', []),
            loadStoredFonts(),
          ]);

        globalSettings = mergeGlobalSettings(savedSettings || DEFAULT_GLOBAL_SETTINGS);
        customThemes = Array.isArray(savedThemes) ? savedThemes : [];
        recentFiles = Array.isArray(savedRecent) ? savedRecent : [];
        importedFonts = fonts || [];

        if (savedDocs.length === 0) {
          const welcome = {
            id: createId('doc'),
            title: WELCOME_DOCUMENT_TITLE,
            content: WELCOME_DOCUMENT_CONTENT,
            filePath: null,
            modifiedMs: 0,
            overrides: null,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            source: 'local',
          };
          await putDocument(welcome);
          documents = [welcome];
          activeId = welcome.id;
        } else {
          documents = savedDocs.map((d) =>
            d.source === 'fsa' && !d.fileHandle ? { ...d, source: 'local' } : d
          );
          activeId =
            savedActiveId && savedDocs.some((d) => d.id === savedActiveId)
              ? savedActiveId
              : savedDocs[0].id;
        }

        if (narrowScreen) {
          globalSettings.editor.sidebarOpen = false;
        }
      } catch (err) {
        showToast(err?.message || 'Error loading local storage.', true);
      } finally {
        initialized = true;
      }
    })();

    return () => {
      media.removeEventListener('change', updateNarrow);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('focus', checkExternalModificationOnFocus);
      for (const timer of Object.values(autoSaveTimers)) {
        clearTimeout(timer);
      }
      for (const key of Object.keys(autoSaveTimers)) {
        delete autoSaveTimers[key];
      }
      persistPreferencesDebounced.cancel();
      updatePreviewDebounced.cancel();
      if (themeSwitchTimer) clearTimeout(themeSwitchTimer);
      revokeCachedAssetUrls();
    };
  });

  // On narrow screens avoid cramming two tiny panels side-by-side unless user explicitly chooses.
  let sidebarVisible = $derived(globalSettings.editor.sidebarOpen && !focusMode);
  let customizeVisible = $derived(customizeOpen && !focusMode);
  let showEditor = $derived(
    activeDoc && (globalSettings.editor.mode === 'editor' || globalSettings.editor.mode === 'split')
  );
  let showPreview = $derived(
    activeDoc &&
      (globalSettings.editor.mode === 'preview' || globalSettings.editor.mode === 'split')
  );
</script>

<svelte:window onkeydowncapture={handleGlobalKeydown} />

<div class="ink-shell" class:is-focus={focusMode}>
  <TopBar
    {activeDoc}
    dirty={activeDirty}
    mode={globalSettings.editor.mode}
    sidebarOpen={sidebarVisible}
    customizeOpen={customizeVisible}
    {focusMode}
    compactMode={globalSettings.editor.compactMode}
    themeName={effective.themeName}
    onToggleSidebar={() => {
      focusMode = false;
      updateGlobal('editor', 'sidebarOpen', !globalSettings.editor.sidebarOpen);
    }}
    onNew={handleNewDocument}
    onOpen={handleOpenDocument}
    onSave={() => activeDoc && saveDocInternal(activeDoc)}
    onRename={() => openRenameModal(activeDoc)}
    onSetMode={(mode) => updateGlobal('editor', 'mode', mode)}
    onCycleTheme={cycleTheme}
    onToggleCustomize={() => (customizeOpen = !customizeOpen)}
    onToggleFocus={() => (focusMode = !focusMode)}
    onToggleCompact={() =>
      updateGlobal('editor', 'compactMode', !globalSettings.editor.compactMode)}
    onOpenExport={() => (exportModalOpen = true)}
    onOpenShortcuts={() => (shortcutsModalOpen = true)}
  />

  <main class="ink-workspace">
    <button
      type="button"
      class="ink-panel-scrim"
      class:is-open={sidebarVisible || customizeVisible}
      aria-label="Close open panel"
      aria-hidden={!(sidebarVisible || customizeVisible)}
      tabindex="-1"
      onclick={() => {
        if (sidebarVisible) updateGlobal('editor', 'sidebarOpen', false);
        if (customizeVisible) customizeOpen = false;
      }}
    ></button>

    <div
      class="ink-sidebar-slot"
      class:is-open={sidebarVisible}
      aria-hidden={!sidebarVisible}
      inert={!sidebarVisible}
    >
      <Sidebar
        {documents}
        {recentFiles}
        {activeId}
        {dirtyIds}
        onNew={handleNewDocument}
        onOpen={handleOpenDocument}
        onSelect={handleSelectDoc}
        onOpenRecent={handleOpenRecent}
        onRenameDoc={(doc) => openRenameModal(doc)}
        onCloseDoc={requestCloseDoc}
        onDeleteDoc={requestDeleteDoc}
      />
    </div>

    {#if !activeDoc}
      <div class="ink-empty-state">
        <BrandMark size={48} />
        <h2 style="font-family: var(--ink-font-brand); font-weight: 400; font-size: 32px;">
          {BRAND.wordmark}
        </h2>
        <p>{BRAND.tagline} Create a new Markdown note or open a file from your device.</p>
        <div class="ink-empty-actions">
          <button type="button" class="ink-btn ink-btn-primary" onclick={handleNewDocument}>
            New document
          </button>
          <button type="button" class="ink-btn" onclick={handleOpenDocument}> Open file </button>
        </div>
      </div>
    {:else}
      <div class="ink-panes" class:is-split={globalSettings.editor.mode === 'split'}>
        {#if showEditor}
          <EditorPane
            docId={activeDoc.id}
            content={activeDoc.content}
            lineNumbers={globalSettings.editor.lineNumbers}
            wordWrap={globalSettings.editor.wordWrap}
            spellcheck={globalSettings.editor.spellcheck}
            tabSize={globalSettings.editor.tabSize}
            solo={globalSettings.editor.mode === 'editor'}
            alignment={effective.layout.alignment}
            onChange={handleEditorChange}
            onImageFile={(file) => handleInsertLocalImage(file)}
            onOpenLinkModal={() => (linkModalOpen = true)}
            onOpenImageModal={() => (imageModalOpen = true)}
            onScrollRatio={handleEditorScroll}
            onReady={(handle) => (editorHandle = handle)}
          />
        {/if}

        {#if showPreview}
          <PreviewPane
            html={previewHtml}
            texture={effective.paper.texture}
            pageMode={effective.layout.pageMode}
            alignment={effective.layout.alignment}
            onScrollRatio={handlePreviewScroll}
            onReady={(handle) => (previewHandle = handle)}
          />
        {/if}
      </div>
    {/if}

    <div
      class="ink-drawer-slot"
      class:is-open={customizeVisible}
      aria-hidden={!customizeVisible}
      inert={!customizeVisible}
    >
      <CustomizePanel
        {activeDoc}
        {globalSettings}
        docOverrides={activeDoc?.overrides || null}
        {effective}
        {customThemes}
        {importedFonts}
        onClose={() => (customizeOpen = false)}
        onUpdateGlobal={updateGlobal}
        onUpdateDocOverride={updateDocOverride}
        onResetDocOverrides={resetDocOverrides}
        onResetGlobal={resetGlobalSettings}
        onSaveCustomTheme={saveCustomTheme}
        onRenameCustomTheme={renameCustomTheme}
        onDeleteCustomTheme={deleteCustomTheme}
        onImportFont={handleImportFont}
        onDeleteFont={handleDeleteFont}
        onExportAllSettings={handleExportAllSettings}
        onImportAllSettings={handleImportAllSettings}
        onNotify={showToast}
      />
    </div>
  </main>

  <StatusBar
    {activeDoc}
    {wordCount}
    {charCount}
    {readingMinutes}
    {saveStatus}
    {saveMessage}
    hasOverrides={effective.hasDocumentOverrides}
    platformLabel={onDesktop ? 'Desktop' : 'Web · Local'}
  />
</div>

<ImageModal
  bind:open={imageModalOpen}
  onInsertLocalFile={handleInsertLocalImage}
  onInsertUrl={handleInsertExternalImage}
/>

<ExportModal
  bind:open={exportModalOpen}
  onExportMarkdown={handleExportMarkdown}
  onExportHtml={handleExportHtml}
  onExportPdf={handleExportPdf}
/>

<LinkModal
  bind:open={linkModalOpen}
  onInsert={(label, url) => editorHandle?.insertLink(label, url)}
/>

<RenameModal
  bind:open={renameModalOpen}
  initialName={documents.find((d) => d.id === renameTargetId)?.title || ''}
  onRename={handleRenameSubmit}
/>

<ShortcutsModal bind:open={shortcutsModalOpen} />

<ConfirmModal
  bind:open={confirmState.open}
  title={confirmState.title}
  description={confirmState.description}
  confirmLabel={confirmState.confirmLabel}
  danger={confirmState.danger}
  onConfirm={confirmState.onConfirm}
/>

{#if toast}
  <div class="ink-toast" class:is-error={toast.isError} role="status" aria-live="polite">
    {toast.message}
  </div>
{/if}
