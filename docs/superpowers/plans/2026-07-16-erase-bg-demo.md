# erase-bg-demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the drag-and-drop, sequential-queue background-removal demo described in `docs/superpowers/specs/2026-07-16-erase-bg-demo-design.md`, consuming `@thebarbadev/erase-bg`'s single `eraseBg(blob, config?)` function end-to-end.

**Architecture:** A single `useEraseBgQueue` hook owns all queue state and a sequential async runner; `DropZone` feeds files into it, `ProcessingQueue`/`QueueItem`/`StatusText`/`DownloadButton` render it. No global state library, no routing — one page.

**Tech Stack:** React 19 + TypeScript, Vite 8, Tailwind 4 (via `@tailwindcss/vite`), `@thebarbadev/erase-bg` (local tarball dependency, already installed), ESLint with `eslint-plugin-react-hooks`.

## Global Constraints

- No React Compiler (per `CLAUDE.md`).
- ESLint, not Oxlint (per `CLAUDE.md`).
- Model is never bundled/committed; `modelUrl` points at `https://huggingface.co/imgly/isnet-general-onnx/resolve/main/onnx/model_fp16.onnx` (fp16 variant).
- Model must not be fetched until the first file is added to the queue.
- Model is downloaded/compiled once per session and reused (this is already guaranteed by the library's internal singleton ONNX session — no extra caching code needed on our side).
- Queue items process strictly sequentially — never two at once.
- One item's error must never stop or clear the rest of the queue.
- Download button per item, disabled until that item's status is `done`, forces a `.png` download.
- Status labels are in Portuguese: "Na fila", "A descarregar modelo", "A processar imagem", "Concluído", "Erro" (+ message).
- `vite.config.ts` needs `base: '/erase-bg-demo/'` for GitHub Pages.
- Automated tests are out of scope for this plan (per spec) — verification steps use `tsc`, `eslint`, and manual dev-server checks instead of unit tests.

---

### Task 1: GitHub Pages base path + model URL constant

**Files:**
- Modify: `vite.config.ts`
- Create: `src/config.ts`

**Interfaces:**
- Produces: `export const MODEL_URL: string` from `src/config.ts`, consumed by Task 4 (`useEraseBgQueue`).

- [ ] **Step 1: Set the GitHub Pages base path**

Edit `vite.config.ts` to:

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/erase-bg-demo/',
  plugins: [react(), tailwindcss()],
})
```

- [ ] **Step 2: Create the model URL constant**

Create `src/config.ts`:

```ts
/**
 * fp16 ISNet model, hosted on Hugging Face. Not bundled in this repo —
 * fetched directly from this URL, only once the first file is queued.
 */
export const MODEL_URL =
  'https://huggingface.co/imgly/isnet-general-onnx/resolve/main/onnx/model_fp16.onnx'
```

- [ ] **Step 3: Verify the build config is valid**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npx tsc -b --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add vite.config.ts src/config.ts
git commit -m "config: set GH Pages base path and model URL constant"
```

---

### Task 2: `useEraseBgQueue` hook — types and sequential runner

**Files:**
- Create: `src/hooks/useEraseBgQueue.ts`

**Interfaces:**
- Consumes: `MODEL_URL` from `src/config.ts` (Task 1); `eraseBg` from `@thebarbadev/erase-bg` (`(blob: Blob, config?: { modelUrl?: string }) => Promise<Blob>`).
- Produces:
  ```ts
  export type QueueItemStatus =
    | 'queued'
    | 'downloading-model'
    | 'processing'
    | 'done'
    | 'error'

  export interface QueueItem {
    id: string
    file: File
    previewUrl: string
    status: QueueItemStatus
    resultBlob?: Blob
    errorMessage?: string
  }

  export function useEraseBgQueue(): {
    items: QueueItem[]
    addFiles: (files: FileList | File[]) => void
  }
  ```
  Consumed by `DropZone` (Task 5, `addFiles`), `ProcessingQueue`/`QueueItem` (Task 6, `items`), `App` (Task 7).

- [ ] **Step 1: Write the hook**

Create `src/hooks/useEraseBgQueue.ts`:

```ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { eraseBg } from '@thebarbadev/erase-bg'
import { MODEL_URL } from '../config'

export type QueueItemStatus =
  | 'queued'
  | 'downloading-model'
  | 'processing'
  | 'done'
  | 'error'

export interface QueueItem {
  id: string
  file: File
  previewUrl: string
  status: QueueItemStatus
  resultBlob?: Blob
  errorMessage?: string
}

const MODEL_DOWNLOAD_HEURISTIC_MS = 4000

let nextId = 0
function createId(): string {
  nextId += 1
  return `queue-item-${nextId}`
}

export function useEraseBgQueue() {
  const [items, setItems] = useState<QueueItem[]>([])
  const itemsRef = useRef<QueueItem[]>([])
  const isRunningRef = useRef(false)
  const hasDownloadedModelRef = useRef(false)

  itemsRef.current = items

  const updateItem = useCallback(
    (id: string, patch: Partial<QueueItem>) => {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      )
    },
    [],
  )

  const runQueue = useCallback(async () => {
    if (isRunningRef.current) return
    isRunningRef.current = true

    try {
      for (;;) {
        const next = itemsRef.current.find((item) => item.status === 'queued')
        if (!next) break

        const isFirstEver = !hasDownloadedModelRef.current
        hasDownloadedModelRef.current = true

        let downloadPhaseTimer: ReturnType<typeof setTimeout> | undefined
        if (isFirstEver) {
          updateItem(next.id, { status: 'downloading-model' })
          downloadPhaseTimer = setTimeout(() => {
            updateItem(next.id, { status: 'processing' })
          }, MODEL_DOWNLOAD_HEURISTIC_MS)
        } else {
          updateItem(next.id, { status: 'processing' })
        }

        try {
          const resultBlob = await eraseBg(next.file, { modelUrl: MODEL_URL })
          updateItem(next.id, { status: 'done', resultBlob })
        } catch (err) {
          updateItem(next.id, {
            status: 'error',
            errorMessage: err instanceof Error ? err.message : String(err),
          })
        } finally {
          if (downloadPhaseTimer) clearTimeout(downloadPhaseTimer)
        }
      }
    } finally {
      isRunningRef.current = false
    }
  }, [updateItem])

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const accepted = Array.from(files).filter((file) =>
        file.type.startsWith('image/'),
      )
      if (accepted.length === 0) return

      const newItems: QueueItem[] = accepted.map((file) => ({
        id: createId(),
        file,
        previewUrl: URL.createObjectURL(file),
        status: 'queued',
      }))

      setItems((prev) => [...prev, ...newItems])
      void runQueue()
    },
    [runQueue],
  )

  useEffect(() => {
    const currentItems = itemsRef.current
    return () => {
      for (const item of currentItems) {
        URL.revokeObjectURL(item.previewUrl)
      }
    }
  }, [])

  return { items, addFiles }
}
```

- [ ] **Step 2: Verify types compile**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npx tsc -b --noEmit`
Expected: no errors. If `@thebarbadev/erase-bg` types don't resolve, run `npm install` first and retry.

- [ ] **Step 3: Verify lint passes**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npx eslint src/hooks/useEraseBgQueue.ts`
Expected: no errors (in particular no `react-hooks/exhaustive-deps` warnings — `itemsRef` is intentionally read via ref inside `runQueue`, not as a reactive dependency).

- [ ] **Step 4: Commit**

```bash
git add src/hooks/useEraseBgQueue.ts
git commit -m "feat: add useEraseBgQueue hook with sequential processing"
```

---

### Task 3: `StatusText` component

**Files:**
- Create: `src/components/StatusText.tsx`

**Interfaces:**
- Consumes: `QueueItemStatus` from `src/hooks/useEraseBgQueue.ts` (Task 2).
- Produces: `export function StatusText(props: { status: QueueItemStatus; errorMessage?: string }): JSX.Element`, consumed by `QueueItem` (Task 6).

- [ ] **Step 1: Write the component**

Create `src/components/StatusText.tsx`:

```tsx
import type { QueueItemStatus } from '../hooks/useEraseBgQueue'

const STATUS_LABELS: Record<QueueItemStatus, string> = {
  queued: 'Na fila',
  'downloading-model': 'A descarregar modelo',
  processing: 'A processar imagem',
  done: 'Concluído',
  error: 'Erro',
}

export function StatusText({
  status,
  errorMessage,
}: {
  status: QueueItemStatus
  errorMessage?: string
}) {
  return (
    <p className="text-sm">
      <span className={status === 'error' ? 'text-red-600' : 'text-gray-600'}>
        {STATUS_LABELS[status]}
      </span>
      {status === 'error' && errorMessage ? (
        <span className="text-red-600"> — {errorMessage}</span>
      ) : null}
    </p>
  )
}
```

- [ ] **Step 2: Verify types and lint**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npx tsc -b --noEmit && npx eslint src/components/StatusText.tsx`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/StatusText.tsx
git commit -m "feat: add StatusText component"
```

---

### Task 4: `DownloadButton` component

**Files:**
- Create: `src/components/DownloadButton.tsx`

**Interfaces:**
- Consumes: nothing from earlier tasks (pure prop-driven).
- Produces: `export function DownloadButton(props: { blob?: Blob; filename: string; disabled: boolean }): JSX.Element`, consumed by `QueueItem` (Task 6).

- [ ] **Step 1: Write the component**

Create `src/components/DownloadButton.tsx`:

```tsx
export function DownloadButton({
  blob,
  filename,
  disabled,
}: {
  blob?: Blob
  filename: string
  disabled: boolean
}) {
  const handleClick = () => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || !blob}
      className="rounded bg-blue-600 px-3 py-1 text-sm text-white disabled:cursor-not-allowed disabled:bg-gray-300"
    >
      Descarregar PNG
    </button>
  )
}
```

- [ ] **Step 2: Verify types and lint**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npx tsc -b --noEmit && npx eslint src/components/DownloadButton.tsx`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/DownloadButton.tsx
git commit -m "feat: add DownloadButton component"
```

---

### Task 5: `QueueItem` component

**Files:**
- Create: `src/components/QueueItem.tsx`

**Interfaces:**
- Consumes: `QueueItem` type and `QueueItemStatus` from `src/hooks/useEraseBgQueue.ts` (Task 2); `StatusText` (Task 3); `DownloadButton` (Task 4).
- Produces: `export function QueueItem(props: { item: QueueItemType }): JSX.Element`, consumed by `ProcessingQueue` (Task 6).

- [ ] **Step 1: Write the component**

Create `src/components/QueueItem.tsx`:

```tsx
import { useEffect, useState } from 'react'
import type { QueueItem as QueueItemType } from '../hooks/useEraseBgQueue'
import { StatusText } from './StatusText'
import { DownloadButton } from './DownloadButton'

function withoutExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.')
  return dotIndex === -1 ? filename : filename.slice(0, dotIndex)
}

const ACTIVE_STATUSES = new Set(['downloading-model', 'processing'])

export function QueueItem({ item }: { item: QueueItemType }) {
  const [resultUrl, setResultUrl] = useState<string>()

  useEffect(() => {
    if (!item.resultBlob) {
      setResultUrl(undefined)
      return
    }
    const url = URL.createObjectURL(item.resultBlob)
    setResultUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [item.resultBlob])

  const isActive = ACTIVE_STATUSES.has(item.status)
  const imageSrc = resultUrl ?? item.previewUrl

  return (
    <li
      className={`flex items-center gap-4 rounded-lg border p-3 ${
        isActive ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-200'
      } ${item.status === 'queued' ? 'opacity-60' : ''}`}
    >
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded bg-gray-100">
        <img
          src={imageSrc}
          alt={item.file.name}
          className="h-full w-full object-cover"
        />
        {isActive ? (
          <div className="absolute inset-0 animate-pulse bg-blue-500/30" />
        ) : null}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{item.file.name}</p>
        <StatusText status={item.status} errorMessage={item.errorMessage} />
      </div>
      <DownloadButton
        blob={item.resultBlob}
        filename={`${withoutExtension(item.file.name)}-no-bg.png`}
        disabled={item.status !== 'done'}
      />
    </li>
  )
}
```

- [ ] **Step 2: Verify types and lint**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npx tsc -b --noEmit && npx eslint src/components/QueueItem.tsx`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/components/QueueItem.tsx
git commit -m "feat: add QueueItem component"
```

---

### Task 6: `ProcessingQueue` and `DropZone` components

**Files:**
- Create: `src/components/ProcessingQueue.tsx`
- Create: `src/components/DropZone.tsx`

**Interfaces:**
- Consumes: `QueueItem` type from `src/hooks/useEraseBgQueue.ts` (Task 2); `QueueItem` component from `src/components/QueueItem.tsx` (Task 5).
- Produces:
  - `export function ProcessingQueue(props: { items: QueueItemType[] }): JSX.Element`
  - `export function DropZone(props: { onFilesAdded: (files: FileList | File[]) => void }): JSX.Element`
  Both consumed by `App` (Task 7).

- [ ] **Step 1: Write `ProcessingQueue`**

Create `src/components/ProcessingQueue.tsx`:

```tsx
import type { QueueItem as QueueItemType } from '../hooks/useEraseBgQueue'
import { QueueItem } from './QueueItem'

export function ProcessingQueue({ items }: { items: QueueItemType[] }) {
  if (items.length === 0) return null

  return (
    <ul className="mt-6 flex flex-col gap-3">
      {items.map((item) => (
        <QueueItem key={item.id} item={item} />
      ))}
    </ul>
  )
}
```

- [ ] **Step 2: Write `DropZone`**

Create `src/components/DropZone.tsx`:

```tsx
import { useRef, useState } from 'react'

export function DropZone({
  onFilesAdded,
}: {
  onFilesAdded: (files: FileList | File[]) => void
}) {
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDraggingOver(false)
    if (event.dataTransfer.files.length > 0) {
      onFilesAdded(event.dataTransfer.files)
    }
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setIsDraggingOver(true)
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 text-center transition-colors ${
        isDraggingOver
          ? 'border-blue-500 bg-blue-50'
          : 'border-gray-300 bg-gray-50'
      }`}
    >
      <p className="text-gray-600">
        Arrasta imagens para aqui, ou clica para escolher ficheiros
      </p>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          if (event.target.files) {
            onFilesAdded(event.target.files)
            event.target.value = ''
          }
        }}
      />
    </div>
  )
}
```

- [ ] **Step 3: Verify types and lint**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npx tsc -b --noEmit && npx eslint src/components/ProcessingQueue.tsx src/components/DropZone.tsx`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add src/components/ProcessingQueue.tsx src/components/DropZone.tsx
git commit -m "feat: add ProcessingQueue and DropZone components"
```

---

### Task 7: Wire up `App`

**Files:**
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `useEraseBgQueue` (Task 2), `DropZone` and `ProcessingQueue` (Task 6).

- [ ] **Step 1: Rewrite `App.tsx`**

Replace the contents of `src/App.tsx`:

```tsx
import { useEraseBgQueue } from './hooks/useEraseBgQueue'
import { DropZone } from './components/DropZone'
import { ProcessingQueue } from './components/ProcessingQueue'

function App() {
  const { items, addFiles } = useEraseBgQueue()

  return (
    <div className="min-h-screen bg-white px-4 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-semibold">erase-bg demo</h1>
        <p className="mt-1 text-sm text-gray-600">
          Remoção de fundo de imagens, 100% no browser — sem servidor, sem
          chave de API.
        </p>
        <div className="mt-6">
          <DropZone onFilesAdded={addFiles} />
        </div>
        <ProcessingQueue items={items} />
      </div>
    </div>
  )
}

export default App
```

- [ ] **Step 2: Verify types and lint for the whole project**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npx tsc -b --noEmit && npx eslint .`
Expected: no errors.

- [ ] **Step 3: Manual verification with the dev server**

Run: `cd /Users/user/Projects/thebarba/projects/erase-bg-demo && npm run dev`

In the browser:
1. Drop or select 2+ image files at once.
2. Confirm only one item at a time shows an active/highlighted state; others show "Na fila".
3. Confirm the first item shows "A descarregar modelo" before switching to "A processar imagem" (may take a while — real model download).
4. Confirm each item eventually reaches "Concluído" and its `Descarregar PNG` button becomes enabled; click it and confirm a `<name>-no-bg.png` file downloads with a transparent background.
5. Drop a non-image file (e.g. a `.txt`) — confirm it's silently ignored (no queue item created).
6. To check error handling, temporarily edit `src/config.ts`'s `MODEL_URL` to an invalid URL, reload, and drop a file — confirm the item reaches "Erro" with a message and (if more items are queued behind it) the queue continues to the next item. Revert the edit afterward.

Stop the dev server (Ctrl+C) once verified.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire up App with drag-and-drop erase-bg queue"
```

---

## Self-Review Notes

- **Spec coverage:** drag & drop + queue (Task 6/7), sequential processing with visual distinction (Task 5's `isActive`/`opacity-60`), per-item loading animation (Task 5's pulse overlay), PT status text incl. session-scoped "A descarregar modelo" only on first item (Task 2 + 3), download button gated on `done` (Task 4/5), errors isolated per item (Task 2's try/catch + loop continuation), component responsibilities matching the brief 1:1 (Tasks 3–6), model URL fp16 + lazy fetch (Task 1 + 2), GH Pages `base` (Task 1). All covered.
- **Placeholder scan:** no TBD/TODO markers; every step has literal code and literal commands.
- **Type consistency:** `QueueItemStatus` and `QueueItem` defined once in Task 2 and imported (never redefined) in Tasks 3, 5, 6; `addFiles`/`items` signature matches from Task 2 through Task 7.
