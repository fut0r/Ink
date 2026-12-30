<script>
  import { Tabs } from 'bits-ui';
  import { X, RotateCcw, Pencil, Copy, Trash2, Download, Upload } from 'lucide-svelte';
  import { BUILTIN_THEMES, exportThemeJson, parseThemeJson } from '@ink/themes';
  import { FONT_PRESETS } from '@ink/customization';
  import { createId } from '@ink/shared';
  import { supportsLocalFontQuery, queryInstalledSystemFonts } from '../lib/fonts.js';

  let {
    activeDoc = null,
    globalSettings,
    docOverrides = null,
    effective,
    customThemes = [],
    importedFonts = [],
    onClose,
    onUpdateGlobal,
    onUpdateDocOverride,
    onResetDocOverrides,
    onResetGlobal,
    onSaveCustomTheme,
    onRenameCustomTheme,
    onDeleteCustomTheme,
    onImportFont,
    onDeleteFont,
    onExportAllSettings,
    onImportAllSettings,
    onNotify,
  } = $props();

  let scope = $state('global'); // 'global' | 'document'
  let systemFonts = $state([]);
  let loadingSystemFonts = $state(false);
  let newThemeName = $state('');
  let renamingThemeId = $state(null);
  let renameThemeText = $state('');
  let themeImportInput;
  let fontImportInput;
  let settingsImportInput;

  $effect(() => {
    if (!activeDoc && scope === 'document') {
      scope = 'global';
    }
  });

  let allThemes = $derived([...BUILTIN_THEMES, ...customThemes]);

  let fontChoices = $derived.by(() => {
    const customEntries = importedFonts.map((f) => ({
      label: `${f.family} (Imported)`,
      value: `'${f.family}', sans-serif`,
    }));
    const sysEntries = systemFonts.map((name) => ({
      label: name,
      value: `'${name}', sans-serif`,
    }));
    const merge = (base) => [...base, ...customEntries, ...sysEntries];
    return {
      ui: merge(FONT_PRESETS.ui),
      editor: merge(FONT_PRESETS.editor),
      body: merge(FONT_PRESETS.body),
      heading: merge(FONT_PRESETS.heading),
      code: merge(FONT_PRESETS.code),
    };
  });

  function setValue(group, key, value) {
    if (scope === 'document' && activeDoc) {
      onUpdateDocOverride(group, key, value);
    } else {
      onUpdateGlobal(group, key, value);
    }
  }

  function setTheme(themeId) {
    if (scope === 'document' && activeDoc) {
      onUpdateDocOverride('themeId', null, themeId);
    } else {
      onUpdateGlobal('themeId', null, themeId);
    }
  }

  async function handleDiscoverSystemFonts() {
    loadingSystemFonts = true;
    try {
      const found = await queryInstalledSystemFonts();
      systemFonts = found;
      onNotify(
        found.length ? `Loaded ${found.length} system fonts.` : 'No additional fonts returned.'
      );
    } catch (err) {
      onNotify(err?.message || 'Permission to read system fonts was declined.', true);
    } finally {
      loadingSystemFonts = false;
    }
  }

  function handleCreateCustomTheme() {
    const name = newThemeName.trim() || `${effective.themeName} Copy`;
    const theme = {
      id: createId('theme'),
      name,
      builtin: false,
      scheme: effective.scheme,
      colors: { ...effective.colors },
      paper: { ...effective.paper },
    };
    onSaveCustomTheme(theme);
    setTheme(theme.id);
    newThemeName = '';
    onNotify(`Saved theme "${name}".`);
  }

  function handleDuplicateTheme(theme) {
    const copy = {
      ...theme,
      id: createId('theme'),
      name: `${theme.name} Copy`,
      builtin: false,
      colors: { ...theme.colors },
      paper: { ...theme.paper },
    };
    onSaveCustomTheme(copy);
    setTheme(copy.id);
    onNotify(`Duplicated "${theme.name}".`);
  }

  function handleExportTheme(theme) {
    try {
      const json = exportThemeJson(theme);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${theme.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ink-theme.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      onNotify(err?.message || 'Could not export theme.', true);
    }
  }

  async function handleImportThemeFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const theme = parseThemeJson(text, createId('theme'));
      onSaveCustomTheme(theme);
      setTheme(theme.id);
      onNotify(`Imported theme "${theme.name}".`);
    } catch (err) {
      onNotify(err?.message || 'Invalid theme JSON file.', true);
    }
  }

  async function handleFontFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await onImportFont(file);
  }

  async function handleSettingsFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await onImportAllSettings(file);
  }

  function submitThemeRename(id) {
    const trimmed = renameThemeText.trim();
    if (trimmed) {
      onRenameCustomTheme(id, trimmed);
    }
    renamingThemeId = null;
    renameThemeText = '';
  }

  let currentColor = (key) => effective.colors[key];
</script>

<aside class="ink-drawer" aria-label="Page customization">
  <div class="ink-drawer-header">
    <h2>Customize</h2>
    <button
      type="button"
      class="ink-icon-btn"
      aria-label="Close customization panel"
      onclick={onClose}
    >
      <X size={16} strokeWidth={1.65} />
    </button>
  </div>

  <div class="ink-scope-toggle" role="group" aria-label="Settings scope">
    <button type="button" aria-pressed={scope === 'global'} onclick={() => (scope = 'global')}>
      Global
    </button>
    <button
      type="button"
      disabled={!activeDoc}
      aria-pressed={scope === 'document'}
      onclick={() => (scope = 'document')}
      title={activeDoc ? 'Override settings for this document only' : 'Open a document first'}
    >
      This document
    </button>
  </div>

  {#if scope === 'document' && activeDoc}
    <div
      style="padding: 4px 14px 2px; display:flex; justify-content:space-between; align-items:center;"
    >
      <span class="ink-field-hint" style="margin:0;">
        {effective.hasDocumentOverrides ? 'Overrides active' : 'Inheriting global defaults'}
      </span>
      {#if effective.hasDocumentOverrides}
        <button type="button" class="ink-btn ink-btn-sm" onclick={onResetDocOverrides}>
          <RotateCcw size={12} strokeWidth={1.65} /> Clear
        </button>
      {/if}
    </div>
  {/if}

  <Tabs.Root value="general" style="display:flex; flex-direction:column; flex:1; min-height:0;">
    <Tabs.List class="ink-tabs-list" aria-label="Customization sections">
      <Tabs.Trigger value="general" class="ink-tab-trigger">General</Tabs.Trigger>
      <Tabs.Trigger value="typography" class="ink-tab-trigger">Type</Tabs.Trigger>
      <Tabs.Trigger value="colors" class="ink-tab-trigger">Colors</Tabs.Trigger>
      <Tabs.Trigger value="paper" class="ink-tab-trigger">Paper</Tabs.Trigger>
      <Tabs.Trigger value="layout" class="ink-tab-trigger">Layout</Tabs.Trigger>
      <Tabs.Trigger value="advanced" class="ink-tab-trigger">Advanced</Tabs.Trigger>
    </Tabs.List>

    <div class="ink-drawer-body">
      <!-- GENERAL -->
      <Tabs.Content value="general">
        <div class="ink-field">
          <div class="ink-field-label"><span>Theme</span></div>
          <div class="ink-theme-grid">
            {#each allThemes as theme (theme.id)}
              <div class="ink-theme-card" class:is-selected={effective.themeId === theme.id}>
                {#if renamingThemeId === theme.id}
                  <form
                    style="display:flex; gap:4px; flex:1;"
                    onsubmit={(e) => {
                      e.preventDefault();
                      submitThemeRename(theme.id);
                    }}
                  >
                    <input class="ink-input" bind:value={renameThemeText} aria-label="Theme name" />
                    <button type="submit" class="ink-btn ink-btn-sm">Save</button>
                  </form>
                {:else}
                  <button
                    type="button"
                    style="background:none; border:none; padding:0; display:flex; align-items:center; gap:8px; flex:1; cursor:pointer; text-align:left;"
                    onclick={() => setTheme(theme.id)}
                  >
                    <span class="ink-theme-swatches" aria-hidden="true">
                      <span style="background:{theme.colors.background};"></span>
                      <span style="background:{theme.colors.paper};"></span>
                      <span style="background:{theme.colors.accent};"></span>
                    </span>
                    <span style="font-size:12.5px; font-weight:500;">{theme.name}</span>
                  </button>
                  <div style="display:flex; gap:2px;">
                    <button
                      type="button"
                      class="ink-doc-mini-btn"
                      title="Duplicate theme"
                      aria-label={`Duplicate ${theme.name}`}
                      onclick={() => handleDuplicateTheme(theme)}
                    >
                      <Copy size={12} strokeWidth={1.65} />
                    </button>
                    <button
                      type="button"
                      class="ink-doc-mini-btn"
                      title="Export theme JSON"
                      aria-label={`Export ${theme.name}`}
                      onclick={() => handleExportTheme(theme)}
                    >
                      <Download size={12} strokeWidth={1.65} />
                    </button>
                    {#if !theme.builtin}
                      <button
                        type="button"
                        class="ink-doc-mini-btn"
                        title="Rename theme"
                        aria-label={`Rename ${theme.name}`}
                        onclick={() => {
                          renamingThemeId = theme.id;
                          renameThemeText = theme.name;
                        }}
                      >
                        <Pencil size={12} strokeWidth={1.65} />
                      </button>
                      <button
                        type="button"
                        class="ink-doc-mini-btn is-danger"
                        title="Delete theme"
                        aria-label={`Delete ${theme.name}`}
                        onclick={() => onDeleteCustomTheme(theme.id)}
                      >
                        <Trash2 size={12} strokeWidth={1.65} />
                      </button>
                    {/if}
                  </div>
                {/if}
              </div>
            {/each}
          </div>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="new-theme-name">
            Save current appearance as theme
          </label>
          <div style="display:flex; gap:6px;">
            <input
              id="new-theme-name"
              class="ink-input"
              placeholder="e.g. Evening Linen"
              bind:value={newThemeName}
            />
            <button
              type="button"
              class="ink-btn ink-btn-sm"
              style="height:32px;"
              onclick={handleCreateCustomTheme}
            >
              Save
            </button>
          </div>
        </div>

        <div class="ink-btn-row" style="margin-bottom:16px;">
          <input
            bind:this={themeImportInput}
            type="file"
            accept=".json,application/json"
            hidden
            onchange={handleImportThemeFile}
          />
          <button
            type="button"
            class="ink-btn ink-btn-sm"
            onclick={() => themeImportInput?.click()}
          >
            <Upload size={12} strokeWidth={1.65} /> Import Theme
          </button>
        </div>

        <div class="ink-field">
          <div class="ink-field-label"><span>Editor preferences</span></div>
          <label class="ink-check-row">
            <span>Show line numbers</span>
            <input
              type="checkbox"
              checked={globalSettings.editor.lineNumbers}
              onchange={(e) => onUpdateGlobal('editor', 'lineNumbers', e.currentTarget.checked)}
            />
          </label>
          <label class="ink-check-row">
            <span>Wrap long lines</span>
            <input
              type="checkbox"
              checked={globalSettings.editor.wordWrap}
              onchange={(e) => onUpdateGlobal('editor', 'wordWrap', e.currentTarget.checked)}
            />
          </label>
          <label class="ink-check-row">
            <span>Synchronize scroll</span>
            <input
              type="checkbox"
              checked={globalSettings.editor.syncScroll}
              onchange={(e) => onUpdateGlobal('editor', 'syncScroll', e.currentTarget.checked)}
            />
          </label>
          <label class="ink-check-row">
            <span>Spellcheck</span>
            <input
              type="checkbox"
              checked={globalSettings.editor.spellcheck}
              onchange={(e) => onUpdateGlobal('editor', 'spellcheck', e.currentTarget.checked)}
            />
          </label>
        </div>

        <div class="ink-field">
          <div class="ink-field-label"><span>Workspace effects</span></div>
          <label class="ink-check-row">
            <span>Compact mode</span>
            <input
              type="checkbox"
              checked={globalSettings.editor.compactMode}
              onchange={(e) => onUpdateGlobal('editor', 'compactMode', e.currentTarget.checked)}
            />
          </label>
          <label class="ink-check-row">
            <span>Acrylic blur on panels</span>
            <input
              type="checkbox"
              checked={globalSettings.editor.acrylicBlur}
              onchange={(e) => onUpdateGlobal('editor', 'acrylicBlur', e.currentTarget.checked)}
            />
          </label>
          <p class="ink-field-hint">
            Subtle translucent blur applies only to toolbars, side panels, and dialogs — never to
            the writing surface.
          </p>
        </div>
      </Tabs.Content>

      <!-- TYPOGRAPHY -->
      <Tabs.Content value="typography">
        <div class="ink-field">
          <label class="ink-field-label" for="font-body">Preview body font</label>
          <select
            id="font-body"
            class="ink-select"
            value={effective.typography.bodyFont}
            onchange={(e) => setValue('typography', 'bodyFont', e.currentTarget.value)}
          >
            {#each fontChoices.body as f (f.label)}
              <option value={f.value}>{f.label}</option>
            {/each}
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="font-heading">Heading font</label>
          <select
            id="font-heading"
            class="ink-select"
            value={effective.typography.headingFont}
            onchange={(e) => setValue('typography', 'headingFont', e.currentTarget.value)}
          >
            {#each fontChoices.heading as f (f.label)}
              <option value={f.value}>{f.label}</option>
            {/each}
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="font-editor">Editor font</label>
          <select
            id="font-editor"
            class="ink-select"
            value={effective.typography.editorFont}
            onchange={(e) => setValue('typography', 'editorFont', e.currentTarget.value)}
          >
            {#each fontChoices.editor as f (f.label)}
              <option value={f.value}>{f.label}</option>
            {/each}
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="font-code">Code block font</label>
          <select
            id="font-code"
            class="ink-select"
            value={effective.typography.codeFont}
            onchange={(e) => setValue('typography', 'codeFont', e.currentTarget.value)}
          >
            {#each fontChoices.code as f (f.label)}
              <option value={f.value}>{f.label}</option>
            {/each}
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="font-ui">Interface font</label>
          <select
            id="font-ui"
            class="ink-select"
            value={effective.typography.uiFont}
            onchange={(e) => setValue('typography', 'uiFont', e.currentTarget.value)}
          >
            {#each fontChoices.ui as f (f.label)}
              <option value={f.value}>{f.label}</option>
            {/each}
          </select>
        </div>

        <div class="ink-btn-row" style="margin-bottom:14px;">
          <input
            bind:this={fontImportInput}
            type="file"
            accept=".ttf,.otf,.woff,.woff2"
            hidden
            onchange={handleFontFileChange}
          />
          <button type="button" class="ink-btn ink-btn-sm" onclick={() => fontImportInput?.click()}>
            <Upload size={12} strokeWidth={1.65} /> Import Font File
          </button>
          {#if supportsLocalFontQuery()}
            <button
              type="button"
              class="ink-btn ink-btn-sm"
              disabled={loadingSystemFonts}
              onclick={handleDiscoverSystemFonts}
            >
              {loadingSystemFonts ? 'Scanning…' : 'System Fonts'}
            </button>
          {/if}
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-body-size">
            <span>Body font size</span><span class="ink-field-value">
              {effective.typography.bodyFontSize}px
            </span>
          </label>
          <input
            id="rng-body-size"
            class="ink-range"
            type="range"
            min="13"
            max="26"
            step="1"
            value={effective.typography.bodyFontSize}
            oninput={(e) => setValue('typography', 'bodyFontSize', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-editor-size">
            <span>Editor font size</span><span class="ink-field-value">
              {effective.typography.editorFontSize}px
            </span>
          </label>
          <input
            id="rng-editor-size"
            class="ink-range"
            type="range"
            min="12"
            max="24"
            step="1"
            value={effective.typography.editorFontSize}
            oninput={(e) => setValue('typography', 'editorFontSize', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-code-size">
            <span>Code font size</span><span class="ink-field-value">
              {effective.typography.codeFontSize}px
            </span>
          </label>
          <input
            id="rng-code-size"
            class="ink-range"
            type="range"
            min="11"
            max="22"
            step="1"
            value={effective.typography.codeFontSize}
            oninput={(e) => setValue('typography', 'codeFontSize', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="sel-body-weight">Body font weight</label>
          <select
            id="sel-body-weight"
            class="ink-select"
            value={effective.typography.bodyFontWeight}
            onchange={(e) =>
              setValue('typography', 'bodyFontWeight', Number(e.currentTarget.value))}
          >
            <option value={300}>Light (300)</option>
            <option value={400}>Regular (400)</option>
            <option value={500}>Medium (500)</option>
            <option value={600}>Semibold (600)</option>
            <option value={700}>Bold (700)</option>
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="sel-heading-weight">Heading weight</label>
          <select
            id="sel-heading-weight"
            class="ink-select"
            value={effective.typography.headingWeight}
            onchange={(e) => setValue('typography', 'headingWeight', Number(e.currentTarget.value))}
          >
            <option value={400}>Regular (400)</option>
            <option value={500}>Medium (500)</option>
            <option value={600}>Semibold (600)</option>
            <option value={700}>Bold (700)</option>
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-line-height">
            <span>Line height</span><span class="ink-field-value">
              {effective.typography.bodyLineHeight}
            </span>
          </label>
          <input
            id="rng-line-height"
            class="ink-range"
            type="range"
            min="1.25"
            max="2.4"
            step="0.02"
            value={effective.typography.bodyLineHeight}
            oninput={(e) => setValue('typography', 'bodyLineHeight', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-letter-spacing">
            <span>Letter spacing</span><span class="ink-field-value">
              {effective.typography.letterSpacing}em
            </span>
          </label>
          <input
            id="rng-letter-spacing"
            class="ink-range"
            type="range"
            min="-0.04"
            max="0.12"
            step="0.005"
            value={effective.typography.letterSpacing}
            oninput={(e) => setValue('typography', 'letterSpacing', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-para-spacing">
            <span>Paragraph spacing</span><span class="ink-field-value">
              {effective.typography.paragraphSpacing}em
            </span>
          </label>
          <input
            id="rng-para-spacing"
            class="ink-range"
            type="range"
            min="0.4"
            max="2.4"
            step="0.05"
            value={effective.typography.paragraphSpacing}
            oninput={(e) =>
              setValue('typography', 'paragraphSpacing', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-heading-scale">
            <span>Heading scale</span><span class="ink-field-value">
              {effective.typography.headingScale}×
            </span>
          </label>
          <input
            id="rng-heading-scale"
            class="ink-range"
            type="range"
            min="0.8"
            max="1.4"
            step="0.05"
            value={effective.typography.headingScale}
            oninput={(e) => setValue('typography', 'headingScale', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-heading-spacing">
            <span>Heading spacing</span><span class="ink-field-value">
              {effective.typography.headingSpacing}em
            </span>
          </label>
          <input
            id="rng-heading-spacing"
            class="ink-range"
            type="range"
            min="0.6"
            max="2.6"
            step="0.1"
            value={effective.typography.headingSpacing}
            oninput={(e) => setValue('typography', 'headingSpacing', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="sel-text-align">Text alignment</label>
          <select
            id="sel-text-align"
            class="ink-select"
            value={effective.typography.textAlign}
            onchange={(e) => setValue('typography', 'textAlign', e.currentTarget.value)}
          >
            <option value="left">Left</option>
            <option value="justify">Justified</option>
            <option value="center">Center</option>
          </select>
        </div>
      </Tabs.Content>

      <!-- COLORS -->
      <Tabs.Content value="colors">
        {#each [['background', 'Background around paper'], ['paper', 'Paper surface'], ['text', 'Body text'], ['heading', 'Headings'], ['secondaryText', 'Secondary text'], ['border', 'Border'], ['accent', 'Accent']] as [key, label] (key)}
          <div class="ink-field">
            <label class="ink-field-label" for={`color-${key}`}>{label}</label>
            <div class="ink-color-row">
              <input
                id={`color-${key}`}
                type="color"
                class="ink-color-swatch"
                value={currentColor(key)}
                oninput={(e) => setValue('colors', key, e.currentTarget.value)}
              />
              <input
                type="text"
                class="ink-input"
                aria-label={`${label} hex value`}
                value={currentColor(key)}
                onchange={(e) => setValue('colors', key, e.currentTarget.value)}
              />
            </div>
          </div>
        {/each}
      </Tabs.Content>

      <!-- PAPER -->
      <Tabs.Content value="paper">
        <div class="ink-field">
          <label class="ink-field-label" for="sel-texture">Paper texture</label>
          <select
            id="sel-texture"
            class="ink-select"
            value={effective.paper.texture}
            onchange={(e) => setValue('paper', 'texture', e.currentTarget.value)}
          >
            <option value="none">None (Smooth)</option>
            <option value="grain">Cotton Grain</option>
            <option value="laid">Laid Paper</option>
            <option value="dots">Subtle Dot Grid</option>
            <option value="ruled">Ruled Notebook</option>
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-texture-int">
            <span>Texture intensity</span><span class="ink-field-value">
              {Math.round(effective.paper.textureIntensity * 100)}%
            </span>
          </label>
          <input
            id="rng-texture-int"
            class="ink-range"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={effective.paper.textureIntensity}
            oninput={(e) => setValue('paper', 'textureIntensity', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-paper-op">
            <span>Paper opacity</span><span class="ink-field-value">
              {Math.round(effective.paper.opacity * 100)}%
            </span>
          </label>
          <input
            id="rng-paper-op"
            class="ink-range"
            type="range"
            min="0.6"
            max="1"
            step="0.02"
            value={effective.paper.opacity}
            oninput={(e) => setValue('paper', 'opacity', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-paper-border">
            <span>Border width</span><span class="ink-field-value">
              {effective.paper.borderWidth}px
            </span>
          </label>
          <input
            id="rng-paper-border"
            class="ink-range"
            type="range"
            min="0"
            max="4"
            step="1"
            value={effective.paper.borderWidth}
            oninput={(e) => setValue('paper', 'borderWidth', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-paper-radius">
            <span>Corner radius</span><span class="ink-field-value">
              {effective.paper.borderRadius}px
            </span>
          </label>
          <input
            id="rng-paper-radius"
            class="ink-range"
            type="range"
            min="0"
            max="16"
            step="1"
            value={effective.paper.borderRadius}
            oninput={(e) => setValue('paper', 'borderRadius', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="sel-paper-shadow">Shadow</label>
          <select
            id="sel-paper-shadow"
            class="ink-select"
            value={effective.paper.shadow}
            onchange={(e) => setValue('paper', 'shadow', e.currentTarget.value)}
          >
            <option value="none">None</option>
            <option value="soft">Soft</option>
            <option value="warm">Warm</option>
            <option value="deep">Deep</option>
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-check-row">
            <span>Ambient desk background</span>
            <input
              type="checkbox"
              checked={globalSettings.editor.ambientBackground}
              onchange={(e) =>
                onUpdateGlobal('editor', 'ambientBackground', e.currentTarget.checked)}
            />
          </label>
          <p class="ink-field-hint">
            Adds a gentle light falloff around the paper sheet while keeping the writing surface
            uniform and calm.
          </p>
        </div>
      </Tabs.Content>

      <!-- LAYOUT -->
      <Tabs.Content value="layout">
        <div class="ink-field">
          <label class="ink-field-label" for="sel-page-mode">Writing mode</label>
          <select
            id="sel-page-mode"
            class="ink-select"
            value={effective.layout.pageMode}
            onchange={(e) => setValue('layout', 'pageMode', e.currentTarget.value)}
          >
            <option value="continuous">Continuous (Default)</option>
            <option value="paginated">Page-based (Paginated)</option>
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="sel-paper-align">Paper position</label>
          <select
            id="sel-paper-align"
            class="ink-select"
            value={effective.layout.alignment}
            onchange={(e) => setValue('layout', 'alignment', e.currentTarget.value)}
          >
            <option value="center">Centered</option>
            <option value="wide">Wide</option>
            <option value="left">Aligned left</option>
          </select>
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-page-width">
            <span>Page width</span><span class="ink-field-value">
              {effective.layout.pageWidth}px
            </span>
          </label>
          <input
            id="rng-page-width"
            class="ink-range"
            type="range"
            min="480"
            max="1200"
            step="20"
            value={effective.layout.pageWidth}
            oninput={(e) => setValue('layout', 'pageWidth', Number(e.currentTarget.value))}
          />
        </div>

        {#if effective.layout.pageMode === 'paginated'}
          <div class="ink-field">
            <label class="ink-field-label" for="rng-page-height">
              <span>Page height</span><span class="ink-field-value">
                {effective.layout.pageHeight}px
              </span>
            </label>
            <input
              id="rng-page-height"
              class="ink-range"
              type="range"
              min="700"
              max="1400"
              step="16"
              value={effective.layout.pageHeight}
              oninput={(e) => setValue('layout', 'pageHeight', Number(e.currentTarget.value))}
            />
          </div>
        {/if}

        <div class="ink-field">
          <label class="ink-field-label" for="rng-pad-x">
            <span>Horizontal padding</span><span class="ink-field-value">
              {effective.layout.paddingX}px
            </span>
          </label>
          <input
            id="rng-pad-x"
            class="ink-range"
            type="range"
            min="20"
            max="112"
            step="4"
            value={effective.layout.paddingX}
            oninput={(e) => setValue('layout', 'paddingX', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-pad-y">
            <span>Vertical padding</span><span class="ink-field-value">
              {effective.layout.paddingY}px
            </span>
          </label>
          <input
            id="rng-pad-y"
            class="ink-range"
            type="range"
            min="20"
            max="112"
            step="4"
            value={effective.layout.paddingY}
            oninput={(e) => setValue('layout', 'paddingY', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-mar-y">
            <span>Outer vertical margin</span><span class="ink-field-value">
              {effective.layout.marginY}px
            </span>
          </label>
          <input
            id="rng-mar-y"
            class="ink-range"
            type="range"
            min="0"
            max="80"
            step="4"
            value={effective.layout.marginY}
            oninput={(e) => setValue('layout', 'marginY', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="rng-mar-x">
            <span>Outer horizontal margin</span><span class="ink-field-value">
              {effective.layout.marginX}px
            </span>
          </label>
          <input
            id="rng-mar-x"
            class="ink-range"
            type="range"
            min="0"
            max="80"
            step="4"
            value={effective.layout.marginX}
            oninput={(e) => setValue('layout', 'marginX', Number(e.currentTarget.value))}
          />
        </div>
      </Tabs.Content>

      <!-- ADVANCED -->
      <Tabs.Content value="advanced">
        <div class="ink-field">
          <label class="ink-field-label" for="rng-autosave">
            <span>Auto-save delay</span><span class="ink-field-value">
              {(globalSettings.editor.autoSaveMs / 1000).toFixed(1)}s
            </span>
          </label>
          <input
            id="rng-autosave"
            class="ink-range"
            type="range"
            min="400"
            max="4000"
            step="100"
            value={globalSettings.editor.autoSaveMs}
            oninput={(e) => onUpdateGlobal('editor', 'autoSaveMs', Number(e.currentTarget.value))}
          />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="sel-tab-size">Tab size</label>
          <select
            id="sel-tab-size"
            class="ink-select"
            value={globalSettings.editor.tabSize}
            onchange={(e) => onUpdateGlobal('editor', 'tabSize', Number(e.currentTarget.value))}
          >
            <option value={2}>2 spaces</option>
            <option value={4}>4 spaces</option>
          </select>
        </div>

        <div class="ink-field">
          <div class="ink-field-label"><span>Imported local fonts</span></div>
          {#if importedFonts.length === 0}
            <p class="ink-field-hint" style="margin-top:0;">
              No custom font files imported yet. Imported fonts stay strictly on this device.
            </p>
          {:else}
            {#each importedFonts as font (font.id)}
              <div class="ink-theme-card" style="margin-bottom:4px;">
                <div style="min-width:0;">
                  <div
                    style="font-size:12.5px; font-weight:500; overflow:hidden; text-overflow:ellipsis;"
                  >
                    {font.family}
                  </div>
                  <div class="ink-field-hint" style="margin:0;">{font.filename}</div>
                </div>
                <button
                  type="button"
                  class="ink-doc-mini-btn is-danger"
                  aria-label={`Remove font ${font.family}`}
                  onclick={() => onDeleteFont(font.id)}
                >
                  <Trash2 size={12} strokeWidth={1.65} />
                </button>
              </div>
            {/each}
          {/if}
        </div>

        <div class="ink-field">
          <div class="ink-field-label"><span>Backup &amp; reset</span></div>
          <div class="ink-btn-row">
            <button type="button" class="ink-btn ink-btn-sm" onclick={onExportAllSettings}>
              <Download size={12} strokeWidth={1.65} /> Export Settings
            </button>
            <input
              bind:this={settingsImportInput}
              type="file"
              accept=".json,application/json"
              hidden
              onchange={handleSettingsFileChange}
            />
            <button
              type="button"
              class="ink-btn ink-btn-sm"
              onclick={() => settingsImportInput?.click()}
            >
              <Upload size={12} strokeWidth={1.65} /> Import Settings
            </button>
          </div>
          <div style="margin-top:12px;">
            <button type="button" class="ink-btn ink-btn-sm" onclick={onResetGlobal}>
              <RotateCcw size={12} strokeWidth={1.65} /> Reset Global Defaults
            </button>
          </div>
        </div>
      </Tabs.Content>
    </div>
  </Tabs.Root>
</aside>
