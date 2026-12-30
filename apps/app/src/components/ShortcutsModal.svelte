<script>
  import { Dialog } from 'bits-ui';

  let { open = $bindable(false) } = $props();

  const shortcuts = [
    ['Ctrl / Cmd + N', 'New document'],
    ['Ctrl / Cmd + O', 'Open Markdown file'],
    ['Ctrl / Cmd + S', 'Save document'],
    ['Ctrl / Cmd + Shift + S', 'Save As'],
    ['Ctrl / Cmd + B', 'Bold'],
    ['Ctrl / Cmd + I', 'Italic'],
    ['Ctrl / Cmd + K', 'Insert link'],
    ['Ctrl / Cmd + F', 'Find in document'],
    ['Ctrl / Cmd + Shift + F', 'Find and replace'],
    ['Ctrl / Cmd + P', 'Print / Export PDF'],
    ['Ctrl / Cmd + Z', 'Undo'],
    ['Escape', 'Close panel or modal'],
  ];
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="ink-modal-overlay" />
    <Dialog.Content class="ink-modal-content">
      <Dialog.Title class="ink-modal-title">Keyboard Shortcuts</Dialog.Title>
      <div class="ink-shortcut-list">
        {#each shortcuts as [keys, action] (keys)}
          <kbd class="ink-kbd">{keys}</kbd>
          <span>{action}</span>
        {/each}
      </div>
      <div class="ink-modal-footer">
        <Dialog.Close class="ink-btn ink-btn-primary">Done</Dialog.Close>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
