import { EditorSelection } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';

export function createInkEditorTheme() {
  return EditorView.theme({
    '&': {
      height: '100%',
      backgroundColor: 'transparent',
      color: 'var(--ink-text)',
      fontFamily: 'var(--ink-font-editor)',
      fontSize: 'var(--ink-editor-font-size)',
    },
    '.cm-scroller': {
      overflow: 'auto',
      fontFamily: 'var(--ink-font-editor)',
      lineHeight: 'var(--ink-editor-line-height)',
    },
    '.cm-content': {
      caretColor: 'var(--ink-accent)',
      padding: 'var(--ink-paper-padding-y, 44px) min(var(--ink-paper-padding-x, 48px), 5vw) 120px',
      maxWidth: 'var(--ink-paper-width, 760px)',
      margin: '0 auto',
      width: '100%',
    },
    '.cm-line': {
      padding: '0 2px',
    },
    '&.cm-focused': {
      outline: 'none',
    },
    '.cm-cursor, .cm-dropCursor': {
      borderLeftColor: 'var(--ink-accent)',
      borderLeftWidth: '2px',
    },
    '.cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground':
      {
        backgroundColor: 'color-mix(in srgb, var(--ink-accent) 22%, transparent)',
      },
    '.cm-activeLine': {
      backgroundColor: 'color-mix(in srgb, var(--ink-border) 28%, transparent)',
    },
    '.cm-gutters': {
      backgroundColor: 'transparent',
      color: 'var(--ink-text-muted)',
      border: 'none',
      borderRight: '1px solid color-mix(in srgb, var(--ink-border) 65%, transparent)',
      fontSize: '0.82em',
      paddingRight: '8px',
    },
    '.cm-activeLineGutter': {
      backgroundColor: 'transparent',
      color: 'var(--ink-text)',
    },
    '.cm-panels': {
      backgroundColor: 'var(--ink-surface)',
      color: 'var(--ink-text)',
      borderBottom: '1px solid var(--ink-border)',
      fontFamily: 'var(--ink-font-ui)',
      fontSize: '13px',
    },
    '.cm-panel.cm-search': {
      padding: '8px 12px',
    },
    '.cm-textfield': {
      backgroundColor: 'var(--ink-paper)',
      color: 'var(--ink-text)',
      border: '1px solid var(--ink-border)',
      borderRadius: '4px',
      padding: '3px 7px',
      fontFamily: 'var(--ink-font-ui)',
      fontSize: '13px',
    },
    '.cm-button': {
      backgroundImage: 'none',
      backgroundColor: 'var(--ink-paper)',
      color: 'var(--ink-text)',
      border: '1px solid var(--ink-border)',
      borderRadius: '4px',
      padding: '3px 9px',
      fontFamily: 'var(--ink-font-ui)',
      fontSize: '12px',
      cursor: 'pointer',
    },
    '.cm-button:hover': {
      borderColor: 'var(--ink-accent)',
    },
    '.cm-searchMatch': {
      backgroundColor: 'color-mix(in srgb, var(--ink-accent) 24%, transparent)',
      outline: '1px solid color-mix(in srgb, var(--ink-accent) 45%, transparent)',
    },
    '.cm-searchMatch.cm-searchMatch-selected': {
      backgroundColor: 'color-mix(in srgb, var(--ink-accent) 42%, transparent)',
    },
    '.cm-tooltip': {
      backgroundColor: 'var(--ink-paper)',
      border: '1px solid var(--ink-border)',
      color: 'var(--ink-text)',
    },
  });
}

export const inkHighlightStyle = HighlightStyle.define([
  { tag: tags.heading1, color: 'var(--ink-heading)', fontWeight: '700', fontSize: '1.35em' },
  { tag: tags.heading2, color: 'var(--ink-heading)', fontWeight: '600', fontSize: '1.18em' },
  { tag: tags.heading3, color: 'var(--ink-heading)', fontWeight: '600', fontSize: '1.08em' },
  {
    tag: [tags.heading4, tags.heading5, tags.heading6],
    color: 'var(--ink-heading)',
    fontWeight: '600',
  },
  { tag: tags.strong, fontWeight: '700', color: 'var(--ink-heading)' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through', color: 'var(--ink-text-muted)' },
  { tag: [tags.link, tags.url], color: 'var(--ink-accent)' },
  { tag: tags.quote, color: 'var(--ink-text-muted)', fontStyle: 'italic' },
  { tag: tags.monospace, color: 'var(--ink-accent)', backgroundColor: 'var(--ink-code-bg)' },
  { tag: [tags.processingInstruction, tags.meta, tags.comment], color: 'var(--ink-text-muted)' },
  { tag: tags.contentSeparator, color: 'var(--ink-border)' },
]);

export const inkSyntaxHighlighting = syntaxHighlighting(inkHighlightStyle);

// Formatting commands operating directly on CodeMirror Markdown source
export function wrapSelection(view, before, after = before, placeholder = 'text') {
  if (!view) return false;
  const { state } = view;
  const changes = state.changeByRange((range) => {
    const selected = state.sliceDoc(range.from, range.to);
    const body = selected || placeholder;
    const insert = `${before}${body}${after}`;
    return {
      changes: { from: range.from, to: range.to, insert },
      range: EditorSelection.range(
        range.from + before.length,
        range.from + before.length + body.length
      ),
    };
  });
  view.dispatch(state.update(changes, { scrollIntoView: true, userEvent: 'input' }));
  view.focus();
  return true;
}

export function prefixCurrentLines(view, prefix) {
  if (!view) return false;
  const { state } = view;
  const { from, to } = state.selection.main;
  const startLine = state.doc.lineAt(from);
  const endLine = state.doc.lineAt(to);
  const changes = [];
  for (let n = startLine.number; n <= endLine.number; n += 1) {
    const line = state.doc.line(n);
    const text = line.text;
    if (text.startsWith(prefix)) {
      changes.push({ from: line.from, to: line.from + prefix.length, insert: '' });
    } else {
      changes.push({ from: line.from, to: line.from, insert: prefix });
    }
  }
  view.dispatch(state.update({ changes, scrollIntoView: true, userEvent: 'input' }));
  view.focus();
  return true;
}

export function insertTextAtCursor(view, text) {
  if (!view) return false;
  const { from, to } = view.state.selection.main;
  view.dispatch(
    view.state.update({
      changes: { from, to, insert: text },
      selection: EditorSelection.cursor(from + text.length),
      scrollIntoView: true,
      userEvent: 'input',
    })
  );
  view.focus();
  return true;
}

export function insertCodeBlock(view, language = '') {
  if (!view) return false;
  const { state } = view;
  const { from, to } = state.selection.main;
  const selected = state.sliceDoc(from, to);
  const block = `\n\`\`\`${language}\n${selected || ''}\n\`\`\`\n`;
  view.dispatch(
    state.update({
      changes: { from, to, insert: block },
      selection: EditorSelection.cursor(from + language.length + 5),
      scrollIntoView: true,
      userEvent: 'input',
    })
  );
  view.focus();
  return true;
}
