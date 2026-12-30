import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeHighlight from 'rehype-highlight';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import { isExternalHttpUrl } from '@ink/shared';

function parseImageMeta(title) {
  if (!title || typeof title !== 'string') {
    return { caption: '', width: null, align: null };
  }
  const trimmed = title.trim();
  // Support clean ink metadata syntax in standard Markdown title:
  // "width=480|align=center|caption=My note" or plain "My caption"
  if (!/(?:^|\|)(?:width|align|caption)=/i.test(trimmed)) {
    return { caption: trimmed, width: null, align: null };
  }
  let caption = '';
  let width = null;
  let align = null;
  for (const part of trimmed.split('|')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim().toLowerCase();
    const val = part.slice(eq + 1).trim();
    if (key === 'caption') {
      caption = val;
    } else if (key === 'width') {
      const num = parseInt(val, 10);
      if (Number.isFinite(num) && num >= 40 && num <= 2400) {
        width = num;
      }
    } else if (key === 'align' && ['left', 'center', 'right'].includes(val.toLowerCase())) {
      align = val.toLowerCase();
    }
  }
  return { caption, width, align };
}

function rehypeInkImages() {
  return (tree) => {
    walk(tree, (node, index, parent) => {
      if (node.type === 'element' && node.tagName === 'img') {
        const props = node.properties || {};
        const meta = parseImageMeta(props.title);
        props.loading = 'lazy';
        props.decoding = 'async';
        if (meta.width) {
          props.width = meta.width;
        }
        if (meta.align) {
          props['data-align'] = meta.align;
        }
        if (meta.caption) {
          props.title = meta.caption;
        } else {
          delete props.title;
        }

        // Upgrade standalone paragraph containing only this image to a semantic figure
        if (
          parent &&
          parent.type === 'element' &&
          parent.tagName === 'p' &&
          parent.children.length === 1 &&
          (meta.caption || meta.align || meta.width)
        ) {
          const figChildren = [node];
          if (meta.caption) {
            figChildren.push({
              type: 'element',
              tagName: 'figcaption',
              properties: {},
              children: [{ type: 'text', value: meta.caption }],
            });
          }
          parent.tagName = 'figure';
          parent.properties = {
            className: ['ink-figure'],
            ...(meta.align ? { 'data-align': meta.align } : {}),
          };
          parent.children = figChildren;
        }
      }
    });
  };
}

function rehypeSafeLinks() {
  return (tree) => {
    walk(tree, (node) => {
      if (node.type !== 'element' || node.tagName !== 'a') return;
      const href = String(node.properties?.href || '');
      if (isExternalHttpUrl(href)) {
        node.properties.target = '_blank';
        node.properties.rel = 'noopener noreferrer';
      }
    });
  };
}

function walk(node, visitor, parent = null, index = -1) {
  visitor(node, index, parent);
  if (Array.isArray(node.children)) {
    for (let i = 0; i < node.children.length; i += 1) {
      walk(node.children[i], visitor, node, i);
    }
  }
}

export const INK_SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: Array.from(
    new Set([...(defaultSchema.tagNames || []), 'figure', 'figcaption', 'input'])
  ),
  attributes: {
    ...defaultSchema.attributes,
    code: [['className', /^language-[\w-]+$/, 'hljs']],
    span: [['className', /^hljs(-[\w-]+)*$/]],
    figure: [
      ['className', 'ink-figure'],
      ['data-align', 'left', 'center', 'right'],
    ],
    img: [
      'src',
      'alt',
      'title',
      'width',
      'height',
      'loading',
      'decoding',
      ['data-align', 'left', 'center', 'right'],
    ],
    input: [['type', 'checkbox'], 'checked', 'disabled'],
    a: ['href', 'title', 'target', 'rel'],
    h1: ['id'],
    h2: ['id'],
    h3: ['id'],
    h4: ['id'],
    h5: ['id'],
    h6: ['id'],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: ['http', 'https', 'mailto'],
    src: ['http', 'https', 'ink-asset'],
  },
};

function createProcessor(options = {}) {
  const resolveUrl = typeof options.resolveImageUrl === 'function' ? options.resolveImageUrl : null;

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeHighlight, { detect: false, ignoreMissing: true })
    .use(rehypeInkImages)
    .use(rehypeSanitize, INK_SANITIZE_SCHEMA)
    .use(rehypeSafeLinks);

  if (resolveUrl) {
    processor.use(() => (tree) => {
      walk(tree, (node) => {
        if (
          node.type === 'element' &&
          node.tagName === 'img' &&
          typeof node.properties?.src === 'string'
        ) {
          const rawSrc = node.properties.src;
          const resolved = resolveUrl(rawSrc);
          if (typeof resolved === 'string' && resolved) {
            node.properties.src = resolved;
            node.properties['data-raw-src'] = rawSrc;
          }
        }
      });
    });
  }

  return processor.use(rehypeStringify);
}

const defaultProcessor = createProcessor();

export async function renderMarkdown(source = '', options = {}) {
  const text = typeof source === 'string' ? source : String(source ?? '');
  const processor = options.resolveImageUrl ? createProcessor(options) : defaultProcessor;
  const file = await processor.process(text);
  return String(file);
}

export function renderMarkdownSync(source = '', options = {}) {
  const text = typeof source === 'string' ? source : String(source ?? '');
  const processor = options.resolveImageUrl ? createProcessor(options) : defaultProcessor;
  return String(processor.processSync(text));
}

export function formatMarkdownImage({ src, alt = '', width = null, align = null, caption = '' }) {
  const cleanSrc = String(src || '').trim();
  const formattedSrc =
    /[\s()]/.test(cleanSrc) && !/^<.*>$/.test(cleanSrc) ? `<${cleanSrc}>` : cleanSrc;
  const cleanAlt = String(alt || '')
    .replace(/[\r\n\]]/g, ' ')
    .trim();
  const metaParts = [];
  if (width) {
    const num = parseInt(width, 10);
    if (Number.isFinite(num) && num >= 40 && num <= 2400) {
      metaParts.push(`width=${num}`);
    }
  }
  if (align && ['left', 'center', 'right'].includes(align)) {
    metaParts.push(`align=${align}`);
  }
  if (caption && String(caption).trim()) {
    metaParts.push(`caption=${String(caption).replace(/"/g, "'").replace(/\|/g, ' ')}`);
  }
  if (metaParts.length === 0) {
    return `![${cleanAlt}](${formattedSrc})`;
  }
  if (metaParts.length === 1 && metaParts[0].startsWith('caption=')) {
    return `![${cleanAlt}](${formattedSrc} "${metaParts[0].slice(8)}")`;
  }
  return `![${cleanAlt}](${formattedSrc} "${metaParts.join('|')}")`;
}

export function extractAssetRefs(markdown = '') {
  const refs = new Set();
  const source = String(markdown ?? '');
  if (!source) return [];
  const tree = unified().use(remarkParse).use(remarkGfm).parse(source);
  walk(tree, (node) => {
    if (node.type === 'image' && typeof node.url === 'string' && node.url.trim()) {
      refs.add(node.url.trim());
    }
  });
  return Array.from(refs);
}
