import { describe, it, expect } from 'vitest';
import {
  isMarkdownFile,
  isImageFile,
  isFontFile,
  ensureMarkdownExtension,
  sanitizeFilename,
  buildAssetFolderName,
  pickUniqueFilename,
  isSafeUrl,
  countWords,
  countCharacters,
  estimateReadingMinutes,
  slugify,
} from '../packages/shared/src/index.js';

describe('@ink/shared', () => {
  it('recognizes supported file extensions', () => {
    expect(isMarkdownFile('notes.md')).toBe(true);
    expect(isMarkdownFile('draft.MARKDOWN')).toBe(true);
    expect(isMarkdownFile('secret.exe')).toBe(false);
    expect(isImageFile('photo.webp')).toBe(true);
    expect(isImageFile('script.js')).toBe(false);
    expect(isFontFile('Flux Regular.otf')).toBe(true);
    expect(isFontFile('Inter.woff2')).toBe(true);
    expect(isFontFile('archive.zip')).toBe(false);
  });

  it('normalizes markdown extensions and filenames safely', () => {
    expect(ensureMarkdownExtension('Journal')).toBe('Journal.md');
    expect(ensureMarkdownExtension('Journal.markdown')).toBe('Journal.markdown');
    expect(ensureMarkdownExtension('   ')).toBe('Untitled.md');
    expect(sanitizeFilename('a/b:c*d?e"f<g>h|i')).toBe('a-b-c-d-e-f-g-h-i');
    expect(sanitizeFilename('...')).toBe('untitled');
    expect(sanitizeFilename('CON')).toBe('CON-file');
    expect(sanitizeFilename('nul.md')).toBe('nul.md-file');
    expect(buildAssetFolderName('/docs/Project Notes.md')).toBe('Project Notes.assets');
  });

  it('picks collision-safe unique filenames', () => {
    expect(pickUniqueFilename('image.png', [])).toBe('image.png');
    expect(pickUniqueFilename('image.png', ['image.png'])).toBe('image-001.png');
    expect(pickUniqueFilename('image.png', ['IMAGE.PNG', 'image-001.png'])).toBe('image-002.png');
  });

  it('validates safe URL schemes', () => {
    expect(isSafeUrl('https://github.com/fut0r/Ink')).toBe(true);
    expect(isSafeUrl('mailto:user@example.com')).toBe(true);
    expect(isSafeUrl('./images/a.png')).toBe(true);
    expect(isSafeUrl('ink-asset://abc/pic.png')).toBe(true);
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeUrl('//evil.com/path')).toBe(false);
  });

  it('counts words, characters, reading time, and slugs', () => {
    const sample =
      '# Hello World\n\nThis is a **quiet** note with `code` and [link](https://example.com).';
    // Hello World This is a quiet note with code and link = 11 words
    expect(countWords(sample)).toBe(11);
    expect(countWords('')).toBe(0);
    expect(countCharacters('abc')).toBe(3);
    expect(estimateReadingMinutes(440)).toBe(2);
    expect(estimateReadingMinutes(0)).toBe(0);
    expect(slugify('Hello, Quiet World!')).toBe('hello-quiet-world');
  });
});
