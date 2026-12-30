---
title: Privacy and Local Storage
description: How Ink protects your writing and documents.
---

Ink is built around privacy-first, local-first design:

- **No tracking, analytics, or telemetry.**
- **No accounts, login, or cloud backend.**
- **No automatic uploads** of documents, images, or imported fonts.
- **Bundled fonts** (`Inter`, `Source Serif 4`, `JetBrains Mono`, `Flux Regular`) load locally with no external CDN requests.

## When network requests can happen

Ink only makes an external request when you explicitly ask it to:

1. Displaying a document that embeds an external `http://` or `https://` image URL (which contacts that image's host).
2. Clicking an external link in the preview pane (opens in your browser).

## Browser storage note

In the web version, documents, preferences, custom themes, imported fonts, and local images are stored in your browser's `IndexedDB` (`ink-local-db`). Clearing site data in your browser will erase local browser-only notes, so export important `.md` files regularly or use the desktop version.
