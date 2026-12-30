import { DEFAULT_THEME_ID } from '@ink/themes';

export const FONT_PRESETS = {
  ui: [
    {
      label: 'Inter (Default)',
      value: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    },
    { label: 'System Sans', value: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" },
    { label: 'Source Serif 4', value: "'Source Serif 4', Georgia, serif" },
    { label: 'Georgia', value: "Georgia, 'Times New Roman', serif" },
  ],
  editor: [
    { label: 'JetBrains Mono (Default)', value: "'JetBrains Mono', ui-monospace, monospace" },
    { label: 'Source Serif 4', value: "'Source Serif 4', Georgia, serif" },
    { label: 'Inter', value: "'Inter', -apple-system, sans-serif" },
    { label: 'System Mono', value: "ui-monospace, 'Cascadia Code', Consolas, monospace" },
  ],
  body: [
    {
      label: 'Source Serif 4 (Default)',
      value: "'Source Serif 4', Georgia, 'Times New Roman', serif",
    },
    { label: 'Inter', value: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" },
    { label: 'Georgia', value: "Georgia, 'Times New Roman', serif" },
    { label: 'Palatino', value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif" },
    { label: 'JetBrains Mono', value: "'JetBrains Mono', ui-monospace, monospace" },
  ],
  heading: [
    { label: 'Source Serif 4 (Default)', value: "'Source Serif 4', Georgia, serif" },
    { label: 'Inter', value: "'Inter', -apple-system, sans-serif" },
    { label: 'Georgia', value: "Georgia, 'Times New Roman', serif" },
    { label: 'Palatino', value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif" },
  ],
  code: [
    { label: 'JetBrains Mono (Default)', value: "'JetBrains Mono', ui-monospace, monospace" },
    { label: 'Cascadia / Consolas', value: "'Cascadia Code', Consolas, ui-monospace, monospace" },
    { label: 'Courier New', value: "'Courier New', Courier, monospace" },
  ],
};

export const DEFAULT_GLOBAL_SETTINGS = {
  themeId: DEFAULT_THEME_ID,
  editor: {
    mode: 'split', // 'editor' | 'preview' | 'split'
    lineNumbers: false,
    wordWrap: true,
    spellcheck: true,
    tabSize: 2,
    syncScroll: true,
    autoSaveMs: 900,
    sidebarOpen: true,
    compactMode: false,
    acrylicBlur: true,
    ambientBackground: true,
  },
  typography: {
    uiFont: FONT_PRESETS.ui[0].value,
    editorFont: FONT_PRESETS.editor[0].value,
    bodyFont: FONT_PRESETS.body[0].value,
    headingFont: FONT_PRESETS.heading[0].value,
    codeFont: FONT_PRESETS.code[0].value,
    editorFontSize: 15,
    editorLineHeight: 1.7,
    bodyFontSize: 17,
    bodyFontWeight: 400,
    bodyLineHeight: 1.72,
    letterSpacing: 0,
    paragraphSpacing: 1.05,
    headingScale: 1,
    headingWeight: 600,
    headingSpacing: 1.5,
    codeFontSize: 14,
    textAlign: 'left', // 'left' | 'justify' | 'center'
  },
  colors: {
    // Null means inherit from active theme
    background: null,
    paper: null,
    text: null,
    secondaryText: null,
    border: null,
    accent: null,
    heading: null,
  },
  paper: {
    texture: null, // null inherits from theme; 'none' | 'grain' | 'laid' | 'dots' | 'ruled'
    textureIntensity: null,
    opacity: null,
    borderWidth: null,
    borderRadius: null,
    shadow: null, // null | 'none' | 'soft' | 'warm' | 'deep'
  },
  layout: {
    pageMode: 'continuous', // 'continuous' | 'paginated'
    alignment: 'center', // 'center' | 'wide' | 'left'
    pageWidth: 760,
    pageHeight: 1056,
    marginY: 36,
    marginX: 28,
    paddingY: 52,
    paddingX: 56,
  },
};

export function createEmptyDocumentOverrides() {
  return {
    themeId: null,
    typography: {},
    colors: {},
    paper: {},
    layout: {},
  };
}
