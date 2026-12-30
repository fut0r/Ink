---
title: Installation
description: How to run Ink in the browser or build the desktop app.
---

Ink 1.0.0 is distributed as source code in the [GitHub repository](https://github.com/fut0r/Ink). Prebuilt desktop installers are produced by the repository's GitHub Actions workflow when a release tag is pushed.

## Browser version (Quickest)

Requires Node.js 20+ and npm:

```bash
git clone https://github.com/fut0r/Ink.git
cd Ink
npm install
npm run dev
```

Open `http://localhost:5173`. To build static files for offline hosting:

```bash
npm run build:app
```

## Desktop version

See [Building from Source](/building-from-source/) for Rust and platform-specific Tauri 2 prerequisites (Windows, macOS, Linux).
