import { APP_TITLE } from '../../constants'
import { useAnnotations } from '../../hooks/useAnnotations'
import { exportJson, exportCsv } from '../../utils/exportUtils'
import { Button } from '../ui/Button'
import { CanvasArea } from './CanvasArea'
import { SidePanel } from './SidePanel'

export function AppLayout() {
  const { isDbOpen, db, openDatabase, createDatabase, undo, canUndo } = useAnnotations()

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-100">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700 flex-shrink-0">
        <h1 className="text-base font-semibold tracking-tight">{APP_TITLE}</h1>

        <div className="flex items-center gap-2">
          {/* Undo — always visible when DB is open */}
          {isDbOpen && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void undo()}
              disabled={!canUndo}
              data-testid="undo-btn"
              className="bg-gray-700 text-gray-200 hover:bg-gray-600 border-0 disabled:opacity-40"
              title="Undo (Ctrl+Z)"
            >
              ↺ Undo
            </Button>
          )}

          {/* Export buttons — shown when DB is open */}
          {isDbOpen && db && (
            <>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => exportCsv(db)}
                data-testid="export-csv-btn"
                className="bg-gray-700 text-gray-200 hover:bg-gray-600 border-0"
              >
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => exportJson(db)}
                data-testid="export-btn"
                className="bg-gray-700 text-gray-200 hover:bg-gray-600 border-0"
              >
                Export JSON
              </Button>
            </>
          )}

          {/* DB actions — shown when no DB is open */}
          {!isDbOpen && (
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => void createDatabase()}
                className="bg-gray-700 text-gray-200 hover:bg-gray-600 border-0"
                data-testid="new-db-btn"
              >
                New Database
              </Button>
              <Button size="sm" onClick={() => void openDatabase()}>
                Open Database
              </Button>
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        <CanvasArea />
        <SidePanel />
      </div>
    </div>
  )
}
