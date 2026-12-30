import { useRef, useState } from "react";

export function DropZone({ onFilesAdded }: { onFilesAdded: (files: FileList | File[]) => void }) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (event: React.DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setIsDraggingOver(false);
    if (event.dataTransfer.files.length > 0) {
      onFilesAdded(event.dataTransfer.files);
    }
  };

  return (
    <>
      <button
        type="button"
        onDragOver={(event) => {
          event.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 text-center transition-colors ${
          isDraggingOver ? "border-blue-500 bg-blue-50" : "border-gray-300 bg-gray-50"
        }`}
      >
        <span className="text-gray-600">Arrasta imagens para cá ou clique para escolher ficheiros</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          if (event.target.files) {
            onFilesAdded(event.target.files);
            event.target.value = "";
          }
        }}
      />
    </>
  );
}
