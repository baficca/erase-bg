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
