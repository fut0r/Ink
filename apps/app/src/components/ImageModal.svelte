<script>
  import { Dialog } from 'bits-ui';
  import { isExternalHttpUrl } from '@ink/shared';

  let { open = $bindable(false), onInsertLocalFile, onInsertUrl } = $props();

  let tab = $state('local'); // 'local' | 'url'
  let selectedFile = $state(null);
  let url = $state('');
  let alt = $state('');
  let caption = $state('');
  let width = $state('');
  let align = $state('center');
  let error = $state('');

  function reset() {
    selectedFile = null;
    url = '';
    alt = '';
    caption = '';
    width = '';
    align = 'center';
    error = '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    error = '';
    const parsedWidth = width ? parseInt(width, 10) : null;
    if (width && (!Number.isFinite(parsedWidth) || parsedWidth < 40 || parsedWidth > 2400)) {
      error = 'Width must be between 40 and 2400 pixels.';
      return;
    }

    if (tab === 'local') {
      if (!selectedFile) {
        error = 'Choose an image file first.';
        return;
      }
      await onInsertLocalFile(selectedFile, {
        alt: alt.trim(),
        width: parsedWidth,
        align: align || null,
        caption: caption.trim(),
      });
    } else {
      const trimmedUrl = url.trim();
      if (!isExternalHttpUrl(trimmedUrl)) {
        error = 'Enter a valid http:// or https:// image URL.';
        return;
      }
      onInsertUrl({
        src: trimmedUrl,
        alt: alt.trim(),
        width: parsedWidth,
        align: align || null,
        caption: caption.trim(),
      });
    }
    reset();
    open = false;
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="ink-modal-overlay" />
    <Dialog.Content class="ink-modal-content">
      <Dialog.Title class="ink-modal-title">Insert Image</Dialog.Title>
      <Dialog.Description class="ink-modal-desc">
        Insert a local image stored on your device or reference an external URL.
      </Dialog.Description>

      <div
        class="ink-scope-toggle"
        style="margin: 0 0 14px;"
        role="group"
        aria-label="Image source"
      >
        <button
          type="button"
          aria-pressed={tab === 'local'}
          onclick={() => {
            tab = 'local';
            error = '';
          }}
        >
          Local file
        </button>
        <button
          type="button"
          aria-pressed={tab === 'url'}
          onclick={() => {
            tab = 'url';
            error = '';
          }}
        >
          External URL
        </button>
      </div>

      <form onsubmit={handleSubmit}>
        {#if tab === 'local'}
          <div class="ink-field">
            <label class="ink-field-label" for="img-local-file">Image file</label>
            <input
              id="img-local-file"
              type="file"
              class="ink-input"
              accept="image/*"
              onchange={(e) => {
                selectedFile = e.currentTarget.files?.[0] || null;
              }}
            />
          </div>
        {:else}
          <div class="ink-field">
            <label class="ink-field-label" for="img-url">Image URL</label>
            <input
              id="img-url"
              type="url"
              class="ink-input"
              placeholder="https://example.com/photo.jpg"
              bind:value={url}
            />
            <p class="ink-field-hint">
              External image URLs contact third-party servers when displayed in preview.
            </p>
          </div>
        {/if}

        <div class="ink-field">
          <label class="ink-field-label" for="img-alt">Alt text</label>
          <input id="img-alt" class="ink-input" placeholder="Describe the image" bind:value={alt} />
        </div>

        <div class="ink-field">
          <label class="ink-field-label" for="img-caption">Caption (optional)</label>
          <input
            id="img-caption"
            class="ink-input"
            placeholder="Shown beneath the image"
            bind:value={caption}
          />
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="ink-field">
            <label class="ink-field-label" for="img-width">Width in px (optional)</label>
            <input
              id="img-width"
              type="number"
              min="40"
              max="2400"
              class="ink-input"
              placeholder="Auto"
              bind:value={width}
            />
          </div>
          <div class="ink-field">
            <label class="ink-field-label" for="img-align">Alignment</label>
            <select id="img-align" class="ink-select" bind:value={align}>
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>
          </div>
        </div>

        {#if error}
          <p class="ink-field-hint" style="color: var(--ink-danger);" role="alert">{error}</p>
        {/if}

        <div class="ink-modal-footer">
          <Dialog.Close class="ink-btn">Cancel</Dialog.Close>
          <button type="submit" class="ink-btn ink-btn-primary">Insert</button>
        </div>
      </form>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
