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
  const [rejectedFileNames, setRejectedFileNames] = useState<string[]>([])
  const itemsRef = useRef<QueueItem[]>([])
  const isRunningRef = useRef(false)
  const hasDownloadedModelRef = useRef(false)
  const isMountedRef = useRef(true)

  const updateItem = useCallback(
    (id: string, patch: Partial<QueueItem>) => {
      if (!isMountedRef.current) return
      itemsRef.current = itemsRef.current.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      )
      setItems(itemsRef.current)
    },
    [],
  )

  const runQueue = useCallback(async () => {
    if (isRunningRef.current) return
    isRunningRef.current = true

    try {
      for (;;) {
        if (!isMountedRef.current) break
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
      const incoming = Array.from(files)
      const accepted = incoming.filter((file) =>
        file.type.startsWith('image/'),
      )
      const rejected = incoming.filter(
        (file) => !file.type.startsWith('image/'),
      )
      setRejectedFileNames(rejected.map((file) => file.name))

      if (accepted.length === 0) return

      const newItems: QueueItem[] = accepted.map((file) => ({
        id: createId(),
        file,
        previewUrl: URL.createObjectURL(file),
        status: 'queued',
      }))

      itemsRef.current = [...itemsRef.current, ...newItems]
      setItems(itemsRef.current)
      void runQueue()
    },
    [runQueue],
  )

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl)
      }
    }
  }, [])

  return { items, addFiles, rejectedFileNames }
}
