# Contributing & Extending

This guide covers the architecture of the codebase and provides step-by-step recipes for the most common extension scenarios.

---

## Architecture overview

The codebase follows a strict layering convention. Each layer may only import from the layer directly below it.

```
Browser APIs (File System, Canvas, URL)
       ↓
   Services  (src/services/)       ← stateless, testable wrappers
       ↓
   Context   (src/contexts/)       ← single global state atom
       ↓
   Hook      (src/hooks/)          ← typed consumer interface
       ↓
  Components (src/components/)     ← pure UI, no direct API calls
```

**Components never call browser APIs directly.** All side-effects flow through `AnnotationContext` → `fileSystemService`. This makes every layer individually testable and keeps components free of platform concerns.

### State management

All application state lives in a single `AnnotationContext`. The context exposes:

- **State fields** — `db`, `isDbOpen`, `currentImageId`, `selectedAnnotationId`, `editingAnnotationId`, `pendingRect`, `imageUrls`, `imageThumbnails`, `canUndo`
- **Action functions** — `openDatabase`, `createDatabase`, `importImage`, `attachImageFile`, `addAnnotation`, `updateAnnotation`, `deleteAnnotation`, `undo`, plus UI setters

Consumers access the context exclusively through the `useAnnotations()` hook, which throws a descriptive error if called outside the provider.

### Persistence

`fileSystemService.ts` keeps a module-level `FileSystemFileHandle`. Every mutation calls the internal `persist(nextDb)` function in `AnnotationContext`, which writes the full database to disk atomically before updating React state. There is no debouncing or batching — every change is saved immediately.

---

## Extension recipes

### Adding a new annotation field

1. **`src/types/index.ts`** — add the field to the `Annotation` interface.
2. **`src/services/fileSystemService.ts`** — if the field is required, update the schema validation guard in `openDatabase()` so that loading older files either rejects or back-fills a default value.
3. **`src/contexts/AnnotationContext.tsx`** — thread the field through `addAnnotation()` and `updateAnnotation()`.
4. **`src/components/annotations/AnnotationForm.tsx`** and **`AnnotationEditForm.tsx`** — add the input element.
5. **`src/utils/exportUtils.ts`** — add the column to the header array and row mapper inside `generateCsvString()`. Update the column-count assertions in `tests/unit/exportUtils.test.ts` accordingly (they assert exactly 11 columns today).

---

### Adding a new export format

1. Add a **pure generator function** to `src/utils/exportUtils.ts` — no DOM access, no side-effects. This keeps it unit-testable.
2. Add a **download trigger function** alongside it: create a `Blob`, append a temporary `<a>` element, `.click()`, then remove it and revoke the object URL.
3. Wire a button in `src/components/layout/AppLayout.tsx` inside the `{isDbOpen && db && ...}` block. Give it a `data-testid` attribute.
4. Add unit tests in `tests/unit/exportUtils.test.ts` covering the pure generator.
5. Add an e2e test asserting the button is visible after a database is opened (and hidden before).

---

### Adding a new page or view

The app uses a single-route React tree — there is no router. New views are rendered conditionally inside `SidePanel.tsx` or `CanvasArea.tsx` based on context state.

1. Add a discriminator field to the context state (e.g. `activeView: 'list' | 'settings'`).
2. Expose a setter action from `AnnotationContext` (e.g. `setActiveView`).
3. Render the new view with a conditional block inside the appropriate layout component.
4. Clear `activeView` back to its default inside `setCurrentImage` and `openDatabase` so navigation is consistent.

---

### Extending the undo system

Undo state lives in two refs inside `AnnotationContext.tsx`:

- `dbHistoryRef = useRef<Database[]>([])` — stores up to 20 previous DB snapshots (writing to a ref avoids triggering re-renders on push)
- `dbRef = useRef<Database | null>(null)` — always points to the latest `db` value, kept in sync via a `useEffect`; used by `persist()` so it can read the current state without a stale closure

Every call to `persist(nextDb)` automatically snapshots `dbRef.current` into `dbHistoryRef` before writing. To make a new action undoable, route it through `persist()` rather than calling `setDb()` directly.

The history cap is 20 entries (`slice(-19)` before pushing). To change it, update that slice argument in `AnnotationContext.tsx`.

---

### Adding a new service (browser API wrapper)

1. Create a new file under `src/services/`. Keep all state at module level (similar to `fileSystemService.ts`) so the module can be reset between unit tests with `vi.resetModules()`.
2. Export only named functions — no classes, no default export.
3. Import and call the service from `AnnotationContext.tsx` only, not from components.
4. Write unit tests in `tests/unit/` using `vi.resetModules()` in `beforeEach` to guarantee a clean module state for each test.

---

## Writing tests

### Unit tests

Unit tests live in `tests/unit/` and use Vitest with a jsdom environment.

- Test pure functions in isolation (utilities, helpers).
- For anything that touches `fileSystemService`, call `vi.resetModules()` inside `beforeEach` — the service keeps a module-level file handle that persists between imports within the same test run.
- Mock browser globals (`window.showOpenFilePicker`, etc.) by assigning them directly on `window` after module reset.

```ts
describe('myFeature', () => {
  let myModule: typeof import('../../src/services/myService')

  beforeEach(async () => {
    vi.resetModules()
    myModule = await import('../../src/services/myService')
  })

  it('does the thing', async () => {
    window.showOpenFilePicker = vi.fn().mockResolvedValue([mockHandle])
    // ...
  })
})
```

### E2E tests

E2E tests live in `tests/e2e/` and use Playwright targeting Chromium.

Mock the File System Access API **before** navigation using `page.addInitScript()`:

```ts
async function injectMockDatabase(page: Page, dbContent?: object) {
  const db = JSON.stringify(dbContent ?? { version: 1, images: [], annotations: [] })

  await page.addInitScript((dbJson: string) => {
    const mockFile = new File([dbJson], 'annotations.json', { type: 'application/json' })
    const handle = {
      kind: 'file',
      name: 'annotations.json',
      getFile: () => Promise.resolve(mockFile),
      createWritable: () =>
        Promise.resolve({ write: () => Promise.resolve(), close: () => Promise.resolve() }),
      queryPermission: () => Promise.resolve('granted' as const),
      requestPermission: () => Promise.resolve('granted' as const),
    } as unknown as FileSystemFileHandle

    window.showOpenFilePicker = async () => [handle]
    window.showSaveFilePicker = async () => handle
  }, db)
}
```

Then use `data-testid` selectors — avoid coupling tests to text content or CSS classes:

```ts
await expect(page.getByTestId('export-csv-btn')).toBeVisible()
```

Every e2e file should include a regression test that verifies key elements from prior feature areas still render correctly after the new changes.

---

## Code style

- **TypeScript strict mode** — `noUnusedLocals` and `noUnusedParameters` are enabled. The build fails on type errors; run `npx tsc --noEmit` to check before committing.
- **Named exports only** — no default exports anywhere in the codebase.
- **Layer discipline** — components import from `hooks/` or `utils/`, never from `services/` directly.
- **Pure utilities** — functions in `src/utils/` must not import React or access `window` / `document`. This ensures they run correctly in the jsdom test environment without additional mocking.
- **`data-testid` on interactive elements** — every button, panel, or section targeted by an e2e test must have a `data-testid`. Follow the existing naming pattern: lowercase words joined by hyphens (e.g. `new-db-btn`, `export-csv-btn`, `stats-panel`).
- **No premature abstraction** — add a helper only when the same logic appears in three or more places. Prefer a few extra lines of clear, direct code over a utility that is only used once.
