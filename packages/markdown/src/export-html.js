import { renderMarkdownSync } from './render.js';

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeHex(value, fallback) {
  return typeof value === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim())
    ? value.trim()
    : fallback;
}

function safeCssFont(value, fallback) {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[;{}<>\\/\n\r]/g, '').trim();
  return cleaned || fallback;
}

function safeCssNum(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function isDarkHex(hex) {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value;
  const num = parseInt(full, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 0.35;
}

export function buildStandaloneHtml({
  title = 'Untitled',
  markdown = '',
  effective = null,
  resolveImageUrl = null,
}) {
  const bodyHtml = renderMarkdownSync(markdown, resolveImageUrl ? { resolveImageUrl } : {});
  const rawColors = effective?.colors || {};
  const colors = {
    background: safeHex(rawColors.background, '#F5F0E6'),
    paper: safeHex(rawColors.paper, '#FAF7EF'),
    text: safeHex(rawColors.text, '#29251F'),
    secondaryText: safeHex(rawColors.secondaryText, '#71695E'),
    border: safeHex(rawColors.border, '#DED5C5'),
    accent: safeHex(rawColors.accent, '#A76B4E'),
    heading: safeHex(rawColors.heading, '#1F1B16'),
    codeBackground: safeHex(rawColors.codeBackground, '#F0EAE0'),
  };
  const rawTypo = effective?.typography || {};
  const allowedAlign = ['left', 'justify', 'center'];
  const typo = {
    bodyFont: safeCssFont(rawTypo.bodyFont, "Georgia, 'Times New Roman', serif"),
    headingFont: safeCssFont(rawTypo.headingFont, "Georgia, 'Times New Roman', serif"),
    codeFont: safeCssFont(rawTypo.codeFont, 'ui-monospace, Consolas, monospace'),
    bodyFontSize: safeCssNum(rawTypo.bodyFontSize, 11, 36, 17),
    bodyFontWeight: safeCssNum(rawTypo.bodyFontWeight, 300, 800, 400),
    bodyLineHeight: safeCssNum(rawTypo.bodyLineHeight, 1.1, 3, 1.72),
    letterSpacing: safeCssNum(rawTypo.letterSpacing, -0.06, 0.2, 0),
    paragraphSpacing: safeCssNum(rawTypo.paragraphSpacing, 0.2, 3, 1.05),
    headingScale: safeCssNum(rawTypo.headingScale, 0.7, 1.8, 1),
    headingWeight: safeCssNum(rawTypo.headingWeight, 300, 900, 600),
    headingSpacing: safeCssNum(rawTypo.headingSpacing, 0.4, 3, 1.5),
    codeFontSize: safeCssNum(rawTypo.codeFontSize, 10, 28, 14),
    textAlign: allowedAlign.includes(rawTypo.textAlign) ? rawTypo.textAlign : 'left',
  };
  const rawLayout = effective?.layout || {};
  const layout = {
    pageWidth: safeCssNum(rawLayout.pageWidth, 400, 1600, 760),
    paddingY: safeCssNum(rawLayout.paddingY, 12, 160, 52),
    paddingX: safeCssNum(rawLayout.paddingX, 12, 160, 56),
  };
  const rawPaper = effective?.paper || {};
  const paper = {
    borderWidth: safeCssNum(rawPaper.borderWidth, 0, 4, 1),
    borderRadius: safeCssNum(rawPaper.borderRadius, 0, 16, 3),
    opacity: safeCssNum(rawPaper.opacity, 0.5, 1, 1),
  };
  const dark = effective?.scheme ? effective.scheme === 'dark' : isDarkHex(colors.paper);
  const hljsCss = dark
    ? `.hljs-keyword, .hljs-selector-tag { color: #d99b7c; }
    .hljs-string, .hljs-attr, .hljs-addition { color: #9fc09e; }
    .hljs-comment, .hljs-quote { color: var(--ink-text-muted); font-style: italic; }
    .hljs-number, .hljs-literal, .hljs-symbol { color: #dcb47b; }
    .hljs-title, .hljs-section, .hljs-function { color: #9cb2d1; }
    .hljs-deletion { color: #d98377; }`
    : `.hljs-keyword, .hljs-selector-tag { color: #8c4f37; }
    .hljs-string, .hljs-attr, .hljs-addition { color: #416546; }
    .hljs-comment, .hljs-quote { color: var(--ink-text-muted); font-style: italic; }
    .hljs-number, .hljs-literal, .hljs-symbol { color: #8a5620; }
    .hljs-title, .hljs-section, .hljs-function { color: #465878; }
    .hljs-deletion { color: #9b372b; }`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      --ink-bg: ${colors.background};
      --ink-paper: ${colors.paper};
      --ink-text: ${colors.text};
      --ink-text-muted: ${colors.secondaryText};
      --ink-border: ${colors.border};
      --ink-accent: ${colors.accent};
      --ink-heading: ${colors.heading};
      --ink-code-bg: ${colors.codeBackground};
      --ink-font-body: ${typo.bodyFont};
      --ink-font-heading: ${typo.headingFont};
      --ink-font-code: ${typo.codeFont};
      --ink-body-font-size: ${typo.bodyFontSize}px;
      --ink-body-font-weight: ${typo.bodyFontWeight};
      --ink-body-line-height: ${typo.bodyLineHeight};
      --ink-body-letter-spacing: ${typo.letterSpacing}em;
      --ink-paragraph-spacing: ${typo.paragraphSpacing}em;
      --ink-heading-scale: ${typo.headingScale};
      --ink-heading-weight: ${typo.headingWeight};
      --ink-heading-spacing: ${typo.headingSpacing}em;
      --ink-code-font-size: ${typo.codeFontSize}px;
      --ink-text-align: ${typo.textAlign};
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px 20px;
      background: var(--ink-bg);
      color: var(--ink-text);
      font-family: var(--ink-font-body);
    }
    article.paper {
      max-width: ${layout.pageWidth}px;
      margin: 0 auto;
      padding: ${layout.paddingY}px ${layout.paddingX}px;
      background: var(--ink-paper);
      opacity: ${paper.opacity};
      border: ${paper.borderWidth}px solid var(--ink-border);
      border-radius: ${paper.borderRadius}px;
      font-size: var(--ink-body-font-size);
      font-weight: var(--ink-body-font-weight);
      line-height: var(--ink-body-line-height);
      letter-spacing: var(--ink-body-letter-spacing);
      text-align: var(--ink-text-align);
    }
    h1, h2, h3, h4, h5, h6 {
      font-family: var(--ink-font-heading);
      font-weight: var(--ink-heading-weight);
      color: var(--ink-heading);
      line-height: 1.25;
      margin: var(--ink-heading-spacing) 0 0.55em;
    }
    article.paper > h1:first-child,
    article.paper > h2:first-child { margin-top: 0; }
    h1 { font-size: calc(2.1em * var(--ink-heading-scale)); }
    h2 { font-size: calc(1.55em * var(--ink-heading-scale)); }
    h3 { font-size: calc(1.25em * var(--ink-heading-scale)); }
    p, ul, ol, blockquote, pre, table, figure { margin: 0 0 var(--ink-paragraph-spacing); }
    a { color: var(--ink-accent); text-decoration-thickness: 1px; text-underline-offset: 2px; }
    blockquote {
      margin-left: 0;
      padding: 0.25em 0 0.25em 1.2em;
      border-left: 3px solid var(--ink-accent);
      color: var(--ink-text-muted);
      font-style: italic;
    }
    code {
      font-family: var(--ink-font-code);
      font-size: 0.88em;
      background: var(--ink-code-bg);
      padding: 0.14em 0.36em;
      border-radius: 3px;
    }
    pre {
      background: var(--ink-code-bg);
      border: 1px solid var(--ink-border);
      border-radius: 4px;
      padding: 1em 1.2em;
      overflow-x: auto;
      line-height: 1.55;
    }
    pre code { background: none; padding: 0; font-size: var(--ink-code-font-size); }
    table { width: 100%; border-collapse: collapse; }
    th, td {
      padding: 0.55em 0.75em;
      border: 1px solid var(--ink-border);
      text-align: left;
    }
    th { background: var(--ink-code-bg); font-weight: 600; }
    hr { border: none; border-top: 1px solid var(--ink-border); margin: 2em 0; }
    img { max-width: 100%; height: auto; border-radius: 3px; }
    figure.ink-figure { margin: 1.4em 0; }
    figure.ink-figure[data-align='center'] { text-align: center; }
    figure.ink-figure[data-align='right'] { text-align: right; }
    figcaption { font-size: 0.88em; color: var(--ink-text-muted); margin-top: 0.5em; }
    ul.contains-task-list { list-style: none; padding-left: 0.2em; }
    ${hljsCss}
    @media print {
      body { background: none; padding: 0; }
      article.paper { border: none; max-width: none; padding: 0; opacity: 1; }
    }
  </style>
</head>
<body>
  <article class="paper">
    ${bodyHtml}
  </article>
</body>
</html>
`;
}
