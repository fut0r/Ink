# Changelog

All notable changes to Ink are documented here.

## 1.0.0 — 2026-12-30

### Added

- Shared Svelte 5 Markdown editor application (`apps/app`) for web and desktop.
- CodeMirror 6 editing engine with syntax highlighting, formatting toolbar, find/replace, undo/redo, drag-and-drop and clipboard paste image insertion.
- Live Markdown preview powered by Remark/Rehype with GFM support, syntax-highlighted code blocks, copy-code buttons, broken-image placeholders, and strict `rehype-sanitize` protection.
- Three built-in themes (**Classic Paper**, **Aged Paper**, **Ink Dark**) plus custom theme creation, duplication, renaming, deletion, and JSON import/export.
- Six-section Page Customization panel (**General**, **Type**, **Colors**, **Paper**, **Layout**, **Advanced**) with global defaults and per-document overrides.
- Local font bundling (`Inter`, `Source Serif 4`, `JetBrains Mono`, and `Flux Regular`) plus local font file import (`.ttf`, `.otf`, `.woff`, `.woff2`).
- Document management with IndexedDB local storage (web), File System Access API support with fallback upload/download, and auto-save.
- Export workflows for Markdown (`.md`), standalone styled HTML (`.html` with embedded local assets), and PDF via clean `@media print` styles.
- Tauri 2 desktop wrapper (`apps/desktop`) with validated Rust file commands, external modification detection, relative `.assets/` image directory storage, and least-privilege capabilities.
- Custom ink bottle & quill SVG brand assets, multi-resolution PNG/ICO/ICNS icons, and Open Graph image.
- Astro marketing website (`apps/website`) and Astro Starlight documentation site (`apps/docs`).
- Unit test suite (Vitest), ESLint, Prettier, GPL-3.0-only license, community files, and GitHub Actions CI/desktop build workflows.
