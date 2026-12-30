# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in Ink (such as XSS in Markdown rendering, unsafe file path handling, or Tauri capability issues), please report it privately instead of opening a public issue:

- **Email:** `zyadmohamed343@gmail.com`

Include reproduction steps, affected version, and impact if known.

## Security Design

- Markdown rendering disables raw HTML (`allowDangerousHtml: false`) and runs `rehype-sanitize` with an explicit allowlist.
- External links open with `rel="noopener noreferrer"` on web and via `@tauri-apps/plugin-opener` on desktop.
- Tauri desktop uses least-privilege capabilities and validates absolute paths, extensions, and parent-directory traversal in Rust.
- No shell plugin, no telemetry, and no background network requests.
