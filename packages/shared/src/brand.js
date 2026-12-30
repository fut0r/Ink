export const BRAND = {
  name: 'Ink',
  wordmark: 'Ink.',
  version: '1.0.0',
  tagline: 'A quiet place for your thoughts.',
  secondaryTagline: 'Your Words. Your Paper. Your Ink.',
  repoUrl: 'https://github.com/fut0r/Ink',
  license: 'GPL-3.0-only',
  identifier: 'io.github.futor.ink',
};

export const SUPPORTED_MARKDOWN_EXTENSIONS = ['.md', '.markdown'];
export const SUPPORTED_IMAGE_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
  '.avif',
];
export const SUPPORTED_FONT_EXTENSIONS = ['.ttf', '.otf', '.woff2', '.woff'];

export const WELCOME_DOCUMENT_TITLE = 'Welcome to Ink.md';

export const WELCOME_DOCUMENT_CONTENT = `# Welcome to Ink.

*A quiet place for your thoughts.*

Ink is a local-first Markdown editor designed around the feel of writing on paper. Everything you write stays on your device as ordinary \`.md\` files.

## Getting Started

- Write freely on the left, or switch to **Editor**, **Preview**, or **Split** view from the top bar.
- Open **Customize** to adjust themes, paper texture, margins, page width, and typography for all documents or just this one.
- Press \`Ctrl/Cmd + S\` to save, \`Ctrl/Cmd + B\` for bold, \`Ctrl/Cmd + I\` for italic, and \`Ctrl/Cmd + K\` to insert a link.
- Paste or drag an image directly into the editor to embed it.

> "Your Words. Your Paper. Your Ink."

## A Quick Formatting Sample

| Shortcut | Action |
| :--- | :--- |
| \`Ctrl/Cmd + N\` | New document |
| \`Ctrl/Cmd + O\` | Open Markdown file |
| \`Ctrl/Cmd + S\` | Save document |
| \`Ctrl/Cmd + P\` | Print or export PDF |

\`\`\`js
function greet(name) {
  return \`Welcome, \${name}. Enjoy the quiet.\`;
}
\`\`\`

- [x] Choose a paper tone
- [ ] Write something worth keeping
`;
