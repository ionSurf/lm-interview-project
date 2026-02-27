import { describe, it, expect } from 'vitest'
import {
  normalizeRect,
  toDisplayCoords,
  toNaturalCoords,
  rectContainsPoint,
} from '../../src/utils/canvasUtils'

describe('normalizeRect', () => {
  it('returns correct rect when drawn top-left to bottom-right', () => {
    const r = normalizeRect(10, 20, 110, 70)
    expect(r).toEqual({ x: 10, y: 20, width: 100, height: 50 })
  })

  it('handles bottom-right to top-left draw direction', () => {
    const r = normalizeRect(110, 70, 10, 20)
    expect(r).toEqual({ x: 10, y: 20, width: 100, height: 50 })
  })

  it('handles top-right to bottom-left draw direction', () => {
    const r = normalizeRect(110, 20, 10, 70)
    expect(r).toEqual({ x: 10, y: 20, width: 100, height: 50 })
  })

  it('handles bottom-left to top-right draw direction', () => {
    const r = normalizeRect(10, 70, 110, 20)
    expect(r).toEqual({ x: 10, y: 20, width: 100, height: 50 })
  })

  it('returns zero-size rect when points are identical', () => {
    const r = normalizeRect(50, 50, 50, 50)
    expect(r).toEqual({ x: 50, y: 50, width: 0, height: 0 })
  })
})

describe('toDisplayCoords', () => {
  const naturalRect = { x: 200, y: 100, width: 400, height: 200 }

  it('scales down from natural to display size', () => {
    // Natural 1200x800, display 600x400 → scale 0.5
    const r = toDisplayCoords(naturalRect, 0.5, 0.5)
    expect(r).toEqual({ x: 100, y: 50, width: 200, height: 100 })
  })

  it('scales up from natural to display size', () => {
    // Natural 600x400, display 1200x800 → scale 2
    const r = toDisplayCoords(naturalRect, 2, 2)
    expect(r).toEqual({ x: 400, y: 200, width: 800, height: 400 })
  })

  it('handles non-uniform scale factors', () => {
    const r = toDisplayCoords(naturalRect, 0.5, 0.25)
    expect(r).toEqual({ x: 100, y: 25, width: 200, height: 50 })
  })
})

describe('toNaturalCoords', () => {
  it('scales display rect to natural size', () => {
    const displayRect = { x: 100, y: 50, width: 200, height: 100 }
    // scale 0.5 (display is half of natural)
    const r = toNaturalCoords(displayRect, 0.5, 0.5)
    expect(r).toEqual({ x: 200, y: 100, width: 400, height: 200 })
  })

  it('round-trips with toDisplayCoords within rounding error', () => {
    const natural = { x: 123, y: 45, width: 321, height: 199 }
    const scaleX = 600 / 1920 // ~0.3125
    const scaleY = 400 / 1080 // ~0.3704

    const display = toDisplayCoords(natural, scaleX, scaleY)
    const roundTripped = toNaturalCoords(display, scaleX, scaleY)

    expect(Math.abs(roundTripped.x - natural.x)).toBeLessThanOrEqual(1)
    expect(Math.abs(roundTripped.y - natural.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(roundTripped.width - natural.width)).toBeLessThanOrEqual(1)
    expect(Math.abs(roundTripped.height - natural.height)).toBeLessThanOrEqual(1)
  })
})

describe('rectContainsPoint', () => {
  const rect = { x: 10, y: 20, width: 100, height: 50 }

  it('returns true for a point inside', () => {
    expect(rectContainsPoint(rect, 60, 45)).toBe(true)
  })

  it('returns true for a point on the left edge', () => {
    expect(rectContainsPoint(rect, 10, 40)).toBe(true)
  })

  it('returns true for a point on the right edge', () => {
    expect(rectContainsPoint(rect, 110, 40)).toBe(true)
  })

  it('returns true for a point on the top edge', () => {
    expect(rectContainsPoint(rect, 60, 20)).toBe(true)
  })

  it('returns true for a point on the bottom edge', () => {
    expect(rectContainsPoint(rect, 60, 70)).toBe(true)
  })

  it('returns false for a point to the left', () => {
    expect(rectContainsPoint(rect, 9, 40)).toBe(false)
  })

  it('returns false for a point above', () => {
    expect(rectContainsPoint(rect, 60, 19)).toBe(false)
  })

  it('returns false for a point to the right', () => {
    expect(rectContainsPoint(rect, 111, 40)).toBe(false)
  })

  it('returns false for a point below', () => {
    expect(rectContainsPoint(rect, 60, 71)).toBe(false)
  })
})
