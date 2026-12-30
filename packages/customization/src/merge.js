import { getThemeById, inferColorScheme, isValidHexColor } from '@ink/themes';
import { DEFAULT_GLOBAL_SETTINGS } from './defaults.js';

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
  return {
    themeId:
      typeof s.themeId === 'string' && s.themeId.trim()
        ? s.themeId
        : DEFAULT_GLOBAL_SETTINGS.themeId,
    editor: { ...DEFAULT_GLOBAL_SETTINGS.editor, ...cleanOverrideObject(s.editor) },
    typography: { ...DEFAULT_GLOBAL_SETTINGS.typography, ...cleanOverrideObject(s.typography) },
    colors: { ...DEFAULT_GLOBAL_SETTINGS.colors, ...(s.colors || {}) },
    paper: { ...DEFAULT_GLOBAL_SETTINGS.paper, ...(s.paper || {}) },
    layout: { ...DEFAULT_GLOBAL_SETTINGS.layout, ...cleanOverrideObject(s.layout) },
  };
}

export function resolveEffectiveSettings(globalSettings, docOverrides = null, customThemes = []) {
  const global = mergeGlobalSettings(globalSettings);
  const ov = docOverrides && typeof docOverrides === 'object' ? docOverrides : {};

  const themeId = ov.themeId || global.themeId;
  const theme = getThemeById(themeId, customThemes);

  const typography = {
    ...global.typography,
    ...cleanOverrideObject(ov.typography),
  };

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

  const paper = {
    ...theme.paper,
    ...mergedPaperOverrides,
  };

  const layout = {
    ...global.layout,
    ...cleanOverrideObject(ov.layout),
  };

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
  return {
    settings: mergeGlobalSettings(parsed.settings),
    customThemes: Array.isArray(parsed.customThemes) ? parsed.customThemes : [],
  };
}
