---
title: Typography Customization
description: Configure fonts and reading rhythm independently for editor, headings, body, code, and UI.
---

Ink bundles four offline font families by default:

- **Inter** for the interface.
- **Source Serif 4** for writing preview and headings.
- **JetBrains Mono** for code blocks and the default editor.
- **Flux Regular** for the **Ink.** brand wordmark and display headings.

![Ink Customize Type tab showing independent font selectors and size sliders](../../assets/screenshots/typography-tab.png)

## Independent font controls

In **Customize → Type**, set fonts separately for:

- Preview body text
- Headings
- Markdown editor
- Code blocks
- Application interface

You can also adjust body font size, editor font size, code font size, font weights, line height, letter spacing, paragraph spacing, heading scale, heading spacing, and text alignment.

## Importing local fonts

Click **Import Font File** to load a `.ttf`, `.otf`, `.woff`, or `.woff2` file (up to 15 MB). Imported fonts are stored locally in IndexedDB and are never uploaded. On browsers supporting the Local Font Access API, a **System Fonts** button appears to read installed fonts with permission.
