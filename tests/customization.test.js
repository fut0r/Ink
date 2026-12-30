import { describe, it, expect } from 'vitest';
import {
  DEFAULT_GLOBAL_SETTINGS,
  mergeGlobalSettings,
  resolveEffectiveSettings,
  hasAnyDocumentOverride,
  settingsToCssVariables,
  exportSettingsJson,
  parseSettingsJson,
} from '../packages/customization/src/index.js';

describe('@ink/customization', () => {
  it('merges global defaults with document overrides without leaking across docs', () => {
    const global = mergeGlobalSettings({ themeId: 'classic-paper' });
    const docAOverrides = {
      themeId: 'aged-paper',
      typography: { bodyFontSize: 21 },
      paper: { texture: 'dots' },
      layout: { pageMode: 'paginated', pageWidth: 680 },
    };
    const docA = resolveEffectiveSettings(global, docAOverrides);
    const docB = resolveEffectiveSettings(global, null);

    expect(docA.themeId).toBe('aged-paper');
    expect(docA.typography.bodyFontSize).toBe(21);
    expect(docA.paper.texture).toBe('dots');
    expect(docA.layout.pageMode).toBe('paginated');
    expect(docA.hasDocumentOverrides).toBe(true);

    expect(docB.themeId).toBe('classic-paper');
    expect(docB.typography.bodyFontSize).toBe(DEFAULT_GLOBAL_SETTINGS.typography.bodyFontSize);
    expect(docB.layout.pageMode).toBe('continuous');
    expect(docB.hasDocumentOverrides).toBe(false);
    expect(hasAnyDocumentOverride({})).toBe(false);
  });

  it('ignores invalid hex color overrides safely', () => {
    const effective = resolveEffectiveSettings(DEFAULT_GLOBAL_SETTINGS, {
      colors: { paper: 'not-a-color', accent: '#334455' },
    });
    expect(effective.colors.paper).toBe('#FAF7EF');
    expect(effective.colors.accent).toBe('#334455');
  });

  it('maps effective settings to CSS custom properties and round-trips settings JSON', () => {
    const effective = resolveEffectiveSettings(DEFAULT_GLOBAL_SETTINGS, {
      layout: { alignment: 'wide', pageWidth: 760 },
    });
    const vars = settingsToCssVariables(effective);
    expect(vars['--ink-paper-width']).toBe('1080px');
    expect(vars['--ink-paper']).toBe('#FAF7EF');

    const json = exportSettingsJson({ themeId: 'ink-dark' }, []);
    const restored = parseSettingsJson(json);
    expect(restored.settings.themeId).toBe('ink-dark');
  });
});
