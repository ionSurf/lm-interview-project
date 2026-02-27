import { test, expect } from '@playwright/test'

// Inject a mock showOpenFilePicker that returns a fake (empty) database
async function injectMockDatabase(
  page: Parameters<typeof test>[1] extends (args: infer A) => unknown
    ? A extends { page: infer P }
      ? P
      : never
    : never,
  dbContent?: object,
) {
  const db = JSON.stringify(dbContent ?? { version: 1, images: [], annotations: [] })

  await page.addInitScript((dbJson: string) => {
    const blob = new Blob([dbJson], { type: 'application/json' })
    const mockFile = new File([blob], 'annotations.json', { type: 'application/json' })
    const handle = {
      kind: 'file',
      name: 'annotations.json',
      getFile: () => Promise.resolve(mockFile),
      createWritable: () =>
        Promise.resolve({ write: () => Promise.resolve(), close: () => Promise.resolve() }),
      isSameEntry: () => Promise.resolve(false),
      queryPermission: () => Promise.resolve('granted' as const),
      requestPermission: () => Promise.resolve('granted' as const),
    } as unknown as FileSystemFileHandle

    window.showOpenFilePicker = async () => [handle]
    window.showSaveFilePicker = async () => {
      throw new DOMException('User cancelled', 'AbortError')
    }
  }, db)
}

test.describe('Phase 3 — Editing, Export & Zoom', () => {
  test('Export JSON button appears in header after opening database', async ({ page }) => {
    await injectMockDatabase(page)
    await page.goto('/')

    await page.getByRole('button', { name: /open database/i }).first().click()

    await expect(page.getByTestId('export-btn')).toBeVisible()
    await expect(page.getByTestId('export-btn')).toHaveText('Export JSON')
  })

  test('Export JSON button is not visible before database is opened', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('export-btn')).not.toBeVisible()
  })

  test('image list shows annotation count badges', async ({ page }) => {
    const dbWithAnnotations = {
      version: 1,
      images: [{ id: 'img-1', filename: 'road.jpg', createdAt: '2024-01-01T00:00:00.000Z' }],
      annotations: [
        {
          id: 'ann-1',
          imageId: 'img-1',
          label: 'Car',
          description: '',
          rect: { x: 10, y: 10, width: 100, height: 50 },
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
        {
          id: 'ann-2',
          imageId: 'img-1',
          label: 'Sign',
          description: 'Stop sign',
          rect: { x: 200, y: 200, width: 50, height: 50 },
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    }
    await injectMockDatabase(page, dbWithAnnotations)
    await page.goto('/')

    await page.getByRole('button', { name: /open database/i }).first().click()

    // The image list should show the count badge
    const imageList = page.getByTestId('image-list-section')
    await expect(imageList).toContainText('2 annotations')
  })

  test('zoom toolbar is hidden when no image is loaded', async ({ page }) => {
    await injectMockDatabase(page)
    await page.goto('/')

    await page.getByRole('button', { name: /open database/i }).first().click()

    await expect(page.getByTestId('zoom-toolbar')).not.toBeVisible()
  })

  test('Phase 1+2 e2e tests still pass after Phase 3 changes', async ({ page }) => {
    await injectMockDatabase(page)
    await page.goto('/')

    // Title still visible
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Image Annotation Tool')

    // Canvas area still shows placeholder
    await expect(page.getByTestId('canvas-area')).toBeVisible()

    // Side panel still shows "no database open" message before opening
    await page.reload()
    await expect(page.getByTestId('side-panel')).toContainText('No database open')
  })
})
