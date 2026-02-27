import { useEffect, useRef, useState, useCallback } from 'react'
import { useAnnotations } from '../../hooks/useAnnotations'
import { ANNOTATION_COLORS, MIN_RECT_SIZE } from '../../constants'
import { normalizeRect, toDisplayCoords, toNaturalCoords, rectContainsPoint } from '../../utils/canvasUtils'
import type { Annotation } from '../../types'

interface Props {
  imageUrl: string
  zoom: number
}

// ── Canvas drawing helpers ─────────────────────────────────────────────────

function drawAnnotationRect(
  ctx: CanvasRenderingContext2D,
  ann: Annotation,
  scaleX: number,
  scaleY: number,
  isSelected: boolean,
) {
  const r = toDisplayCoords(ann.rect, scaleX, scaleY)
  const color = isSelected ? ANNOTATION_COLORS.selected : ANNOTATION_COLORS.default

  ctx.fillStyle = isSelected ? 'rgba(245,158,11,0.12)' : 'rgba(59,130,246,0.12)'
  ctx.fillRect(r.x, r.y, r.width, r.height)

  ctx.strokeStyle = color
  ctx.lineWidth = isSelected ? 2.5 : 1.5
  ctx.setLineDash([])
  ctx.strokeRect(r.x, r.y, r.width, r.height)

  if (ann.label) {
    ctx.font = 'bold 11px system-ui, sans-serif'
    const textWidth = ctx.measureText(ann.label).width
    const chipX = r.x
    const chipY = r.y > 18 ? r.y - 18 : r.y + r.height + 2
    ctx.fillStyle = color
    ctx.fillRect(chipX, chipY, textWidth + 8, 16)
    ctx.fillStyle = '#fff'
    ctx.fillText(ann.label, chipX + 4, chipY + 11)
  }
}

function drawDashedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.setLineDash([6, 3])
  ctx.strokeRect(x, y, w, h)
  ctx.setLineDash([])
}

// ── Component ──────────────────────────────────────────────────────────────

export function AnnotationCanvas({ imageUrl, zoom }: Props) {
  const imgRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const {
    currentAnnotations,
    selectedAnnotationId,
    pendingRect,
    setPendingRect,
    setSelectedAnnotationId,
    deleteAnnotation,
    undo,
    currentImageId,
  } = useAnnotations()

  // fitDims: the rendered dimensions at zoom=1 (captured on first image load)
  const [fitDims, setFitDims] = useState<{ w: number; h: number } | null>(null)

  const [isDrawing, setIsDrawing] = useState(false)
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null)
  const [currentPos, setCurrentPos] = useState<{ x: number; y: number } | null>(null)

  // Compute explicit display dimensions (null = let CSS constraints do the sizing)
  const displayW = fitDims ? Math.round(fitDims.w * zoom) : undefined
  const displayH = fitDims ? Math.round(fitDims.h * zoom) : undefined

  // ── Canvas sync ────────────────────────────────────────────────────────

  const syncAndRedraw = useCallback(() => {
    const img = imgRef.current
    const canvas = canvasRef.current
    if (!img || !canvas || !img.naturalWidth) return

    const targetW = img.clientWidth
    const targetH = img.clientHeight
    if (targetW === 0 || targetH === 0) return

    // Sync canvas pixel buffer and CSS size
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
      canvas.style.width = `${targetW}px`
      canvas.style.height = `${targetH}px`
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const scaleX = canvas.width / img.naturalWidth
    const scaleY = canvas.height / img.naturalHeight

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    for (const ann of currentAnnotations) {
      drawAnnotationRect(ctx, ann, scaleX, scaleY, ann.id === selectedAnnotationId)
    }

    if (pendingRect) {
      const r = toDisplayCoords(pendingRect, scaleX, scaleY)
      drawDashedRect(ctx, r.x, r.y, r.width, r.height, ANNOTATION_COLORS.hover)
    }

    if (isDrawing && startPos && currentPos) {
      const r = normalizeRect(startPos.x, startPos.y, currentPos.x, currentPos.y)
      drawDashedRect(ctx, r.x, r.y, r.width, r.height, ANNOTATION_COLORS.hover)
    }
  }, [currentAnnotations, selectedAnnotationId, pendingRect, isDrawing, startPos, currentPos])

  useEffect(() => {
    syncAndRedraw()
  }, [syncAndRedraw])

  // ResizeObserver: re-sync when image display size changes (e.g. on zoom prop change)
  useEffect(() => {
    const img = imgRef.current
    if (!img) return
    const observer = new ResizeObserver(() => syncAndRedraw())
    observer.observe(img)
    return () => observer.disconnect()
  }, [syncAndRedraw])

  // ── Canvas coordinate helpers ──────────────────────────────────────────

  // Uses rect.width / canvas.width ratio — correct at any zoom level driven by explicit width
  const getCanvasPoint = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return null
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    }
  }, [])

  // ── Keyboard shortcuts ─────────────────────────────────────────────────

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as Element).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedAnnotationId) {
        void deleteAnnotation(selectedAnnotationId)
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        void undo()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [selectedAnnotationId, deleteAnnotation, undo])

  // ── Mouse handlers ─────────────────────────────────────────────────────

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      e.preventDefault()
      const pt = getCanvasPoint(e)
      if (!pt) return
      setPendingRect(null)
      setIsDrawing(true)
      setStartPos(pt)
      setCurrentPos(pt)
    },
    [getCanvasPoint, setPendingRect],
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing) return
      const pt = getCanvasPoint(e)
      if (pt) setCurrentPos(pt)
    },
    [isDrawing, getCanvasPoint],
  )

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing || !startPos) return
      const endPt = getCanvasPoint(e) ?? startPos
      const displayRect = normalizeRect(startPos.x, startPos.y, endPt.x, endPt.y)

      setIsDrawing(false)
      setStartPos(null)
      setCurrentPos(null)

      const img = imgRef.current
      if (!img) return

      if (displayRect.width < MIN_RECT_SIZE || displayRect.height < MIN_RECT_SIZE) {
        const scaleX = img.clientWidth / img.naturalWidth
        const scaleY = img.clientHeight / img.naturalHeight
        const clicked = currentAnnotations.find((ann) => {
          const dr = toDisplayCoords(ann.rect, scaleX, scaleY)
          return rectContainsPoint(dr, endPt.x, endPt.y)
        })
        setSelectedAnnotationId(clicked?.id ?? null)
        return
      }

      const scaleX = img.clientWidth / img.naturalWidth
      const scaleY = img.clientHeight / img.naturalHeight
      const naturalRect = toNaturalCoords(displayRect, scaleX, scaleY)
      setPendingRect(naturalRect)
    },
    [isDrawing, startPos, getCanvasPoint, currentAnnotations, setPendingRect, setSelectedAnnotationId],
  )

  const handleMouseLeave = useCallback(() => {
    if (isDrawing) {
      setIsDrawing(false)
      setStartPos(null)
      setCurrentPos(null)
    }
  }, [isDrawing])

  // ── Reset on image change ──────────────────────────────────────────────

  useEffect(() => {
    setFitDims(null)
    const canvas = canvasRef.current
    if (canvas) {
      canvas.width = 0
      canvas.height = 0
    }
  }, [currentImageId, imageUrl])

  // ── Capture fitDims on image load ──────────────────────────────────────

  const handleImageLoad = useCallback(() => {
    const img = imgRef.current
    if (!img) return
    // Capture the "1×" displayed size (with max-width/height constraints active)
    setFitDims({ w: img.clientWidth, h: img.clientHeight })
    syncAndRedraw()
  }, [syncAndRedraw])

  // ── Render ─────────────────────────────────────────────────────────────

  const imgStyle: React.CSSProperties =
    displayW !== undefined && displayH !== undefined
      ? { display: 'block', width: displayW, height: displayH, userSelect: 'none' }
      : {
          display: 'block',
          maxWidth: 'calc(100vw - 22rem)',
          maxHeight: 'calc(100vh - 3rem)',
          userSelect: 'none',
        }

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <img
        ref={imgRef}
        src={imageUrl}
        alt="Annotation target"
        draggable={false}
        onLoad={handleImageLoad}
        style={imgStyle}
      />
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', top: 0, left: 0, cursor: 'crosshair' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      />
    </div>
  )
}
