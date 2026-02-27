import { useContext } from 'react'
import { AnnotationContext } from '../contexts/AnnotationContext'

/**
 * Convenience hook for consuming AnnotationContext.
 * Throws if used outside of AnnotationProvider.
 */
export function useAnnotations() {
  const ctx = useContext(AnnotationContext)
  if (!ctx) {
    throw new Error('useAnnotations must be used within an AnnotationProvider')
  }
  return ctx
}
