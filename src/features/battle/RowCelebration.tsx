import { useFeedback } from './feedback'
import { rowCelebration, type CompletedUnit } from './rules'

const unitName = (u: CompletedUnit) => `${u.kind === 'column' ? 'COL' : u.kind.toUpperCase()} ${u.index + 1}`

/** V3 / 79: tilted yellow card on your board, compact red tag on the rival's. Triggers are unchanged. */
export function RowCelebration({ matchId, playerId, rival = false }: { matchId: string; playerId: string; rival?: boolean }) {
  const pulse=useFeedback((s) => s.pulses.filter((p) => p.matchId===matchId && p.actorId===playerId && p.kind==='energy' && p.units?.some((unit) => unit.kind==='row')).at(-1))
  if(!pulse)return null
  const units=pulse.units!, rows=units.filter((u) => u.kind==='row')
  return <div key={pulse.id} className={`row-celebration${rival?' is-rival':''}`} role="status" aria-label={`${rival?'Rival':'Your'} row celebration`} aria-live="polite" aria-atomic="true">
    {!rival && rows.map((u) => <span key={u.index} className="row-band" style={{ top: `${u.index / 9 * 100}%` }} aria-hidden="true"/>)}
    <div className="row-praise-card"><strong>{rowCelebration(units)}</strong><span className="row-praise-sub"><span className="row-praise-label">{rival?'RIVAL CLEARED ':''}{units.map(unitName).join(' + ')}</span>{!rival&&<span className="row-praise-blocks" aria-hidden="true">{units.map((u) => <b key={`${u.kind}${u.index}`}/>)}</span>}<span className="row-praise-energy">{pulse.detail}</span></span><i aria-hidden="true"/><i aria-hidden="true"/><i aria-hidden="true"/><i aria-hidden="true"/></div>
  </div>
}
