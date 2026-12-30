---
title: Creating Documents
description: Create, open, rename, save, and manage Markdown files.
---

Ink works with standard `.md` and `.markdown` files.

- **New**: Click **New** or press `Ctrl/Cmd + N`.
- **Open**: Click **Open** or press `Ctrl/Cmd + O`. On desktop, Ink uses the native file dialog. On the web, it uses the File System Access API when available and falls back to file upload.
- **Save / Save As**: `Ctrl/Cmd + S` saves changes; `Ctrl/Cmd + Shift + S` opens Save As.
- **Auto-save**: Local edits auto-save after a configurable debounce delay (default `0.9s`, adjustable in **Customize → Advanced**).
- **External changes**: On desktop, Ink checks the file's modification timestamp before saving and on window focus so it does not silently overwrite changes made in another editor.
- **Unsaved changes**: Dirty documents show an accent dot next to the title, and Ink warns before closing a dirty file or leaving the page.
