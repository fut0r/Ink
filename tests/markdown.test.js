import { describe, it, expect } from 'vitest';
import {
  renderMarkdownSync,
  formatMarkdownImage,
  extractAssetRefs,
  buildStandaloneHtml,
} from '../packages/markdown/src/index.js';

describe('@ink/markdown', () => {
  it('renders headings, GFM tables, task lists, blockquotes, and highlighted code', () => {
    const md = [
      '# Title',
      '',
      '> A quiet quote',
      '',
      '| A | B |',
      '| - | - |',
      '| 1 | 2 |',
      '',
      '- [x] Done',
      '- [ ] Todo',
      '',
      '```js',
      'const x = 42;',
      '```',
    ].join('\n');

    const html = renderMarkdownSync(md);
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<blockquote>');
    expect(html).toContain('<table>');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('hljs-keyword');
  });

  it('blocks XSS scripts, inline event handlers, raw HTML, and javascript: URLs', () => {
    const malicious = [
      '<script>alert("xss")</script>',
      '<img src="x" onerror="alert(1)">',
      '<iframe src="https://evil.example"></iframe>',
      '[click](javascript:alert(1))',
      '![bad](javascript:alert(1))',
    ].join('\n\n');

    const html = renderMarkdownSync(malicious);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).not.toContain('<iframe');
    expect(html).not.toContain('javascript:');
  });

  it('adds noopener noreferrer to external links', () => {
    const html = renderMarkdownSync('[Ink](https://github.com/fut0r/Ink)');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('formats and upgrades image metadata into safe figures and extracts asset refs', () => {
    const snippet = formatMarkdownImage({
      src: 'Project.assets/desk.png',
      alt: 'Writing desk',
      width: 480,
      align: 'center',
      caption: 'Morning light',
    });
    expect(snippet).toBe(
      '![Writing desk](Project.assets/desk.png "width=480|align=center|caption=Morning light")'
    );

    const html = renderMarkdownSync(snippet);
    expect(html).toContain('<figure class="ink-figure" data-align="center">');
    expect(html).toContain('width="480"');
    expect(html).toContain('<figcaption>Morning light</figcaption>');

    expect(extractAssetRefs(`${snippet}\n\n![two](ink-asset://id1/a.png)`)).toEqual([
      'Project.assets/desk.png',
      'ink-asset://id1/a.png',
    ]);
  });

  it('builds standalone HTML with escaped title and sanitized body', () => {
    const html = buildStandaloneHtml({
      title: 'Notes <script>',
      markdown: '# Hello\n\n<script>bad()</script>\n\nParagraph.',
    });
    expect(html).toContain('<title>Notes &lt;script&gt;</title>');
    expect(html).toContain('<h1>Hello</h1>');
    expect(html).not.toContain('<script>bad()</script>');
  });

  it('wraps image paths containing spaces and ignores image syntax inside code blocks', () => {
    const snippet = formatMarkdownImage({
      src: 'My Notes.assets/photo 1.png',
      alt: 'Desk',
    });
    expect(snippet).toBe('![Desk](<My Notes.assets/photo 1.png>)');
    const html = renderMarkdownSync(snippet);
    expect(html).toContain('<img src="My%20Notes.assets/photo%201.png" alt="Desk"');

    const md = [
      '```markdown',
      '![example](not-real.png)',
      '```',
      '',
      'Inline `![also-not-real](skip.png)`',
      '',
      "![single](real-single.png 'caption=hello')",
      '',
      '![spaced](<My Notes.assets/photo 1.png>)',
    ].join('\n');
    expect(extractAssetRefs(md)).toEqual(['real-single.png', 'My Notes.assets/photo 1.png']);
  });

  it('sanitizes CSS values and switches highlight colors for dark theme in HTML export', () => {
    const malicious = {
      scheme: 'light',
      typography: {
        bodyFont: 'serif; } </style><script>alert(1)</script><style> x { font-family: serif',
      },
    };
    const html = buildStandaloneHtml({
      title: 'Safe',
      markdown: 'Hello',
      effective: malicious,
    });
    expect(html).not.toContain('<script>alert(1)</script>');

    const darkHtml = buildStandaloneHtml({
      title: 'Dark',
      markdown: '```js\nconst n = 1;\n```',
      effective: {
        scheme: 'dark',
        colors: {
          background: '#191918',
          paper: '#222220',
          text: '#F0ECE4',
          secondaryText: '#B5AEA2',
          border: '#3A3833',
          accent: '#C39B79',
          heading: '#FAF6EE',
          codeBackground: '#1C1B19',
        },
      },
    });
    expect(darkHtml).toContain('#d99b7c');
  });
});
