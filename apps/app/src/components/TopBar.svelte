<script>
  import {
    PanelLeft,
    FilePlus2,
    FolderOpen,
    Save,
    Download,
    Palette,
    SlidersHorizontal,
    Maximize2,
    Minimize2,
    PanelTopClose,
    PanelTopOpen,
    Columns2,
    Eye,
    PenLine,
    Keyboard,
  } from 'lucide-svelte';
  import BrandMark from './BrandMark.svelte';

  let {
    activeDoc = null,
    dirty = false,
    mode = 'split',
    sidebarOpen = true,
    customizeOpen = false,
    focusMode = false,
    compactMode = false,
    themeName = 'Classic Paper',
    onToggleSidebar,
    onNew,
    onOpen,
    onSave,
    onRename,
    onSetMode,
    onCycleTheme,
    onToggleCustomize,
    onToggleFocus,
    onToggleCompact,
    onOpenExport,
    onOpenShortcuts,
  } = $props();
</script>

<header class="ink-topbar" aria-label="Application toolbar">
  <div class="ink-topbar-left">
    <button
      type="button"
      class="ink-icon-btn ink-anim-sidebar"
      aria-label={sidebarOpen ? 'Hide documents sidebar' : 'Show documents sidebar'}
      aria-pressed={sidebarOpen}
      title="Toggle sidebar"
      onclick={onToggleSidebar}
    >
      <PanelLeft size={16} strokeWidth={1.65} />
    </button>

    <div class="ink-topbar-divider" aria-hidden="true"></div>

    <div class="ink-topbar-brand">
      <BrandMark size={20} showWordmark={true} />
    </div>

    <div class="ink-topbar-divider ink-hide-sm" aria-hidden="true"></div>

    <button
      type="button"
      class="ink-icon-btn ink-hide-sm"
      aria-label="New document"
      title="New document (Ctrl/Cmd+N)"
      onclick={onNew}
    >
      <FilePlus2 size={15} strokeWidth={1.65} />
    </button>
    <button
      type="button"
      class="ink-icon-btn ink-hide-sm"
      aria-label="Open document"
      title="Open document (Ctrl/Cmd+O)"
      onclick={onOpen}
    >
      <FolderOpen size={15} strokeWidth={1.65} />
    </button>
    <button
      type="button"
      class="ink-icon-btn"
      aria-label="Save document"
      title="Save document (Ctrl/Cmd+S)"
      disabled={!activeDoc}
      onclick={onSave}
    >
      <Save size={15} strokeWidth={1.65} />
    </button>
  </div>

  <div class="ink-topbar-center">
    {#if activeDoc}
      <button
        type="button"
        class="ink-doc-title-btn"
        aria-label="Rename current document"
        title="Click to rename document"
        onclick={onRename}
      >
        <span class="ink-doc-title-text">{activeDoc.title}</span>
        {#if dirty}
          <span class="ink-dirty-dot" title="Unsaved changes" aria-label="Unsaved changes"></span>
        {/if}
      </button>
    {:else}
      <span class="ink-doc-title-muted">No document open</span>
    {/if}
  </div>

  <div class="ink-topbar-right">
    <div class="ink-segmented" role="group" aria-label="Editor view mode">
      <button
        type="button"
        aria-pressed={mode === 'editor'}
        title="Editor only"
        onclick={() => onSetMode('editor')}
      >
        <PenLine size={13} strokeWidth={1.65} />
        <span class="ink-hide-sm">Write</span>
      </button>
      <button
        type="button"
        aria-pressed={mode === 'split'}
        title="Split view"
        onclick={() => onSetMode('split')}
      >
        <Columns2 size={13} strokeWidth={1.65} />
        <span class="ink-hide-sm">Split</span>
      </button>
      <button
        type="button"
        aria-pressed={mode === 'preview'}
        title="Preview only"
        onclick={() => onSetMode('preview')}
      >
        <Eye size={13} strokeWidth={1.65} />
        <span class="ink-hide-sm">Read</span>
      </button>
    </div>

    <div class="ink-topbar-divider ink-hide-sm" aria-hidden="true"></div>

    <button
      type="button"
      class="ink-icon-btn ink-anim-palette"
      aria-label={`Switch theme (current: ${themeName})`}
      title={`Theme: ${themeName} (click to cycle)`}
      onclick={onCycleTheme}
    >
      <Palette size={15} strokeWidth={1.65} />
    </button>

    <button
      type="button"
      class="ink-icon-btn ink-anim-down"
      aria-label="Export document"
      title="Export Markdown, HTML, or PDF"
      disabled={!activeDoc}
      onclick={onOpenExport}
    >
      <Download size={15} strokeWidth={1.65} />
    </button>

    <button
      type="button"
      class="ink-icon-btn ink-hide-sm"
      aria-label="Keyboard shortcuts"
      title="Keyboard shortcuts"
      onclick={onOpenShortcuts}
    >
      <Keyboard size={15} strokeWidth={1.65} />
    </button>

    <button
      type="button"
      class="ink-icon-btn ink-hide-sm ink-anim-lift"
      aria-label={compactMode ? 'Disable compact mode' : 'Enable compact mode'}
      aria-pressed={compactMode}
      title={compactMode ? 'Compact mode on (click to expand chrome)' : 'Compact mode'}
      onclick={onToggleCompact}
    >
      {#if compactMode}
        <PanelTopOpen size={15} strokeWidth={1.65} />
      {:else}
        <PanelTopClose size={15} strokeWidth={1.65} />
      {/if}
    </button>

    <button
      type="button"
      class="ink-icon-btn ink-anim-expand"
      aria-label={focusMode ? 'Exit focus mode' : 'Enter focus mode'}
      aria-pressed={focusMode}
      title="Distraction-free focus mode"
      onclick={onToggleFocus}
    >
      {#if focusMode}
        <Minimize2 size={15} strokeWidth={1.65} />
      {:else}
        <Maximize2 size={15} strokeWidth={1.65} />
      {/if}
    </button>

    <button
      type="button"
      class="ink-icon-btn ink-anim-sliders"
      aria-label="Page customization"
      aria-pressed={customizeOpen}
      title="Customize paper, theme, and typography"
      onclick={onToggleCustomize}
    >
      <SlidersHorizontal size={15} strokeWidth={1.65} />
    </button>
  </div>
</header>

<style>
  .ink-topbar-brand {
    display: inline-flex;
    align-items: center;
    padding: 0 4px;
  }

  .ink-doc-title-muted {
    font-size: 12.5px;
    color: var(--ink-text-muted);
  }
</style>
