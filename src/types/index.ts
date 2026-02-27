export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Annotation {
  id: string
  imageId: string
  label: string
  description: string
  rect: Rect // in px relative to natural image size
  createdAt: string // ISO
  updatedAt: string // ISO
}

export interface AnnotatedImage {
  id: string
  filename: string
  createdAt: string // ISO
}

export interface Database {
  version: number
  images: AnnotatedImage[]
  annotations: Annotation[]
}
