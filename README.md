<h1 align="center">Clip</h1>

<p align="center"><strong>More screenshots. Fewer attachments.</strong></p>

<p align="center">
  <a href="https://github.com/px6/clip-vrsm/releases/latest"><img src="https://img.shields.io/github/v/release/px6/clip-vrsm?style=flat-square" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/px6/clip-vrsm?style=flat-square" alt="License"></a>
  <img src="https://img.shields.io/badge/platform-browser-gray?style=flat-square" alt="Platform: browser">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/processing-local-43845B?style=flat-square" alt="Local processing">
</p>

Clip is a free, open-source visual clipboard for AI workflows. Paste screenshots and visual references, let smart auto-arrangement build a collage, make manual adjustments or annotations as needed, and copy the entire composition with one click.

Designed to make visual communication with AI assistants and coding agents faster and more economical by consolidating references into fewer attachments and reducing repetitive explanation.

## Demo

![Clip workflow demonstration](media/demo-readme.webp)

*Capture UI issues, combine and annotate screenshots in Clip, then share the entire composition with an AI assistant as a single image.*

## Showcase

<table>
  <tr>
    <td width="50%" valign="top"><img src="media/visual-research.jpg" alt="Visual research board with historical artifacts" width="100%"></td>
    <td width="50%" valign="top"><img src="media/ui-feedback.jpg" alt="Annotated interface screenshots" width="100%"></td>
  </tr>
  <tr>
    <td valign="top"><strong>Visual research</strong><br>Organize visual references for research.</td>
    <td valign="top"><strong>UI feedback</strong><br>Annotate screenshots to communicate feedback.</td>
  </tr>
  <tr>
    <td valign="top"><img src="media/image-composition.jpg" alt="Automatically arranged animal reference images" width="100%"></td>
    <td valign="top"><img src="media/investigation-board.jpg" alt="Illustrative investigation board with connected references" width="100%"></td>
  </tr>
  <tr>
    <td valign="top"><strong>Image composition</strong><br>Arrange images into a single composition.</td>
    <td valign="top"><strong>Investigation board</strong><br>Connect references and map relationships.</td>
  </tr>
</table>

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

### Interface and workspace history

<table>
  <tr>
    <td width="50%" align="center" valign="top"><img src="media/annotation-toolbar.jpg" alt="Annotation toolbar" height="280"></td>
    <td width="50%" align="center" valign="top"><img src="media/workspace-history.jpg" alt="Recent workspace history" height="280"></td>
  </tr>
  <tr>
    <td valign="top"><strong>Annotation tools</strong><br>Draw, annotate and pixelate directly on the canvas.</td>
    <td valign="top"><strong>Workspace history</strong><br>Restore recent compositions from local previews.</td>
  </tr>
</table>




### Keyboard shortcuts

**Editing**<br>
`Ctrl+V` Paste / `Ctrl+A` Select all<br>
`Ctrl+Shift+C` Copy composite to clipboard<br>
`Shift+click` Multi-select / `Esc` Deselect<br>
`Ctrl+Z` Undo / `Ctrl+Shift+Z` Redo<br>
`Delete` Remove / `Ctrl+N` New workspace

**Tools**<br>
`V` Select / `A` Arrow / `T` Text<br>
`R` Rectangle / `O` Ellipse / `P` Pen / `B` Pixelate

You can also copy the entire composition using the **Copy** button in the top-right corner.

**Navigation**<br>
`F` Fit / `Space+drag` Pan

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

## CLIP CLI

CLIP CLI is now available on npm, enabling AI agents to compose, annotate, transform and export screenshots, local images and visual references programmatically.

Instead of generating disposable image composition scripts, agents can use a dedicated CLI or JavaScript API.

```sh
npm install -D vrsm-clip
```

The goal remains bidirectional visual communication between humans and AI agents, with fewer attachments, potentially lower token consumption and faster feedback loops.

[npm](https://www.npmjs.com/package/vrsm-clip) · [GitHub](https://github.com/px6/clip-cli) · [Documentation](https://clip.vrsm.cc/developers/)

## License

[MIT](LICENSE). Copyright © 2026 **Pax Red / VRSM Labs**.

Clip is developed by [VRSM Labs](https://vrsm.eu).
