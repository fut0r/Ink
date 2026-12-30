<script>
  import { Dialog } from 'bits-ui';
  import { FileText, Code2, Printer } from 'lucide-svelte';

  let { open = $bindable(false), onExportMarkdown, onExportHtml, onExportPdf } = $props();
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="ink-modal-overlay" />
    <Dialog.Content class="ink-modal-content">
      <Dialog.Title class="ink-modal-title">Export Document</Dialog.Title>
      <Dialog.Description class="ink-modal-desc">
        Choose a format to export your current document. Nothing is uploaded anywhere.
      </Dialog.Description>

      <div style="display:flex; flex-direction:column; gap:8px;">
        <button
          type="button"
          class="ink-theme-card"
          onclick={async () => {
            await onExportMarkdown();
            open = false;
          }}
        >
          <span style="display:flex; align-items:center; gap:10px;">
            <FileText size={18} strokeWidth={1.65} />
            <span>
              <strong style="display:block; font-size:13.5px;">Markdown (.md)</strong>
              <span class="ink-field-hint" style="margin:0;">
                Standard portable Markdown source.
              </span>
            </span>
          </span>
        </button>

        <button
          type="button"
          class="ink-theme-card"
          onclick={async () => {
            await onExportHtml();
            open = false;
          }}
        >
          <span style="display:flex; align-items:center; gap:10px;">
            <Code2 size={18} strokeWidth={1.65} />
            <span>
              <strong style="display:block; font-size:13.5px;">Standalone HTML (.html)</strong>
              <span class="ink-field-hint" style="margin:0;">
                Styled paper page with current colors, fonts, and embedded local images.
              </span>
            </span>
          </span>
        </button>

        <button
          type="button"
          class="ink-theme-card"
          onclick={() => {
            open = false;
            setTimeout(() => onExportPdf(), 120);
          }}
        >
          <span style="display:flex; align-items:center; gap:10px;">
            <Printer size={18} strokeWidth={1.65} />
            <span>
              <strong style="display:block; font-size:13.5px;">PDF / Print</strong>
              <span class="ink-field-hint" style="margin:0;">
                Opens the system print dialog using Ink's clean print stylesheet. Select “Save as
                PDF”.
              </span>
            </span>
          </span>
        </button>
      </div>

      <div class="ink-modal-footer">
        <Dialog.Close class="ink-btn">Close</Dialog.Close>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
