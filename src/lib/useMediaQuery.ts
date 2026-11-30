import { useSyncExternalStore } from 'react'

/** True while the media query matches (e.g. the phone layout at max-width 739px). */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (notify) => { const list = window.matchMedia(query); list.addEventListener('change', notify); return () => list.removeEventListener('change', notify) },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const PHONE = '(max-width: 739px)'
