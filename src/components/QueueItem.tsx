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
    // Deriving an object URL from a Blob is an unavoidable side effect
    // (URL.createObjectURL allocates a browser-tracked resource) that cannot
    // be computed purely during render or via useMemo without risking a
    // StrictMode double-invoke leak (a memoized factory's side effect has no
    // paired cleanup). This create/cleanup/create cycle is correctly paired
    // under StrictMode's dev-mode double-invoke of effects: the discarded
    // first URL is revoked immediately, and the second is the one left live.
    if (!item.resultBlob) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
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
