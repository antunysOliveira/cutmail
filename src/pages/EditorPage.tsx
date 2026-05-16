import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEmailStore } from '@/stores/emailStore'
import { uploadSlice } from '@/services/storageService'
import type { Slice } from '@/types/email'

const DISPLAY_WIDTH = 600
const HIT = 10

interface HCutDef { id: string; y: number }
type RowVCuts = Record<string, number[]> // rowKey -> X positions in image coords
type Mode = 'h' | 'v'
type DragTarget =
  | { type: 'h'; id: string }
  | { type: 'v'; rowKey: string; idx: number }

// Row key = ID of the H cut above it, or '__top__' for the first row
function getRowKey(rowIndex: number, sortedH: HCutDef[]): string {
  return rowIndex === 0 ? '__top__' : sortedH[rowIndex - 1].id
}

export default function EditorPage() {
  const navigate = useNavigate()
  const { sourceImage, sourceImageWidth, sourceImageHeight, setSlices, setLink, setUploadStatus } = useEmailStore()

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const drawRef = useRef<() => void>(() => {})

  const [hCuts, setHCuts] = useState<HCutDef[]>([])
  const [rowVCuts, setRowVCuts] = useState<RowVCuts>({})
  const [mode, setMode] = useState<Mode>('h')
  const [dragging, setDragging] = useState<DragTarget | null>(null)
  const [localLinks, setLocalLinks] = useState<Record<string, { href: string; isClickable: boolean }>>({})
  const [processing, setProcessing] = useState(false)

  const scale = sourceImageWidth > 0 ? DISPLAY_WIDTH / sourceImageWidth : 1
  const displayHeight = Math.round(sourceImageHeight * scale)

  useEffect(() => {
    if (!sourceImage) { navigate('/'); return }
    const img = new Image()
    img.onload = () => { imgRef.current = img; drawRef.current() }
    img.src = sourceImage
  }, [sourceImage, navigate])

  const getSortedH = () => [...hCuts].sort((a, b) => a.y - b.y)
  const getHBounds = (sortedH: HCutDef[]) => [0, ...sortedH.map(c => c.y), sourceImageHeight]

  const getCells = (): Slice[] => {
    const sortedH = getSortedH()
    const hB = getHBounds(sortedH)
    const result: Slice[] = []
    let idx = 0
    for (let r = 0; r < hB.length - 1; r++) {
      const rKey = getRowKey(r, sortedH)
      const vSorted = [...(rowVCuts[rKey] ?? [])].sort((a, b) => a - b)
      const vB = [0, ...vSorted, sourceImageWidth]
      for (let c = 0; c < vB.length - 1; c++) {
        result.push({
          id: `${rKey}-c${c}`,
          index: idx++,
          row: r, col: c,
          x: vB[c], y: hB[r],
          width: vB[c + 1] - vB[c],
          height: hB[r + 1] - hB[r],
        })
      }
    }
    return result
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const img = imgRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, DISPLAY_WIDTH, displayHeight)
    ctx.drawImage(img, 0, 0, DISPLAY_WIDTH, displayHeight)

    const sortedH = [...hCuts].sort((a, b) => a.y - b.y)
    const hB = [0, ...sortedH.map(c => c.y), sourceImageHeight]

    // Horizontal cut lines (red, full width)
    sortedH.forEach(cut => {
      const dy = Math.round(cut.y * scale)
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 2
      ctx.setLineDash([8, 4])
      ctx.beginPath()
      ctx.moveTo(0, dy)
      ctx.lineTo(DISPLAY_WIDTH, dy)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(16, dy, 7, 0, Math.PI * 2)
      ctx.fill()
    })

    // Vertical cut lines per row (blue, span only their row)
    // + cell number labels
    let cellNum = 1
    for (let r = 0; r < hB.length - 1; r++) {
      const rKey = getRowKey(r, sortedH)
      const vList = rowVCuts[rKey] ?? []
      const y1 = Math.round(hB[r] * scale)
      const y2 = Math.round(hB[r + 1] * scale)
      const vSorted = [...vList].sort((a, b) => a - b)

      vSorted.forEach(cutX => {
        const dx = Math.round(cutX * scale)
        ctx.strokeStyle = '#3b82f6'
        ctx.lineWidth = 2
        ctx.setLineDash([8, 4])
        ctx.beginPath()
        ctx.moveTo(dx, y1)
        ctx.lineTo(dx, y2)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = '#3b82f6'
        ctx.beginPath()
        ctx.arc(dx, y1 + 12, 6, 0, Math.PI * 2)
        ctx.fill()
      })

      // Draw number label in each cell of this row
      const vBounds = [0, ...vSorted.map(x => Math.round(x * scale)), DISPLAY_WIDTH]
      for (let c = 0; c < vBounds.length - 1; c++) {
        const cx = vBounds[c] + Math.round((vBounds[c + 1] - vBounds[c]) / 2)
        const cy = y1 + Math.round((y2 - y1) / 2)
        const label = String(cellNum++)
        const pad = 10
        const fontSize = 13

        ctx.font = `bold ${fontSize}px monospace`
        const tw = ctx.measureText(label).width

        ctx.fillStyle = 'rgba(0,0,0,0.55)'
        ctx.beginPath()
        ctx.roundRect(cx - tw / 2 - pad, cy - fontSize / 2 - 5, tw + pad * 2, fontSize + 10, 4)
        ctx.fill()

        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, cx, cy)
      }
    }
  }, [hCuts, rowVCuts, displayHeight, scale, sourceImageHeight])

  useEffect(() => { drawRef.current = draw }, [draw])
  useEffect(() => { draw() }, [draw])

  const getRowAtImgY = (imgY: number, hB: number[]): number => {
    for (let r = 0; r < hB.length - 1; r++) {
      if (imgY >= hB[r] && imgY < hB[r + 1]) return r
    }
    return hB.length - 2
  }

  const findNear = (dx: number, dy: number): DragTarget | null => {
    const sortedH = getSortedH()
    const hB = getHBounds(sortedH)

    for (const cut of hCuts) {
      if (Math.abs(Math.round(cut.y * scale) - dy) <= HIT) return { type: 'h', id: cut.id }
    }

    const imgY = Math.round(dy / scale)
    const r = getRowAtImgY(imgY, hB)
    const rKey = getRowKey(r, sortedH)
    const vList = rowVCuts[rKey] ?? []
    for (let i = 0; i < vList.length; i++) {
      if (Math.abs(Math.round(vList[i] * scale) - dx) <= HIT) return { type: 'v', rowKey: rKey, idx: i }
    }
    return null
  }

  const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect()
    return { dx: e.clientX - rect.left, dy: e.clientY - rect.top }
  }

  const onMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { dx, dy } = getPos(e)
    const near = findNear(dx, dy)
    if (near) {
      setDragging(near)
      return
    }
    if (mode === 'h') {
      const imgY = Math.round(dy / scale)
      if (imgY > 0 && imgY < sourceImageHeight) {
        setHCuts(p => [...p, { id: crypto.randomUUID(), y: imgY }])
      }
    } else {
      const sortedH = getSortedH()
      const hB = getHBounds(sortedH)
      const imgY = Math.round(dy / scale)
      const imgX = Math.round(dx / scale)
      const r = getRowAtImgY(imgY, hB)
      const rKey = getRowKey(r, sortedH)
      if (imgX > 0 && imgX < sourceImageWidth) {
        setRowVCuts(p => ({ ...p, [rKey]: [...(p[rKey] ?? []), imgX] }))
      }
    }
  }

  const onMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging) return
    const { dx, dy } = getPos(e)
    if (dragging.type === 'h') {
      const imgY = Math.max(1, Math.min(sourceImageHeight - 1, Math.round(dy / scale)))
      setHCuts(p => p.map(c => c.id === dragging.id ? { ...c, y: imgY } : c))
    } else {
      const imgX = Math.max(1, Math.min(sourceImageWidth - 1, Math.round(dx / scale)))
      setRowVCuts(p => ({
        ...p,
        [dragging.rowKey]: (p[dragging.rowKey] ?? []).map((x, i) => i === dragging.idx ? imgX : x),
      }))
    }
  }

  const onDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { dx, dy } = getPos(e)
    const near = findNear(dx, dy)
    if (!near) return
    if (near.type === 'h') {
      setHCuts(p => p.filter(c => c.id !== near.id))
      // Remove V cuts for this row (its ID was the key)
      setRowVCuts(p => { const n = { ...p }; delete n[near.id]; return n })
    } else {
      setRowVCuts(p => ({
        ...p,
        [near.rowKey]: (p[near.rowKey] ?? []).filter((_, i) => i !== near.idx),
      }))
    }
  }

  const cropCell = (cell: Slice): Promise<Blob> =>
    new Promise((resolve, reject) => {
      const off = document.createElement('canvas')
      off.width = cell.width
      off.height = cell.height
      const ctx = off.getContext('2d')!
      ctx.drawImage(imgRef.current!, cell.x, cell.y, cell.width, cell.height, 0, 0, cell.width, cell.height)
      off.toBlob(b => b ? resolve(b) : reject(new Error('Falha ao gerar blob')), 'image/jpeg', 0.92)
    })

  const handleGenerate = async () => {
    setProcessing(true)
    setUploadStatus('uploading')
    try {
      const cells = getCells()
      const final: Slice[] = []
      for (const cell of cells) {
        const blob = await cropCell(cell)
        const url = await uploadSlice(blob, `r${cell.row}-c${cell.col}.jpg`)
        const link = localLinks[cell.id]
        if (link) setLink(cell.id, { sliceId: cell.id, ...link })
        final.push({ ...cell, uploadedUrl: url })
      }
      setSlices(final)
      setUploadStatus('done')
      navigate('/preview')
    } catch (err) {
      setUploadStatus('error')
      alert(`Erro no upload: ${err instanceof Error ? err.message : 'desconhecido'}`)
    } finally {
      setProcessing(false)
    }
  }

  if (!sourceImage) return null

  const cells = getCells()
  const sortedH = getSortedH()
  const rows = Array.from(new Set(cells.map(c => c.row)))

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col">
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800 gap-4">
        <button onClick={() => navigate('/')} className="text-gray-400 hover:text-white text-sm shrink-0">
          ← Voltar
        </button>
        <div className="flex gap-1 bg-gray-900 rounded-lg p-1">
          <button
            onClick={() => setMode('h')}
            className={`text-xs px-3 py-1 rounded-md transition-colors ${mode === 'h' ? 'bg-red-600 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            — Horizontal
          </button>
          <button
            onClick={() => setMode('v')}
            className={`text-xs px-3 py-1 rounded-md transition-colors ${mode === 'v' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
          >
            | Vertical
          </button>
        </div>
        <button
          onClick={handleGenerate}
          disabled={processing || cells.length < 1}
          className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm px-4 py-1.5 rounded-lg transition-colors shrink-0"
        >
          {processing ? 'Processando...' : `Gerar E-mail (${cells.length} célula${cells.length !== 1 ? 's' : ''}) →`}
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-auto p-6 flex flex-col items-center">
          <p className="text-xs text-gray-500 mb-3 text-center">
            {mode === 'h'
              ? '— Horizontal: clique para adicionar faixa de corte'
              : '| Vertical: clique dentro de uma faixa para subdividi-la'}
            {' '}· Arraste para mover · Duplo clique para remover
          </p>
          <canvas
            ref={canvasRef}
            width={DISPLAY_WIDTH}
            height={displayHeight}
            className="block border border-gray-700"
            style={{ cursor: dragging ? 'grabbing' : 'crosshair' }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={() => setDragging(null)}
            onMouseLeave={() => setDragging(null)}
            onDoubleClick={onDoubleClick}
          />
        </div>

        <div className="w-72 border-l border-gray-800 overflow-y-auto p-4 space-y-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">
            {cells.length} célula{cells.length !== 1 ? 's' : ''} · {rows.length} linha{rows.length !== 1 ? 's' : ''}
          </p>

          {/* Pixel inputs for H cuts */}
          {sortedH.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-gray-600 font-medium">Cortes horizontais (Y em px)</p>
              {sortedH.map((cut, i) => (
                <div key={cut.id} className="flex items-center gap-2">
                  <span className="text-xs text-red-400 w-4">H{i + 1}</span>
                  <input
                    type="number"
                    min={1}
                    max={sourceImageHeight - 1}
                    value={cut.y}
                    onChange={e => {
                      const v = Math.max(1, Math.min(sourceImageHeight - 1, Number(e.target.value)))
                      setHCuts(p => p.map(c => c.id === cut.id ? { ...c, y: v } : c))
                    }}
                    className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-red-500"
                  />
                  <span className="text-xs text-gray-600">px</span>
                </div>
              ))}
            </div>
          )}

          {cells.length === 0 && (
            <p className="text-xs text-gray-600">Clique na imagem para criar cortes.</p>
          )}

          {/* Cells per row */}
          {rows.map(r => {
            const rowCells = cells.filter(c => c.row === r)
            const rKey = getRowKey(r, sortedH)
            const vList = (rowVCuts[rKey] ?? []).sort((a, b) => a - b)
            return (
              <div key={r} className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-600 font-medium">Linha {r + 1} — {rowCells[0]?.height}px</p>
                </div>

                {/* Pixel inputs for V cuts within this row */}
                {vList.length > 0 && (
                  <div className="space-y-1 pl-2 border-l border-blue-900">
                    {vList.map((x, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="text-xs text-blue-400 w-4">V{i + 1}</span>
                        <input
                          type="number"
                          min={1}
                          max={sourceImageWidth - 1}
                          value={x}
                          onChange={e => {
                            const v = Math.max(1, Math.min(sourceImageWidth - 1, Number(e.target.value)))
                            setRowVCuts(p => ({
                              ...p,
                              [rKey]: (p[rKey] ?? []).map((val, j) => j === i ? v : val),
                            }))
                          }}
                          className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-500"
                        />
                        <span className="text-xs text-gray-600">px</span>
                      </div>
                    ))}
                  </div>
                )}

                {rowCells.map(cell => (
                  <div key={cell.id} className="bg-gray-900 rounded-lg p-3 space-y-2">
                    <p className="text-xs text-gray-400">
                      Img {String(cell.index + 1).padStart(2, '0')}{rowCells.length > 1 ? ` · Col ${cell.col + 1}` : ''} — {cell.width}×{cell.height}px
                    </p>
                    <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={localLinks[cell.id]?.isClickable ?? false}
                        onChange={e => setLocalLinks(p => ({
                          ...p,
                          [cell.id]: { href: p[cell.id]?.href ?? '', isClickable: e.target.checked },
                        }))}
                        className="accent-blue-500"
                      />
                      Tem link
                    </label>
                    {localLinks[cell.id]?.isClickable && (
                      <input
                        type="url"
                        placeholder="https://..."
                        value={localLinks[cell.id]?.href ?? ''}
                        onChange={e => setLocalLinks(p => ({
                          ...p,
                          [cell.id]: { ...p[cell.id], href: e.target.value },
                        }))}
                        className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    )}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
