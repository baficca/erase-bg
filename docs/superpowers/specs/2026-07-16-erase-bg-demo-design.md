# erase-bg-demo — Design

## Goal

Client-side React + TypeScript demo of `@thebarbadev/erase-bg`: drag/drop queue of
images, sequential background removal via the ISNet ONNX model (fp16, hosted on
Hugging Face), per-item status, PNG download. Fully static, deployed to GitHub
Pages.

## Library API constraint (read from `node_modules/@thebarbadev/erase-bg`)

The library exposes a single function:

```ts
eraseBg(blob: Blob, config?: { modelUrl?: string }): Promise<Blob>
```

It is one opaque `Promise` — no progress callbacks, no way to distinguish
"downloading model" from "running inference" from outside. The ONNX session is
a module-level singleton inside the library: the model is fetched and compiled
once per page load, on the first call, regardless of how many times `eraseBg`
runs afterward.

Design decision: don't fabricate signals we don't have.
- For the **first** `eraseBg` call in the session, the whole call (download +
  compile + infer) is represented by status `downloading-model`, which flips to
  `processing` after a fixed ~4s heuristic delay (still awaiting the same
  promise) — a rough estimate, not a real signal, since we cannot know when the
  actual download finishes.
- For every call after the first, status goes straight to `processing`
  (download is already done, only inference happens).
- We do **not** claim a separate "analyzing" vs. "removing background" phase —
  the library performs these as one inseparable async call.

## Model

- `modelUrl`: `https://huggingface.co/imgly/isnet-general-onnx/resolve/main/onnx/model_fp16.onnx`
  (fp16 variant — smaller download for a demo). Passed as a constant into every
  `eraseBg` call.
- Never bundled/committed; never fetched until the first file is added to the
  queue (satisfied naturally — `eraseBg` only touches the model on first
  invocation, which only happens once a file is queued).

## Architecture / data flow

```
DropZone (validates + collects File[])
   -> addFiles() on useEraseBgQueue
        -> hook appends QueueItem[status: 'queued']
        -> internal sequential runner processes one item at a time
ProcessingQueue (renders items[])
   -> QueueItem (preview, StatusText, DownloadButton, loading state)
```

Single `useEraseBgQueue()` instance lives in `App`, passed down as props. No
global state library needed — this is a single-page demo.

## Hook: `useEraseBgQueue`

```ts
type QueueItemStatus =
  | 'queued'
  | 'downloading-model'  // only ever true for the session's first item
  | 'processing'
  | 'done'
  | 'error'

interface QueueItem {
  id: string
  file: File
  previewUrl: string        // objectURL of the original file, for preview
  status: QueueItemStatus
  resultBlob?: Blob         // set on 'done'
  errorMessage?: string     // set on 'error'
}
```

Behavior:
- `addFiles(files: FileList | File[])`: filters to `file.type.startsWith('image/')`,
  creates a `QueueItem` per accepted file (status `queued`, `previewUrl` via
  `URL.createObjectURL`), appends to state, and starts the runner if it isn't
  already active.
- Runner (internal, guarded by a `useRef` "is running" flag so `addFiles` calls
  never start a second concurrent loop): repeatedly takes the next `queued`
  item (in array order) and processes it to completion before moving to the
  next. Never processes two items in parallel.
- Per item: mark `downloading-model` (first-ever call) or `processing`
  (all others) → call `eraseBg(item.file, { modelUrl })` → on the first call
  only, after ~4s flip the status from `downloading-model` to `processing`
  while still awaiting the same promise → on resolve, set `done` +
  `resultBlob` → on throw, set `error` + `errorMessage` from `err.message`.
  Either outcome, the runner moves on to the next queued item — one item's
  failure never blocks or removes the rest of the queue.
- Exposes `{ items, addFiles }`.

Cleanup: object URLs (`previewUrl`, and the one created for `resultBlob` when
downloading) are revoked when the hook unmounts. No per-item removal exists in
this scope, so no earlier revocation is needed.

## Components

- **`DropZone`** — drag & drop target + hidden file `<input type="file" multiple accept="image/*">`.
  Filters to image files, calls `onFilesAdded(files)`. No knowledge of the queue
  or processing state.
- **`ProcessingQueue`** — renders `items.map(item => <QueueItem ... />)`. No
  logic beyond mapping.
- **`QueueItem`** — one row: image preview (`previewUrl` while queued/processing;
  swapped to an objectURL of `resultBlob` once `done`), a CSS pulse/spinner
  overlay while `downloading-model`/`processing`, `<StatusText status errorMessage />`,
  `<DownloadButton blob={resultBlob} filename={...} disabled={status !== 'done'} />`.
- **`StatusText`** — pure presentational: maps `status` to a PT label:
  - `queued` → "Na fila"
  - `downloading-model` → "A descarregar modelo"
  - `processing` → "A processar imagem"
  - `done` → "Concluído"
  - `error` → "Erro" + `errorMessage` shown alongside, in red
- **`DownloadButton`** — disabled until `status === 'done'`. On click, creates
  an objectURL from `resultBlob`, triggers a synthetic anchor download named
  `<original-filename-without-extension>-no-bg.png`, then revokes the URL.

## Styling

Tailwind, minimal/no design system — matches the rest of the codebase's stated
simplicity. Visual distinction for "current" vs "queued" items (e.g. the
active item gets a border/ring highlight; queued items are visually muted)
satisfies the "make sequential processing visually clear" requirement.

## GitHub Pages

`vite.config.ts` gets `base: '/erase-bg-demo/'` (assumes the GitHub repo will
be named `erase-bg-demo`; revisit if the actual remote repo name differs).

## Out of scope (per brief)

- Before/after comparison slider
- Persistent session history
- Automated tests (may follow later if time allows)
