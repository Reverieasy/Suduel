import { useEffect, useState } from 'react'

/** Text for a live region, set just after mount (a region that is already filled on mount isn't announced). */
export function useAnnouncement(message: string) {
  const [spoken, setSpoken] = useState('')
  useEffect(() => { const timer = window.setTimeout(() => setSpoken(message), 150); return () => window.clearTimeout(timer) }, [message])
  return spoken
}
