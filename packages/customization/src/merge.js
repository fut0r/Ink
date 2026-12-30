import { getThemeById, inferColorScheme, isValidHexColor, normalizeTheme } from '@ink/themes';
import { DEFAULT_GLOBAL_SETTINGS } from './defaults.js';

const ALLOWED_TEXT_ALIGNS = ['left', 'justify', 'center'];
const ALLOWED_MODES = ['editor', 'preview', 'split'];
const ALLOWED_PAGE_MODES = ['continuous', 'paginated'];
const ALLOWED_ALIGNMENTS = ['center', 'wide', 'left'];
const ALLOWED_TEXTURES = ['none', 'grain', 'laid', 'dots', 'ruled'];
const ALLOWED_SHADOWS = ['none', 'soft', 'warm', 'deep'];

function clampNum(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function safeFontStack(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[;{}<>\\]/g, '').trim();
  return cleaned || fallback;
}

function normalizeEditor(editor) {
  const d = DEFAULT_GLOBAL_SETTINGS.editor;
  return {
    mode: ALLOWED_MODES.includes(editor.mode) ? editor.mode : d.mode,
    lineNumbers: Boolean(editor.lineNumbers),
    wordWrap: Boolean(editor.wordWrap),
    spellcheck: Boolean(editor.spellcheck),
    tabSize: editor.tabSize === 4 ? 4 : 2,
    syncScroll: Boolean(editor.syncScroll),
    autoSaveMs: clampNum(editor.autoSaveMs, 400, 10000, d.autoSaveMs),
    sidebarOpen: Boolean(editor.sidebarOpen),
    compactMode: Boolean(editor.compactMode),
    acrylicBlur: editor.acrylicBlur !== undefined ? Boolean(editor.acrylicBlur) : d.acrylicBlur,
    ambientBackground:
      editor.ambientBackground !== undefined
        ? Boolean(editor.ambientBackground)
        : d.ambientBackground,
  };
}

function normalizeTypography(typo) {
  const d = DEFAULT_GLOBAL_SETTINGS.typography;
  return {
    uiFont: safeFontStack(typo.uiFont, d.uiFont),
    editorFont: safeFontStack(typo.editorFont, d.editorFont),
    bodyFont: safeFontStack(typo.bodyFont, d.bodyFont),
    headingFont: safeFontStack(typo.headingFont, d.headingFont),
    codeFont: safeFontStack(typo.codeFont, d.codeFont),
    editorFontSize: clampNum(typo.editorFontSize, 10, 32, d.editorFontSize),
    editorLineHeight: clampNum(typo.editorLineHeight, 1.1, 3, d.editorLineHeight),
    bodyFontSize: clampNum(typo.bodyFontSize, 11, 36, d.bodyFontSize),
    bodyFontWeight: clampNum(typo.bodyFontWeight, 300, 800, d.bodyFontWeight),
    bodyLineHeight: clampNum(typo.bodyLineHeight, 1.1, 3, d.bodyLineHeight),
    letterSpacing: clampNum(typo.letterSpacing, -0.06, 0.2, d.letterSpacing),
    paragraphSpacing: clampNum(typo.paragraphSpacing, 0.2, 3, d.paragraphSpacing),
    headingScale: clampNum(typo.headingScale, 0.7, 1.8, d.headingScale),
    headingWeight: clampNum(typo.headingWeight, 300, 900, d.headingWeight),
    headingSpacing: clampNum(typo.headingSpacing, 0.4, 3, d.headingSpacing),
    codeFontSize: clampNum(typo.codeFontSize, 10, 28, d.codeFontSize),
    textAlign: ALLOWED_TEXT_ALIGNS.includes(typo.textAlign) ? typo.textAlign : d.textAlign,
  };
}

function normalizeLayout(layout) {
  const d = DEFAULT_GLOBAL_SETTINGS.layout;
  return {
    pageMode: ALLOWED_PAGE_MODES.includes(layout.pageMode) ? layout.pageMode : d.pageMode,
    alignment: ALLOWED_ALIGNMENTS.includes(layout.alignment) ? layout.alignment : d.alignment,
    pageWidth: clampNum(layout.pageWidth, 400, 1600, d.pageWidth),
    pageHeight: clampNum(layout.pageHeight, 500, 2000, d.pageHeight),
    marginY: clampNum(layout.marginY, 0, 120, d.marginY),
    marginX: clampNum(layout.marginX, 0, 120, d.marginX),
    paddingY: clampNum(layout.paddingY, 12, 160, d.paddingY),
    paddingX: clampNum(layout.paddingX, 12, 160, d.paddingX),
  };
}

function normalizePaperOverrides(raw, fallback) {
  const out = { ...fallback };
  if (ALLOWED_TEXTURES.includes(raw.texture)) out.texture = raw.texture;
  if (ALLOWED_SHADOWS.includes(raw.shadow)) out.shadow = raw.shadow;
  if (raw.textureIntensity !== undefined) {
    out.textureIntensity = clampNum(raw.textureIntensity, 0, 1, fallback.textureIntensity);
  }
  if (raw.opacity !== undefined) {
    out.opacity = clampNum(raw.opacity, 0.5, 1, fallback.opacity);
  }
  if (raw.borderWidth !== undefined) {
    out.borderWidth = clampNum(raw.borderWidth, 0, 4, fallback.borderWidth);
  }
  if (raw.borderRadius !== undefined) {
    out.borderRadius = clampNum(raw.borderRadius, 0, 16, fallback.borderRadius);
  }
  return out;
}

function cleanOverrideObject(source = {}) {
  const result = {};
  if (!source || typeof source !== 'object') return result;
  for (const [key, value] of Object.entries(source)) {
    if (value !== undefined && value !== null && value !== '') {
      result[key] = value;
    }
  }
  return result;
}

export function mergeGlobalSettings(saved = {}) {
  const s = saved && typeof saved === 'object' ? saved : {};
  const colors = { ...DEFAULT_GLOBAL_SETTINGS.colors };
  for (const [key, value] of Object.entries(cleanOverrideObject(s.colors))) {
    if (key in colors && isValidHexColor(value)) {
      colors[key] = value.trim();
    }
  }
  const paper = { ...DEFAULT_GLOBAL_SETTINGS.paper };
  const rawPaper = cleanOverrideObject(s.paper);
  if (ALLOWED_TEXTURES.includes(rawPaper.texture)) paper.texture = rawPaper.texture;
  if (ALLOWED_SHADOWS.includes(rawPaper.shadow)) paper.shadow = rawPaper.shadow;
  if (rawPaper.textureIntensity !== undefined) {
    paper.textureIntensity = clampNum(rawPaper.textureIntensity, 0, 1, null);
  }
  if (rawPaper.opacity !== undefined) {
    paper.opacity = clampNum(rawPaper.opacity, 0.5, 1, null);
  }
  if (rawPaper.borderWidth !== undefined) {
    paper.borderWidth = clampNum(rawPaper.borderWidth, 0, 4, null);
  }
  if (rawPaper.borderRadius !== undefined) {
    paper.borderRadius = clampNum(rawPaper.borderRadius, 0, 16, null);
  }

  return {
    themeId:
      typeof s.themeId === 'string' && s.themeId.trim()
        ? s.themeId
        : DEFAULT_GLOBAL_SETTINGS.themeId,
    editor: normalizeEditor({
      ...DEFAULT_GLOBAL_SETTINGS.editor,
      ...cleanOverrideObject(s.editor),
    }),
    typography: normalizeTypography({
      ...DEFAULT_GLOBAL_SETTINGS.typography,
      ...cleanOverrideObject(s.typography),
    }),
    colors,
    paper,
    layout: normalizeLayout({
      ...DEFAULT_GLOBAL_SETTINGS.layout,
      ...cleanOverrideObject(s.layout),
    }),
  };
}

export function resolveEffectiveSettings(globalSettings, docOverrides = null, customThemes = []) {
  const global = mergeGlobalSettings(globalSettings);
  const ov = docOverrides && typeof docOverrides === 'object' ? docOverrides : {};

  const themeId = ov.themeId || global.themeId;
  const theme = getThemeById(themeId, customThemes);

  const typography = normalizeTypography({
    ...global.typography,
    ...cleanOverrideObject(ov.typography),
  });

  const mergedColorOverrides = {
    ...cleanOverrideObject(global.colors),
    ...cleanOverrideObject(ov.colors),
  };

  const colors = { ...theme.colors };
  for (const [key, value] of Object.entries(mergedColorOverrides)) {
    if (key in colors && isValidHexColor(value)) {
      colors[key] = value.trim();
    }
  }

  const mergedPaperOverrides = {
    ...cleanOverrideObject(global.paper),
    ...cleanOverrideObject(ov.paper),
  };

  const paper = normalizePaperOverrides(mergedPaperOverrides, theme.paper);

  const layout = normalizeLayout({
    ...global.layout,
    ...cleanOverrideObject(ov.layout),
  });

  const scheme = inferColorScheme(colors.paper);

  return {
    themeId: theme.id,
    themeName: theme.name,
    scheme,
    editor: global.editor,
    typography,
    colors,
    paper,
    layout,
    hasDocumentOverrides: hasAnyDocumentOverride(ov),
  };
}

export function hasAnyDocumentOverride(ov) {
  if (!ov || typeof ov !== 'object') return false;
  if (ov.themeId) return true;
  for (const group of ['typography', 'colors', 'paper', 'layout']) {
    if (ov[group] && Object.keys(cleanOverrideObject(ov[group])).length > 0) {
      return true;
    }
  }
  return false;
}

export function exportSettingsJson(globalSettings, customThemes = []) {
  return JSON.stringify(
    {
      format: 'ink-settings',
      version: 1,
      settings: mergeGlobalSettings(globalSettings),
      customThemes,
    },
    null,
    2
  );
}

export function parseSettingsJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
    throw new Error('Invalid Ink settings file.');
  }
  const rawThemes = Array.isArray(parsed.customThemes) ? parsed.customThemes : [];
  const customThemes = rawThemes
    .map((t) => normalizeTheme({ ...t, builtin: false }))
    .filter(Boolean);
  return {
    settings: mergeGlobalSettings(parsed.settings),
    customThemes,
  };
}
