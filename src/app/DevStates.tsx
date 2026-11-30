// Dev-only routes to preview the V3 error and loading states (mounted only when import.meta.env.DEV).
import { Loader } from '../components/ui/Loader'

export function ThrowForPreview(): never {
  throw new Error('Dev preview of the V3 error screen')
}

export function LoadingPreview() {
  return <Loader label="LOADING ROOM…" />
}
