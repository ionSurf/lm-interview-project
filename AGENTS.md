# Image Annotation Tool — Agent Guide

## Build & test commands

```bash
npm install                  # install all dependencies
npm run dev                  # start Vite dev server at localhost:5173
npm run build                # tsc -b && vite build (fails on type errors)
npm run test                 # Vitest unit tests (35 tests, ~1 s)
npm run test:watch           # Vitest in watch mode
npm run test:e2e             # Playwright e2e tests (20 tests, Chromium only)
npm run test:e2e:ui          # Playwright with interactive UI
npx tsc --noEmit             # type-check only, no output
```

Always run `npm run test && npm run test:e2e` after any change. Both suites must pass with 0 failures before committing.

## Architecture

```
Browser APIs
    ↓
src/services/          stateless wrappers — the only files that touch browser APIs
    ↓
src/contexts/          single AnnotationContext — all global state lives here
    ↓
src/hooks/             useAnnotations() — typed access to the context
    ↓
src/components/        UI only — no direct API calls
```

Components **never** import from `src/services/` directly. Route all side-effects through the context.

## Folder structure

| Path | Contents |
|---|---|
| `src/types/index.ts` | All shared interfaces: `Rect`, `Annotation`, `AnnotatedImage`, `Database` |
| `src/constants/index.ts` | Colors, `MIN_RECT_SIZE`, `APP_TITLE`, `DB_VERSION` |
| `src/services/fileSystemService.ts` | File System Access API — `openDatabase`, `saveDatabase`, `createDatabase`, `isDatabaseOpen`, `resetHandle` |
| `src/contexts/AnnotationContext.tsx` | Global state + all action functions |
| `src/utils/canvasUtils.ts` | Pure math: `normalizeRect`, `toDisplayCoords`, `toNaturalCoords`, `rectContainsPoint` |
| `src/utils/exportUtils.ts` | Pure: `generateCsvString(db)`. Side-effecting: `exportJson`, `exportCsv` |
| `src/utils/imageUtils.ts` | `generateThumbnail(file)` — off-screen canvas → JPEG data URL |
| `src/components/layout/AppLayout.tsx` | Header with all toolbar buttons |
| `src/components/layout/CanvasArea.tsx` | Image display, zoom state, wheel listener |
| `src/components/layout/SidePanel.tsx` | Three-state sidebar: no DB / image list / image selected |
| `src/components/canvas/AnnotationCanvas.tsx` | Canvas overlay: drawing, click-to-select, keyboard shortcuts |
| `tests/unit/` | Vitest — one file per service/utility |
| `tests/e2e/` | Playwright — one file per phase |

## Key conventions

**Coordinate system** — `Rect` is always stored in *natural image pixels* (independent of display size or zoom). Use `toDisplayCoords` / `toNaturalCoords` in `canvasUtils.ts` to convert. Never store display coordinates in the database.

**Undo** — all mutations go through the internal `persist(nextDb)` function in `AnnotationContext`. This automatically snapshots `dbRef.current` to `dbHistoryRef` (max 20 entries) before writing. Adding a new mutating action? Use `persist`, not `setDb`.

**Module-level handle** — `fileSystemService.ts` keeps `fileHandle` at module scope. In unit tests, call `vi.resetModules()` inside `beforeEach` so each test gets a clean module with `fileHandle = null`.

**Pure utils** — functions in `src/utils/` must not import React or access `window`/`document`. This keeps them testable in jsdom without mocking the DOM.

**data-testid attributes** — every element targeted by an e2e test needs a `data-testid`. Follow the existing naming pattern: `new-db-btn`, `export-csv-btn`, `undo-btn`, `side-panel`, `canvas-area`, `stats-panel`, `image-list-section`.

**No default exports** — all exports are named.

**TypeScript strict** — `noUnusedLocals` and `noUnusedParameters` are on. The build will fail if there are unused symbols.

## E2E test pattern

Inject the File System Access API mock before navigation:

```ts
await page.addInitScript((dbJson: string) => {
  const mockFile = new File([dbJson], 'annotations.json', { type: 'application/json' })
  const handle = {
    kind: 'file', name: 'annotations.json',
    getFile: () => Promise.resolve(mockFile),
    createWritable: () => Promise.resolve({ write: () => Promise.resolve(), close: () => Promise.resolve() }),
    queryPermission: () => Promise.resolve('granted' as const),
    requestPermission: () => Promise.resolve('granted' as const),
  } as unknown as FileSystemFileHandle
  window.showOpenFilePicker = async () => [handle]
  window.showSaveFilePicker = async () => handle
}, JSON.stringify(dbContent))
await page.goto('/')
```

See `tests/e2e/phase2.spec.ts` → `injectMockDatabase()` for the canonical helper.

## Browser requirements

Requires a Chromium-based browser (Chrome 86+, Edge 86+). The File System Access API (`showOpenFilePicker`, `showSaveFilePicker`) is not available in Firefox or Safari.
