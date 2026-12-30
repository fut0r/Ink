# Ink.

![Ink logo](assets/branding/favicon.svg)

**A quiet place for your thoughts.**

_Your Words. Your Paper. Your Ink._

Ink is an open-source, local-first Markdown editor built around a calm, paper-inspired writing experience. Documents remain ordinary `.md` and `.markdown` files on your device — no accounts, no telemetry, and no cloud backend required.

![Ink editor in Classic Paper theme](assets/screenshots/classic-paper.png)

## Features

- **Distraction-free writing** — CodeMirror 6 editor with Write, Split, Read, and Focus modes.
- **Live sanitized preview** — Real-time Markdown rendering via Remark, Rehype, GFM tables, task lists, syntax-highlighted code blocks with copy buttons, and strict `rehype-sanitize` XSS protection.
- **Built-in themes** — Classic Paper (default), Aged Paper, and Ink Dark, plus custom theme creation, duplication, renaming, deletion, and JSON import/export.
- **Paper-inspired customization** — Customize paper texture (grain, laid, dots, ruled), intensity, opacity, width, margins, padding, border, radius, shadow, and continuous or paginated layouts.
- **Independent typography** — Set fonts separately for UI, editor, preview body, headings, and code. Bundled offline fonts (`Inter`, `Source Serif 4`, `JetBrains Mono`, `Flux Regular`) plus local `.ttf`/`.otf`/`.woff`/`.woff2` font imports.
- **Global & per-document overrides** — Override theme, colors, paper, typography, or layout for a single document without affecting others.
- **Images & media** — Insert via file picker, drag-and-drop, clipboard paste, or external URL with alt text, caption, width, and alignment. Desktop stores images in a sibling `<Document>.assets/` folder; web stores them in IndexedDB.
- **Exports** — Export as `.md`, standalone styled `.html` (with embedded local images), or PDF via Ink's clean print stylesheet.
- **Privacy-first** — Zero analytics, zero tracking, zero automatic uploads. Works offline.

## Technology Stack

- **Main application** (`apps/app`): Svelte 5, JavaScript, Vite, Bits UI, CodeMirror 6, Remark/Rehype, Vanilla CSS
- **Desktop wrapper** (`apps/desktop`): Tauri 2 (Rust) using the same Svelte frontend
- **Website** (`apps/website`): Astro, Vanilla CSS, shared design tokens
- **Documentation** (`apps/docs`): Astro Starlight
- **Shared packages** (`packages/`): `shared`, `themes`, `customization`, `markdown`

## Repository Structure

```text
ink/
├── apps/
│   ├── app/          # Shared Svelte 5 editor application (Web & Desktop frontend)
│   ├── desktop/      # Tauri 2 native desktop wrapper (Rust)
│   ├── website/      # Astro marketing website
│   └── docs/         # Astro Starlight documentation
├── packages/
│   ├── shared/       # Brand constants, file/URL safety helpers, text metrics
│   ├── themes/       # Built-in themes, CSS tokens, paper textures
│   ├── customization/# Defaults, inheritance merge, CSS variable mapping
│   └── markdown/     # Remark/Rehype + rehype-sanitize pipeline & HTML export
├── assets/
│   ├── branding/     # Custom SVG logo set, PNGs, ICO, ICNS, Open Graph image
│   ├── fonts/        # Flux Regular font asset & font documentation
│   └── screenshots/  # Captured screenshots of the running application
├── scripts/          # Asset generation & screenshot capture scripts
├── tests/            # Vitest unit tests
└── .github/          # CI, desktop packaging workflows, issue/PR templates
```

## Running Locally

Requires **Node.js 20+** and **npm 10+**:

```bash
git clone https://github.com/fut0r/Ink.git
cd Ink
npm install

# Run the editor in your browser
npm run dev

# Run the marketing website
npm run dev:website

# Run the documentation site
npm run dev:docs
```

## Building & Testing

```bash
# Unit tests
npm test

# Lint & formatting checks
npm run lint
npm run format:check

# Production builds (web app, website, docs)
npm run build

# Native desktop build (requires Rust + OS SDK)
npm run build:desktop
```

## Platform Availability

- **Web**: Ready to run and build locally (`npm run build:app`). Persists notes, images, custom themes, and imported fonts locally in `IndexedDB`.
- **Desktop (Windows, macOS, Linux)**: Configured with Tauri 2 and least-privilege capabilities. Cross-platform builds require Rust and native OS toolchains (`MSVC + C++ Build Tools` on Windows, `Xcode CLT` on macOS, `WebKitGTK` on Linux). See `.github/workflows/desktop.yml`.

## Privacy

Ink collects no telemetry, analytics, or user data and requires no account. External network requests happen only when a document loads an external `http://`/`https://` image URL or when you open an external link.

## Licensing

Ink's source code is licensed under **GPL-3.0-only** — see [LICENSE](LICENSE).

Third-party npm/Cargo dependencies retain their own respective licenses. See [assets/fonts/README.md](assets/fonts/README.md) for bundled font licensing notes (including `Flux Regular`).

### Icon System

All UI icons across the app, website, and documentation use a single license-compatible family ([Lucide](https://lucide.dev), ISC license) with unified optical stroke weight (`1.65`), rounded caps/joins, and SF-Symbols-inspired restraint. Apple's proprietary SF Symbols assets are intentionally not bundled. The custom Ink bottle-and-quill logo remains original artwork.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

# Creator

Ink is made by **Zyad Mohamed (fut0r)** <https://fut0r.arabdev.site> <https://github.com/fut0r> `fut0r@ornyx.org`
