const SHADOW_MAP = {
  light: {
    none: 'none',
    soft: '0 2px 14px rgba(41, 37, 31, 0.06), 0 1px 2px rgba(41, 37, 31, 0.04)',
    warm: '0 6px 22px rgba(60, 48, 35, 0.12), 0 1px 3px rgba(60, 48, 35, 0.06)',
    deep: '0 12px 34px rgba(41, 37, 31, 0.16), 0 2px 6px rgba(41, 37, 31, 0.08)',
  },
  dark: {
    none: 'none',
    soft: '0 4px 18px rgba(0, 0, 0, 0.28), 0 1px 2px rgba(0, 0, 0, 0.24)',
    warm: '0 8px 26px rgba(0, 0, 0, 0.36), 0 1px 3px rgba(0, 0, 0, 0.28)',
    deep: '0 14px 40px rgba(0, 0, 0, 0.5), 0 2px 6px rgba(0, 0, 0, 0.35)',
  },
};

export function settingsToCssVariables(effective) {
  const { colors, typography, paper, layout, scheme } = effective;
  const shadowSet = SHADOW_MAP[scheme === 'dark' ? 'dark' : 'light'];
  const effectiveWidth =
    layout.alignment === 'wide' ? Math.max(layout.pageWidth, 1080) : layout.pageWidth;

  return {
    '--ink-bg': colors.background,
    '--ink-paper': colors.paper,
    '--ink-surface': colors.secondarySurface,
    '--ink-text': colors.text,
    '--ink-text-muted': colors.secondaryText,
    '--ink-border': colors.border,
    '--ink-accent': colors.accent,
    '--ink-heading': colors.heading,
    '--ink-code-bg': colors.codeBackground,
    '--ink-font-ui': typography.uiFont,
    '--ink-font-editor': typography.editorFont,
    '--ink-font-body': typography.bodyFont,
    '--ink-font-heading': typography.headingFont,
    '--ink-font-code': typography.codeFont,
    '--ink-editor-font-size': `${typography.editorFontSize}px`,
    '--ink-editor-line-height': `${typography.editorLineHeight}`,
    '--ink-body-font-size': `${typography.bodyFontSize}px`,
    '--ink-body-font-weight': `${typography.bodyFontWeight}`,
    '--ink-body-line-height': `${typography.bodyLineHeight}`,
    '--ink-body-letter-spacing': `${typography.letterSpacing}em`,
    '--ink-paragraph-spacing': `${typography.paragraphSpacing}em`,
    '--ink-heading-scale': `${typography.headingScale}`,
    '--ink-heading-weight': `${typography.headingWeight}`,
    '--ink-heading-spacing': `${typography.headingSpacing}em`,
    '--ink-code-font-size': `${typography.codeFontSize}px`,
    '--ink-text-align': typography.textAlign,
    '--ink-paper-opacity': `${paper.opacity}`,
    '--ink-paper-border-width': `${paper.borderWidth}px`,
    '--ink-paper-radius': `${paper.borderRadius}px`,
    '--ink-paper-shadow': shadowSet[paper.shadow] || shadowSet.soft,
    '--ink-texture-opacity': `${paper.textureIntensity}`,
    '--ink-paper-width': `${effectiveWidth}px`,
    '--ink-paper-page-height': `${layout.pageHeight}px`,
    '--ink-paper-margin-y': `${layout.marginY}px`,
    '--ink-paper-margin-x': `${layout.marginX}px`,
    '--ink-paper-padding-y': `${layout.paddingY}px`,
    '--ink-paper-padding-x': `${layout.paddingX}px`,
  };
}

export function applySettingsToDocument(targetEl, effective) {
  if (!targetEl || !effective) return;
  const vars = settingsToCssVariables(effective);
  for (const [key, value] of Object.entries(vars)) {
    targetEl.style.setProperty(key, value);
  }
  targetEl.dataset.theme = effective.themeId;
  targetEl.dataset.scheme = effective.scheme;
  targetEl.dataset.compact = effective.editor?.compactMode ? 'true' : 'false';
  targetEl.dataset.acrylic = effective.editor?.acrylicBlur === false ? 'false' : 'true';
  targetEl.dataset.ambient = effective.editor?.ambientBackground === false ? 'false' : 'true';
}
