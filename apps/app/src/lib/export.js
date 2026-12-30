import { buildStandaloneHtml, extractAssetRefs } from '@ink/markdown';
import { ensureMarkdownExtension, stripExtension } from '@ink/shared';
import { getAssetDataUrl, parseInkAssetUrl, writeExportArtifact } from './platform.js';

export async function exportMarkdownDocument(doc) {
  const filename = ensureMarkdownExtension(doc.title || 'Untitled.md');
  const assetRefs = extractAssetRefs(doc.content || '');
  const localAssets = assetRefs.filter((ref) => Boolean(parseInkAssetUrl(ref)));

  const exported = await writeExportArtifact(
    filename,
    doc.content || '',
    'text/markdown;charset=utf-8',
    ['md', 'markdown']
  );

  return {
    exported,
    filename,
    hasBrowserOnlyImages: localAssets.length > 0,
    browserOnlyImageCount: localAssets.length,
  };
}

export async function exportHtmlDocument(doc, effective) {
  const stem = stripExtension(doc.title || 'Untitled');
  const filename = `${stem}.html`;
  const refs = extractAssetRefs(doc.content || '');

  // Convert local IndexedDB assets to data URIs so standalone HTML works offline.
  const dataUrlMap = new Map();
  for (const ref of refs) {
    if (parseInkAssetUrl(ref)) {
      try {
        const dataUrl = await getAssetDataUrl(ref);
        if (dataUrl) dataUrlMap.set(ref, dataUrl);
      } catch {
        // Leave unresolved asset untouched.
      }
    }
  }

  let html = buildStandaloneHtml({
    title: stem,
    markdown: doc.content || '',
    effective,
  });

  // Replace exact src="..." matches for local ink-asset:// URLs after sanitization so
  // arbitrary data: URIs from user Markdown remain blocked while genuine assets export cleanly.
  for (const [ref, dataUrl] of dataUrlMap.entries()) {
    const escapedRef = ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const attrRe = new RegExp(`(\\ssrc=["'])${escapedRef}(["'])`, 'g');
    html = html.replace(attrRe, (_, prefix, suffix) => `${prefix}${dataUrl}${suffix}`);
  }

  // Note: allow data:image/ in img tags only via post-sanitize substitution above.
  const exported = await writeExportArtifact(filename, html, 'text/html;charset=utf-8', ['html']);

  return { exported, filename };
}

export function triggerPdfPrint() {
  window.print();
}
