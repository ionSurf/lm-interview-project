/**
 * Screenshot capture script for docs/USAGE.md.
 * Run with: npx playwright test --config playwright.screenshots.config.ts
 *
 * Each test captures one screenshot that documents a specific app state.
 * Tests run sequentially (fullyParallel: false in the config).
 */
import { test, type Page } from '@playwright/test'
import { mkdir } from 'fs/promises'
import path from 'path'

const OUT = 'docs/screenshots'

// ── Sample databases ────────────────────────────────────────────────────────

const EMPTY_DB = { version: 1, images: [], annotations: [] }

const DB_ONE_IMAGE = {
  version: 1,
  images: [{ id: 'img-1', filename: 'road-scene.jpg', createdAt: '2024-06-01T09:00:00.000Z' }],
  annotations: [],
}

const DB_WITH_ANNOTATIONS = {
  version: 1,
  images: [{ id: 'img-1', filename: 'road-scene.jpg', createdAt: '2024-06-01T09:00:00.000Z' }],
  annotations: [
    {
      id: 'ann-1', imageId: 'img-1', label: 'Car',
      description: 'Red sedan, left lane',
      rect: { x: 70, y: 195, width: 195, height: 108 },
      createdAt: '2024-06-01T09:05:00.000Z', updatedAt: '2024-06-01T09:05:00.000Z',
    },
    {
      id: 'ann-2', imageId: 'img-1', label: 'Traffic Sign',
      description: 'Speed limit 50 km/h',
      rect: { x: 427, y: 55, width: 75, height: 98 },
      createdAt: '2024-06-01T09:07:00.000Z', updatedAt: '2024-06-01T09:07:00.000Z',
    },
    {
      id: 'ann-3', imageId: 'img-1', label: 'Pedestrian',
      description: 'Person on sidewalk',
      rect: { x: 288, y: 218, width: 52, height: 128 },
      createdAt: '2024-06-01T09:09:00.000Z', updatedAt: '2024-06-01T09:09:00.000Z',
    },
  ],
}

const DB_FOR_STATS = {
  version: 1,
  images: [
    { id: 'img-1', filename: 'road-scene.jpg', createdAt: '2024-06-01T09:00:00.000Z' },
    { id: 'img-2', filename: 'intersection.jpg', createdAt: '2024-06-02T10:00:00.000Z' },
  ],
  annotations: [
    { id: 'a1', imageId: 'img-1', label: 'Car', description: '', rect: { x: 70, y: 195, width: 195, height: 108 }, createdAt: '2024-06-01T09:05:00.000Z', updatedAt: '2024-06-01T09:05:00.000Z' },
    { id: 'a2', imageId: 'img-1', label: 'Traffic Sign', description: '', rect: { x: 427, y: 55, width: 75, height: 98 }, createdAt: '2024-06-01T09:07:00.000Z', updatedAt: '2024-06-01T09:07:00.000Z' },
    { id: 'a3', imageId: 'img-1', label: 'Pedestrian', description: '', rect: { x: 288, y: 218, width: 52, height: 128 }, createdAt: '2024-06-01T09:09:00.000Z', updatedAt: '2024-06-01T09:09:00.000Z' },
    { id: 'a4', imageId: 'img-2', label: 'Car', description: '', rect: { x: 90, y: 160, width: 190, height: 115 }, createdAt: '2024-06-02T10:05:00.000Z', updatedAt: '2024-06-02T10:05:00.000Z' },
    { id: 'a5', imageId: 'img-2', label: 'Car', description: '', rect: { x: 330, y: 280, width: 170, height: 95 }, createdAt: '2024-06-02T10:06:00.000Z', updatedAt: '2024-06-02T10:06:00.000Z' },
    { id: 'a6', imageId: 'img-2', label: 'Pedestrian', description: '', rect: { x: 200, y: 230, width: 55, height: 130 }, createdAt: '2024-06-02T10:07:00.000Z', updatedAt: '2024-06-02T10:07:00.000Z' },
  ],
}

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Injects a DB mock and optionally a road-scene image mock, then navigates to /. */
async function setup(page: Page, db: object, withImageMock = false) {
  await page.addInitScript(
    ({ dbJson, withImage }: { dbJson: string; withImage: boolean }) => {
      // ── DB file handle ────────────────────────────────────────────────────
      const dbBlob = new Blob([dbJson], { type: 'application/json' })
      const dbFile = new File([dbBlob], 'annotations.json', { type: 'application/json' })
      const dbHandle = {
        kind: 'file' as const,
        name: 'annotations.json',
        getFile: () => Promise.resolve(dbFile),
        createWritable: () =>
          Promise.resolve({ write: () => Promise.resolve(), close: () => Promise.resolve() }),
        isSameEntry: () => Promise.resolve(false),
        queryPermission: () => Promise.resolve('granted' as PermissionState),
        requestPermission: () => Promise.resolve('granted' as PermissionState),
      }

      // ── Image file handle (road scene drawn synchronously on an offscreen canvas) ──
      let imageFile = new File([], 'road-scene.png', { type: 'image/png' })

      if (withImage) {
        const c = document.createElement('canvas')
        c.width = 640
        c.height = 480
        const ctx = c.getContext('2d')!

        // Sky
        ctx.fillStyle = '#87CEEB'
        ctx.fillRect(0, 0, 640, 200)

        // Buildings (left)
        ctx.fillStyle = '#7A6550'
        ctx.fillRect(20, 50, 115, 150)
        ctx.fillStyle = '#FFE070'
        for (let r = 0; r < 3; r++)
          for (let col = 0; col < 3; col++)
            ctx.fillRect(32 + col * 32, 65 + r * 38, 20, 24)

        // Buildings (right)
        ctx.fillStyle = '#998070'
        ctx.fillRect(490, 75, 135, 125)
        ctx.fillStyle = '#FFE070'
        for (let r = 0; r < 2; r++)
          for (let col = 0; col < 3; col++)
            ctx.fillRect(502 + col * 36, 90 + r * 42, 22, 26)

        // Road surface
        ctx.fillStyle = '#484848'
        ctx.fillRect(0, 200, 640, 280)

        // Sidewalks
        ctx.fillStyle = '#808080'
        ctx.fillRect(0, 200, 115, 280)
        ctx.fillRect(525, 200, 115, 280)

        // Center dashes
        ctx.fillStyle = '#FFDD00'
        for (let y = 215; y < 480; y += 58) ctx.fillRect(312, y, 16, 36)

        // Red car (left lane) — body
        ctx.fillStyle = '#C82000'
        ctx.fillRect(70, 300, 195, 85)
        // Roof
        ctx.fillStyle = '#A01800'
        ctx.fillRect(100, 272, 135, 38)
        // Windows
        ctx.fillStyle = '#AADDFF'
        ctx.fillRect(106, 275, 48, 28)
        ctx.fillRect(164, 275, 48, 28)
        // Wheels
        ctx.fillStyle = '#1A1A1A'
        ctx.fillRect(90, 382, 44, 16)
        ctx.fillRect(228, 382, 44, 16)

        // Blue car (right lane) — body
        ctx.fillStyle = '#1555A0'
        ctx.fillRect(350, 338, 178, 80)
        // Roof
        ctx.fillStyle = '#0E3E78'
        ctx.fillRect(374, 310, 130, 36)
        // Windows
        ctx.fillStyle = '#AADDFF'
        ctx.fillRect(379, 313, 42, 26)
        ctx.fillRect(431, 313, 42, 26)
        // Wheels
        ctx.fillStyle = '#1A1A1A'
        ctx.fillRect(368, 415, 40, 15)
        ctx.fillRect(488, 415, 40, 15)

        // Sign post
        ctx.fillStyle = '#707070'
        ctx.fillRect(458, 200, 8, 148)
        // Sign face
        ctx.fillStyle = '#F0F0F0'
        ctx.fillRect(428, 200, 68, 86)
        // Sign border
        ctx.fillStyle = '#CC0000'
        ctx.fillRect(428, 200, 68, 5)
        ctx.fillRect(428, 281, 68, 5)
        ctx.fillRect(428, 200, 5, 86)
        ctx.fillRect(491, 200, 5, 86)
        ctx.fillStyle = '#333333'
        ctx.font = 'bold 11px sans-serif'
        ctx.fillText('SPEED', 436, 226)
        ctx.fillText('LIMIT', 438, 244)
        ctx.font = 'bold 30px sans-serif'
        ctx.fillStyle = '#CC0000'
        ctx.fillText('50', 442, 275)

        // Pedestrian
        ctx.fillStyle = '#F5C895'
        ctx.fillRect(305, 208, 22, 22)
        ctx.fillStyle = '#2244AA'
        ctx.fillRect(300, 230, 26, 44)
        ctx.fillStyle = '#443322'
        ctx.fillRect(300, 274, 12, 40)
        ctx.fillRect(314, 274, 12, 40)

        // Convert synchronously: toDataURL → atob → Uint8Array → File
        const dataUrl = c.toDataURL('image/png')
        const base64 = dataUrl.slice('data:image/png;base64,'.length)
        const binary = atob(base64)
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
        imageFile = new File([bytes.buffer], 'road-scene.png', { type: 'image/png' })
      }

      const imageHandle = {
        kind: 'file' as const,
        name: 'road-scene.png',
        getFile: () => Promise.resolve(imageFile),
        createWritable: () =>
          Promise.resolve({ write: () => Promise.resolve(), close: () => Promise.resolve() }),
        queryPermission: () => Promise.resolve('granted' as PermissionState),
        requestPermission: () => Promise.resolve('granted' as PermissionState),
      }

      window.showOpenFilePicker = async (options?: { types?: Array<{ accept: Record<string, string[]> }> }) => {
        const isImage = options?.types?.some(t => Object.keys(t.accept).some(k => k.startsWith('image')))
        return isImage ? [imageHandle] : [dbHandle]
      }
      window.showSaveFilePicker = async () => dbHandle
    },
    { dbJson: JSON.stringify(db), withImage: withImageMock },
  )
  await page.goto('/')
}

/** Opens the DB by clicking the first "Open Database" button. */
async function openDb(page: Page) {
  await page.getByRole('button', { name: /open database/i }).first().click()
  await page.waitForSelector('[data-testid="image-list-section"]')
}

/** Attaches an image file — attachImageFile() calls setCurrentImageId() itself,
 *  so there is no separate "Open" click needed. */
async function openImage(page: Page) {
  await page.getByRole('button', { name: /attach/i }).first().click()
  await page.waitForSelector('canvas')
  // Give the canvas a moment to render annotations
  await page.waitForTimeout(600)
}

async function shot(page: Page, name: string) {
  await page.screenshot({ path: path.join(OUT, name), fullPage: false })
}

// ── Setup ────────────────────────────────────────────────────────────────────

test.beforeAll(async () => {
  await mkdir(OUT, { recursive: true })
})

// ── Screenshots ──────────────────────────────────────────────────────────────

test('01 — initial state: no database open', async ({ page }) => {
  await page.goto('/')
  await shot(page, '01-initial-state.png')
})

test('02 — empty database opened', async ({ page }) => {
  await setup(page, EMPTY_DB)
  await openDb(page)
  await shot(page, '02-empty-database.png')
})

test('03 — image list with one image (Attach button)', async ({ page }) => {
  await setup(page, DB_ONE_IMAGE)
  await openDb(page)
  await shot(page, '03-image-list.png')
})

test('04 — stats panel with label frequency', async ({ page }) => {
  await setup(page, DB_FOR_STATS)
  await openDb(page)
  await page.waitForSelector('[data-testid="stats-panel"]')
  await shot(page, '04-stats-panel.png')
})

test('05 — canvas view with existing annotations', async ({ page }) => {
  await setup(page, DB_WITH_ANNOTATIONS, true)
  await openDb(page)
  await openImage(page)
  await shot(page, '05-canvas-annotations.png')
})

test('06 — new annotation form after drawing a box', async ({ page }) => {
  await setup(page, DB_WITH_ANNOTATIONS, true)
  await openDb(page)
  await openImage(page)

  // Draw a bounding box in the lower-left quadrant of the canvas
  const canvas = page.locator('canvas')
  const box = await canvas.boundingBox()
  if (box) {
    const x1 = box.x + box.width * 0.12
    const y1 = box.y + box.height * 0.60
    const x2 = box.x + box.width * 0.44
    const y2 = box.y + box.height * 0.88
    await page.mouse.move(x1, y1)
    await page.mouse.down()
    await page.mouse.move(x2, y2, { steps: 20 })
    await page.mouse.up()
  }

  await page.waitForSelector('#ann-label')
  await shot(page, '06-annotation-form.png')
})

test('07 — annotation form with label and description filled', async ({ page }) => {
  await setup(page, DB_WITH_ANNOTATIONS, true)
  await openDb(page)
  await openImage(page)

  const canvas = page.locator('canvas')
  const box = await canvas.boundingBox()
  if (box) {
    const x1 = box.x + box.width * 0.12
    const y1 = box.y + box.height * 0.60
    const x2 = box.x + box.width * 0.44
    const y2 = box.y + box.height * 0.88
    await page.mouse.move(x1, y1)
    await page.mouse.down()
    await page.mouse.move(x2, y2, { steps: 20 })
    await page.mouse.up()
  }

  await page.waitForSelector('#ann-label')
  await page.fill('#ann-label', 'Bicycle')
  await page.fill('#ann-desc', 'Cyclist in the bike lane')
  await shot(page, '07-annotation-form-filled.png')
})

test('08 — header toolbar: undo + export buttons', async ({ page }) => {
  await setup(page, DB_WITH_ANNOTATIONS)
  await openDb(page)
  await page.waitForSelector('[data-testid="undo-btn"]')
  await page.locator('header').screenshot({ path: path.join(OUT, '08-header-toolbar.png') })
})
