import type { ReactNode } from 'react'

export type TagTone = 'blue' | 'red' | 'gold' | 'green' | 'purple' | 'muted'

/** V3 / Tag: small mono label with a tinted fill and border in the tone color. */
export function Tag({ tone = 'blue', children, className = '' }: { tone?: TagTone; children: ReactNode; className?: string }) {
  return <span className={`tag tag-${tone}${className ? ` ${className}` : ''}`}>{children}</span>
}
