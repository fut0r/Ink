---
title: Troubleshooting
description: Common issues and how to resolve them.
---

### A local image shows “Image unavailable”

- On **desktop**, verify the relative folder (`<DocumentName>.assets/`) sits next to the `.md` file and the filename matches.
- On the **web**, `ink-asset://` references only resolve in the browser profile where the image was inserted.

### System fonts button does not appear

The Local Font Access API (`window.queryLocalFonts`) is only supported in certain Chromium-based desktop browsers. You can always import `.ttf`, `.otf`, `.woff`, or `.woff2` files directly in **Customize → Type**.

### Desktop file shows “Modified externally”

Another program edited the file after Ink opened or saved it. Confirm whether to overwrite, or reopen the file to load the newer disk version.

### PDF output is blank or shows UI elements

Make sure you use Ink's **Export → PDF / Print** or `Ctrl/Cmd + P` when a document is open. If you were in Write-only mode, Ink switches to Split mode briefly so the preview pane is available for printing.
