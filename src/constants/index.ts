export const DB_VERSION = 1

export const DEFAULT_DATABASE = {
  version: DB_VERSION,
  images: [],
  annotations: [],
} as const

export const ANNOTATION_COLORS = {
  default: '#3b82f6',   // blue-500
  selected: '#f59e0b',  // amber-500
  hover: '#10b981',     // emerald-500
} as const

export const MIN_RECT_SIZE = 5 // minimum bounding box dimension in px

export const APP_TITLE = 'Image Annotation Tool'
