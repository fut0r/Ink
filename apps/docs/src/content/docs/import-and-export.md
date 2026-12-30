---
title: Import and Export
description: Export documents to Markdown, standalone HTML, or clean print PDF.
---

Open **Export** from the top bar (or press `Ctrl/Cmd + P` for PDF).

![Ink Export Document modal with frosted acrylic backdrop and export format cards](../../assets/screenshots/export-modal.png)

## Format comparison

| Format                        | Best for                                   | Offline local images                                              |
| :---------------------------- | :----------------------------------------- | :---------------------------------------------------------------- |
| **Markdown (`.md`)**          | Editing in any Markdown tool, Git, backups | Relative path on desktop; warns about `ink-asset://` browser refs |
| **Standalone HTML (`.html`)** | Sharing a single styled paper page         | Embedded automatically as data URIs after sanitization            |
| **PDF / Print**               | Archiving, printing, formal handoffs       | Rendered directly via Ink's clean `@media print` sheet            |

## Markdown (`.md`)

Saves the exact Markdown source. If a browser-stored document contains `ink-asset://` local images, Ink reminds you to use standalone HTML export if you want those images bundled inside a single file.

## Standalone HTML (`.html`)

Exports a clean, self-contained HTML document styled with your current theme colors, fonts, spacing, and syntax highlighting. Browser-stored `ink-asset://` images are embedded automatically as data URIs after Markdown sanitization.

## PDF / Print

Opens the system print dialog using Ink's dedicated `@media print` stylesheet, which hides the top bar, sidebar, editor, drawer, scrim, and status bar and prints only the formatted paper document. Choose **Save as PDF** as your destination printer.
