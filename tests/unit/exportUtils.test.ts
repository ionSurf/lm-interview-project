import { describe, it, expect } from 'vitest'
import { generateCsvString } from '../../src/utils/exportUtils'
import type { Database } from '../../src/types'

const emptyDb: Database = { version: 1, images: [], annotations: [] }

const dbWithData: Database = {
  version: 1,
  images: [
    { id: 'img-1', filename: 'road.jpg', createdAt: '2024-01-01T00:00:00.000Z' },
    { id: 'img-2', filename: 'highway.png', createdAt: '2024-01-02T00:00:00.000Z' },
  ],
  annotations: [
    {
      id: 'ann-1',
      imageId: 'img-1',
      label: 'Car',
      description: 'A red sedan',
      rect: { x: 10, y: 20, width: 100, height: 50 },
      createdAt: '2024-01-01T01:00:00.000Z',
      updatedAt: '2024-01-01T02:00:00.000Z',
    },
    {
      id: 'ann-2',
      imageId: 'img-2',
      label: 'Sign',
      description: 'Stop sign',
      rect: { x: 200, y: 300, width: 40, height: 40 },
      createdAt: '2024-01-02T01:00:00.000Z',
      updatedAt: '2024-01-02T01:00:00.000Z',
    },
  ],
}

describe('generateCsvString', () => {
  it('returns only the header row for an empty database', () => {
    const csv = generateCsvString(emptyDb)
    const rows = csv.split('\n')
    expect(rows).toHaveLength(1)
    expect(csv).toContain('"id"')
    expect(csv).toContain('"label"')
    expect(csv).toContain('"filename"')
  })

  it('header has exactly 11 columns', () => {
    const csv = generateCsvString(emptyDb)
    const headerRow = csv.split('\n')[0]
    const columns = headerRow.split(',')
    expect(columns).toHaveLength(11)
  })

  it('produces one data row per annotation', () => {
    const csv = generateCsvString(dbWithData)
    const rows = csv.split('\n')
    // 1 header + 2 annotations
    expect(rows).toHaveLength(3)
  })

  it('each data row has 11 columns', () => {
    const csv = generateCsvString(dbWithData)
    const [, row1, row2] = csv.split('\n')
    expect(row1.split(',').length).toBe(11)
    expect(row2.split(',').length).toBe(11)
  })

  it('includes the correct filename for each annotation', () => {
    const csv = generateCsvString(dbWithData)
    expect(csv).toContain('"road.jpg"')
    expect(csv).toContain('"highway.png"')
  })

  it('includes correct annotation values', () => {
    const csv = generateCsvString(dbWithData)
    expect(csv).toContain('"Car"')
    expect(csv).toContain('"A red sedan"')
    expect(csv).toContain('"10"')
    expect(csv).toContain('"100"')
  })

  it('escapes double-quotes in label and description', () => {
    const db: Database = {
      version: 1,
      images: [{ id: 'img-1', filename: 'test.jpg', createdAt: '2024-01-01T00:00:00.000Z' }],
      annotations: [
        {
          id: 'ann-1',
          imageId: 'img-1',
          label: 'Say "hello"',
          description: 'He said, "stop"',
          rect: { x: 0, y: 0, width: 10, height: 10 },
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    }
    const csv = generateCsvString(db)
    expect(csv).toContain('"Say ""hello"""')
    expect(csv).toContain('"He said, ""stop"""')
  })

  it('uses empty string for filename when imageId is not in images', () => {
    const db: Database = {
      version: 1,
      images: [],
      annotations: [
        {
          id: 'ann-1',
          imageId: 'orphan-id',
          label: 'Ghost',
          description: '',
          rect: { x: 0, y: 0, width: 10, height: 10 },
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    }
    const csv = generateCsvString(db)
    // filename column (index 2) should be empty string
    const dataRow = csv.split('\n')[1]
    const cols = dataRow.split(',')
    expect(cols[2]).toBe('""')
  })
})
