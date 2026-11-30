import { useLayoutEffect, useRef } from 'react'
import { useReducedMotion } from '../audio/useReducedMotion'

/** V3 Num Keys: digit plus how many are left on your (displayed) board. */
export function NumberPad({ digits, disabled, place, remaining }: { digits: number[]; disabled: boolean; place: (digit: number) => void; remaining?: Record<number, number> }) {
  const ref = useRef<HTMLDivElement>(null)
  const previous = useRef(new Map<number, DOMRect>())
  const reduced = useReducedMotion()
  const order = digits.join(',')
  useLayoutEffect(() => {
    const animations: Animation[] = []
    ref.current?.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
      const digit = Number(button.dataset.digit), bounds = button.getBoundingClientRect(), old = previous.current.get(digit)
      if (old && !reduced && typeof button.animate === 'function' && (old.x !== bounds.x || old.y !== bounds.y)) animations.push(button.animate([{ transform: `translate(${old.x - bounds.x}px, ${old.y - bounds.y}px)` }, { transform: 'translate(0,0)' }], { duration: 250, easing: 'cubic-bezier(.2,.7,.2,1)' }))
      previous.current.set(digit, bounds)
    })
    return () => { for (const animation of animations) animation.cancel() }
  }, [order, reduced])
  return <div ref={ref} className="number-pad battle-number-pad" role="group" aria-label="Number controls">{digits.map((digit) => { const left = remaining?.[digit]; return <button key={digit} data-digit={digit} disabled={disabled} className={left === 0 ? 'is-done' : ''} data-left={left === undefined ? undefined : left ? `${left} LEFT` : 'DONE'} onClick={() => place(digit)} aria-label={left === undefined ? String(digit) : `${digit}, ${left ? `${left} left` : 'done'}`}>{digit}</button> })}</div>
}
