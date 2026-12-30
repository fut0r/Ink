<script>
  import { onMount, onDestroy } from 'svelte';
  import { EditorState, Compartment } from '@codemirror/state';
  import {
    EditorView,
    keymap,
    lineNumbers as cmLineNumbers,
    drawSelection,
    highlightActiveLine,
    highlightActiveLineGutter,
  } from '@codemirror/view';
  import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
  import { searchKeymap, openSearchPanel } from '@codemirror/search';
  import { markdown, markdownLanguage } from '@codemirror/lang-markdown';
  import { languages } from '@codemirror/language-data';
  import {
    Bold,
    Italic,
    Strikethrough,
    Heading2,
    Quote,
    Code,
    List,
    ListOrdered,
    CheckSquare,
    Link2,
    Image,
    Search,
  } from 'lucide-svelte';
  import { isImageFile, mimeTypeToImageExt } from '@ink/shared';
  import {
    createInkEditorTheme,
    inkSyntaxHighlighting,
    wrapSelection,
    prefixCurrentLines,
    insertCodeBlock,
    insertTextAtCursor,
  } from '../lib/editor-theme.js';

  let {
    docId = null,
    content = '',
    lineNumbers = false,
    wordWrap = true,
    spellcheck = true,
    tabSize = 2,
    solo = false,
    alignment = 'center',
    onChange,
    onImageFile,
    onOpenLinkModal,
    onOpenImageModal,
    onScrollRatio,
    onReady,
  } = $props();

  let hostEl;
  let view = null;
  let dragOver = $state(false);
  let lastDocId = null;
  let suppressChange = false;

  const lineNumberComp = new Compartment();
  const wrapComp = new Compartment();
  const spellComp = new Compartment();
  const tabComp = new Compartment();

  function buildExtensions() {
    return [
      history(),
      drawSelection(),
      highlightActiveLine(),
      highlightActiveLineGutter(),
      markdown({ base: markdownLanguage, codeLanguages: languages }),
      createInkEditorTheme(),
      inkSyntaxHighlighting,
      lineNumberComp.of(lineNumbers ? cmLineNumbers() : []),
      wrapComp.of(wordWrap ? EditorView.lineWrapping : []),
      spellComp.of(EditorView.contentAttributes.of({ spellcheck: spellcheck ? 'true' : 'false' })),
      tabComp.of(EditorState.tabSize.of(tabSize)),
      keymap.of([
        { key: 'Mod-b', run: (v) => wrapSelection(v, '**', '**', 'bold text') },
        { key: 'Mod-i', run: (v) => wrapSelection(v, '*', '*', 'italic text') },
        {
          key: 'Mod-k',
          run: () => {
            onOpenLinkModal?.();
            return true;
          },
        },
        { key: 'Mod-Shift-f', run: openSearchPanel },
        indentWithTab,
        ...searchKeymap,
        ...historyKeymap,
        ...defaultKeymap,
      ]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !suppressChange) {
          onChange?.(update.state.doc.toString());
        }
      }),
      EditorView.domEventHandlers({
        paste: (event) => {
          const items = event.clipboardData?.items;
          if (!items) return false;
          for (const item of items) {
            if (item.kind === 'file' && item.type.startsWith('image/')) {
              const file = item.getAsFile();
              if (file) {
                event.preventDefault();
                const ext = mimeTypeToImageExt(file.type);
                const named = new File([file], file.name || `pasted-image${ext}`, {
                  type: file.type,
                });
                onImageFile?.(named);
                return true;
              }
            }
          }
          return false;
        },
        dragover: (event) => {
          if (event.dataTransfer?.types?.includes('Files')) {
            event.preventDefault();
            dragOver = true;
          }
          return false;
        },
        dragleave: () => {
          dragOver = false;
          return false;
        },
        drop: (event) => {
          dragOver = false;
          const files = event.dataTransfer?.files;
          if (!files || files.length === 0) return false;
          const imageFile = Array.from(files).find(
            (f) => f.type.startsWith('image/') || isImageFile(f.name)
          );
          if (imageFile) {
            event.preventDefault();
            onImageFile?.(imageFile);
            return true;
          }
          return false;
        },
      }),
    ];
  }

  function handleScrollerScroll(event) {
    const el = event.currentTarget;
    const max = el.scrollHeight - el.clientHeight;
    if (max <= 0) return;
    onScrollRatio?.(el.scrollTop / max);
  }

  onMount(() => {
    const state = EditorState.create({
      doc: content,
      extensions: buildExtensions(),
    });
    view = new EditorView({ state, parent: hostEl });
    lastDocId = docId;
    view.scrollDOM.addEventListener('scroll', handleScrollerScroll, { passive: true });
    onReady?.({
      insertText: (text) => insertTextAtCursor(view, text),
      insertLink: (label, url) => {
        const dest = /[\s()]/.test(url) && !/^<.*>$/.test(url) ? `<${url}>` : url;
        return insertTextAtCursor(view, `[${label || url}](${dest})`);
      },
      openSearch: () => view && openSearchPanel(view),
      setScrollRatio: (ratio) => {
        if (!view) return;
        const el = view.scrollDOM;
        const max = el.scrollHeight - el.clientHeight;
        if (max > 0) el.scrollTop = max * ratio;
      },
      focus: () => view?.focus(),
    });
  });

  onDestroy(() => {
    if (view) {
      view.scrollDOM.removeEventListener('scroll', handleScrollerScroll);
      view.destroy();
      view = null;
    }
  });

  // Reset editor document only when switching documents or external reload.
  $effect(() => {
    const nextId = docId;
    const nextContent = content;
    if (!view) return;
    const currentText = view.state.doc.toString();
    if (nextId !== lastDocId) {
      lastDocId = nextId;
      suppressChange = true;
      view.setState(EditorState.create({ doc: nextContent, extensions: buildExtensions() }));
      view.scrollDOM.removeEventListener('scroll', handleScrollerScroll);
      view.scrollDOM.addEventListener('scroll', handleScrollerScroll, { passive: true });
      suppressChange = false;
    } else if (nextContent !== currentText) {
      suppressChange = true;
      view.dispatch({
        changes: { from: 0, to: currentText.length, insert: nextContent },
      });
      suppressChange = false;
    }
  });

  $effect(() => {
    if (!view) return;
    view.dispatch({
      effects: [
        lineNumberComp.reconfigure(lineNumbers ? cmLineNumbers() : []),
        wrapComp.reconfigure(wordWrap ? EditorView.lineWrapping : []),
        spellComp.reconfigure(
          EditorView.contentAttributes.of({ spellcheck: spellcheck ? 'true' : 'false' })
        ),
        tabComp.reconfigure(EditorState.tabSize.of(tabSize)),
      ],
    });
  });
</script>

<section
  class="ink-editor-pane"
  class:is-solo={solo}
  class:align-left={alignment === 'left'}
  class:align-wide={alignment === 'wide'}
  aria-label="Markdown editor"
>
  <div class="ink-editor-sheet" class:ink-paper-surface={solo}>
    <div class="ink-editor-toolbar" role="toolbar" aria-label="Markdown formatting">
      <button
        type="button"
        class="ink-icon-btn"
        title="Heading 2"
        aria-label="Heading 2"
        onclick={() => prefixCurrentLines(view, '## ')}
      >
        <Heading2 size={15} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Bold (Ctrl/Cmd+B)"
        aria-label="Bold"
        onclick={() => wrapSelection(view, '**', '**', 'bold text')}
      >
        <Bold size={14} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Italic (Ctrl/Cmd+I)"
        aria-label="Italic"
        onclick={() => wrapSelection(view, '*', '*', 'italic text')}
      >
        <Italic size={14} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Strikethrough"
        aria-label="Strikethrough"
        onclick={() => wrapSelection(view, '~~', '~~', 'text')}
      >
        <Strikethrough size={14} strokeWidth={1.65} />
      </button>
      <div class="ink-topbar-divider" aria-hidden="true"></div>
      <button
        type="button"
        class="ink-icon-btn"
        title="Bullet list"
        aria-label="Bullet list"
        onclick={() => prefixCurrentLines(view, '- ')}
      >
        <List size={15} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Numbered list"
        aria-label="Numbered list"
        onclick={() => prefixCurrentLines(view, '1. ')}
      >
        <ListOrdered size={15} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Task list"
        aria-label="Task list"
        onclick={() => prefixCurrentLines(view, '- [ ] ')}
      >
        <CheckSquare size={14} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Blockquote"
        aria-label="Blockquote"
        onclick={() => prefixCurrentLines(view, '> ')}
      >
        <Quote size={14} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Code block"
        aria-label="Code block"
        onclick={() => insertCodeBlock(view)}
      >
        <Code size={15} strokeWidth={1.65} />
      </button>
      <div class="ink-topbar-divider" aria-hidden="true"></div>
      <button
        type="button"
        class="ink-icon-btn"
        title="Insert link (Ctrl/Cmd+K)"
        aria-label="Insert link"
        onclick={onOpenLinkModal}
      >
        <Link2 size={15} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Insert image"
        aria-label="Insert image"
        onclick={onOpenImageModal}
      >
        <Image size={15} strokeWidth={1.65} />
      </button>
      <button
        type="button"
        class="ink-icon-btn"
        title="Find and replace (Ctrl/Cmd+F)"
        aria-label="Find and replace"
        onclick={() => view && openSearchPanel(view)}
      >
        <Search size={14} strokeWidth={1.65} />
      </button>
    </div>

    <div class="ink-editor-host" class:is-drag-over={dragOver} bind:this={hostEl}></div>
  </div>
</section>
