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
