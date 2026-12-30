<script>
  import { FilePlus2, FolderOpen, Pencil, Trash2, X, FileText } from 'lucide-svelte';
  import { formatRelativeTime } from '@ink/shared';
  import { hasAnyDocumentOverride } from '@ink/customization';

  let {
    documents = [],
    recentFiles = [],
    activeId = null,
    dirtyIds = new Set(),
    onNew,
    onOpen,
    onSelect,
    onOpenRecent,
    onRenameDoc,
    onCloseDoc,
    onDeleteDoc,
  } = $props();
</script>

<aside class="ink-sidebar" aria-label="Documents">
  <div class="ink-sidebar-header">
    <span class="ink-sidebar-heading">Documents</span>
    <span class="ink-field-value">{documents.length}</span>
  </div>

  <div class="ink-sidebar-actions">
    <button type="button" class="ink-sidebar-action-btn" onclick={onNew}>
      <FilePlus2 size={14} strokeWidth={1.65} />
      <span>New</span>
    </button>
    <button type="button" class="ink-sidebar-action-btn" onclick={onOpen}>
      <FolderOpen size={14} strokeWidth={1.65} />
      <span>Open</span>
    </button>
  </div>

  <div class="ink-doc-list" role="list">
    {#if documents.length === 0}
      <div class="ink-sidebar-empty">
        No documents yet. Create a new note or open an existing <code>.md</code> file.
      </div>
    {:else}
      {#each documents as doc (doc.id)}
        <div class="ink-doc-item" class:is-active={doc.id === activeId} role="listitem">
          <button
            type="button"
            class="ink-doc-item-main"
            aria-current={doc.id === activeId ? 'page' : undefined}
            onclick={() => onSelect(doc.id)}
          >
            <div class="ink-doc-item-title">
              <FileText size={13} strokeWidth={1.65} style="flex-shrink:0; opacity:0.65;" />
              <span style="overflow:hidden; text-overflow:ellipsis;">{doc.title}</span>
              {#if dirtyIds.has(doc.id)}
                <span class="ink-dirty-dot" title="Unsaved changes"></span>
              {/if}
            </div>
            <div class="ink-doc-item-meta">
              {formatRelativeTime(doc.updatedAt)}{doc.source === 'disk'
                ? ' · Disk'
                : ''}{hasAnyDocumentOverride(doc.overrides) ? ' · Custom' : ''}
            </div>
          </button>

          <div class="ink-doc-item-actions">
            <button
              type="button"
              class="ink-doc-mini-btn"
              aria-label={`Rename ${doc.title}`}
              title="Rename"
              onclick={() => onRenameDoc(doc)}
            >
              <Pencil size={12} strokeWidth={1.65} />
            </button>
            {#if doc.source === 'disk' || doc.source === 'fsa'}
              <button
                type="button"
                class="ink-doc-mini-btn"
                aria-label={`Close ${doc.title}`}
                title="Close"
                onclick={() => onCloseDoc(doc)}
              >
                <X size={13} strokeWidth={1.65} />
              </button>
            {:else}
              <button
                type="button"
                class="ink-doc-mini-btn is-danger"
                aria-label={`Delete ${doc.title}`}
                title="Delete"
                onclick={() => onDeleteDoc(doc)}
              >
                <Trash2 size={12} strokeWidth={1.65} />
              </button>
            {/if}
          </div>
        </div>
      {/each}
    {/if}

    {#if recentFiles.length > 0}
      <div class="ink-sidebar-section-label">Recent Files</div>
      {#each recentFiles as recent (recent.path)}
        <div class="ink-doc-item" role="listitem">
          <button
            type="button"
            class="ink-doc-item-main"
            title={recent.path}
            onclick={() => onOpenRecent(recent)}
          >
            <div class="ink-doc-item-title">
              <FileText size={13} strokeWidth={1.65} style="flex-shrink:0; opacity:0.5;" />
              <span style="overflow:hidden; text-overflow:ellipsis;">{recent.name}</span>
            </div>
            <div class="ink-doc-item-meta">{recent.path}</div>
          </button>
        </div>
      {/each}
    {/if}
  </div>
</aside>
