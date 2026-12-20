# Clip

**More screenshots. Fewer attachments.**

Clip is a free, open-source visual clipboard for AI workflows. Paste screenshots and visual references, let smart auto-arrangement build a collage, make manual adjustments or annotations as needed, and copy the entire composition with one click.

Designed to make visual communication with AI assistants and coding agents faster and more economical by consolidating references into fewer attachments and reducing repetitive explanation.

## Why Clip?

Clip began after an image attachment limit interrupted an AI-assisted workflow. Instead of uploading every screenshot separately, Clip combines them into a single image that can be pasted directly into a conversation.

One composition can carry multiple screenshots, labels, comments, arrows, highlights and redacted details. This helps conserve attachment slots and organize the visual context supplied to AI tools. **Actual image-token savings depend on the receiving model and how it processes image resolution.**

## Workflow

1. **Copy** screenshots or visual references with **Ctrl + C**.
2. **Paste** them into Clip with **Ctrl + V**, or drag and drop image files.
3. **Arrange** automatically using **Auto arrange**, or manually move, resize and align images.
4. **Annotate** with text comments, arrows, rectangles, ellipses, freehand marks or pixelation when needed.
5. **Copy image** once to copy the whole collage/composition to the clipboard.
6. **Return to your AI agent** and press **Ctrl + V**.

**Multiple screenshots. One composition. One attachment.**

## Features

- Smart auto-arrangement that evaluates multiple two-dimensional layouts
- Manual repositioning, resizing, zoom and pan
- Multi-object selection, marquee selection and proportional group transforms
- Alignment snapping and equal-spacing guides
- Text comments, arrows, rectangles, ellipses and freehand annotations
- Pixelation to obscure visual details
- Browser-local workspace history and session restoration
- Undo, redo and configurable image labels
- High-resolution PNG export and one-click clipboard copying
- No account or backend required for image processing

## Shortcuts

| Shortcut | Action |
| --- | --- |
| **Ctrl + V** | Paste an image from the clipboard |
| **Ctrl + A** | Select all objects |
| **Shift + click** | Extend or reduce the current selection |
| **Esc** | Clear selection |
| **V / A / T / R / O / P / B** | Select / Arrow / Text / Rectangle / Ellipse / Pen / Pixelate |
| **F** | Fit composition to the viewport |
| **Space + drag** | Pan around the canvas |
| **Ctrl + Z** | Undo |
| **Ctrl + Shift + Z** | Redo |
| **Ctrl + N** | New workspace |
| **Delete** | Remove selected objects |

Use the **Copy image** button to copy the full composition, then paste it into the target AI tool. PNG export is available separately.

## Run locally

Requires a current Node.js installation.

```bash
npm install
npm run dev
```

Build and preview:

```bash
npm run build
npm run preview
```

The application uses TypeScript, Vite, the Canvas API and IndexedDB. Clipboard image export requires browser support and a secure context, such as HTTPS or localhost. Recent workspaces remain in the browser's local storage unless cleared.

## Roadmap

If laziness doesn't prevail, a standalone npm CLI will follow, enabling AI agents to compose, annotate and export browser screenshots, local images and visual references programmatically.

Instead of spending hundreds of tokens generating disposable image composition scripts, agents could execute a single predefined command.

The goal is bidirectional visual communication between humans and AI agents, with fewer attachments, lower token consumption and faster feedback loops.

## License

[MIT](LICENSE). Copyright © 2026 **Pax Red / VRSM Labs**.

Clip is developed by [VRSM Labs](https://vrsm.eu).
