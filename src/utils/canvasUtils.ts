import type { Rect } from '../types'

/**
 * Normalize a rect from two arbitrary corner points so that
 * width and height are always non-negative.
 */
export function normalizeRect(x1: number, y1: number, x2: number, y2: number): Rect {
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
  }
}

/**
 * Convert a rect from natural image coordinates to display (canvas) coordinates.
 * scaleX = displayWidth / naturalWidth
 */
export function toDisplayCoords(naturalRect: Rect, scaleX: number, scaleY: number): Rect {
  return {
    x: naturalRect.x * scaleX,
    y: naturalRect.y * scaleY,
    width: naturalRect.width * scaleX,
    height: naturalRect.height * scaleY,
  }
}

/**
 * Convert a rect from display (canvas) coordinates to natural image coordinates.
 * scaleX = displayWidth / naturalWidth
 */
export function toNaturalCoords(displayRect: Rect, scaleX: number, scaleY: number): Rect {
  return {
    x: Math.round(displayRect.x / scaleX),
    y: Math.round(displayRect.y / scaleY),
    width: Math.round(displayRect.width / scaleX),
    height: Math.round(displayRect.height / scaleY),
  }
}

/**
 * Returns true if (px, py) lies within the given rect (inclusive of border).
 */
export function rectContainsPoint(rect: Rect, px: number, py: number): boolean {
  return (
    px >= rect.x &&
    px <= rect.x + rect.width &&
    py >= rect.y &&
    py <= rect.y + rect.height
  )
}
