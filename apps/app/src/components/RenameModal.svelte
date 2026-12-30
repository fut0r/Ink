<script>
  import { Dialog } from 'bits-ui';

  let { open = $bindable(false), initialName = '', onRename } = $props();

  let value = $state('');
  let error = $state('');

  $effect(() => {
    if (open) {
      value = initialName;
      error = '';
    }
  });

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      error = 'Document name cannot be empty.';
      return;
    }
    onRename?.(trimmed);
    open = false;
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="ink-modal-overlay" />
    <Dialog.Content class="ink-modal-content">
      <Dialog.Title class="ink-modal-title">Rename Document</Dialog.Title>
      <Dialog.Description class="ink-modal-desc">
        Choose a new name. If omitted, the <code>.md</code> extension is added automatically.
      </Dialog.Description>
      <form onsubmit={handleSubmit}>
        <div class="ink-field">
          <label class="ink-field-label" for="rename-input">Filename</label>
          <input id="rename-input" class="ink-input" bind:value />
          {#if error}
            <p class="ink-field-hint" style="color: var(--ink-danger);" role="alert">{error}</p>
          {/if}
        </div>
        <div class="ink-modal-footer">
          <Dialog.Close class="ink-btn">Cancel</Dialog.Close>
          <button type="submit" class="ink-btn ink-btn-primary">Rename</button>
        </div>
      </form>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
