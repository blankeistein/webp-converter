import { useState, useRef, useCallback, useEffect } from 'react'
import JSZip from 'jszip'
import {
  Zap,
  ImagePlus,
  SlidersHorizontal,
  CheckCircle2,
  Download,
  Trash2,
  Layers,
  Image,
  X,
  PackageOpen,
  Loader2,
  AlertCircle,
} from 'lucide-react'

// Helper: Format Bytes
function formatBytes(bytes, decimals = 2) {
  if (!+bytes) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

// Helper: Convert a File to WebP blob via canvas
function convertToWebP(file, quality) {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    const reader = new FileReader()
    reader.onload = (e) => {
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error('Conversion failed'))
          },
          'image/webp',
          quality
        )
      }
      img.onerror = reject
      img.src = e.target.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

// ─── Single Mode ─────────────────────────────────────────────────────────────

function SingleMode() {
  const [isDragging, setIsDragging] = useState(false)
  const [currentFile, setCurrentFile] = useState(null)
  const [originalDataUrl, setOriginalDataUrl] = useState(null)
  const [quality, setQuality] = useState(0.8)
  const [blobUrl, setBlobUrl] = useState(null)
  const [newSize, setNewSize] = useState(0)

  const fileInputRef = useRef(null)
  const canvasRef = useRef(null)
  const imageRef = useRef(new window.Image())
  const blobUrlRef = useRef(null)
  const debounceRef = useRef(null)

  const processImage = useCallback((q) => {
    const canvas = canvasRef.current
    if (!canvas || !currentFile) return
    canvas.toBlob(
      (blob) => {
        if (!blob) return
        if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current)
        const url = URL.createObjectURL(blob)
        blobUrlRef.current = url
        setBlobUrl(url)
        setNewSize(blob.size)
      },
      'image/webp',
      q
    )
  }, [currentFile])

  useEffect(() => {
    if (!originalDataUrl) return
    const img = imageRef.current
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      processImage(quality)
    }
    img.src = originalDataUrl
  }, [originalDataUrl])

  const handleSliderChange = (e) => {
    const val = parseFloat(e.target.value)
    setQuality(val)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => processImage(val), 50)
  }

  const loadFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setCurrentFile(file)
    const reader = new FileReader()
    reader.onload = (e) => setOriginalDataUrl(e.target.result)
    reader.readAsDataURL(file)
  }

  const handleRemove = () => {
    setCurrentFile(null)
    setOriginalDataUrl(null)
    setBlobUrl(null)
    setNewSize(0)
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = null
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDownload = () => {
    if (!blobUrlRef.current || !currentFile) return
    const link = document.createElement('a')
    link.href = blobUrlRef.current
    link.download = currentFile.name.split('.')[0] + '_compressed.webp'
    link.click()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    loadFile(file)
  }

  const savings = currentFile && currentFile.size
    ? ((currentFile.size - newSize) / currentFile.size) * 100
    : 0

  const isEditor = !!currentFile

  return (
    <div>
      {/* Dropzone */}
      {!isEditor && (
        <div
          onDragEnter={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`relative border-4 p-12 text-center transition-all cursor-pointer group
            ${isDragging
              ? 'bg-neo-sky-dark border-solid border-black'
              : 'bg-neo-sky border-dashed border-black hover:bg-neo-sky-dark hover:border-solid'
            }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png, image/jpeg, image/gif"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            onChange={(e) => loadFile(e.target.files[0])}
          />
          <div className="flex flex-col items-center gap-6 pointer-events-none">
            <div className="w-20 h-20 bg-neo-yellow border-2 border-black rounded-full flex items-center justify-center shadow-neo group-hover:scale-110 transition-transform duration-200">
              <ImagePlus className="w-10 h-10 text-black" />
            </div>
            <div>
              <h3 className="text-2xl font-bold uppercase">Drop Image Here</h3>
              <p className="font-medium mt-2 bg-black text-white inline-block px-2">SUPPORTS JPG, PNG, GIF</p>
            </div>
          </div>
        </div>
      )}

      {/* Editor */}
      {isEditor && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Controls & Original */}
          <div className="space-y-6">
            {/* Slider */}
            <div className="bg-neo-sky border-2 border-black p-5 shadow-neo">
              <div className="flex justify-between items-center mb-4">
                <label className="text-sm font-bold uppercase flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5" /> Compression
                </label>
                <span className="bg-black text-neo-yellow px-2 py-1 font-mono font-bold border border-black">
                  {Math.round(quality * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={quality}
                onChange={handleSliderChange}
                className="mb-2"
              />
              <div className="flex justify-between text-xs font-bold font-mono mt-2">
                <span>LOW SIZE</span>
                <span>HIGH QUAL</span>
              </div>
            </div>

            {/* Original Info */}
            <div className="flex items-center justify-between gap-4 p-4 bg-white border-2 border-black shadow-neo">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-gray-100 border-2 border-black flex items-center justify-center overflow-hidden relative">
                  <div className="absolute inset-0 checkerboard opacity-50" />
                  <img
                    src={originalDataUrl}
                    alt="Original thumbnail"
                    className="w-full h-full object-contain relative z-10"
                  />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase bg-gray-200 inline-block px-1 mb-1">Original</p>
                  <p className="font-mono text-lg font-bold">{currentFile ? formatBytes(currentFile.size) : '0 KB'}</p>
                </div>
              </div>
              <button
                onClick={handleRemove}
                title="Remove & Upload New"
                className="bg-[#FF6B6B] hover:bg-red-400 text-black border-2 border-black p-2 shadow-neo active:shadow-neo-none active:translate-x-[2px] active:translate-y-[2px] transition-all"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Right: Preview & Result */}
          <div className="flex flex-col h-full space-y-6">
            {/* Preview Box */}
            <div className="flex-1 bg-gray-100 border-2 border-black relative overflow-hidden min-h-[250px] flex items-center justify-center shadow-neo checkerboard">
              {blobUrl && (
                <img
                  src={blobUrl}
                  alt="WebP preview"
                  className="max-w-full max-h-[300px] object-contain relative z-10"
                />
              )}
              <div className="absolute top-4 right-4 bg-neo-lime border-2 border-black text-black px-3 py-1 font-bold shadow-neo z-20 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> WEBP
              </div>
            </div>

            {/* Stats & Download */}
            <div className="bg-neo-main border-2 border-black p-5 shadow-neo flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase mb-1">New Size</p>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-mono font-bold bg-white border-2 border-black px-2">
                    {formatBytes(newSize)}
                  </span>
                  <span
                    className={`text-xs font-bold border-2 border-black px-2 py-1 ${savings < 0
                      ? 'bg-[#FF6B6B] text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                      : 'bg-neo-lime text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                      }`}
                  >
                    {savings > 0 ? '-' : '+'}{Math.abs(savings).toFixed(1)}%
                  </span>
                </div>
              </div>
              <button
                onClick={handleDownload}
                className="w-full sm:w-auto bg-neo-cyan hover:bg-neo-cyan-dark text-black border-2 border-black px-6 py-3 font-bold shadow-neo active:shadow-neo-none active:translate-x-[5px] active:translate-y-[5px] transition-all flex items-center justify-center gap-2"
              >
                <Download className="w-5 h-5" /> SAVE FILE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Canvas */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}

// ─── Bulk Mode ────────────────────────────────────────────────────────────────

const STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  DONE: 'done',
  ERROR: 'error',
}

function BulkMode() {
  const [isDragging, setIsDragging] = useState(false)
  const [items, setItems] = useState([]) // { id, file, status, originalSize, newSize, blobUrl, error }
  const [quality, setQuality] = useState(0.8)
  const [isZipping, setIsZipping] = useState(false)
  const fileInputRef = useRef(null)

  const addFiles = (files) => {
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'))
    if (!imageFiles.length) return
    const newItems = imageFiles.map(file => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
      file,
      status: STATUS.PENDING,
      originalSize: file.size,
      newSize: 0,
      blobUrl: null,
      preview: URL.createObjectURL(file),
      error: null,
    }))
    setItems(prev => [...prev, ...newItems])
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const removeItem = (id) => {
    setItems(prev => {
      const item = prev.find(i => i.id === id)
      if (item?.blobUrl) URL.revokeObjectURL(item.blobUrl)
      if (item?.preview) URL.revokeObjectURL(item.preview)
      return prev.filter(i => i.id !== id)
    })
  }

  const clearAll = () => {
    items.forEach(i => {
      if (i.blobUrl) URL.revokeObjectURL(i.blobUrl)
      if (i.preview) URL.revokeObjectURL(i.preview)
    })
    setItems([])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const convertAll = async () => {
    const pendingItems = items.filter(i => i.status === STATUS.PENDING)
    if (!pendingItems.length) return

    for (const item of pendingItems) {
      // Mark as processing
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, status: STATUS.PROCESSING } : i))
      try {
        const blob = await convertToWebP(item.file, quality)
        const blobUrl = URL.createObjectURL(blob)
        setItems(prev => prev.map(i =>
          i.id === item.id
            ? { ...i, status: STATUS.DONE, newSize: blob.size, blobUrl }
            : i
        ))
      } catch {
        setItems(prev => prev.map(i =>
          i.id === item.id
            ? { ...i, status: STATUS.ERROR, error: 'Conversion failed' }
            : i
        ))
      }
    }
  }

  const downloadAll = async () => {
    const doneItems = items.filter(i => i.status === STATUS.DONE && i.blobUrl)
    if (!doneItems.length) return
    setIsZipping(true)
    try {
      const zip = new JSZip()
      for (const item of doneItems) {
        const res = await fetch(item.blobUrl)
        const blob = await res.blob()
        const name = item.file.name.replace(/\.[^.]+$/, '') + '.webp'
        zip.file(name, blob)
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(zipBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'webp_converted.zip'
      link.click()
      URL.revokeObjectURL(url)
    } finally {
      setIsZipping(false)
    }
  }

  const downloadSingle = (item) => {
    if (!item.blobUrl) return
    const link = document.createElement('a')
    link.href = item.blobUrl
    link.download = item.file.name.replace(/\.[^.]+$/, '') + '.webp'
    link.click()
  }

  const pendingCount = items.filter(i => i.status === STATUS.PENDING).length
  const doneCount = items.filter(i => i.status === STATUS.DONE).length
  const processingCount = items.filter(i => i.status === STATUS.PROCESSING).length
  const hasItems = items.length > 0

  return (
    <div className="space-y-6">
      {/* Quality Slider */}
      <div className="bg-neo-sky border-2 border-black p-5 shadow-neo">
        <div className="flex justify-between items-center mb-4">
          <label className="text-sm font-bold uppercase flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5" /> Quality for All
          </label>
          <span className="bg-black text-neo-yellow px-2 py-1 font-mono font-bold border border-black">
            {Math.round(quality * 100)}%
          </span>
        </div>
        <input
          type="range"
          min="0.1"
          max="1"
          step="0.05"
          value={quality}
          onChange={(e) => setQuality(parseFloat(e.target.value))}
          className="mb-2"
        />
        <div className="flex justify-between text-xs font-bold font-mono mt-2">
          <span>LOW SIZE</span>
          <span>HIGH QUAL</span>
        </div>
      </div>

      {/* Drop Zone */}
      <div
        onDragEnter={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border-4 p-8 text-center transition-all cursor-pointer group
          ${isDragging
            ? 'bg-neo-sky-dark border-solid border-black'
            : 'bg-neo-sky border-dashed border-black hover:bg-neo-sky-dark hover:border-solid'
          }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png, image/jpeg, image/gif"
          multiple
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          onChange={(e) => addFiles(e.target.files)}
        />
        <div className="flex flex-col items-center gap-4 pointer-events-none">
          <div className="w-16 h-16 bg-neo-yellow border-2 border-black rounded-full flex items-center justify-center shadow-neo group-hover:scale-110 transition-transform duration-200">
            <Layers className="w-8 h-8 text-black" />
          </div>
          <div>
            <h3 className="text-xl font-bold uppercase">Drop Multiple Images</h3>
            <p className="font-medium mt-1 bg-black text-white inline-block px-2 text-sm">SELECT OR DRAG JPG, PNG, GIF</p>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      {hasItems && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white border-2 border-black shadow-neo">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-mono font-bold text-sm bg-gray-100 border border-black px-2 py-1">
              {items.length} file{items.length !== 1 ? 's' : ''}
            </span>
            {doneCount > 0 && (
              <span className="font-mono font-bold text-sm bg-neo-lime border border-black px-2 py-1">
                {doneCount} converted
              </span>
            )}
            {processingCount > 0 && (
              <span className="font-mono font-bold text-sm bg-neo-yellow border border-black px-2 py-1 flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" /> processing...
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {pendingCount > 0 && (
              <button
                onClick={convertAll}
                disabled={processingCount > 0}
                className="bg-neo-pink hover:bg-pink-300 disabled:opacity-50 disabled:cursor-not-allowed text-black border-2 border-black px-4 py-2 font-bold shadow-neo active:shadow-neo-none active:translate-x-[3px] active:translate-y-[3px] transition-all flex items-center gap-2"
              >
                <Zap className="w-4 h-4" />
                CONVERT {pendingCount > 0 ? `(${pendingCount})` : ''}
              </button>
            )}
            {doneCount > 0 && (
              <button
                onClick={downloadAll}
                disabled={isZipping}
                className="bg-neo-cyan hover:bg-neo-cyan-dark disabled:opacity-50 disabled:cursor-not-allowed text-black border-2 border-black px-4 py-2 font-bold shadow-neo active:shadow-neo-none active:translate-x-[3px] active:translate-y-[3px] transition-all flex items-center gap-2"
              >
                {isZipping ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageOpen className="w-4 h-4" />}
                {isZipping ? 'ZIPPING...' : `DOWNLOAD ALL (${doneCount})`}
              </button>
            )}
            <button
              onClick={clearAll}
              className="bg-[#FF6B6B] hover:bg-red-400 text-black border-2 border-black px-3 py-2 font-bold shadow-neo active:shadow-neo-none active:translate-x-[3px] active:translate-y-[3px] transition-all flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" /> CLEAR ALL
            </button>
          </div>
        </div>
      )}

      {/* File List */}
      {hasItems && (
        <div className="space-y-3">
          {items.map((item) => {
            const savings = item.newSize && item.originalSize
              ? ((item.originalSize - item.newSize) / item.originalSize) * 100
              : null
            return (
              <div
                key={item.id}
                className={`flex items-center gap-4 p-3 border-2 border-black shadow-neo transition-all
                  ${item.status === STATUS.DONE ? 'bg-neo-lime/20' : ''}
                  ${item.status === STATUS.ERROR ? 'bg-[#FF6B6B]/20' : ''}
                  ${item.status === STATUS.PROCESSING ? 'bg-neo-yellow/20' : ''}
                  ${item.status === STATUS.PENDING ? 'bg-white' : ''}
                `}
              >
                {/* Thumbnail */}
                <div className="w-14 h-14 flex-shrink-0 border-2 border-black overflow-hidden checkerboard relative">
                  <img src={item.preview} alt={item.file.name} className="w-full h-full object-cover relative z-10" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{item.file.name}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className="text-xs font-mono bg-gray-100 border border-black px-1">
                      {formatBytes(item.originalSize)}
                    </span>
                    {item.status === STATUS.DONE && (
                      <>
                        <span className="text-xs font-mono">→</span>
                        <span className="text-xs font-mono bg-neo-lime border border-black px-1">
                          {formatBytes(item.newSize)}
                        </span>
                        {savings !== null && (
                          <span className={`text-xs font-bold border border-black px-1
                            ${savings < 0 ? 'bg-[#FF6B6B]' : 'bg-neo-lime'}`}>
                            {savings > 0 ? '-' : '+'}{Math.abs(savings).toFixed(1)}%
                          </span>
                        )}
                      </>
                    )}
                    {item.status === STATUS.PROCESSING && (
                      <span className="text-xs font-bold flex items-center gap-1 text-black">
                        <Loader2 className="w-3 h-3 animate-spin" /> Converting...
                      </span>
                    )}
                    {item.status === STATUS.ERROR && (
                      <span className="text-xs font-bold flex items-center gap-1 text-[#FF6B6B]">
                        <AlertCircle className="w-3 h-3" /> {item.error}
                      </span>
                    )}
                    {item.status === STATUS.PENDING && (
                      <span className="text-xs font-bold text-gray-500">Pending...</span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {item.status === STATUS.DONE && (
                    <button
                      onClick={() => downloadSingle(item)}
                      title="Download this file"
                      className="bg-neo-cyan hover:bg-neo-cyan-dark text-black border-2 border-black p-1.5 shadow-neo active:shadow-neo-none active:translate-x-[2px] active:translate-y-[2px] transition-all"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => removeItem(item.id)}
                    title="Remove"
                    className="bg-white hover:bg-red-100 text-black border-2 border-black p-1.5 shadow-neo active:shadow-neo-none active:translate-x-[2px] active:translate-y-[2px] transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Empty state */}
      {!hasItems && (
        <div className="text-center py-8 text-gray-400">
          <Image className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-bold text-sm uppercase">No images added yet</p>
        </div>
      )}
    </div>
  )
}

// ─── Root App ────────────────────────────────────────────────────────────────

export default function App() {
  const [activeTab, setActiveTab] = useState('single') // 'single' | 'bulk'

  return (
    <div className="bg-neo-main bg-grid-pattern bg-20 min-h-screen flex flex-col items-center justify-center p-4 text-black selection:bg-neo-lime selection:text-black">
      {/* Main Card */}
      <div className="w-full max-w-4xl bg-white border-4 border-black shadow-neo-lg overflow-hidden">

        {/* Header */}
        <div className="bg-neo-pink border-b-4 border-black p-6 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="bg-white border-2 border-black p-2 shadow-neo">
              <Zap className="w-6 h-6 text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight uppercase">WebP Compressor</h1>
              <p className="text-xs font-bold bg-black text-white inline-block px-2 py-0.5 mt-1">CLIENT-SIDE TOOL</p>
            </div>
          </div>
          <div className="hidden sm:block">
            <div className="bg-white border-2 border-black px-3 py-1 font-mono text-xs font-bold shadow-neo transform -rotate-2">
              JPG/PNG/GIF → WEBP
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b-4 border-black">
          <button
            onClick={() => setActiveTab('single')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 font-bold uppercase text-sm border-r-2 border-black transition-all
              ${activeTab === 'single'
                ? 'bg-neo-yellow text-black'
                : 'bg-white text-gray-500 hover:bg-gray-50'
              }`}
          >
            <Image className="w-4 h-4" /> Single
          </button>
          <button
            onClick={() => setActiveTab('bulk')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 font-bold uppercase text-sm transition-all
              ${activeTab === 'bulk'
                ? 'bg-neo-yellow text-black'
                : 'bg-white text-gray-500 hover:bg-gray-50'
              }`}
          >
            <Layers className="w-4 h-4" /> Bulk Convert
            <span className="bg-neo-pink border border-black text-black text-xs px-1 font-mono">NEW</span>
          </button>
        </div>

        <div className="p-8 bg-white">
          {activeTab === 'single' ? <SingleMode /> : <BulkMode />}
        </div>
      </div>
    </div>
  )
}
