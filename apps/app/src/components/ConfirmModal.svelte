<script>
  import { Dialog } from 'bits-ui';

  let {
    open = $bindable(false),
    title = 'Confirm action',
    description = '',
    confirmLabel = 'Confirm',
    danger = false,
    onConfirm,
  } = $props();
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="ink-modal-overlay" />
    <Dialog.Content class="ink-modal-content">
      <Dialog.Title class="ink-modal-title">{title}</Dialog.Title>
      {#if description}
        <Dialog.Description class="ink-modal-desc">{description}</Dialog.Description>
      {/if}
      <div class="ink-modal-footer">
        <Dialog.Close class="ink-btn">Cancel</Dialog.Close>
        <button
          type="button"
          class="ink-btn"
          class:ink-btn-danger={danger}
          class:ink-btn-primary={!danger}
          onclick={() => {
            open = false;
            onConfirm?.();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
