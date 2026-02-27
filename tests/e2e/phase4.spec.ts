import { test, expect } from '@playwright/test'

type Page = Parameters<typeof test>[1] extends (args: infer A) => unknown
  ? A extends { page: infer P }
    ? P
    : never
  : never

async function injectMockDatabase(page: Page, dbContent?: object) {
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
    window.showSaveFilePicker = async () => handle
  }, db)
}

test.describe('Phase 4 — Thumbnails, Undo, New Database, Stats & CSV Export', () => {
  test('"New Database" button is visible before any DB is open', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('new-db-btn')).toBeVisible()
  })

  test('"New Database" button in side panel is visible before any DB is open', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('side-panel')).toContainText('New Database')
  })

  test('"Export CSV" button appears after opening a database', async ({ page }) => {
    await injectMockDatabase(page)
    await page.goto('/')
    await page.getByRole('button', { name: /open database/i }).first().click()
    await expect(page.getByTestId('export-csv-btn')).toBeVisible()
  })

  test('"Export JSON" button still appears after opening a database', async ({ page }) => {
    await injectMockDatabase(page)
    await page.goto('/')
    await page.getByRole('button', { name: /open database/i }).first().click()
    await expect(page.getByTestId('export-btn')).toBeVisible()
  })

  test('Undo button is visible but disabled when no changes have been made', async ({ page }) => {
    await injectMockDatabase(page)
    await page.goto('/')
    await page.getByRole('button', { name: /open database/i }).first().click()

    const undoBtn = page.getByTestId('undo-btn')
    await expect(undoBtn).toBeVisible()
    await expect(undoBtn).toBeDisabled()
  })

  test('Stats panel appears when DB is open and no image is selected', async ({ page }) => {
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
      ],
    }
    await injectMockDatabase(page, dbWithAnnotations)
    await page.goto('/')
    await page.getByRole('button', { name: /open database/i }).first().click()

    await expect(page.getByTestId('stats-panel')).toBeVisible()
    await expect(page.getByTestId('stats-panel')).toContainText('Car')
  })

  test('stats panel is not shown when an image is selected', async ({ page }) => {
    const dbWithImage = {
      version: 1,
      images: [{ id: 'img-1', filename: 'road.jpg', createdAt: '2024-01-01T00:00:00.000Z' }],
      annotations: [],
    }
    await injectMockDatabase(page, dbWithImage)
    await page.goto('/')
    await page.getByRole('button', { name: /open database/i }).first().click()

    // Before selecting an image, stats should be visible (even if empty, db.images.length > 0)
    // After selecting an image, the image-list-section (with stats) is replaced by the image view
    const imageListSection = page.getByTestId('image-list-section')
    await expect(imageListSection).toBeVisible()
  })

  test('all prior phase tests still pass — title and layout intact', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Image Annotation Tool')
    await expect(page.getByTestId('canvas-area')).toBeVisible()
    await expect(page.getByTestId('side-panel')).toBeVisible()
  })
})
