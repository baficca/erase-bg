# erase-bg-demo

A small React + TypeScript demo showcasing [`@thebarbadev/erase-bg`](https://github.com/thebarbadev/erase-bg) — client-side background removal that runs entirely in the browser, with no server and no API key.

Drag images in, watch them get processed one at a time, and download the results as PNGs with transparent backgrounds.

## How it works

- Background removal runs fully client-side via [ONNX Runtime Web](https://onnxruntime.ai/), using an ISNet segmentation model.
- The model is **not bundled** in this repo. `src/config.ts` points `modelUrl` at the fp16 ISNet model hosted on Hugging Face, so it's fetched over the network the first time it's needed — no large binary lives in this repo or its git history.
- Files are processed through a queue (`src/hooks/useEraseBgQueue.ts`) **one at a time, sequentially**. A single ONNX session/model is shared across the whole queue and downloaded only once per session — the queue intentionally does not parallelize processing.
- Drop or select multiple images and they queue up; each item moves through `queued` → (`downloading-model`, first item only) → `processing` → `done` / `error`.

## Getting started

This builds against a local dependency on `@thebarbadev/erase-bg`:

```json
"@thebarbadev/erase-bg": "file:../img-erase-bg/thebarbadev-erase-bg-0.1.0.tgz"
```

`erase-bg` isn't published to the npm registry — it's expected to live as a sibling repo. Build the tarball there first:

```bash
# in the erase-bg repo
npm pack
```

Then make sure the resulting `.tgz` path matches the `dependencies` entry in `package.json` above (adjust the relative path/version if yours differs). Only then install and run:

```bash
npm install
npm run dev
```

## Scripts

| Command           | Description                              |
| ------------------ | ----------------------------------------- |
| `npm run dev`      | Start the Vite dev server                 |
| `npm run build`    | Type-check and build for production       |
| `npm run lint`     | Run ESLint                                |
| `npm run preview`  | Preview the production build locally      |

## Deployment

This is a fully static app (no backend) meant to be hosted on GitHub Pages or any static host. `vite.config.ts` sets `base: '/erase-bg-demo/'` for GitHub Pages project-site routing — update it if you deploy elsewhere.

## Stack

- React + TypeScript, built with Vite
- Tailwind CSS for styling
- ESLint (with `eslint-plugin-react-hooks`) for linting
- No React Compiler — the project is small enough that it isn't worth the added build complexity

## Project structure

```
src/
  App.tsx                  # Top-level layout: drop zone + queue list
  config.ts                 # Model URL configuration
  hooks/
    useEraseBgQueue.ts      # Sequential processing queue + erase-bg integration
  components/
    DropZone.tsx            # Drag-and-drop / click-to-browse file input
    ProcessingQueue.tsx     # Renders the list of queue items
    QueueItem.tsx            # A single file's thumbnail, status, and download action
    StatusText.tsx           # Human-readable status per item
    DownloadButton.tsx       # Downloads a finished item's result as a PNG
```
