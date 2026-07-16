import { useEraseBgQueue } from './hooks/useEraseBgQueue'
import { DropZone } from './components/DropZone'
import { ProcessingQueue } from './components/ProcessingQueue'

function App() {
  const { items, addFiles, rejectedFileNames } = useEraseBgQueue()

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
        {rejectedFileNames.length > 0 ? (
          <p className="mt-2 text-sm text-red-600">
            {rejectedFileNames.length === 1
              ? `"${rejectedFileNames[0]}" não é uma imagem e foi ignorado.`
              : `${rejectedFileNames.length} ficheiros não são imagens e foram ignorados: ${rejectedFileNames.join(', ')}.`}
          </p>
        ) : null}
        <ProcessingQueue items={items} />
      </div>
    </div>
  )
}

export default App
