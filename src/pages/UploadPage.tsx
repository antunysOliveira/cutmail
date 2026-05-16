import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEmailStore } from '@/stores/emailStore'

const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp']
const MAX_MB = 20

export default function UploadPage() {
  const navigate = useNavigate()
  const setSourceImage = useEmailStore((s) => s.setSourceImage)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = useCallback((file: File) => {
    setError(null)

    if (!ACCEPTED.includes(file.type)) {
      setError('Formato inválido. Use PNG, JPG ou WEBP.')
      return
    }

    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`Arquivo muito grande. Máximo ${MAX_MB}MB.`)
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      const img = new Image()
      img.onload = () => {
        setSourceImage(dataUrl, img.naturalWidth, img.naturalHeight)
        navigate('/editor')
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  }, [setSourceImage, navigate])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-8">
      <div className="w-full max-w-lg space-y-4">
        <h1 className="text-xl font-semibold text-center">Email Slicer</h1>

        <label
          htmlFor="file-input"
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-xl p-16 cursor-pointer transition-colors ${
            dragging ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-gray-500'
          }`}
        >
          <span className="text-4xl">🖼️</span>
          <span className="text-gray-300 font-medium">Arraste a arte aqui</span>
          <span className="text-gray-500 text-sm">ou clique para selecionar</span>
          <span className="text-gray-600 text-xs">PNG · JPG · WEBP · até {MAX_MB}MB</span>
        </label>

        <input
          id="file-input"
          type="file"
          accept={ACCEPTED.join(',')}
          className="hidden"
          onChange={onInputChange}
        />

        {error && (
          <p className="text-red-400 text-sm text-center">{error}</p>
        )}
      </div>
    </div>
  )
}
