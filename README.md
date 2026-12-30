# Ink

<p align="center">
  <img src="assets/branding/favicon.svg" alt="Ink logo" width="96" height="96">
</p>

**A quiet place for your thoughts.**

Ink is an open-source Markdown editor built around a simple idea: writing should feel comfortable.

It combines a familiar Markdown workflow with a paper-inspired interface, customizable themes, and local document storage. Your documents stay on your device as regular Markdown files. No account or cloud service is required.

![Ink editor in Classic Paper theme](assets/screenshots/classic-paper.png)

## Features

- **Writing modes** — Switch between Write, Split, Read, and Focus modes.
- **Markdown preview** — Live rendering with tables, task lists, syntax highlighting, and sanitized HTML.
- **Themes** — Classic Paper, Aged Paper, and Ink Dark, with support for creating and importing custom themes.
- **Paper customization** — Adjust textures, dimensions, margins, spacing, borders, and page layout.
- **Typography** — Configure fonts independently for the interface, editor, headings, preview, and code.
- **Document settings** — Set individual themes, colors, typography, and layout options for each document.
- **Images** — Add images using the file picker, drag and drop, clipboard paste, or external URLs.
- **Export** — Save Markdown files, export styled HTML, or print documents to PDF.

## Platforms

| Platform | Storage | Status |
|---|---|---|
| Web | IndexedDB | Available for local use |
| Windows | Local files | Tauri desktop build configured |
| macOS | Local files | Tauri desktop build configured |
| Linux | Local files | Tauri desktop build configured |

The web version stores documents, images, themes, and imported fonts in IndexedDB. The desktop version uses local document files and stores document images in a sibling `.assets` directory.

Desktop builds require the appropriate native development tools for each operating system.

## Technology

- **Application:** Svelte 5, JavaScript, Vite
- **Editor:** CodeMirror 6
- **Markdown:** Remark, Rehype, GitHub Flavored Markdown
- **Components:** Bits UI
- **Desktop:** Tauri 2 and Rust
- **Website:** Astro
- **Documentation:** Astro Starlight
- **Styling:** CSS

## Project Structure

```text
Ink/
├── apps/
│   ├── app/          # Web application and shared editor
│   ├── desktop/      # Tauri desktop application
│   ├── website/      # Main website
│   └── docs/         # Documentation
├── packages/
│   ├── shared/       # Shared utilities
│   ├── themes/       # Built-in themes and design tokens
│   ├── customization/ # Theme and layout customization
│   └── markdown/     # Markdown processing and HTML export
├── assets/
│   ├── branding/
│   ├── fonts/
│   └── screenshots/
├── scripts/
├── tests/
└── .github/
```

## Getting Started

### Requirements

- Node.js 20 or newer
- npm 10 or newer

### Installation

```bash
git clone https://github.com/fut0r/Ink.git
cd Ink
npm install
```

### Development

Run the editor:

```bash
npm run dev
```

Run the website:

```bash
npm run dev:website
```

Run the documentation:

```bash
npm run dev:docs
```

Run the desktop application:

```bash
npm run dev:desktop
```

## Build & Test

Build the web application, website, and documentation:

```bash
npm run build
```

Build individual projects:

```bash
npm run build:app
npm run build:website
npm run build:docs
```

Build the desktop application:

```bash
npm run build:desktop
```

Run the test suite:

```bash
npm test
```

Check code quality and formatting:

```bash
npm run lint
npm run format:check
```

## Privacy

Ink does not require an account and does not include analytics or telemetry.

Documents are stored locally. Ink does not automatically upload your files to a remote server.

External network requests may occur when you load an external image or open an external link.

## Contributing

Contributions are welcome. Before submitting a change, please read:

- [Contributing Guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)

## License

Ink is licensed under the [GNU General Public License v3.0](LICENSE).

Third-party dependencies and bundled fonts retain their respective licenses. See [assets/fonts/README.md](assets/fonts/README.md) for font licensing information.

## Creator

Made by [Zyad Mohamed](https://github.com/fut0r).
