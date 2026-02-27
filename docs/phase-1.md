# Phase 1 — Project Foundation

## Overview

Phase 1 establishes the foundational architecture for the Image Annotation Tool: a local, single-user React + TypeScript application that lets users draw bounding boxes on images and attach label/description metadata. All data is persisted to a user-chosen `.json` file on disk via the browser's **File System Access API** — there is no backend server.

---

## Tech Stack

| Concern       | Choice                          |
|---------------|---------------------------------|
| UI framework  | React 18 + TypeScript           |
| Bundler       | Vite 6                          |
| Styling       | Tailwind CSS 3                  |
| Unit tests    | Vitest 2 + jsdom                |
| E2E tests     | Playwright 1                    |
| Persistence   | File System Access API (browser)|

---

## Folder Structure

```
src/
├── types/
│   └── index.ts              — Shared TypeScript interfaces
├── constants/
│   └── index.ts              — App-wide constants (colors, defaults)
├── services/
│   └── fileSystemService.ts  — File System Access API wrapper
├── contexts/
│   └── AnnotationContext.tsx — Global React state (db, current image, selections)
├── hooks/
│   └── useAnnotations.ts     — Convenience hook wrapping AnnotationContext
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx     — Root layout: header + canvas + side panel
│   │   ├── CanvasArea.tsx    — Image display + drawing canvas (Phase 2)
│   │   └── SidePanel.tsx     — Annotation form + list (Phase 2)
│   └── ui/
│       └── Button.tsx        — Reusable styled button
├── App.tsx                   — Root component, wraps AnnotationProvider
└── main.tsx                  — Entry point, mounts React tree

tests/
├── unit/
│   └── fileSystemService.test.ts  — Vitest unit tests for the file service
└── e2e/
    └── app.spec.ts                — Playwright smoke tests for Phase 1 layout

docs/
└── phase-1.md  ← you are here
```

### Rationale

- **`types/`**: Single source of truth for all interfaces. Consumers import from here, never define inline types.
- **`services/`**: Encapsulates all browser API calls so the rest of the app stays testable and framework-agnostic.
- **`contexts/`**: Global state lives in one context; components never call `fileSystemService` directly.
- **`hooks/`**: `useAnnotations` provides a clean, typed interface to the context and makes consuming components concise.
- **`components/layout/`** vs **`components/ui/`**: Separates page-structure components from reusable primitives — easy to extend each layer independently.

---

## Data Models

All interfaces live in `src/types/index.ts`.

```ts
interface Rect {
  x: number       // px from left edge of natural image
  y: number       // px from top edge of natural image
  width: number
  height: number
}

interface Annotation {
  id: string
  imageId: string
  label: string
  description: string
  rect: Rect
  createdAt: string   // ISO 8601
  updatedAt: string   // ISO 8601
}

interface AnnotatedImage {
  id: string
  filename: string
  createdAt: string   // ISO 8601
}

interface Database {
  version: number
  images: AnnotatedImage[]
  annotations: Annotation[]
}
```

`rect` coordinates are always stored relative to the **natural (full-resolution) image size** so that annotations remain valid regardless of how the image is displayed.

---

## File System Service (`src/services/fileSystemService.ts`)

The service maintains a module-level `FileSystemFileHandle` that persists for the browser session.

| Function | Description |
|---|---|
| `openDatabase(): Promise<Database>` | Calls `showOpenFilePicker` to let the user pick an existing `.json` file. If parsing fails, falls back to `showSaveFilePicker` to create a new empty database. |
| `saveDatabase(db: Database): Promise<void>` | Writes the database back to the open handle via `createWritable`. Throws if no file is open. |
| `isDatabaseOpen(): boolean` | Returns `true` when a handle is stored. |
| `resetHandle(): void` | Clears the stored handle (used in tests). |

---

## State Management (`src/contexts/AnnotationContext.tsx`)

`AnnotationContext` holds all application state:

| State field | Type | Purpose |
|---|---|---|
| `db` | `Database \| null` | The current in-memory database |
| `isDbOpen` | `boolean` | Derived from `fileSystemService.isDatabaseOpen()` |
| `currentImageId` | `string \| null` | The image the user is currently annotating |
| `selectedAnnotationId` | `string \| null` | The annotation highlighted in the UI |

Derived values exposed by the context:

| Derived field | Description |
|---|---|
| `currentImage` | `AnnotatedImage` matching `currentImageId` |
| `currentAnnotations` | Annotations filtered to `currentImageId` |

All mutations (`addAnnotation`, `updateAnnotation`, `deleteAnnotation`, `addImage`) update both the React state and the persisted file atomically.

---

## How to Run

### Development server
```bash
npm run dev
```
Opens at `http://localhost:5173`.

### Unit tests
```bash
npm run test          # single run
npm run test:watch    # watch mode
```

### E2E tests
```bash
npm run test:e2e          # headless
npm run test:e2e:ui       # Playwright UI mode
```

### Build
```bash
npm run build
```

---

## Phase 1 Acceptance Criteria

- [x] `npm run dev` → app opens with two-panel layout and title visible
- [x] `npm run test` → 8 Vitest unit tests pass
- [x] `npm run test:e2e` → 4 Playwright e2e tests pass
- [x] TypeScript strict mode passes (`tsc --noEmit`)

---

## What's Next (Phase 2)

- Replace the `CanvasArea` placeholder with an actual HTML `<canvas>` overlay on top of a loaded image
- Implement click-and-drag bounding box drawing
- Implement the annotation form (label + description inputs) in `SidePanel`
- Add image selection and management UI
