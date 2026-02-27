import { useEffect, useRef, useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { useAnnotations } from '../../hooks/useAnnotations'
import { Button } from '../ui/Button'

export function AnnotationForm() {
  const { pendingRect, setPendingRect, addAnnotation, currentImageId } = useAnnotations()
  const [label, setLabel] = useState('')
  const [description, setDescription] = useState('')
  const labelRef = useRef<HTMLInputElement>(null)

  // Focus label input when form appears
  useEffect(() => {
    if (pendingRect) {
      setLabel('')
      setDescription('')
      labelRef.current?.focus()
    }
  }, [pendingRect])

  // Escape key cancels
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && pendingRect) {
        setPendingRect(null)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [pendingRect, setPendingRect])

  if (!pendingRect || !currentImageId) return null

  const handleSave = async () => {
    const trimmed = label.trim()
    if (!trimmed) {
      labelRef.current?.focus()
      return
    }
    const now = new Date().toISOString()
    await addAnnotation({
      id: uuidv4(),
      imageId: currentImageId,
      label: trimmed,
      description: description.trim(),
      rect: pendingRect,
      createdAt: now,
      updatedAt: now,
    })
    setPendingRect(null)
  }

  const handleCancel = () => setPendingRect(null)

  return (
    <div className="border border-amber-300 bg-amber-50 rounded-lg p-3 flex flex-col gap-2">
      <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">
        New annotation
      </p>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-gray-700" htmlFor="ann-label">
          Label <span className="text-red-500">*</span>
        </label>
        <input
          id="ann-label"
          ref={labelRef}
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleSave()
          }}
          placeholder="e.g. Car, Person, Sign…"
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-gray-700" htmlFor="ann-desc">
          Description
        </label>
        <textarea
          id="ann-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional notes…"
          rows={2}
          className="w-full rounded border border-gray-300 px-2 py-1 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="flex gap-2">
        <Button size="sm" onClick={() => void handleSave()} disabled={!label.trim()}>
          Save
        </Button>
        <Button size="sm" variant="secondary" onClick={handleCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
