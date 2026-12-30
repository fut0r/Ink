---
title: Interface Overview
description: Tour of the Ink workspace, Compact Mode, and Focus Mode.
---

Ink keeps the interface deliberately small so your writing surface stays central. Subtle acrylic blur applies only to toolbars, side panels, and dialogs — never to the writing surface or paper text.

![Ink editor workspace in Classic Paper theme](../../assets/screenshots/classic-paper.png)

## Workspace areas

- **Top bar**: Sidebar toggle, Ink wordmark, document actions (**New**, **Open**, **Save**), clickable document title with dirty indicator, view mode switch (**Write / Split / Read**), theme cycler, **Export**, **Keyboard Shortcuts**, **Compact Mode**, **Focus Mode**, and **Customize** panel toggle.
- **Sidebar**: Smoothly collapses and reveals without reflowing inner labels. Lists local documents, dirty indicators, custom-paper marker, Rename / Close / Delete actions, and recent disk files on desktop.
- **Editor pane**: CodeMirror 6 Markdown editor with a responsive formatting toolbar that wraps cleanly on narrow splits.
- **Preview pane**: Rendered paper sheet displaying sanitized HTML with copy-code buttons, calm image placeholders, organic paper texture, and optional ambient desk lighting around the sheet.
- **Status bar**: Live save state, custom override indicator, word count, character count, reading time, format, and runtime (`Desktop` or `Web · Local`).

## Compact Mode

Enable **Compact Mode** from the top bar button (hidden on tiny screens) or in **Customize → General → Workspace effects**. It slims the top bar, status bar, sidebar width, and outer margins while slightly dimming idle chrome until hovered.

![Ink editor in optional Compact Mode with slimmer toolbars and tighter margins](../../assets/screenshots/compact-mode.png)

## Focus Mode

**Focus Mode** fades the top bar and status bar until hovered and smoothly hides both the sidebar and customization drawer. Press `Escape` to exit.

![Ink editor in distraction-free Focus Mode with faded chrome](../../assets/screenshots/focus-mode.png)

## Motion & reduced-motion support

- Theme changes cross-fade smoothly across chrome and paper surfaces without animating typing or cursor movement.
- Dialogs and settings tabs use lightweight entrance and exit animations.
- All animations and icon hover shifts automatically respect your system's `prefers-reduced-motion` setting.

## Icon system

Ink uses a single license-compatible icon family (**Lucide**, ISC license) across the desktop/web editor, website, and documentation with a unified optical stroke weight (`1.65`) and rounded joins. Apple's restricted SF Symbols assets are intentionally not bundled.
