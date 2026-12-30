import { renderMarkdownSync } from './render.js';

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildStandaloneHtml({
  title = 'Untitled',
  markdown = '',
  effective = null,
  resolveImageUrl = null,
}) {
  const bodyHtml = renderMarkdownSync(markdown, resolveImageUrl ? { resolveImageUrl } : {});
  const colors = effective?.colors || {
    background: '#F5F0E6',
    paper: '#FAF7EF',
    text: '#29251F',
    secondaryText: '#71695E',
    border: '#DED5C5',
    accent: '#A76B4E',
    heading: '#1F1B16',
    codeBackground: '#F0EAE0',
  };
  const typo = effective?.typography || {
    bodyFont: "Georgia, 'Times New Roman', serif",
    headingFont: "Georgia, 'Times New Roman', serif",
    codeFont: 'ui-monospace, Consolas, monospace',
    bodyFontSize: 17,
    bodyFontWeight: 400,
    bodyLineHeight: 1.72,
    letterSpacing: 0,
    paragraphSpacing: 1.05,
    headingScale: 1,
    headingWeight: 600,
    headingSpacing: 1.5,
    codeFontSize: 14,
    textAlign: 'left',
  };
  const layout = effective?.layout || {
    pageWidth: 760,
    paddingY: 52,
    paddingX: 56,
  };
  const paper = effective?.paper || {
    borderWidth: 1,
    borderRadius: 3,
  };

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
    .hljs-keyword, .hljs-selector-tag { color: #8c4f37; }
    .hljs-string, .hljs-attr { color: #4a6b4e; }
    .hljs-comment { color: var(--ink-text-muted); font-style: italic; }
    .hljs-number, .hljs-literal { color: #8f5b28; }
    .hljs-title, .hljs-function { color: #4f5f7a; }
    @media print {
      body { background: none; padding: 0; }
      article.paper { border: none; max-width: none; padding: 0; }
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
