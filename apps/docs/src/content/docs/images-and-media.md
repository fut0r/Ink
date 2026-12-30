---
title: Images and Media
description: Add local or external images safely using standard Markdown.
---

Ink supports four ways to add images:

1. Click the image button in the editor toolbar and choose a local file.
2. Drag and drop an image file directly onto the editor.
3. Paste an image from your clipboard (`Ctrl/Cmd + V`).
4. Enter an external `http://` or `https://` URL in the Insert Image dialog.

## Optional formatting metadata

Plain images use standard Markdown syntax:

```markdown
![Morning desk](Project.assets/desk.png)
```

When you specify width, alignment, or caption in the Insert Image dialog, Ink encodes them in the standard Markdown title attribute so the file remains readable in any Markdown editor:

```markdown
![Morning desk](Project.assets/desk.png 'width=480|align=center|caption=Morning light')
```

## Storage behavior

- **Desktop (saved files)**: Images are copied to a sibling `<DocumentName>.assets/` folder using collision-safe filenames and inserted as relative paths.
- **Web (and unsaved desktop notes)**: Images are stored locally in IndexedDB and referenced via `ink-asset://` URLs. Exporting to **HTML** embeds them as data URIs so the exported file stays self-contained.
- **External URLs**: Stay external links and contact third-party servers when displayed in preview. Ink never uploads your images automatically.
