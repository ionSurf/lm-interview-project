/**
 * Generate a compact thumbnail data URL from an image File.
 * Uses createImageBitmap for efficient off-thread decoding.
 */
export async function generateThumbnail(
  file: File,
  maxW = 96,
  maxH = 64,
): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(maxW / bitmap.width, maxH / bitmap.height, 1)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    return ''
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.75)
}
