import { useAnnotations } from '../../hooks/useAnnotations'
import { Button } from '../ui/Button'
import { AnnotationForm } from '../annotations/AnnotationForm'
import { AnnotationEditForm } from '../annotations/AnnotationEditForm'
import { AnnotationList } from '../annotations/AnnotationList'
import { StatsPanel } from '../stats/StatsPanel'

export function SidePanel() {
  const {
    isDbOpen,
    db,
    currentImage,
    imageUrls,
    imageThumbnails,
    pendingRect,
    editingAnnotationId,
    openDatabase,
    createDatabase,
    importImage,
    attachImageFile,
    setCurrentImage,
  } = useAnnotations()

  return (
    <aside
      className="w-80 flex-shrink-0 bg-gray-50 border-l border-gray-200 flex flex-col"
      data-testid="side-panel"
    >
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex-shrink-0">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Annotation Panel
        </h2>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">

        {/* ── No database open ── */}
        {!isDbOpen && (
          <div className="flex flex-col gap-3 items-center justify-center h-full text-center">
            <p className="text-gray-500 text-sm">
              No database open. Open an existing file or create a new one to begin annotating.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => void createDatabase()}>
                New Database
              </Button>
              <Button onClick={() => void openDatabase()}>Open Database</Button>
            </div>
          </div>
        )}

        {/* ── Database open, no image selected ── */}
        {isDbOpen && !currentImage && (
          <div className="flex flex-col gap-3" data-testid="image-list-section">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                Images
              </p>
              <Button size="sm" onClick={() => void importImage()} data-testid="load-image-btn">
                + Load Image
              </Button>
            </div>

            {(!db || db.images.length === 0) && (
              <p className="text-xs text-gray-400 italic text-center py-4">
                No images yet. Click "Load Image" to add one.
              </p>
            )}

            {db && db.images.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {db.images.map((img) => {
                  const hasUrl = !!imageUrls[img.id]
                  const thumbnail = imageThumbnails[img.id]
                  const annCount = db.annotations.filter((a) => a.imageId === img.id).length

                  return (
                    <div
                      key={img.id}
                      className="flex items-center gap-2 rounded-md border border-gray-200 bg-white p-2"
                    >
                      {/* Thumbnail or icon placeholder */}
                      <div className="w-10 h-8 rounded overflow-hidden bg-gray-100 flex items-center justify-center flex-shrink-0">
                        {thumbnail ? (
                          <img
                            src={thumbnail}
                            alt={img.filename}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <svg
                            className="w-4 h-4 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-700 truncate">
                          {img.filename}
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {annCount} annotation{annCount !== 1 ? 's' : ''}
                        </p>
                      </div>

                      {hasUrl ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setCurrentImage(img.id)}
                        >
                          Open
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void attachImageFile(img.id)}
                        >
                          Attach
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Stats summary below image list */}
            {db && <StatsPanel db={db} />}
          </div>
        )}

        {/* ── Image selected ── */}
        {isDbOpen && currentImage && (
          <div className="flex flex-col gap-3">
            {/* Back + image name */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentImage(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Back to image list"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </button>
              <p className="text-xs font-medium text-gray-700 truncate flex-1">
                {currentImage.filename}
              </p>
            </div>

            <p className="text-xs text-gray-500">
              Click and drag on the image to draw a bounding box.
            </p>

            {/* Edit form */}
            {editingAnnotationId && <AnnotationEditForm />}

            {/* New annotation form */}
            {pendingRect && !editingAnnotationId && <AnnotationForm />}

            {/* Annotation list */}
            <AnnotationList />
          </div>
        )}
      </div>
    </aside>
  )
}
