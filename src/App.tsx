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
