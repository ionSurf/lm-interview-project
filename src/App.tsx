import { AnnotationProvider } from './contexts/AnnotationContext'
import { AppLayout } from './components/layout/AppLayout'

export default function App() {
  return (
    <AnnotationProvider>
      <AppLayout />
    </AnnotationProvider>
  )
}
