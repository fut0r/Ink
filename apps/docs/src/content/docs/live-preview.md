---
title: Live Preview
description: How Ink renders and sanitizes Markdown.
---

The live preview uses **Remark** (`remark-parse`, `remark-gfm`) and **Rehype** (`remark-rehype`, `rehype-highlight`, `rehype-sanitize`, `rehype-stringify`).

## Security

- Raw HTML inside Markdown is disabled (`allowDangerousHtml: false`).
- `rehype-sanitize` runs with an explicit allowlist covering semantic text elements, tables, task checkboxes, safe figures/images, and syntax highlight classes.
- Unsafe URL schemes such as `javascript:` and `vbscript:` are stripped.
- External `http`/`https` links include `target="_blank" rel="noopener noreferrer"` and open via Tauri's opener plugin on desktop.

## Code blocks & images

- Fenced code blocks display a **Copy** button on hover/focus.
- Broken or unreachable images display a calm placeholder with the image's alt text.
- Editor and preview scroll synchronization is enabled by default in Split view.

![Rendered live preview in Ink Dark theme](../../assets/screenshots/ink-dark.png)
