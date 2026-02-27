import { useAnnotations } from '../../hooks/useAnnotations'

export function AnnotationList() {
  const {
    currentAnnotations,
    selectedAnnotationId,
    editingAnnotationId,
    setSelectedAnnotationId,
    setEditingAnnotationId,
    deleteAnnotation,
  } = useAnnotations()

  if (currentAnnotations.length === 0) {
    return (
      <p className="text-xs text-gray-400 italic text-center py-4">
        No annotations yet. Draw a box on the image to start.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        Annotations ({currentAnnotations.length})
      </p>
      {currentAnnotations.map((ann) => {
        const isSelected = ann.id === selectedAnnotationId
        const isEditing = ann.id === editingAnnotationId

        return (
          <div
            key={ann.id}
            onClick={() => {
              if (!isEditing) setSelectedAnnotationId(isSelected ? null : ann.id)
            }}
            className={[
              'group flex items-start gap-2 rounded-md border p-2 transition-colors',
              isEditing
                ? 'border-blue-400 bg-blue-50 cursor-default'
                : isSelected
                  ? 'border-amber-400 bg-amber-50 cursor-pointer'
                  : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 cursor-pointer',
            ].join(' ')}
          >
            {/* Color dot */}
            <span
              className="mt-0.5 flex-shrink-0 w-2.5 h-2.5 rounded-full"
              style={{
                backgroundColor: isEditing ? '#3b82f6' : isSelected ? '#f59e0b' : '#3b82f6',
              }}
            />

            {/* Text */}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-gray-800 truncate">{ann.label}</p>
              {ann.description && (
                <p className="text-xs text-gray-500 truncate mt-0.5">{ann.description}</p>
              )}
              <p className="text-[10px] text-gray-400 mt-0.5">
                {ann.rect.width}×{ann.rect.height}px
              </p>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              {/* Edit */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setSelectedAnnotationId(ann.id)
                  setEditingAnnotationId(ann.id)
                }}
                className="text-gray-400 hover:text-blue-500 p-0.5 rounded"
                aria-label={`Edit annotation ${ann.label}`}
                title="Edit"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </button>

              {/* Delete */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  void deleteAnnotation(ann.id)
                }}
                className="text-gray-400 hover:text-red-500 p-0.5 rounded"
                aria-label={`Delete annotation ${ann.label}`}
                title="Delete"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
