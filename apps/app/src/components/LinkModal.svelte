<script>
  import { Dialog } from 'bits-ui';
  import { isSafeUrl } from '@ink/shared';

  let { open = $bindable(false), onInsert } = $props();

  let label = $state('');
  let url = $state('');
  let error = $state('');

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl || !isSafeUrl(trimmedUrl)) {
      error = 'Enter a valid link URL (http, https, mailto, or relative path).';
      return;
    }
    onInsert?.(label.trim() || trimmedUrl, trimmedUrl);
    label = '';
    url = '';
    error = '';
    open = false;
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="ink-modal-overlay" />
    <Dialog.Content class="ink-modal-content">
      <Dialog.Title class="ink-modal-title">Insert Link</Dialog.Title>
      <form onsubmit={handleSubmit}>
        <div class="ink-field">
          <label class="ink-field-label" for="link-label">Text</label>
          <input
            id="link-label"
            class="ink-input"
            placeholder="Link description"
            bind:value={label}
          />
        </div>
        <div class="ink-field">
          <label class="ink-field-label" for="link-url">URL</label>
          <input
            id="link-url"
            class="ink-input"
            placeholder="https://example.com"
            bind:value={url}
          />
          {#if error}
            <p class="ink-field-hint" style="color: var(--ink-danger);" role="alert">{error}</p>
          {/if}
        </div>
        <div class="ink-modal-footer">
          <Dialog.Close class="ink-btn">Cancel</Dialog.Close>
          <button type="submit" class="ink-btn ink-btn-primary">Insert</button>
        </div>
      </form>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
