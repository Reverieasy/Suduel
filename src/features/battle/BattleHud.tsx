import { useEffect, useRef, type CSSProperties } from 'react'
import { Modal } from '../../components/Modal'
import { AttackCard, AttackCardStatic } from '../../components/ui/Attack'
import type { RoomSnapshot } from '../multiplayer/types'
import { SKILLS, DEFAULT_BATTLE_RULES, DEFAULT_PRESSURE_RULES, type Skill } from './rules'
import { ATTACK_HOTKEY, attackForKey } from './hotkeys'
import { useFeedback } from './feedback'

const DETAIL: Record<Skill, string> = { fog: 'Hides their board', freeze: 'Locks their input', scramble: 'Mixes their board', shield: 'Blocks 1 attack' }

interface Props { snapshot: RoomSnapshot; userId: string; now: number; disabled: boolean; cast: (skill: Skill) => void }

/** V3 attacks dock: four Attack Cards (2×2) with Q/W/E/R. Availability and casting are unchanged. */
export function BattleHud({ snapshot: s, userId, now, disabled, cast }: Props) {
  const state = s.battle!.players.find((p) => p.user_id === userId)!
  const opponent = s.battle!.players.find((p) => p.user_id !== userId)!
  const rules = s.battle!.series.rules ?? DEFAULT_BATTLE_RULES
  const cooldown = Math.max(0, Date.parse(state.cooldown_until ?? '') - now)
  const status = SKILLS.map((skill) => {
    const rule = rules.skills[skill]
    const target = skill === 'shield' ? userId : opponent.user_id
    const active = s.battle!.effects.some((e) => e.skill === skill && e.target_id === target && Date.parse(e.expires_at) > now)
    const immunity = skill === 'freeze' && Date.parse(opponent.freeze_immunity_until ?? '') > now
    const reason = disabled ? 'ROUND NOT READY' : active ? 'ALREADY ACTIVE' : immunity ? 'RIVAL IMMUNE' : cooldown > 0 ? `${(cooldown / 1000).toFixed(1)}s COOLDOWN` : state.energy < rule.cost ? `NEED ${rule.cost} · HAVE ${state.energy}` : `${rule.durationMs / 1000}s · READY`
    return { skill, rule, reason, blocked: disabled || active || immunity || cooldown > 0 || state.energy < rule.cost }
  })
  // Q/W/E/R press the same buttons. Ignored while typing or while a modal is open (see hotkeys.ts).
  const latest = useRef({ status, cast })
  useEffect(() => { latest.current = { status, cast } })
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const skill = attackForKey(event)
      if (!skill) return
      const entry = latest.current.status.find((x) => x.skill === skill)
      if (!entry || entry.blocked) return
      event.preventDefault()
      latest.current.cast(skill)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return <section className="battle-toolbar attacks-dock" aria-label="Battle skills">
    <span className="mono-label">ATTACKS · {rules.cooldownMs / 1000}s SHARED COOLDOWN</span>
    <div className="attack-grid">{status.map(({ skill, rule, reason, blocked }) =>
      <AttackCard key={skill} skill={skill} cost={rule.cost} detail={`${DETAIL[skill]} · ${rule.durationMs / 1000}s`} status={blocked ? reason : undefined} hotkey={ATTACK_HOTKEY[skill]}
        className={`skill-button skill-${skill}`} disabled={blocked} onClick={() => cast(skill)} aria-label={`Cast ${skill}. ${rule.cost} energy. ${reason}`} aria-keyshortcuts={ATTACK_HOTKEY[skill]} />)}</div>
  </section>
}

/** V3 stacked energy meter (center column). Keeps the "Your energy" label the live tests read. */
export function EnergyStack({ snapshot: s, userId }: { snapshot: RoomSnapshot; userId: string }) {
  const state = s.battle!.players.find((p) => p.user_id === userId)!
  const rules = s.battle!.series.rules ?? DEFAULT_BATTLE_RULES
  const pulses = useFeedback((store) => store.pulses)
  const localGains = pulses.filter((p) => p.matchId === s.match!.id && (p.kind === 'energy' && p.actorId === userId || p.kind === 'pressure' && p.targetId === userId && Number(p.stored) > 0))
  return <div className={`energy-meter energy-stack${localGains.length ? ' energy-earned' : ''}`}>
    <span className="mono-label">ENERGY</span>
    <div className="energy-cells" aria-hidden="true">{Array.from({ length: rules.maxEnergy }, (_, i) => rules.maxEnergy - 1 - i).map((i) => <i key={i} className={i < state.energy ? 'charged' : ''} />)}</div>
    {localGains.map((pulse) => <span className="energy-transfer" key={pulse.id} aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} style={{ '--particle': i } as CSSProperties} />)}</span>)}
    <strong role="meter" aria-valuemin={0} aria-valuemax={rules.maxEnergy} aria-valuenow={state.energy} aria-label="Your energy">{state.energy} / {rules.maxEnergy}</strong>
    <small>ROW +{rules.rewards.row} · COL +{rules.rewards.column} · BOX +{rules.rewards.box}</small>
  </div>
}

export function SkillGuide({ snapshot, onClose }: { snapshot: RoomSnapshot; onClose: () => void }) {
  const rules = snapshot.battle?.series.rules ?? DEFAULT_BATTLE_RULES
  const pressure = rules.mistakePressure ?? DEFAULT_PRESSURE_RULES
  const sec = (ms: number) => `${ms / 1000}s`
  const text: Record<Skill, string> = {
    fog: `${sec(rules.skills.fog.durationMs)} · ${rules.fogScope === 'board' ? 'hides their whole board' : 'hides one random 3×3 box'}`,
    freeze: `${sec(rules.skills.freeze.durationMs)} · locks their input, then ${sec(rules.freezeImmunityMs)} immunity`,
    scramble: `${sec(rules.skills.scramble.durationMs)} · scrambles the digits on their whole board`,
    shield: `Blocks 1 attack within ${sec(rules.skills.shield.durationMs)}`,
  }
  // V3 / 70: one row per attack, three rule tiles, then the Battle-only mistake rule.
  return <Modal title="ATTACK ARSENAL" onClose={onClose} mobileSheet>
    <p>Spend energy to hit your rival’s board. All four share one energy pool.</p>
    <ul className="arsenal-rows">{SKILLS.map((skill) => <li key={skill}><AttackCardStatic skill={skill} cost={rules.skills[skill].cost} detail={`${DETAIL[skill]} · ${sec(rules.skills[skill].durationMs)}`} /><span>{text[skill]}</span></li>)}</ul>
    <div className="arsenal-tiles"><div><b>{sec(rules.cooldownMs)}</b><small>SHARED COOLDOWN</small></div><div><b>{rules.maxEnergy}</b><small>MAX ENERGY</small></div><div><b>+{rules.rewards.row}/+{rules.rewards.column}/+{rules.rewards.box}</b><small>ROW · COL · BOX</small></div></div>
    <p className="hint-note">Battle only: every {pressure.threshold} genuine mistakes gives your rival +{pressure.energyPerBreak} energy, up to {pressure.maxRewardsPerRound} times per round. A wrong number locks entry for {pressure.recoveryMs / 1000}s. (Classic Race has no lock and no energy.) The match keeps running while menus are open.</p>
    <div className="modal-actions"><button className="button" onClick={onClose}>GOT IT</button></div>
  </Modal>
}
