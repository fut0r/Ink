import { describe, it, expect } from 'vitest';
import {
  DEFAULT_GLOBAL_SETTINGS,
  mergeGlobalSettings,
  resolveEffectiveSettings,
  hasAnyDocumentOverride,
  settingsToCssVariables,
  applySettingsToDocument,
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

  it('clamps out-of-range settings and drops invalid imported custom themes', () => {
    const effective = resolveEffectiveSettings(DEFAULT_GLOBAL_SETTINGS, {
      typography: {
        bodyFontSize: -10,
        bodyFont: 'serif; } </style><script>alert(1)</script>',
        textAlign: 'invalid',
      },
      layout: { pageWidth: 99999, paddingY: -50 },
    });
    expect(effective.typography.bodyFontSize).toBe(11);
    expect(effective.typography.textAlign).toBe('left');
    expect(effective.typography.bodyFont).not.toContain('</style>');
    expect(effective.layout.pageWidth).toBe(1600);
    expect(effective.layout.paddingY).toBe(12);

    const parsed = parseSettingsJson(
      JSON.stringify({
        settings: { themeId: 'classic-paper' },
        customThemes: ['bad', null, { missingName: true }, { id: 'ok', name: 'Quiet Sand' }],
      })
    );
    expect(parsed.customThemes).toHaveLength(1);
    expect(parsed.customThemes[0].name).toBe('Quiet Sand');
    expect(parsed.customThemes[0].builtin).toBe(false);
  });

  it('defaults and preserves compact mode, acrylic blur, and ambient background preferences', () => {
    const defaults = mergeGlobalSettings({});
    expect(defaults.editor.compactMode).toBe(false);
    expect(defaults.editor.acrylicBlur).toBe(true);
    expect(defaults.editor.ambientBackground).toBe(true);

    const custom = mergeGlobalSettings({
      editor: { compactMode: true, acrylicBlur: false, ambientBackground: false },
    });
    expect(custom.editor.compactMode).toBe(true);
    expect(custom.editor.acrylicBlur).toBe(false);
    expect(custom.editor.ambientBackground).toBe(false);

    const restored = parseSettingsJson(exportSettingsJson(custom, []));
    expect(restored.settings.editor.compactMode).toBe(true);
    expect(restored.settings.editor.acrylicBlur).toBe(false);
    expect(restored.settings.editor.ambientBackground).toBe(false);

    const props = {};
    const mockEl = {
      dataset: {},
      style: {
        setProperty: (k, v) => {
          props[k] = v;
        },
      },
    };
    applySettingsToDocument(mockEl, resolveEffectiveSettings(custom));
    expect(mockEl.dataset.compact).toBe('true');
    expect(mockEl.dataset.acrylic).toBe('false');
    expect(mockEl.dataset.ambient).toBe('false');
    expect(props['--ink-paper']).toBe('#FAF7EF');
  });
});
