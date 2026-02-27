import type { Database } from '../types'
import { DEFAULT_DATABASE, DB_VERSION } from '../constants'

// Module-level state: persists for the lifetime of the browser session
let fileHandle: FileSystemFileHandle | null = null

export function isDatabaseOpen(): boolean {
  return fileHandle !== null
}

/**
 * Open an existing JSON database file or create a new one.
 * Returns the parsed Database object.
 */
export async function openDatabase(): Promise<Database> {
  // Try to open an existing file first
  try {
    const [handle] = await window.showOpenFilePicker({
      types: [
        {
          description: 'JSON Database',
          accept: { 'application/json': ['.json'] },
        },
      ],
      multiple: false,
    })
    fileHandle = handle
    const file = await fileHandle.getFile()
    const text = await file.text()
    const parsed = JSON.parse(text) as Database

    // Basic schema validation
    if (
      typeof parsed.version !== 'number' ||
      !Array.isArray(parsed.images) ||
      !Array.isArray(parsed.annotations)
    ) {
      throw new Error('Invalid database format')
    }

    return parsed
  } catch (err) {
    // If user cancelled the open picker, re-throw
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err
    }
    // If file was invalid, fall through to create a new one
    console.warn('Could not open existing database, creating new file:', err)
  }

  // Create a new database file
  fileHandle = await window.showSaveFilePicker({
    suggestedName: 'annotations.json',
    types: [
      {
        description: 'JSON Database',
        accept: { 'application/json': ['.json'] },
      },
    ],
  })

  const newDb: Database = { ...DEFAULT_DATABASE, version: DB_VERSION, images: [], annotations: [] }
  await writeToHandle(fileHandle, newDb)
  return newDb
}

/**
 * Save the database back to the open file handle.
 * Throws if no database is currently open.
 */
export async function saveDatabase(db: Database): Promise<void> {
  if (!fileHandle) {
    throw new Error('No database file is open. Call openDatabase() first.')
  }
  await writeToHandle(fileHandle, db)
}

async function writeToHandle(handle: FileSystemFileHandle, db: Database): Promise<void> {
  const writable = await handle.createWritable()
  await writable.write(JSON.stringify(db, null, 2))
  await writable.close()
}

/**
 * Create a brand-new empty database file chosen by the user via save-as dialog.
 */
export async function createDatabase(): Promise<Database> {
  fileHandle = await window.showSaveFilePicker({
    suggestedName: 'annotations.json',
    types: [
      {
        description: 'JSON Database',
        accept: { 'application/json': ['.json'] },
      },
    ],
  })
  const newDb: Database = { version: DB_VERSION, images: [], annotations: [] }
  await writeToHandle(fileHandle, newDb)
  return newDb
}

/** Reset the stored handle (useful for testing) */
export function resetHandle(): void {
  fileHandle = null
}
