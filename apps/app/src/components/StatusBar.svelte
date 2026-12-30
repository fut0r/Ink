<script>
  import { getExtension } from '@ink/shared';

  let {
    activeDoc = null,
    wordCount = 0,
    charCount = 0,
    readingMinutes = 0,
    saveStatus = 'saved',
    saveMessage = 'Saved locally',
    hasOverrides = false,
    platformLabel = 'Web',
  } = $props();

  let formatLabel = $derived(
    activeDoc ? (getExtension(activeDoc.title) || '.md').toUpperCase().replace('.', '') : 'MD'
  );
</script>

<footer class="ink-statusbar" aria-label="Document status">
  <div class="ink-statusbar-group">
    <span class="ink-status-pill" aria-live="polite">
      <span
        class="ink-status-dot"
        class:is-saving={saveStatus === 'saving'}
        class:is-dirty={saveStatus === 'dirty'}
        class:is-error={saveStatus === 'error'}
      ></span>
      <span>{saveMessage}</span>
    </span>
    {#if hasOverrides}
      <span
        class="ink-status-pill ink-hide-sm"
        title="This document overrides global appearance settings"
      >
        Custom paper
      </span>
    {/if}
  </div>

  <div class="ink-statusbar-group">
    {#if activeDoc}
      <span class="ink-status-pill">{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
      <span class="ink-status-pill ink-hide-sm">{charCount} chars</span>
      {#if readingMinutes > 0}
        <span class="ink-status-pill ink-hide-sm">{readingMinutes} min read</span>
      {/if}
      <span class="ink-status-pill">{formatLabel}</span>
    {/if}
    <span class="ink-status-pill ink-hide-sm">{platformLabel}</span>
  </div>
</footer>
