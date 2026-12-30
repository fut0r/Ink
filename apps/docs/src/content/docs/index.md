---
title: Introduction
description: A quiet, local-first, paper-inspired Markdown writing application.
---

**Ink** is an open-source Markdown editor built around a calm, paper-inspired writing experience.

Your documents stay ordinary `.md` and `.markdown` files on your device. No account, no cloud sync requirement, and no telemetry.

![Ink editor open in Classic Paper theme](/screenshots/classic-paper.png)

## Principles

1. **Simplicity** — Keep the default writing screen quiet and uncluttered.
2. **Freedom** — Customize fonts, paper colors, texture, spacing, and layout globally or per document.
3. **Privacy** — Zero tracking, analytics, or automatic uploads.
4. **Local-first** — Write offline on desktop or in the browser.
5. **Open source** — Released under GPL-3.0-only.

## Architecture

Ink uses one shared Svelte 5 application (`apps/app`) packaged both as a web application and as a Tauri 2 desktop app (`apps/desktop`).
