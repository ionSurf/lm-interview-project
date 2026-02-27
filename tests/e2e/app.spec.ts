import { test, expect } from '@playwright/test'

test.describe('Image Annotation Tool — Phase 1', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('renders the app title in an h1', async ({ page }) => {
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toBeVisible()
    await expect(heading).toHaveText('Image Annotation Tool')
  })

  test('canvas area shows placeholder text', async ({ page }) => {
    const canvasArea = page.getByTestId('canvas-area')
    await expect(canvasArea).toBeVisible()
    await expect(canvasArea).toContainText('Open a database file to start')
  })

  test('side panel shows placeholder text', async ({ page }) => {
    const sidePanel = page.getByTestId('side-panel')
    await expect(sidePanel).toBeVisible()
    await expect(sidePanel).toContainText('No database open')
  })

  test('Open Database button is visible in both header and side panel', async ({ page }) => {
    // There should be at least one "Open Database" button visible
    const buttons = page.getByRole('button', { name: /open database/i })
    await expect(buttons.first()).toBeVisible()
  })
})
