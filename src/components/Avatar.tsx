import type { CSSProperties } from 'react'

export type AvatarTone = 'blue' | 'red' | 'gold'

/** V3 / Avatar: square badge with initials and a hard offset shadow. Blue is you, red is the rival. */
export function Avatar({ name, url, opponent = false, tone, size = 48 }: { name: string; url?: string | null; opponent?: boolean; tone?: AvatarTone; size?: number }) {
  const resolved = tone ?? (opponent ? 'red' : 'blue')
  return <span className={`player-avatar avatar-${resolved}${opponent ? ' opponent-avatar' : ''}`} style={{ '--avatar-size': `${size}px` } as CSSProperties} aria-hidden="true">
    {url ? <img src={url} alt="" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.style.display = 'none' }} /> : null}
    <span>{name.slice(0, 2).toUpperCase()}</span>
  </span>
}
