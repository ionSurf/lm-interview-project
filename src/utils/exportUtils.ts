import type { Database } from '../types'

/**
 * Triggers a browser download of the full database as a formatted JSON file.
 */
export function exportJson(db: Database, filename = 'annotations-export.json'): void {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Serialize the database to a CSV string (pure, no DOM side-effects).
 * Columns: id, imageId, filename, label, description, x, y, width, height, createdAt, updatedAt
 */
export function generateCsvString(db: Database): string {
  const header = [
    'id', 'imageId', 'filename', 'label', 'description',
    'x', 'y', 'width', 'height', 'createdAt', 'updatedAt',
  ]
  const imageMap = Object.fromEntries(db.images.map((img) => [img.id, img.filename]))
  const rows = db.annotations.map((ann) => [
    ann.id,
    ann.imageId,
    imageMap[ann.imageId] ?? '',
    ann.label,
    ann.description,
    ann.rect.x,
    ann.rect.y,
    ann.rect.width,
    ann.rect.height,
    ann.createdAt,
    ann.updatedAt,
  ])
  return [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n')
}

/**
 * Triggers a browser download of all annotations as a CSV file.
 */
export function exportCsv(db: Database, filename = 'annotations-export.csv'): void {
  const blob = new Blob([generateCsvString(db)], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
