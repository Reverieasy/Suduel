import type { ReactNode } from 'react'

/** V3 / Stat: big Oxanium number over a small mono label. */
export function Stat({ value, label, tone, className = '' }: { value: ReactNode; label: ReactNode; tone?: 'blue' | 'red' | 'gold' | 'green'; className?: string }) {
  return <div className={`stat${tone ? ` stat-${tone}` : ''}${className ? ` ${className}` : ''}`}><strong>{value}</strong><span>{label}</span></div>
}
