# Fonts

Ink bundles the following open-source font families locally via `@fontsource` packages so writing works offline without external font requests:

- **Inter** (`@fontsource/inter`) — application interface, menus, labels, and settings.
- **Source Serif 4** (`@fontsource/source-serif-4`) — default writing, Markdown preview, and editorial headings.
- **JetBrains Mono** (`@fontsource/jetbrains-mono`) — code blocks and inline code.

## Brand Display Font: Flux Regular

`assets/fonts/Flux Regular/Flux Regular.otf` is bundled locally as `/fonts/flux-regular.otf` inside the app, website, and documentation builds, and is used via `@font-face` (`font-family: 'Flux'`) for the **Ink.** wordmark, intro headings, and marketing display sections.

> **Licensing note:** The accompanying `readme.html` only notes the Fontsgeek download source and does not include a formal redistribution license text. Ink's `GPL-3.0-only` license applies to Ink's source code, not third-party font files. Please confirm the font license terms for redistribution before publishing release packages.
