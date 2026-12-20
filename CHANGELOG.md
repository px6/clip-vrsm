# Changelog

## 1.1.0 - Canvas and composition improvements

- Preserve custom layouts when pasting or importing images, using collision-aware placement to find available space.
- Keep auto-arrangement separate from image insertion.
- Scale annotation strokes, arrowheads, text, image labels and pixelation with composition size.
- Resize text proportionally and transform freehand paths with resize handles.
- Keep drawing tools active after placement and clear shape selection highlights.
- Accept clipboard images regardless of the active tool or focused input, while preserving normal text paste.
- Improve undo and redo snapshots for freehand geometry and fit restored compositions to the viewport.
- Display feedback when image decoding fails.
- Add an animated workflow demonstration and four visual use cases to the README.

## 1.0.40 · Shortcuts and documentation

- Add a dedicated shortcuts page with visual keyboard keycaps and documented mouse interactions.
- Introduce responsive shortcut layouts and extend footer navigation.
- Refine informational page spacing and changelog copy.
- Link developer and studio attribution to their respective websites.
- Display the current application version in the editor footer.
- Expand the README roadmap with planned npm CLI integration, bidirectional visual workflows and token optimization.

## 1.0.35 · Startup and release preparation

- Synchronize editor markup with export settings initialization.
- Restore the export options panel and current toolbar controls.
- Align application and package version metadata.
- Document the development milestones in the public changelog.

## 1.0.30 · Multi-object transformations

- Select multiple objects using Ctrl+A, Shift-click or marquee selection.
- Display shared selection bounds and proportional resize handles.
- Scale image geometry, annotation strokes, freehand points and text together.
- Move selected objects together with undo and redo support.
- Introduce standalone About and Changelog pages.

## 1.0.25 · History stability

- Prepare complete workspace thumbnails before replacing history cards.
- Discard stale asynchronous preview results.
- Persist the active composition before refreshing history.
- Prevent temporary blank previews and layout flicker.

## 1.0.20 · Workspace previews and desktop interactions

- Render complete canvas compositions in workspace history.
- Preserve screenshot proportions and annotation layers in thumbnails.
- Refine cursor behavior, hover states and pressed feedback.
- Keep preview rendering local to the browser.

## 1.0.15 · Export feedback

- Display clipboard success and failure states after operations complete.
- Prevent overlapping copy operations and reset feedback automatically.
- Align PNG and Copy image controls without layout shifts.

## 1.0.10 · Selection and application identity

- Return to selection after committing text or shape annotations.
- Retain newly created objects as the active selection.
- Handle canceled and empty text interactions predictably.
- Introduce the Clip SVG favicon.

## 1.0.05 · Smart arrangement and annotation refinements

- Extract the image packing algorithm into an independent typed module.
- Evaluate candidate layouts for screenshots with different dimensions.
- Preserve aspect ratios, spacing and adaptive composition density.
- Refine annotation creation and selection transitions.

## 1.0.00 · Editor foundation

- Import screenshots through clipboard, file picker and drag-and-drop.
- Compose images on a zoomable, pannable canvas with automatic and manual arrangement.
- Annotate using text, arrows, shapes, freehand marks and pixelation.
- Support alignment guides, resizing, undo and redo.
- Persist workspace state locally and export compositions as PNG or clipboard images.

Developed by Pax Red / VRSM Labs.
