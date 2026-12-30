export const BUILTIN_THEMES = [
  {
    id: 'classic-paper',
    name: 'Classic Paper',
    builtin: true,
    scheme: 'light',
    colors: {
      background: '#F5F0E6',
      paper: '#FAF7EF',
      secondarySurface: '#EDE5D6',
      text: '#29251F',
      secondaryText: '#71695E',
      border: '#DED5C5',
      accent: '#A76B4E',
      heading: '#1F1B16',
      codeBackground: '#F0EAE0',
    },
    paper: {
      texture: 'grain',
      textureIntensity: 0.25,
      opacity: 1,
      borderWidth: 1,
      borderRadius: 3,
      shadow: 'soft',
    },
  },
  {
    id: 'aged-paper',
    name: 'Aged Paper',
    builtin: true,
    scheme: 'light',
    colors: {
      background: '#E9DDC5',
      paper: '#F0E4CE',
      secondarySurface: '#E0D2B6',
      text: '#3C3023',
      secondaryText: '#6F5D46',
      border: '#D4C3A5',
      accent: '#936B45',
      heading: '#2C2217',
      codeBackground: '#E7D8BE',
    },
    paper: {
      texture: 'laid',
      textureIntensity: 0.35,
      opacity: 1,
      borderWidth: 1,
      borderRadius: 2,
      shadow: 'warm',
    },
  },
  {
    id: 'ink-dark',
    name: 'Ink Dark',
    builtin: true,
    scheme: 'dark',
    colors: {
      background: '#191918',
      paper: '#222220',
      secondarySurface: '#2C2B28',
      text: '#F0ECE4',
      secondaryText: '#B5AEA2',
      border: '#3A3833',
      accent: '#C39B79',
      heading: '#FAF6EE',
      codeBackground: '#1C1B19',
    },
    paper: {
      texture: 'grain',
      textureIntensity: 0.2,
      opacity: 1,
      borderWidth: 1,
      borderRadius: 3,
      shadow: 'deep',
    },
  },
];

export const DEFAULT_THEME_ID = 'classic-paper';

const HEX_COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export function isValidHexColor(value) {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

export function normalizeTheme(raw, fallback = BUILTIN_THEMES[0]) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : null;
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : null;
  if (!id || !name) {
    return null;
  }
  const scheme = raw.scheme === 'dark' ? 'dark' : 'light';
  const rawColors = raw.colors && typeof raw.colors === 'object' ? raw.colors : {};
  const colors = {};
  for (const key of Object.keys(fallback.colors)) {
    colors[key] = isValidHexColor(rawColors[key]) ? rawColors[key].trim() : fallback.colors[key];
  }
  const rawPaper = raw.paper && typeof raw.paper === 'object' ? raw.paper : {};
  const allowedTextures = ['none', 'grain', 'laid', 'dots', 'ruled'];
  const allowedShadows = ['none', 'soft', 'warm', 'deep'];
  const paper = {
    texture: allowedTextures.includes(rawPaper.texture) ? rawPaper.texture : fallback.paper.texture,
    textureIntensity: clampNumber(rawPaper.textureIntensity, 0, 1, fallback.paper.textureIntensity),
    opacity: clampNumber(rawPaper.opacity, 0.5, 1, fallback.paper.opacity),
    borderWidth: clampNumber(rawPaper.borderWidth, 0, 4, fallback.paper.borderWidth),
    borderRadius: clampNumber(rawPaper.borderRadius, 0, 16, fallback.paper.borderRadius),
    shadow: allowedShadows.includes(rawPaper.shadow) ? rawPaper.shadow : fallback.paper.shadow,
  };
  return {
    id,
    name: name.slice(0, 60),
    builtin: Boolean(raw.builtin),
    scheme,
    colors,
    paper,
  };
}

export function getThemeById(id, customThemes = []) {
  return (
    BUILTIN_THEMES.find((t) => t.id === id) ||
    customThemes.find((t) => t.id === id) ||
    BUILTIN_THEMES[0]
  );
}

export function hexToRgb(hex) {
  if (!isValidHexColor(hex)) return null;
  let value = hex.trim().slice(1);
  if (value.length === 3) {
    value = value
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  const num = parseInt(value, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function getRelativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const channels = [rgb.r, rgb.g, rgb.b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function getContrastRatio(hexA, hexB) {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const light = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);
  return (light + 0.05) / (dark + 0.05);
}

export function inferColorScheme(paperHex) {
  return getRelativeLuminance(paperHex) < 0.35 ? 'dark' : 'light';
}

export function exportThemeJson(theme) {
  const normalized = normalizeTheme({ ...theme, builtin: false });
  if (!normalized) throw new Error('Invalid theme data');
  return JSON.stringify(
    {
      format: 'ink-theme',
      version: 1,
      theme: {
        name: normalized.name,
        scheme: normalized.scheme,
        colors: normalized.colors,
        paper: normalized.paper,
      },
    },
    null,
    2
  );
}

export function parseThemeJson(jsonText, newId) {
  const parsed = JSON.parse(jsonText);
  const source = parsed && parsed.theme ? parsed.theme : parsed;
  if (!source || typeof source !== 'object') {
    throw new Error('Invalid theme file format.');
  }
  const normalized = normalizeTheme({
    ...source,
    id: newId || `custom-${Date.now().toString(36)}`,
    builtin: false,
  });
  if (!normalized) {
    throw new Error('Theme must include a valid name.');
  }
  return normalized;
}

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}
