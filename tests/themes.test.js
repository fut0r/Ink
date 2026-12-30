import { describe, it, expect } from 'vitest';
import {
  BUILTIN_THEMES,
  getThemeById,
  getContrastRatio,
  isValidHexColor,
  exportThemeJson,
  parseThemeJson,
  inferColorScheme,
} from '../packages/themes/src/index.js';

describe('@ink/themes', () => {
  it('ships Classic Paper, Aged Paper, and Ink Dark with accessible contrast', () => {
    expect(BUILTIN_THEMES.map((t) => t.id)).toEqual(['classic-paper', 'aged-paper', 'ink-dark']);
    for (const theme of BUILTIN_THEMES) {
      const ratio = getContrastRatio(theme.colors.text, theme.colors.paper);
      expect(ratio).toBeGreaterThanOrEqual(7); // AAA body contrast
    }
  });

  it('infers light and dark schemes accurately', () => {
    expect(inferColorScheme('#FAF7EF')).toBe('light');
    expect(inferColorScheme('#F0E4CE')).toBe('light');
    expect(inferColorScheme('#222220')).toBe('dark');
  });

  it('validates hex colors and round-trips custom theme JSON', () => {
    expect(isValidHexColor('#A76B4E')).toBe(true);
    expect(isValidHexColor('#fff')).toBe(true);
    expect(isValidHexColor('red')).toBe(false);
    expect(isValidHexColor('#12345')).toBe(false);

    const exported = exportThemeJson({
      id: 'my-theme',
      name: 'Evening Linen',
      scheme: 'light',
      colors: { ...BUILTIN_THEMES[0].colors, accent: '#6B4E71' },
      paper: { ...BUILTIN_THEMES[0].paper, texture: 'ruled' },
    });
    const parsed = parseThemeJson(exported, 'imported-1');
    expect(parsed.id).toBe('imported-1');
    expect(parsed.name).toBe('Evening Linen');
    expect(parsed.builtin).toBe(false);
    expect(parsed.colors.accent).toBe('#6B4E71');
    expect(parsed.paper.texture).toBe('ruled');
    expect(getThemeById('missing', [parsed]).id).toBe('classic-paper');
  });

  it('rejects invalid theme JSON payloads', () => {
    expect(() => parseThemeJson('{"foo":"bar"}')).toThrow();
    expect(() => parseThemeJson('not json')).toThrow();
  });
});
