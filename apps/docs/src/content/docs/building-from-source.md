---
title: Building from Source
description: Build Ink web, website, docs, and Tauri 2 desktop packages.
---

## Prerequisites

- **Node.js 20+** and **npm 10+**
- For **desktop** builds:
  - **Rust** (`rustup default stable`)
  - **Windows**: Visual Studio Build Tools with _Desktop development with C++_ + WebView2 (preinstalled on Windows 11).
  - **macOS**: Xcode Command Line Tools (`xcode-select --install`).
  - **Linux (Debian/Ubuntu)**:
    ```bash
    sudo apt-get install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
    ```

## Commands

```bash
npm install

# Run automated unit tests
npm test

# Lint and format check
npm run lint
npm run format:check

# Build web app, website, and docs
npm run build:app
npm run build:website
npm run build:docs

# Build native desktop app (requires Rust + OS SDK)
npm run build:desktop
```

See `.github/workflows/desktop.yml` for cross-platform CI packaging on Windows, macOS, and Linux.
