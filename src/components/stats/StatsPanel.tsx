import type { Database } from '../../types'

interface Props {
  db: Database
}

export function StatsPanel({ db }: Props) {
  const totalImages = db.images.length
  const totalAnnotations = db.annotations.length

  // Compute label frequency
  const labelCounts = db.annotations.reduce<Record<string, number>>((acc, ann) => {
    acc[ann.label] = (acc[ann.label] ?? 0) + 1
    return acc
  }, {})

  const topLabels = Object.entries(labelCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  const maxCount = topLabels[0]?.[1] ?? 1

  if (totalAnnotations === 0 && totalImages === 0) return null

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden" data-testid="stats-panel">
      {/* Header */}
      <div className="bg-gray-100 px-3 py-2 border-b border-gray-200">
        <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Summary</p>
      </div>

      {/* Counts */}
      <div className="px-3 py-2 flex items-center gap-3 border-b border-gray-100">
        <div className="text-center">
          <p className="text-lg font-bold text-gray-800 leading-none">{totalImages}</p>
          <p className="text-[10px] text-gray-500 mt-0.5">
            image{totalImages !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="w-px h-8 bg-gray-200" />
        <div className="text-center">
          <p className="text-lg font-bold text-gray-800 leading-none">{totalAnnotations}</p>
          <p className="text-[10px] text-gray-500 mt-0.5">
            annotation{totalAnnotations !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Label frequency */}
      {topLabels.length > 0 && (
        <div className="px-3 py-2">
          <p className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-2">
            Top labels
          </p>
          <div className="flex flex-col gap-1.5">
            {topLabels.map(([label, count]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="text-xs text-gray-700 w-20 truncate flex-shrink-0">{label}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-gray-500 w-4 text-right flex-shrink-0">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
