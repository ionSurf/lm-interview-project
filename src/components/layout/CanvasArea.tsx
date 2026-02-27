import { useCallback, useEffect, useRef, useState } from 'react'
import { useAnnotations } from '../../hooks/useAnnotations'
import { AnnotationCanvas } from '../canvas/AnnotationCanvas'

const MIN_ZOOM = 0.15
const MAX_ZOOM = 8
const ZOOM_STEP = 1.15

function clampZoom(z: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))
}

export function CanvasArea() {
  const { isDbOpen, currentImage, imageUrls } = useAnnotations()
  const imageUrl = currentImage ? imageUrls[currentImage.id] : undefined

  const [zoom, setZoom] = useState(1)
  const containerRef = useRef<HTMLDivElement>(null)

  // Attach wheel listener with passive:false so we can call preventDefault
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const handler = (e: WheelEvent) => {
      if (!imageUrl) return
      e.preventDefault()
      const factor = e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP
      setZoom((z) => clampZoom(z * factor))
    }
    el.addEventListener('wheel', handler, { passive: false })
    return () => el.removeEventListener('wheel', handler)
  }, [imageUrl])

  // Reset zoom when image changes
  useEffect(() => {
    setZoom(1)
  }, [currentImage?.id])

  const zoomIn = useCallback(() => setZoom((z) => clampZoom(z * ZOOM_STEP)), [])
  const zoomOut = useCallback(() => setZoom((z) => clampZoom(z / ZOOM_STEP)), [])
  const zoomReset = useCallback(() => setZoom(1), [])

  const showCanvas = isDbOpen && currentImage && imageUrl

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-auto bg-gray-900 relative"
      data-testid="canvas-area"
    >
      {/* Centred content area — min-w/h ensures centering when content is smaller */}
      <div className="min-w-full min-h-full flex items-center justify-center p-4">
        {!isDbOpen && (
          <p className="text-gray-400 text-lg select-none">Open a database file to start</p>
        )}

        {isDbOpen && !currentImage && (
          <p className="text-gray-400 text-lg select-none">
            Select an image from the side panel
          </p>
        )}

        {isDbOpen && currentImage && !imageUrl && (
          <p className="text-gray-400 text-lg select-none">
            Attach the image file from the side panel
          </p>
        )}

        {showCanvas && <AnnotationCanvas imageUrl={imageUrl} zoom={zoom} />}
      </div>

      {/* Zoom toolbar — fixed to bottom-right of the canvas area, outside the scroll content */}
      {showCanvas && (
        <div
          className="sticky bottom-4 z-10 flex justify-end pr-4 pointer-events-none"
          data-testid="zoom-toolbar"
        >
          <div className="pointer-events-auto flex items-center gap-1 bg-gray-800/85 backdrop-blur-sm rounded-lg px-2 py-1 text-white text-xs shadow-lg">
            <button
              onClick={zoomOut}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/10 transition-colors font-bold text-base leading-none"
              aria-label="Zoom out"
              title="Zoom out (scroll down)"
            >
              −
            </button>
            <span className="w-11 text-center tabular-nums select-none">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={zoomIn}
              className="w-6 h-6 flex items-center justify-center rounded hover:bg-white/10 transition-colors font-bold text-base leading-none"
              aria-label="Zoom in"
              title="Zoom in (scroll up)"
            >
              +
            </button>
            <div className="w-px h-4 bg-white/20 mx-0.5" />
            <button
              onClick={zoomReset}
              className="px-1.5 h-6 flex items-center justify-center rounded hover:bg-white/10 transition-colors text-xs"
              aria-label="Reset zoom"
              title="Reset zoom"
            >
              ↺
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
