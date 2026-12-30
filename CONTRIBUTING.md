# Contributing to Ink

Thank you for helping improve Ink. Keep changes small, focused, and faithful to Ink's core principle: **simplicity above feature count**.

## Development Setup

```bash
npm install
npm run dev
```

## Guidelines

- Use **JavaScript** (not TypeScript) across apps and packages.
- Use **Vanilla CSS** with shared design tokens from `packages/themes/src/tokens.css`.
- Do not add analytics, telemetry, tracking, or unnecessary backends/dependencies.
- Keep Markdown source as the authoritative document format.
- Never weaken Markdown HTML sanitization (`rehype-sanitize`).
- Add or update Vitest tests when changing shared packages or rendering logic.

## Before Opening a Pull Request

```bash
npm test
npm run lint
npm run format:check
npm run build
```

Describe what you changed, why, and how you tested it.
