import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { useId } from 'react'

export type AlertTone = 'error' | 'success' | 'notice'
const ALERT_ICON: Record<AlertTone, string> = { error: '/v3/icon-alert.svg', success: '/v3/icon-check.svg', notice: '/v3/icon-info.svg' }

/** V3 / Alert: tinted box with a solid icon tile. Errors announce assertively, the rest politely. */
export function Alert({ tone = 'error', children, className = '' }: { tone?: AlertTone; children: ReactNode; className?: string }) {
  return <div className={`alert alert-${tone}${className ? ` ${className}` : ''}`} role={tone === 'error' ? 'alert' : 'status'}>
    <span className="alert-icon" aria-hidden="true"><img src={ALERT_ICON[tone]} width="18" height="18" alt="" /></span>
    <div className="alert-body">{children}</div>
  </div>
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; error?: string | null; hint?: ReactNode }

/** V3 / Field: mono label, 2px bordered input; focus turns blue with a hard shadow, errors turn red. */
export function Field({ label, error, hint, className = '', id, ...input }: FieldProps) {
  const generated = useId(), inputId = id ?? generated, noteId = `${inputId}-note`
  return <div className={`field${error ? ' field-error' : ''}${className ? ` ${className}` : ''}`}>
    <label htmlFor={inputId}>{label}</label>
    <input id={inputId} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? noteId : undefined} {...input} />
    {(error || hint) && <small id={noteId}>{error ?? hint}</small>}
  </div>
}

/** V3 / Toggle: square switch built on a native checkbox so keyboard and forms keep working. */
export function Toggle({ label, className = '', ...input }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: ReactNode }) {
  return <label className={`toggle-row${className ? ` ${className}` : ''}`}><span>{label}</span><input type="checkbox" role="switch" className="toggle" {...input} /></label>
}

/** V3 / Mistake Meter: three red segments. The third segment means the rival just earned energy. */
export function MistakeMeter({ level, threshold = 3, note }: { level: number; threshold?: number; note?: ReactNode }) {
  const full = level >= threshold
  return <div className={`mistake-meter${full ? ' is-full' : ''}`} role="meter" aria-valuemin={0} aria-valuemax={threshold} aria-valuenow={Math.min(level, threshold)} aria-label="Mistake pressure">
    <span>MISTAKE PRESSURE</span>
    <span className="mistake-segments" aria-hidden="true">{Array.from({ length: threshold }, (_, i) => <i key={i} className={i < level ? 'on' : ''} />)}</span>
    <small>{note ?? (full ? 'RIVAL +1 ENERGY' : `${threshold} MISTAKES = RIVAL +1`)}</small>
  </div>
}

/** V3 / Chat Button: read, unread (red border + count) or compact mobile. */
export function ChatButton({ unread = 0, compact = false, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { unread?: number; compact?: boolean }) {
  return <button type="button" className={`chat-button${unread ? ' has-unread' : ''}${compact ? ' is-compact' : ''}${className ? ` ${className}` : ''}`} aria-label={unread ? `Opponent chat, ${unread} unread` : 'Opponent chat'} {...rest}>
    <img src="/v3/icon-chat.svg" width="18" height="18" alt="" />{!compact && <span>CHAT</span>}{unread > 0 && <b aria-hidden="true">{unread > 9 ? '9+' : unread}</b>}
  </button>
}
