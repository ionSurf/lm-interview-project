import React, { createContext, useCallback, useEffect, useRef, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import type { Annotation, AnnotatedImage, Database, Rect } from '../types'
import * as fileSystemService from '../services/fileSystemService'
import { generateThumbnail } from '../utils/imageUtils'

// ── Types ──────────────────────────────────────────────────────────────────

interface AnnotationContextValue {
  // State
  db: Database | null
  isDbOpen: boolean
  currentImageId: string | null
  selectedAnnotationId: string | null
  editingAnnotationId: string | null
  pendingRect: Rect | null
  imageUrls: Record<string, string>
  imageThumbnails: Record<string, string>
  canUndo: boolean

  // Derived
  currentImage: AnnotatedImage | null
  currentAnnotations: Annotation[]

  // Actions
  openDatabase: () => Promise<void>
  createDatabase: () => Promise<void>
  importImage: () => Promise<void>
  attachImageFile: (imageId: string) => Promise<void>
  addAnnotation: (annotation: Annotation) => Promise<void>
  updateAnnotation: (annotation: Annotation) => Promise<void>
  deleteAnnotation: (id: string) => Promise<void>
  undo: () => Promise<void>
  setCurrentImage: (id: string | null) => void
  setSelectedAnnotationId: (id: string | null) => void
  setEditingAnnotationId: (id: string | null) => void
  setPendingRect: (rect: Rect | null) => void
}

// ── Context ────────────────────────────────────────────────────────────────

export const AnnotationContext = createContext<AnnotationContextValue | null>(null)

// ── Provider ───────────────────────────────────────────────────────────────

interface Props {
  children: React.ReactNode
}

export function AnnotationProvider({ children }: Props) {
  const [db, setDb] = useState<Database | null>(null)
  const [currentImageId, setCurrentImageId] = useState<string | null>(null)
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null)
  const [editingAnnotationId, setEditingAnnotationId] = useState<string | null>(null)
  const [pendingRect, setPendingRect] = useState<Rect | null>(null)
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({})
  const [imageThumbnails, setImageThumbnails] = useState<Record<string, string>>({})
  const [canUndo, setCanUndo] = useState(false)

  // Refs for stable callbacks that need latest values without closing over stale state
  const dbRef = useRef<Database | null>(db)
  const dbHistoryRef = useRef<Database[]>([])

  useEffect(() => {
    dbRef.current = db
  }, [db])

  const isDbOpen = fileSystemService.isDatabaseOpen()

  // Derived
  const currentImage = db?.images.find((img) => img.id === currentImageId) ?? null
  const currentAnnotations =
    db?.annotations.filter((a) => a.imageId === currentImageId) ?? []

  // ── Persistence ────────────────────────────────────────────────────────

  const persist = useCallback(async (nextDb: Database) => {
    // Push current db onto the undo history before overwriting
    const current = dbRef.current
    if (current) {
      dbHistoryRef.current = [...dbHistoryRef.current.slice(-19), current]
      setCanUndo(true)
    }
    await fileSystemService.saveDatabase(nextDb)
    setDb(nextDb)
  }, [])

  const clearHistory = useCallback(() => {
    dbHistoryRef.current = []
    setCanUndo(false)
  }, [])

  // ── Undo ───────────────────────────────────────────────────────────────

  const undo = useCallback(async () => {
    const hist = dbHistoryRef.current
    if (!hist.length) return
    const prevDb = hist[hist.length - 1]
    dbHistoryRef.current = hist.slice(0, -1)
    setCanUndo(dbHistoryRef.current.length > 0)
    await fileSystemService.saveDatabase(prevDb)
    setDb(prevDb)
  }, [])

  // ── Database actions ───────────────────────────────────────────────────

  const openDatabase = useCallback(async () => {
    const loaded = await fileSystemService.openDatabase()
    clearHistory()
    setDb(loaded)
    setCurrentImageId(null)
    setSelectedAnnotationId(null)
    setEditingAnnotationId(null)
    setPendingRect(null)
    setImageUrls({})
    setImageThumbnails({})
  }, [clearHistory])

  const createDatabase = useCallback(async () => {
    const newDb = await fileSystemService.createDatabase()
    clearHistory()
    setDb(newDb)
    setCurrentImageId(null)
    setSelectedAnnotationId(null)
    setEditingAnnotationId(null)
    setPendingRect(null)
    setImageUrls({})
    setImageThumbnails({})
  }, [clearHistory])

  // ── Image actions ──────────────────────────────────────────────────────

  const importImage = useCallback(async () => {
    if (!db) return
    const [handle] = await window.showOpenFilePicker({
      types: [
        {
          description: 'Images',
          accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'] },
        },
      ],
      multiple: false,
    })
    const file = await handle.getFile()
    const [objectUrl, thumbnail] = await Promise.all([
      Promise.resolve(URL.createObjectURL(file)),
      generateThumbnail(file),
    ])
    const imageRecord: AnnotatedImage = {
      id: uuidv4(),
      filename: file.name,
      createdAt: new Date().toISOString(),
    }
    const nextDb = { ...db, images: [...db.images, imageRecord] }
    await persist(nextDb)
    setImageUrls((prev) => ({ ...prev, [imageRecord.id]: objectUrl }))
    setImageThumbnails((prev) => ({ ...prev, [imageRecord.id]: thumbnail }))
    setCurrentImageId(imageRecord.id)
    setSelectedAnnotationId(null)
    setEditingAnnotationId(null)
    setPendingRect(null)
  }, [db, persist])

  const attachImageFile = useCallback(async (imageId: string) => {
    const [handle] = await window.showOpenFilePicker({
      types: [
        {
          description: 'Images',
          accept: { 'image/*': ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'] },
        },
      ],
      multiple: false,
    })
    const file = await handle.getFile()
    const [objectUrl, thumbnail] = await Promise.all([
      Promise.resolve(URL.createObjectURL(file)),
      generateThumbnail(file),
    ])
    setImageUrls((prev) => ({ ...prev, [imageId]: objectUrl }))
    setImageThumbnails((prev) => ({ ...prev, [imageId]: thumbnail }))
    setCurrentImageId(imageId)
    setSelectedAnnotationId(null)
    setEditingAnnotationId(null)
    setPendingRect(null)
  }, [])

  // ── Annotation actions ─────────────────────────────────────────────────

  const addAnnotation = useCallback(
    async (annotation: Annotation) => {
      if (!db) return
      const nextDb = { ...db, annotations: [...db.annotations, annotation] }
      await persist(nextDb)
    },
    [db, persist],
  )

  const updateAnnotation = useCallback(
    async (annotation: Annotation) => {
      if (!db) return
      const nextDb = {
        ...db,
        annotations: db.annotations.map((a) => (a.id === annotation.id ? annotation : a)),
      }
      await persist(nextDb)
    },
    [db, persist],
  )

  const deleteAnnotation = useCallback(
    async (id: string) => {
      if (!db) return
      const nextDb = {
        ...db,
        annotations: db.annotations.filter((a) => a.id !== id),
      }
      if (selectedAnnotationId === id) setSelectedAnnotationId(null)
      if (editingAnnotationId === id) setEditingAnnotationId(null)
      await persist(nextDb)
    },
    [db, persist, selectedAnnotationId, editingAnnotationId],
  )

  const setCurrentImage = useCallback((id: string | null) => {
    setCurrentImageId(id)
    setSelectedAnnotationId(null)
    setEditingAnnotationId(null)
    setPendingRect(null)
  }, [])

  const value: AnnotationContextValue = {
    db,
    isDbOpen,
    currentImageId,
    selectedAnnotationId,
    editingAnnotationId,
    pendingRect,
    imageUrls,
    imageThumbnails,
    canUndo,
    currentImage,
    currentAnnotations,
    openDatabase,
    createDatabase,
    importImage,
    attachImageFile,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    undo,
    setCurrentImage,
    setSelectedAnnotationId,
    setEditingAnnotationId,
    setPendingRect,
  }

  return <AnnotationContext.Provider value={value}>{children}</AnnotationContext.Provider>
}
