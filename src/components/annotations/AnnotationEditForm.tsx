import { useEffect, useRef, useState } from 'react'
import { useAnnotations } from '../../hooks/useAnnotations'
import { Button } from '../ui/Button'

export function AnnotationEditForm() {
  const { currentAnnotations, editingAnnotationId, setEditingAnnotationId, updateAnnotation } =
    useAnnotations()

  const annotation = currentAnnotations.find((a) => a.id === editingAnnotationId) ?? null

  const [label, setLabel] = useState('')
  const [description, setDescription] = useState('')
  const labelRef = useRef<HTMLInputElement>(null)

  // Populate fields when the annotation being edited changes
  useEffect(() => {
    if (annotation) {
      setLabel(annotation.label)
      setDescription(annotation.description)
      labelRef.current?.focus()
    }
  }, [annotation])

  // Escape key cancels
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && editingAnnotationId) {
        setEditingAnnotationId(null)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [editingAnnotationId, setEditingAnnotationId])

  if (!annotation) return null

  const handleSave = async () => {
    const trimmed = label.trim()
    if (!trimmed) {
      labelRef.current?.focus()
      return
    }
    await updateAnnotation({
      ...annotation,
      label: trimmed,
      description: description.trim(),
      updatedAt: new Date().toISOString(),
    })
    setEditingAnnotationId(null)
  }

  const handleCancel = () => setEditingAnnotationId(null)

  return (
    <div className="border border-blue-300 bg-blue-50 rounded-lg p-3 flex flex-col gap-2">
      <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
        Edit annotation
      </p>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-gray-700" htmlFor="edit-ann-label">
          Label <span className="text-red-500">*</span>
        </label>
        <input
          id="edit-ann-label"
          ref={labelRef}
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleSave()
          }}
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-gray-700" htmlFor="edit-ann-desc">
          Description
        </label>
        <textarea
          id="edit-ann-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="flex gap-2">
        <Button size="sm" onClick={() => void handleSave()} disabled={!label.trim()}>
          Update
        </Button>
        <Button size="sm" variant="secondary" onClick={handleCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
