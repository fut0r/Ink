---
title: Desktop vs Web
description: Differences between the Tauri desktop app and browser version.
---

Both versions run the exact same Svelte 5 application (`apps/app`). Only the file storage adapter changes.

| Capability                      | Desktop (Tauri 2)                       | Web Browser                                                          |
| :------------------------------ | :-------------------------------------- | :------------------------------------------------------------------- |
| Markdown editor & preview       | Full                                    | Full                                                                 |
| Paper & theme customization     | Full                                    | Full                                                                 |
| Offline operation               | Built-in                                | IndexedDB + Service Worker                                           |
| Direct disk `.md` files         | Native dialogs & Rust commands          | File System Access API (where supported) or upload/download fallback |
| External modification detection | Yes (mtime check)                       | No                                                                   |
| Local image storage             | `<Doc>.assets/` relative folder         | IndexedDB (`ink-asset://`)                                           |
| Recent disk files               | Yes                                     | Stored in IndexedDB document list                                    |
| External links                  | Native system browser (`plugin-opener`) | New tab (`noopener noreferrer`)                                      |
