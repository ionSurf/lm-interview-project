import { test, expect } from '@playwright/test'

// Injects a mock showOpenFilePicker that returns a fake (empty) database file
async function mockDatabasePicker(page: Parameters<typeof test>[1] extends (args: infer A) => unknown ? A extends { page: infer P } ? P : never : never) {
  await page.addInitScript(() => {
    const db = JSON.stringify({ version: 1, images: [], annotations: [] })
    const blob = new Blob([db], { type: 'application/json' })
    const mockFile = new File([blob], 'annotations.json', { type: 'application/json' })

    let callCount = 0
    window.showOpenFilePicker = async () => {
      callCount++
      if (callCount > 1) {
        // Simulate user cancelling subsequent calls
        throw new DOMException('User cancelled', 'AbortError')
      }
      const handle = {
        kind: 'file',
        name: 'annotations.json',
        getFile: () => Promise.resolve(mockFile),
        createWritable: () =>
          Promise.resolve({
            write: () => Promise.resolve(),
            close: () => Promise.resolve(),
          }),
        isSameEntry: () => Promise.resolve(false),
        queryPermission: () => Promise.resolve('granted' as const),
        requestPermission: () => Promise.resolve('granted' as const),
      } as unknown as FileSystemFileHandle
      return [handle]
    }

    window.showSaveFilePicker = async () => {
      throw new DOMException('User cancelled', 'AbortError')
    }
  })
}

test.describe('Phase 2 — Image management UI', () => {
  test('after opening a database the image list section appears', async ({ page }) => {
    await mockDatabasePicker(page)
    await page.goto('/')

    // Click the Open Database button in the side panel
    await page.getByRole('button', { name: /open database/i }).first().click()

    // The image list section should now be visible
    await expect(page.getByTestId('image-list-section')).toBeVisible()

    // The "Load Image" button should be present
    await expect(page.getByTestId('load-image-btn')).toBeVisible()
  })

  test('canvas area shows "Select an image" after database is opened', async ({ page }) => {
    await mockDatabasePicker(page)
    await page.goto('/')

    await page.getByRole('button', { name: /open database/i }).first().click()

    const canvasArea = page.getByTestId('canvas-area')
    await expect(canvasArea).toContainText('Select an image from the side panel')
  })

  test('side panel shows empty-image message when db has no images', async ({ page }) => {
    await mockDatabasePicker(page)
    await page.goto('/')

    await page.getByRole('button', { name: /open database/i }).first().click()

    await expect(page.getByTestId('side-panel')).toContainText('No images yet')
  })
})
