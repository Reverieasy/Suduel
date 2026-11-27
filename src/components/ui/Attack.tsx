import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Skill } from '../../features/battle/rules'
import { ATTACK_ICON, BADGE_ICON } from './kit'

/** Energy-cost blocks: one yellow square per energy point. */
export function CostBlocks({ cost, label }: { cost: number; label?: string }) {
  return <span className="cost-blocks" aria-label={label ?? `${cost} energy`} role="img">{Array.from({ length: cost }, (_, i) => <i key={i} />)}</span>
}

type CardProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  skill: Skill; cost: number; detail: ReactNode
  /** Optional keyboard shortcut hint (Q/W/E/R). Shown on desktop pointers only. */
  hotkey?: string
  status?: ReactNode
}

/** V3 / Attack Card: tone border, solid glyph tile, name + detail, energy-cost blocks. Renders as a button. */
export function AttackCard({ skill, cost, detail, hotkey, status, className = '', type = 'button', ...rest }: CardProps) {
  return <button type={type} className={`attack-card attack-${skill}${className ? ` ${className}` : ''}`} {...rest}>
    <span className="attack-glyph" aria-hidden="true"><img src={ATTACK_ICON[skill]} width="24" height="24" alt="" /></span>
    <span className="attack-text"><strong>{skill.toUpperCase()}</strong><small>{status ?? detail}</small></span>
    <span className="attack-meta">{hotkey && <kbd className="key-hint" aria-hidden="true">{hotkey}</kbd>}<CostBlocks cost={cost} /></span>
  </button>
}

/** Non-interactive Attack Card for explanations and decoration. */
export function AttackCardStatic({ skill, cost, detail, className = '' }: { skill: Skill; cost: number; detail: ReactNode; className?: string }) {
  return <span className={`attack-card attack-${skill} is-static${className ? ` ${className}` : ''}`}>
    <span className="attack-glyph" aria-hidden="true"><img src={ATTACK_ICON[skill]} width="24" height="24" alt="" /></span>
    <span className="attack-text"><strong>{skill.toUpperCase()}</strong><small>{detail}</small></span>
    <span className="attack-meta"><CostBlocks cost={cost} /></span>
  </span>
}

/** V3 / Effect Badge: solid tone chip with a dark icon, e.g. "FOG · 3s". */
export function EffectBadge({ skill, label, className = '' }: { skill: Skill; label: ReactNode; className?: string }) {
  return <span className={`effect-badge effect-${skill}${className ? ` ${className}` : ''}`}><img src={BADGE_ICON[skill]} width="16" height="16" alt="" />{label}</span>
}
