import { useEffect, useMemo } from 'react'
import type { QueueItem as QueueItemType } from '../hooks/useEraseBgQueue'
import { StatusText } from './StatusText'
import { DownloadButton } from './DownloadButton'

function withoutExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.')
  return dotIndex === -1 ? filename : filename.slice(0, dotIndex)
}

const ACTIVE_STATUSES = new Set(['downloading-model', 'processing'])

// Module-scoped so StrictMode's double-invoked useMemo factory (dev only)
// reuses the URL from its first call instead of allocating a second one that
// would otherwise be discarded by React and never revoked. Keyed by blob
// (WeakMap) so entries don't hold blobs alive past their natural lifetime.
const objectUrlsByBlob = new WeakMap<Blob, string>()

function getObjectUrl(blob: Blob): string {
  let url = objectUrlsByBlob.get(blob)
  if (url === undefined) {
    url = URL.createObjectURL(blob)
    objectUrlsByBlob.set(blob, url)
  }
  return url
}

export function QueueItem({ item }: { item: QueueItemType }) {
  const resultUrl = useMemo(
    () => (item.resultBlob ? getObjectUrl(item.resultBlob) : undefined),
    [item.resultBlob],
  )

  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl)
    }
  }, [resultUrl])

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
