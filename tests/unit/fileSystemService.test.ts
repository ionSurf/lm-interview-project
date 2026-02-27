import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Database } from '../../src/types'

// We need to reset the module between tests so the module-level fileHandle is cleared
beforeEach(() => {
  vi.resetModules()
})

const mockDatabase: Database = {
  version: 1,
  images: [{ id: 'img-1', filename: 'road.jpg', createdAt: '2024-01-01T00:00:00.000Z' }],
  annotations: [
    {
      id: 'ann-1',
      imageId: 'img-1',
      label: 'Car',
      description: 'A red car',
      rect: { x: 10, y: 20, width: 100, height: 50 },
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
  ],
}

function makeMockFileHandle(content: string) {
  const writeMock = vi.fn().mockResolvedValue(undefined)
  const closeMock = vi.fn().mockResolvedValue(undefined)
  const createWritableMock = vi.fn().mockResolvedValue({ write: writeMock, close: closeMock })

  const handle: Partial<FileSystemFileHandle> = {
    getFile: vi.fn().mockResolvedValue({
      text: vi.fn().mockResolvedValue(content),
    }),
    createWritable: createWritableMock,
  }

  return { handle: handle as FileSystemFileHandle, writeMock, closeMock, createWritableMock }
}

describe('fileSystemService', () => {
  describe('openDatabase', () => {
    it('parses a valid JSON file and returns a Database', async () => {
      const { handle } = makeMockFileHandle(JSON.stringify(mockDatabase))

      vi.stubGlobal('showOpenFilePicker', vi.fn().mockResolvedValue([handle]))

      const { openDatabase } = await import('../../src/services/fileSystemService')
      const db = await openDatabase()

      expect(db.version).toBe(1)
      expect(db.images).toHaveLength(1)
      expect(db.images[0].filename).toBe('road.jpg')
      expect(db.annotations).toHaveLength(1)
      expect(db.annotations[0].label).toBe('Car')
    })

    it('throws on AbortError (user cancelled picker)', async () => {
      const abortError = new DOMException('User cancelled', 'AbortError')
      vi.stubGlobal('showOpenFilePicker', vi.fn().mockRejectedValue(abortError))

      const { openDatabase } = await import('../../src/services/fileSystemService')
      await expect(openDatabase()).rejects.toThrow('User cancelled')
    })

    it('creates a new database if the JSON is invalid', async () => {
      const { handle: badHandle } = makeMockFileHandle('not valid json')
      const { handle: newHandle, writeMock, closeMock } = makeMockFileHandle('{}')

      vi.stubGlobal('showOpenFilePicker', vi.fn().mockResolvedValue([badHandle]))
      vi.stubGlobal('showSaveFilePicker', vi.fn().mockResolvedValue(newHandle))

      const { openDatabase } = await import('../../src/services/fileSystemService')
      const db = await openDatabase()

      expect(db.version).toBe(1)
      expect(db.images).toHaveLength(0)
      expect(db.annotations).toHaveLength(0)
      expect(writeMock).toHaveBeenCalledOnce()
      expect(closeMock).toHaveBeenCalledOnce()
    })
  })

  describe('saveDatabase', () => {
    it('calls createWritable and writes JSON to the open handle', async () => {
      const { handle, writeMock, closeMock } = makeMockFileHandle(JSON.stringify(mockDatabase))

      vi.stubGlobal('showOpenFilePicker', vi.fn().mockResolvedValue([handle]))

      const { openDatabase, saveDatabase } = await import('../../src/services/fileSystemService')
      await openDatabase()

      const updatedDb: Database = { ...mockDatabase, version: 2 }
      await saveDatabase(updatedDb)

      // On a valid open, no initial write — write only happens during saveDatabase
      expect(writeMock).toHaveBeenCalledTimes(1)
      expect(closeMock).toHaveBeenCalledTimes(1)

      const savedContent = writeMock.mock.calls[0][0] as string
      const parsed = JSON.parse(savedContent) as Database
      expect(parsed.version).toBe(2)
    })

    it('writes correct JSON structure', async () => {
      const { handle, writeMock } = makeMockFileHandle(JSON.stringify(mockDatabase))

      vi.stubGlobal('showOpenFilePicker', vi.fn().mockResolvedValue([handle]))

      const { openDatabase, saveDatabase } = await import('../../src/services/fileSystemService')
      await openDatabase()

      await saveDatabase(mockDatabase)

      const lastCall = writeMock.mock.calls[writeMock.mock.calls.length - 1][0] as string
      const parsed = JSON.parse(lastCall) as Database
      expect(parsed.images[0].id).toBe('img-1')
      expect(parsed.annotations[0].label).toBe('Car')
    })

    it('throws if no database is open', async () => {
      const { saveDatabase } = await import('../../src/services/fileSystemService')
      await expect(saveDatabase(mockDatabase)).rejects.toThrow(
        'No database file is open',
      )
    })
  })

  describe('isDatabaseOpen', () => {
    it('returns false initially', async () => {
      const { isDatabaseOpen } = await import('../../src/services/fileSystemService')
      expect(isDatabaseOpen()).toBe(false)
    })

    it('returns true after openDatabase succeeds', async () => {
      const { handle } = makeMockFileHandle(JSON.stringify(mockDatabase))
      vi.stubGlobal('showOpenFilePicker', vi.fn().mockResolvedValue([handle]))

      const { openDatabase, isDatabaseOpen } = await import(
        '../../src/services/fileSystemService'
      )
      await openDatabase()
      expect(isDatabaseOpen()).toBe(true)
    })
  })
})
