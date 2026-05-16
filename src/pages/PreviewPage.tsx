import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEmailStore } from '@/stores/emailStore'
import { generateEmailHtml } from '@/services/htmlGenerator'

export default function PreviewPage() {
  const navigate = useNavigate()
  const { slices, links, generatedHtml, setGeneratedHtml, reset } = useEmailStore()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [tab, setTab] = useState<'preview' | 'code'>('preview')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!slices.length) { navigate('/'); return }
    const html = generateEmailHtml(slices, links)
    setGeneratedHtml(html)
  }, [])

  const onIframeLoad = () => {
    const iframe = iframeRef.current
    if (!iframe?.contentDocument?.body) return
    iframe.style.height = iframe.contentDocument.body.scrollHeight + 'px'
  }

  if (!generatedHtml) return null

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedHtml)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const blob = new Blob([generatedHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'email.html'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800 gap-4">
        <button onClick={() => navigate('/editor')} className="text-gray-400 hover:text-white text-sm shrink-0">
          ← Editor
        </button>

        <div className="flex gap-1 bg-gray-900 rounded-lg p-1">
          <button
            onClick={() => setTab('preview')}
            className={`text-xs px-3 py-1 rounded-md transition-colors ${tab === 'preview' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            Preview
          </button>
          <button
            onClick={() => setTab('code')}
            className={`text-xs px-3 py-1 rounded-md transition-colors ${tab === 'code' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            HTML
          </button>
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleCopy}
            className="text-xs px-3 py-1.5 border border-gray-700 hover:border-gray-500 rounded-lg transition-colors"
          >
            {copied ? '✓ Copiado' : 'Copiar HTML'}
          </button>
          <button
            onClick={handleDownload}
            className="text-xs px-3 py-1.5 bg-green-600 hover:bg-green-500 rounded-lg transition-colors"
          >
            Download .html
          </button>
          <button
            onClick={() => { reset(); navigate('/') }}
            className="text-xs px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
          >
            Novo e-mail
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {tab === 'preview' ? (
          <div className="flex justify-center p-8 min-h-full" style={{ background: '#e5e7eb' }}>
            <div className="shadow-2xl">
              <iframe
                ref={iframeRef}
                srcDoc={generatedHtml}
                width={600}
                onLoad={onIframeLoad}
                title="Email preview"
                sandbox="allow-same-origin"
                style={{ border: 'none', display: 'block', minHeight: 200, background: '#fff' }}
              />
            </div>
          </div>
        ) : (
          <div className="p-6">
            <pre className="bg-gray-900 rounded-xl p-5 text-xs text-green-400 overflow-auto whitespace-pre font-mono leading-relaxed">
              {generatedHtml}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}
